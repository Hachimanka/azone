import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useReducedMotion } from 'motion/react'
import type { OceanLook } from './loginScene'

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vHeight;
  varying float vFold;
  varying vec2 vScreenUv;

  // Gerstner (trochoidal) wave. Accumulates displacement, surface derivatives and the
  // horizontal Jacobian terms so the fragment shader knows where crests pinch (whitecaps).
  void gerstner(vec2 dir, float q, float wavelength, vec2 p, float t,
                inout vec3 disp, inout vec3 tangent, inout vec3 binormal, inout vec3 jac) {
    float k = 6.2831853 / wavelength;
    float c = sqrt(9.8 / k);
    vec2 d = normalize(dir);
    float f = k * dot(d, p) - c * k * t;
    float a = q / k;
    float s = sin(f);
    float co = cos(f);

    disp += vec3(d.x * a * co, a * s, d.y * a * co);
    tangent += vec3(-d.x * d.x * q * s, d.x * q * co, -d.x * d.y * q * s);
    binormal += vec3(-d.x * d.y * q * s, d.y * q * co, -d.y * d.y * q * s);
    jac += vec3(d.x * d.x, d.y * d.y, d.x * d.y) * q * s;
  }

  void main() {
    vec4 base = modelMatrix * vec4(position, 1.0);
    vec2 p = base.xz;
    float t = uTime * 0.62;

    // Waves calm down toward the horizon (also hides vertex aliasing far away)
    float near = smoothstep(-42.0, -6.0, base.z);
    float amp = min(mix(0.35, 0.95, near) * uAmp, 1.18);

    vec3 disp = vec3(0.0);
    vec3 tangent = vec3(1.0, 0.0, 0.0);
    vec3 binormal = vec3(0.0, 0.0, 1.0);
    vec3 jac = vec3(0.0);

    // Irregular spectrum: non-harmonic wavelengths and spread directions so the pattern never visibly repeats.
    // Sum of steepness stays below 1 so crests sharpen without folding into flat white sheets.
    gerstner(vec2( 0.31, 1.00), 0.20 * amp, 11.3, p, t, disp, tangent, binormal, jac);
    gerstner(vec2(-0.27, 1.00), 0.17 * amp,  7.7, p, t, disp, tangent, binormal, jac);
    gerstner(vec2( 0.68, 0.73), 0.14 * amp,  5.3, p, t, disp, tangent, binormal, jac);
    gerstner(vec2(-0.61, 0.79), 0.12 * amp,  3.9, p, t, disp, tangent, binormal, jac);
    gerstner(vec2( 0.12, 0.99), 0.10 * amp,  3.1, p, t, disp, tangent, binormal, jac);
    gerstner(vec2( 0.86, 0.51), 0.08 * amp,  2.3, p, t, disp, tangent, binormal, jac);

    vec3 pos = base.xyz + disp;
    vec3 N = normalize(cross(binormal, tangent));

    // Determinant of the horizontal Jacobian: < 1 where water is being compressed into a crest
    float J = (1.0 - jac.x) * (1.0 - jac.y) - jac.z * jac.z;

    vWorldPos = pos;
    vNormal = N;
    vHeight = disp.y;
    vFold = J;

    vec4 clip = projectionMatrix * viewMatrix * vec4(pos, 1.0);
    vScreenUv = (clip.xy / clip.w) * 0.5 + 0.5;
    gl_Position = clip;
  }
`

const FRAG = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uCameraPos;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uScatter;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uHaze;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uSunStrength;
  uniform float uChop;
  uniform float uFoam;
  uniform float uRain;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vHeight;
  varying float vFold;
  varying vec2 vScreenUv;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  // Small capillary / chop waves as an analytic slope sum (cheap, no texture, no swirly fbm look)
  vec2 chopSlope(vec2 p, float t) {
    vec2 g = vec2(0.0);
    const int N = 7;
    for (int i = 0; i < N; i++) {
      float fi = float(i);
      float ang = 1.32 + fi * 2.39996;            // golden-angle spread of directions
      vec2 d = vec2(cos(ang) * 0.55, sin(ang));   // biased toward the camera / wind axis
      d = normalize(d);
      float wl = 1.55 * pow(0.71, fi);
      float k = 6.2831853 / wl;
      float w = sqrt(9.8 * k);
      float a = 0.055 * wl;
      float ph = k * dot(d, p) - w * t * 0.62 + hash(vec2(fi, 7.0)) * 6.28;
      g += d * (k * a * cos(ph));
    }
    return g;
  }

  vec3 skyColor(vec3 r) {
    float y = clamp(r.y, 0.0, 1.0);
    return mix(uSkyHorizon, uSkyZenith, pow(y, 0.55));
  }

  // Expanding rings from raindrops hitting the surface; returns a slope offset
  vec2 rainRipples(vec2 p, float t) {
    vec2 g = vec2(0.0);
    float density = 2.2;
    vec2 cell = floor(p * density);
    for (int i = -1; i <= 1; i++) {
      for (int j = -1; j <= 1; j++) {
        vec2 c = cell + vec2(float(i), float(j));
        float h = hash(c);
        float life = fract(t * (0.9 + h * 0.5) + h * 7.0);
        vec2 centre = (c + vec2(hash(c + 3.1), hash(c + 7.7))) / density;
        vec2 dv = p - centre;
        float d = length(dv) + 1e-4;
        float r = life * 0.42;
        float x = d - r;
        float ring = sin(x * 55.0) * exp(-x * x * 420.0) * (1.0 - life) * (1.0 - life);
        g += (dv / d) * ring;
      }
    }
    return g * 0.55;
  }

  void main() {
    float t = uTime;
    vec3 toCam = uCameraPos - vWorldPos;
    float dist = length(toCam);
    vec3 V = toCam / dist;
    vec3 L = normalize(uSunDir);   // sun/moon behind the horizon -> glitter path toward viewer

    float horizonT = clamp((-vWorldPos.z - 2.0) / 36.0, 0.0, 1.0);
    float detailFade = 1.0 - smoothstep(0.15, 0.9, horizonT);

    // Patchy wind: some areas rougher than others, like real open water
    float wind = smoothstep(0.25, 0.85, noise(vWorldPos.xz * 0.07 + vec2(t * 0.02, 0.0)));
    vec2 slope = chopSlope(vWorldPos.xz, t) * (0.55 + 0.6 * wind) * uChop * detailFade;
    slope += rainRipples(vWorldPos.xz, uTime) * uRain * detailFade;
    vec3 N = normalize(vNormal + vec3(-slope.x, 0.0, -slope.y));

    float NdotV = max(dot(N, V), 0.001);
    float F = 0.02 + 0.98 * pow(1.0 - NdotV, 5.0);

    // Water body (what you see *into* the water)
    vec3 deep = uDeep;
    vec3 shallow = uShallow;
    vec3 scatterCol = uScatter;
    float h = clamp(vHeight * 0.9 + 0.35, 0.0, 1.0);
    vec3 body = mix(deep, shallow, h * 0.75);

    // Subsurface glow through thin wave crests when looking toward the sun
    float back = pow(clamp(dot(V, -vec3(L.x, 0.0, L.z) * 0.7 + vec3(0.0, 0.3, 0.0)), 0.0, 1.0), 3.0);
    float thin = smoothstep(0.0, 0.7, vHeight) * (1.0 - clamp(N.y, 0.0, 1.0) * 0.55);
    body += scatterCol * thin * (0.35 + 0.65 * back) * 0.55;

    vec3 R = reflect(-V, N);
    R.y = abs(R.y);
    vec3 col = mix(body, skyColor(R), min(F, 0.6));

    // Sun: tight glints on the chop + a soft broad sheen
    vec3 H = normalize(L + V);
    float nh = max(dot(N, H), 0.0);
    float glint = pow(nh, 1600.0) * 4.0 * detailFade * detailFade;
    float sheen = pow(nh, 90.0) * 0.12;
    col += uSunColor * (glint + sheen) * (0.8 + 0.6 * F) * uSunStrength;

    // Whitecaps only where the swell actually pinches; broken up with small-scale noise
    float fold = smoothstep(0.5 + 0.12 * (uFoam - 1.0), 0.15, vFold);
    vec2 fp = vWorldPos.xz;
    float bubbles = noise(fp * 3.1 + vec2(0.0, t * 0.35)) * 0.6 + noise(fp * 8.3 - vec2(t * 0.5, 0.0)) * 0.4;
    float foam = smoothstep(0.45, 0.8, fold * (0.5 + bubbles));
    // Lingering streaks trailing behind crests (residual foam), very faint
    float streak = smoothstep(0.7, 0.95, noise(vec2(fp.x * 0.6, fp.y * 2.4) + vec2(0.0, t * 0.1))) * fold * 0.35;
    foam = clamp((foam + streak) * min(uFoam, 1.6), 0.0, 1.0) * (1.0 - horizonT * 0.7);
    float foamLight = 0.78 + 0.22 * clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
    // Foam picks up the ambient light (dim at night, warm at sunset)
    vec3 ambient = clamp(uSkyHorizon * 0.9 + 0.25, 0.0, 1.0);
    col = mix(col, vec3(0.92, 0.96, 1.0) * ambient * foamLight, foam * 0.92);

    // Aerial perspective into the painted horizon
    vec3 haze = uHaze;
    col = mix(col, haze, smoothstep(0.45, 1.0, horizonT) * 0.7);

    float horizonAlpha = smoothstep(1.0, 0.78, horizonT);
    float islandKeep = 1.0 - smoothstep(0.82, 0.94, vScreenUv.x) * smoothstep(0.58, 0.92, vScreenUv.y);
    gl_FragColor = vec4(col, horizonAlpha * islandKeep);
  }
`

/**
 * Real-time Gerstner-wave ocean: irregular swell spectrum, analytic chop for sun glints,
 * Fresnel sky reflection, crest subsurface glow, Jacobian-based whitecaps and rain ripples.
 * Colours / wave energy come from the live login scene and blend smoothly when it changes.
 * Rendered behind the login card (`z-[5]`) so the card stays crisp white.
 */
export function LiveOcean({ look }: { look: OceanLook }) {
  const reduce = useReducedMotion()
  const mountRef = useRef<HTMLDivElement>(null)
  const lookRef = useRef(look)
  lookRef.current = look

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 160)
    camera.position.set(0, 2.2, 10.0)
    camera.lookAt(0, -1.6, -2.0)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    const l0 = lookRef.current
    const v3 = (c: readonly number[]) => new THREE.Vector3(c[0], c[1], c[2])
    const uniforms = {
      uTime: { value: 0 },
      uCameraPos: { value: camera.position.clone() },
      uDeep: { value: v3(l0.deep) },
      uShallow: { value: v3(l0.shallow) },
      uScatter: { value: v3(l0.scatter) },
      uSkyHorizon: { value: v3(l0.skyHorizon) },
      uSkyZenith: { value: v3(l0.skyZenith) },
      uHaze: { value: v3(l0.haze) },
      uSunColor: { value: v3(l0.sunColor) },
      uSunDir: { value: v3(l0.sunDir) },
      uSunStrength: { value: l0.sunStrength },
      uAmp: { value: l0.amp },
      uChop: { value: l0.chop },
      uFoam: { value: l0.foam },
      uRain: { value: l0.rain },
    }
    let speed = l0.speed

    const geo = new THREE.PlaneGeometry(180, 50, 320, 150)
    geo.rotateX(-Math.PI / 2)

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms,
      transparent: true,
      depthWrite: true,
    })

    const ocean = new THREE.Mesh(geo, mat)
    ocean.position.set(0, 0, -17)
    scene.add(ocean)

    const onResize = () => {
      if (!container) return
      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    const tmp = new THREE.Vector3()
    const ease = (k: number) => {
      const l = lookRef.current
      const vecs: [THREE.Vector3, readonly number[]][] = [
        [uniforms.uDeep.value, l.deep],
        [uniforms.uShallow.value, l.shallow],
        [uniforms.uScatter.value, l.scatter],
        [uniforms.uSkyHorizon.value, l.skyHorizon],
        [uniforms.uSkyZenith.value, l.skyZenith],
        [uniforms.uHaze.value, l.haze],
        [uniforms.uSunColor.value, l.sunColor],
        [uniforms.uSunDir.value, l.sunDir],
      ]
      for (const [u, c] of vecs) u.lerp(tmp.set(c[0], c[1], c[2]), k)
      uniforms.uSunStrength.value += (l.sunStrength - uniforms.uSunStrength.value) * k
      uniforms.uAmp.value += (l.amp - uniforms.uAmp.value) * k
      uniforms.uChop.value += (l.chop - uniforms.uChop.value) * k
      uniforms.uFoam.value += (l.foam - uniforms.uFoam.value) * k
      uniforms.uRain.value += (l.rain - uniforms.uRain.value) * k
      speed += (l.speed - speed) * k
    }

    let raf = 0
    let last = performance.now()
    let simTime = 0
    const render = (now: number) => {
      const dt = Math.min(0.05, (now - last) * 0.001)
      last = now
      // Integrate time so changing wave speed never makes the sea jump
      simTime += dt * speed
      uniforms.uTime.value = reduce ? 2.4 : simTime
      ease(reduce ? 1 : Math.min(1, dt * 1.2))
      renderer.render(scene, camera)
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      geo.dispose()
      mat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [reduce])

  return (
    <div
      ref={mountRef}
      aria-hidden
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[5] h-[34dvh] w-full overflow-hidden select-none"
    />
  )
}

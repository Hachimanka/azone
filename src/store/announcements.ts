import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type AnnouncementReadState = {
  readIds: string[]
  savedIds: string[]
  notedIds: string[]
  markRead: (id: string) => void
  markAllRead: (ids: string[]) => void
  toggleSaved: (id: string) => void
  toggleNoted: (id: string) => void
}

/** Tracks which announcements the employee has opened, saved, or acknowledged on this device. */
export const useAnnouncementReads = create<AnnouncementReadState>()(
  persist(
    (set) => ({
      readIds: [],
      savedIds: [],
      notedIds: [],
      markRead: (id) =>
        set((s) => (s.readIds.includes(id) ? s : { readIds: [...s.readIds.slice(-199), id] })),
      markAllRead: (ids) =>
        set((s) => {
          const next = new Set(s.readIds)
          for (const id of ids) next.add(id)
          return { readIds: [...next].slice(-200) }
        }),
      toggleSaved: (id) =>
        set((s) => {
          const list = s.savedIds ?? []
          return { savedIds: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] }
        }),
      toggleNoted: (id) =>
        set((s) => {
          const list = s.notedIds ?? []
          return { notedIds: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] }
        }),
    }),
    { name: 'azone-read-announcements' },
  ),
)

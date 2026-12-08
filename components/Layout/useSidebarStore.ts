import { create } from 'zustand'

// The phone's navigation drawer
interface SidebarStoreState {
  opened: boolean
  open: () => void
  close: () => void
}

const useSidebarStore = create<SidebarStoreState>((set) => ({
  opened: false,
  open: () => set({ opened: true }),
  close: () => set({ opened: false }),
}))

export default useSidebarStore

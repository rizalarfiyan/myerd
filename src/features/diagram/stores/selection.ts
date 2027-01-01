import { defineStore } from 'pinia'
export const useSelectionStore = defineStore('selection', {
  state: () => ({ ids: [] as string[], relationship: '', column: '', pan: false }),
  getters: { selected: (state) => state.ids.at(-1) ?? '' },
  actions: {
    choose(ids: string[] = [], column = '', relationship = '') {
      this.ids = [...new Set(ids)]
      this.column = column
      this.relationship = relationship
    },
    toggle(id: string) {
      if (this.ids.includes(id)) this.choose(this.ids.filter((x) => x !== id))
      else this.choose([...this.ids, id])
    },
  },
})

import { defineStore } from 'pinia'

export const useSelectionStore = defineStore('selection', {
  state: () => ({
    selected: '',
    pan: false,
    column: '',
  }),
})

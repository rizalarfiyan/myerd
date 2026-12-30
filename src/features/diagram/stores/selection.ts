import { defineStore } from 'pinia'
import type { Point } from '@/domain/diagram/types'
export const useSelectionStore = defineStore('selection', {
  state: () => ({
    selected: '',
    pan: false,
    preview: undefined as { id: string; point: Point } | undefined,
  }),
})

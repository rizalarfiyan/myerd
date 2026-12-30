import { defineStore } from 'pinia'
import { origin, type Size } from '@/domain/diagram/types'
export const useViewportStore = defineStore('viewport', {
  state: () => ({
    view: origin(),
    grid: true,
    mini: true,
    labels: true,
    size: { width: 0, height: 0 } as Size,
    needFit: false,
  }),
  actions: {
    toggle(key: 'grid' | 'mini' | 'labels') {
      this[key] = !this[key]
    },
  },
})

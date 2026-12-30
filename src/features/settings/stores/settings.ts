import { defineStore } from 'pinia'
export const useSettingsStore = defineStore('settings', {
  state: () => ({ dark: true, delay: 350, limit: 5 }),
})

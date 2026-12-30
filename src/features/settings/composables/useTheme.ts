import { watch } from 'vue'
import { useNotice } from '@/composables/useNotice'
import { useSettingsStore } from '../stores/settings'
export function useTheme() {
  const prefs = useSettingsStore()
  const notify = useNotice()
  const key = 'myerd-ui'
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}')
    if (typeof saved.dark === 'boolean') prefs.dark = saved.dark
    if (Number.isInteger(saved.delay)) prefs.delay = saved.delay
    if (Number.isInteger(saved.limit)) prefs.limit = saved.limit
  } catch {
    notify('Preferences unavailable. Using defaults.')
  }
  watch(
    () => prefs.dark,
    (dark) => document.documentElement.classList.toggle('dark', dark),
    { immediate: true },
  )
  prefs.$subscribe(() => {
    try {
      localStorage.setItem(key, JSON.stringify(prefs.$state))
    } catch {
      notify('Unable to save preferences')
    }
  })
}

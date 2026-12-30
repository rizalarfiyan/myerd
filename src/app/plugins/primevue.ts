import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'
import Tooltip from 'primevue/tooltip'
import type { App } from 'vue'

const preset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{teal.50}',
      100: '{teal.100}',
      200: '{teal.200}',
      300: '#53e1ca',
      400: '#35d6bb',
      500: '{teal.500}',
      600: '{teal.600}',
      700: '{teal.700}',
      800: '{teal.800}',
      900: '{teal.900}',
      950: '{teal.950}',
    },
    colorScheme: {
      dark: {
        surface: {
          950: '#0e1119',
          900: '#161a24',
          800: '#222937',
          700: '#343e50',
          600: '#4b576b',
          400: '#a4afc1',
        },
        primary: { color: '{primary.300}', contrastColor: '#062824' },
      },
      light: { primary: { color: '{primary.700}' } },
    },
  },
})
export function installPrimeVue(app: App) {
  app.use(PrimeVue, {
    theme: {
      preset,
      options: {
        darkModeSelector: '.dark',
        cssLayer: { name: 'primevue', order: 'theme, base, primevue, components, utilities' },
      },
    },
  })
  app.use(ToastService).use(ConfirmationService).directive('tooltip', Tooltip)
}

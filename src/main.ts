import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { installPrimeVue } from './app/plugins/primevue'
import App from './app/App.vue'
import './assets/styles/main.css'

createApp(App).use(createPinia()).use(installPrimeVue).mount('#app')

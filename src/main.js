import { createApp } from 'vue'
import { createPinia } from 'pinia'

import '@/styles/variables.css'
import '@/styles/base.css'

import App from './App.vue'
import router from './router'
import { useAuthStore } from '@/stores/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
await useAuthStore().initialize()
app.use(router)

app.mount('#app')

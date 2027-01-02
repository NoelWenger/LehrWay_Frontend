import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

import { reportAppError } from './services/app-errors'
import { initializeTheme } from './services/theme'

initializeTheme()

const app = createApp(App)

app.config.errorHandler = error => {
  reportAppError(error, 'vue')
}

router.onError(error => {
  reportAppError(error, 'navigation')
})

window.addEventListener('error', event => {
  if (event.error) {
    reportAppError(event.error, 'browser')
  }
})

window.addEventListener('unhandledrejection', event => {
  reportAppError(event.reason, 'promise')
  event.preventDefault()
})

app.use(createPinia())
app.use(router)

app.mount('#app')

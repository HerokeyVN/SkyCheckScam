import { createApp } from 'vue'
import App from './app/App.vue'
import { router } from './app/router'
import { i18n } from './app/i18n'
import './styles/tokens.css'
// Theme resolution (also inlined in index.html to run before first paint):
// saved preference wins; otherwise Dark Mode is the default. The OS theme is never consulted.
const savedTheme = localStorage.getItem('scs-theme')
document.documentElement.dataset.theme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark'
createApp(App).use(router).use(i18n).mount('#app')

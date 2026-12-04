import { createI18n } from 'vue-i18n'
import vi from '../locales/vi'
import en from '../locales/en'
const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('scs-lang') : null
export const i18n = createI18n({ legacy: false, locale: saved === 'en' ? 'en' : 'vi', fallbackLocale: 'en', messages: { vi, en } })

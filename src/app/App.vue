<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { LazyMotion, MotionConfig, domAnimation } from 'motion-v'
import Icon from '../components/Icon.vue'
const { t, locale } = useI18n()
const year = new Date().getFullYear()
const route = useRoute()
function isNavActive(to: string) { return to === '/' ? route.path === '/' : route.path.startsWith(to) }
function navWeight(to: string) { return isNavActive(to) ? 'fill' : 'regular' }
const menuBtn = ref<HTMLElement | null>(null)
const sidebarEl = ref<HTMLElement | null>(null)
const drawer = ref(false)
watch(drawer, async (open) => {
  if (open) { await nextTick(); sidebarEl.value?.querySelector<HTMLElement>('.navlink')?.focus() }
  else { menuBtn.value?.focus() }
})
function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && drawer.value) drawer.value = false }
onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))

const theme = ref(document.documentElement.dataset.theme || 'dark')
function setLang(l: string) { locale.value = l; localStorage.setItem('scs-lang', l); document.documentElement.lang = l }
function setTheme(v: string) { theme.value = v; document.documentElement.dataset.theme = v; localStorage.setItem('scs-theme', v) }
const links = [
  { name: 'home', key: 'nav.home', to: '/', icon: 'home' },
  { name: 'check', key: 'nav.check', to: '/check', icon: 'shield' },
  { name: 'database', key: 'nav.database', to: '/database', icon: 'database' },
  { name: 'trusted', key: 'nav.trusted', to: '/trusted', icon: 'shield' },
  { name: 'report', key: 'nav.report', to: '/report', icon: 'report' },
  { name: 'guide', key: 'nav.guide', to: '/guide', icon: 'guide' },
  { name: 'appeal', key: 'nav.appeal', to: '/appeal', icon: 'appeal' }
]
const bottomLinks = [
  { key: 'navShort.home', to: '/', icon: 'home' },
  { key: 'navShort.check', to: '/check', icon: 'shield' },
  { key: 'navShort.database', to: '/database', icon: 'database' },
  { key: 'navShort.report', to: '/report', icon: 'report' }
]
</script>
<template>
  <MotionConfig reduced-motion="user">
  <LazyMotion :features="domAnimation">
  <div class="shell">
    <header class="topbar glass">
      <RouterLink to="/" class="top-brand">
        <img src="/assets/logo/logo_circle.png" alt="" width="34" height="34" />
        <strong>{{ t('app.name') }}</strong>
      </RouterLink>
      <button ref="menuBtn" class="icon-btn" @click="drawer = !drawer" :aria-expanded="drawer" :aria-label="t('app.name')">
        <Icon :name="drawer ? 'x' : 'menu'" :size="22" />
      </button>
    </header>
    <div v-if="drawer" class="scrim" @click="drawer = false"></div>
    <aside ref="sidebarEl" class="sidebar glass" :class="{ open: drawer }">
      <div class="brand">
        <img src="/assets/logo/logo_circle.png" alt="SkyCheckScam logo" width="40" height="40" />
        <div class="brand-text"><strong>{{ t('app.name') }}</strong><span class="muted tagline">{{ t('app.tagline') }}</span></div>
        <button class="icon-btn drawer-close" @click="drawer = false" :aria-label="t('common.close')"><Icon name="x" :size="20" /></button>
      </div>
      <nav>
        <RouterLink v-for="l in links" :key="l.name" :to="l.to" class="navlink" @click="drawer = false">
          <Icon :name="l.icon" :size="20" :weight="navWeight(l.to)" /><span>{{ t(l.key) }}</span>
        </RouterLink>
      </nav>
      <div class="side-foot">
        <div class="set-group">
          <span class="set-label"><Icon name="globe" :size="14" /> {{ t('common.language') }}</span>
          <div class="segmented" role="group" :aria-label="t('common.language')">
            <button type="button" :class="{ on: locale === 'vi' }" :aria-pressed="locale === 'vi'" @click="setLang('vi')">VI</button>
            <button type="button" :class="{ on: locale === 'en' }" :aria-pressed="locale === 'en'" @click="setLang('en')">EN</button>
          </div>
        </div>
        <div class="set-group">
          <span class="set-label"><Icon :name="theme === 'dark' ? 'moon' : 'sun'" :size="14" /> {{ t('common.theme') }}</span>
          <div class="segmented" role="group" :aria-label="t('common.theme')">
            <button type="button" :class="{ on: theme === 'light' }" :aria-pressed="theme === 'light'" @click="setTheme('light')"><Icon name="sun" :size="15" /> {{ t('common.light') }}</button>
            <button type="button" :class="{ on: theme === 'dark' }" :aria-pressed="theme === 'dark'" @click="setTheme('dark')"><Icon name="moon" :size="15" /> {{ t('common.dark') }}</button>
          </div>
        </div>
      </div>
    </aside>
    <div class="main">
      <main class="content">
        <RouterView v-slot="{ Component }">
          <Transition name="page" mode="out-in">
            <component :is="Component" />
          </Transition>
        </RouterView>
      </main>
      <footer class="footer">
        <p class="foot-line"><strong>SkyCheckScam</strong> <span class="muted">© {{ year }}</span></p>
        <p class="foot-links">
          <a href="https://discord.com/users/553774862057865226" target="_blank" rel="noopener noreferrer">Contact</a>
          <span class="dot" aria-hidden="true">·</span>
          <RouterLink to="/appeal">{{ t('nav.appeal') }}</RouterLink>
          <span class="dot" aria-hidden="true">·</span>
          <RouterLink to="/about">{{ t('about.title') }}</RouterLink>
        </p>
        <p class="muted foot-note">{{ t('common.footerNote') }} {{ t('common.notAffiliated') }}</p>
      </footer>
    </div>
    <nav class="bottom-nav glass" aria-label="Mobile">
      <RouterLink v-for="l in bottomLinks" :key="l.to" :to="l.to" class="bnav">
        <span class="bnav-icn">
          <span class="bnav-icn-inner"><Icon :name="l.icon" :size="20" :weight="navWeight(l.to)" /></span>
        </span>
        <span class="bnav-label">{{ t(l.key) }}</span>
      </RouterLink>
    </nav>
  </div>
  </LazyMotion>
  </MotionConfig>
</template>
<style scoped>
.shell{display:flex;gap:var(--sp-5);max-width:1460px;margin:0 auto;padding:var(--sp-5);min-height:100dvh}
.sidebar{width:var(--sidebar-w);flex:0 0 var(--sidebar-w);padding:var(--sp-4);position:sticky;top:var(--sp-5);
  height:calc(100vh - var(--sp-6) - var(--sp-2));display:flex;flex-direction:column;gap:var(--sp-5);border-radius:var(--r-lg)}
.brand{display:flex;gap:var(--sp-3);align-items:center}
.brand img{border-radius:50%;flex:0 0 auto}
.brand-text{display:flex;flex-direction:column;line-height:1.25;min-width:0}
.brand-text strong{font-size:1.02rem;letter-spacing:-.01em}
.tagline{font-size:var(--fs-caption);line-height:var(--lh-caption)}
.drawer-close.icon-btn{display:none;margin-left:auto}
.sidebar nav{display:flex;flex-direction:column;gap:2px}
.navlink{padding:.55rem .7rem;border-radius:var(--r-sm);color:var(--text);text-decoration:none;min-height:44px;
  display:flex;align-items:center;gap:var(--sp-3);font-size:.95rem}
.navlink .icon{color:var(--muted)}
.navlink:hover{background:var(--hover)}
.navlink.router-link-exact-active,.navlink.router-link-active{background:var(--selected);font-weight:600}
.navlink.router-link-exact-active .icon,.navlink.router-link-active .icon{color:var(--accent-strong)}
.side-foot{margin-top:auto;display:grid;gap:var(--sp-4)}
.set-group{display:grid;gap:var(--sp-2)}
.set-label{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs-caption);color:var(--muted);font-weight:600;
  text-transform:uppercase;letter-spacing:.05em}
.segmented{display:flex;background:var(--hover);border-radius:var(--r-pill);padding:3px;gap:3px}
.segmented button{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:36px;
  border:0;background:transparent;color:var(--muted);border-radius:var(--r-pill);cursor:pointer;font:inherit;font-size:var(--fs-small);padding:.3rem .5rem}
.segmented button.on{background:var(--card-bg);color:var(--text);font-weight:600;box-shadow:0 1px 5px rgba(10,18,38,.14)}
.main{flex:1;min-width:0;display:flex;flex-direction:column;gap:var(--sp-5)}
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.content{max-width:var(--content-max);width:100%;margin:0 auto;flex:1 0 auto}
.footer{max-width:var(--content-max);width:100%;margin:auto auto 0;padding:var(--sp-3) var(--sp-1) 0;border-top:1px solid var(--glass-border);
  font-size:.82rem;text-align:center}
.footer p{margin:0 0 .3rem}
.foot-links{display:flex;justify-content:center;align-items:center;gap:.55rem;flex-wrap:wrap}
.foot-links a{color:var(--accent-strong);text-decoration:none;font-weight:600}
.foot-links a:hover{text-decoration:underline}
.foot-links .dot{color:var(--muted)}
.foot-note{font-size:.75rem}
@media (min-width:900px){ .footer{text-align:left} .foot-links{justify-content:flex-start} }
.foot-links{display:flex;gap:var(--sp-4);flex-wrap:wrap}
.foot-links a{text-decoration:none}
.foot-links a:hover{text-decoration:underline}
.small{font-size:var(--fs-small)}
.icon-btn{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:var(--r-sm);
  border:1px solid transparent;background:transparent;color:var(--text);cursor:pointer;flex:0 0 auto}
.icon-btn:hover{background:var(--hover)}
.topbar{display:none}.scrim{display:none}.bottom-nav{display:none}
@media (max-width:860px){
  .shell{padding:calc(var(--header-h) + var(--sp-4)) var(--sp-3) calc(var(--bottomnav-h) + var(--safe-b) + var(--sp-5))}
  .topbar{display:flex;align-items:center;justify-content:space-between;gap:var(--sp-3);
    position:fixed;z-index:40;top:var(--sp-2);left:var(--sp-2);right:var(--sp-2);height:56px;padding:0 var(--sp-2) 0 var(--sp-3);border-radius:var(--r-md)}
  .top-brand{display:flex;align-items:center;gap:var(--sp-2);color:var(--text);text-decoration:none;font-size:1rem}
  .top-brand img{border-radius:50%}
  .scrim{display:block;position:fixed;inset:0;z-index:49;background:rgba(4,7,14,.45);animation:fade-in var(--dur-fast) ease}
  .sidebar{position:fixed;z-index:50;left:0;top:0;bottom:0;height:auto;width:min(300px,84vw);border-radius:0 var(--r-lg) var(--r-lg) 0;
    transform:translateX(-108%);transition:transform var(--dur-slow) var(--ease-out);padding-top:var(--sp-4)}
  .sidebar.open{transform:none}
  .drawer-close.icon-btn{display:inline-flex}
  .bottom-nav{display:flex;flex-direction:row;align-items:stretch;position:fixed;z-index:40;
    bottom:var(--sp-2);left:var(--sp-2);right:var(--sp-2);border-radius:var(--r-lg);
    padding:var(--sp-1) var(--sp-2) calc(var(--sp-1) + var(--safe-b))}
  .bnav{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;
    color:var(--muted);text-decoration:none;padding:5px 2px 3px;border-radius:var(--r-sm);min-height:52px}
  .bnav-icn{display:inline-flex;padding:2px 12px;border-radius:var(--r-pill);transition:transform var(--dur-instant) var(--ease-out)}
  .bnav-icn-inner{display:inline-flex}
  .bnav:active .bnav-icn{transform:scale(.92)}
  .bnav.router-link-active,.bnav.router-link-exact-active{background:var(--accent-soft)}
  .bnav-label{font-size:var(--fs-caption);line-height:1.15;white-space:nowrap}
  .bnav.router-link-active,.bnav.router-link-exact-active{color:var(--accent-strong);font-weight:600}
}
</style>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { loadDataset, type Dataset } from '../infrastructure/repository'
import { queryDatabase, type DbSort } from '../domain/search'
import ProfileCard from '../components/ProfileCard.vue'
import ProfileRow from '../components/ProfileRow.vue'
import Pagination from '../components/Pagination.vue'
import Icon from '../components/Icon.vue'
import Reveal from '../components/Reveal.vue'
import { AnimatePresence, m as motion } from 'motion-v'
import { springSoft } from '../animations/tokens'
const { t } = useI18n(); const route = useRoute(); const router = useRouter()
const data = ref<Dataset | null>(null); const error = ref(false)
const category = ref(String(route.query.cat || 'all')); const status = ref(String(route.query.status || 'all'))
const query = ref(String(route.query.q || ''))
const SORTS: DbSort[] = ['newest', 'oldest', 'id_desc', 'id_asc', 'name', 'reports']
// Default is newest first. Older links carry sort=id, which is no longer an
// option, so anything unrecognised falls back to the default instead of
// leaving the dropdown blank.
const sort = ref<DbSort>(SORTS.includes(route.query.sort as DbSort) ? route.query.sort as DbSort : 'newest')
const page = ref(Number(route.query.page || 1)); const pageSize = 24
const filtersOpen = ref(false)
const savedView = localStorage.getItem('scs-db-view')
const view = ref<'list' | 'cards'>(savedView === 'list' || savedView === 'cards' ? savedView : (window.innerWidth <= 860 ? 'cards' : 'list'))
function setView(v: 'list' | 'cards') { view.value = v; localStorage.setItem('scs-db-view', v) }
const chipRowEl = ref<HTMLElement | null>(null)
const tabPillStyle = ref<Record<string, string>>({ opacity: '0' })
const tabPillReady = ref(false)
// Sliding selected-category pill, measured from the active chip and moved with a
// CSS transition (same measured-pill approach as the bottom navigation).
async function measureTabPill() {
  await nextTick()
  const row = chipRowEl.value; if (!row) return
  const idx = tabs.indexOf(category.value)
  const chip = row.querySelectorAll('.tab-chip')[idx] as HTMLElement | undefined
  if (!chip) { tabPillStyle.value = { opacity: '0' }; return }
  tabPillStyle.value = {
    opacity: '1',
    width: chip.offsetWidth + 'px',
    height: chip.offsetHeight + 'px',
    transform: `translate(${chip.offsetLeft}px, ${chip.offsetTop}px)`
  }
  requestAnimationFrame(() => { tabPillReady.value = true })
}
watch(category, measureTabPill)
watch(data, measureTabPill)
onMounted(() => { window.addEventListener('resize', measureTabPill); if (document.fonts) document.fonts.ready.then(measureTabPill) })
onUnmounted(() => window.removeEventListener('resize', measureTabPill))
async function load() { error.value = false; try { data.value = await loadDataset() } catch { error.value = true } }
onMounted(load)
const result = computed(() => data.value ? queryDatabase(data.value.profiles, { category: category.value, status: status.value, query: query.value, sort: sort.value, page: page.value, pageSize }) : { items: [], total: 0, pages: 1 })
watch([category, status, query, sort], () => { page.value = 1 })
watch([category, status, query, sort, page], () => { router.replace({ query: { cat: category.value, status: status.value, q: query.value || undefined, sort: sort.value, page: page.value } }) })
const tabs = ['all', 'scam', 'unauthorized_linking', 'account_compromise']
function count(cat: string) { if (!data.value) return 0; return cat === 'all' ? data.value.profiles.length : data.value.profiles.filter(p => p.categories.includes(cat as never)).length }
const resultsTop = ref<HTMLElement | null>(null)
function goToPage(n: number) {
  page.value = n
  requestAnimationFrame(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    resultsTop.value?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  })
}
watch(() => route.query.page, v => { const n = Number(v || 1); if (Number.isFinite(n) && n !== page.value) page.value = n })
watch(() => result.value.pages, p => { if (page.value > p) page.value = Math.max(1, p) })
function reset() { category.value = 'all'; status.value = 'all'; query.value = ''; sort.value = 'newest'; page.value = 1 }
</script>
<template>
  <h1 class="page-title">{{ t('db.title') }}</h1>
  <div ref="chipRowEl" class="chip-row no-scrollbar" role="tablist" :aria-label="t('db.title')">
    <span class="tab-pill" :class="{ ready: tabPillReady }" :style="tabPillStyle" aria-hidden="true"></span>
    <button v-for="tab in tabs" :key="tab" class="tab-chip" :class="{ on: category === tab }" role="tab" :aria-selected="category === tab" @click="category = tab">
      <span class="tab-label">{{ tab === 'all' ? t('db.all') : t('category.' + tab) }}</span>
      <span class="tab-count">{{ count(tab) }}</span>
    </button>
  </div>
  <div class="search-row">
    <div class="search-box glass">
      <Icon name="search" :size="20" class="search-icn" />
      <input class="search-input" v-model="query" :placeholder="t('db.searchPlaceholder')" :aria-label="t('db.searchPlaceholder')" />
    </div>
    <button class="btn filter-btn" type="button" @click="filtersOpen = !filtersOpen" :aria-expanded="filtersOpen">
      <Icon name="filter" :size="20" /> {{ t('db.filters') }}
    </button>
    <div class="view-toggle" role="group" :aria-label="t('db.viewList')">
      <button type="button" :class="{ on: view === 'list' }" :aria-pressed="view === 'list'" :aria-label="t('db.viewList')" @click="setView('list')"><Icon name="rows" :size="17" /></button>
      <button type="button" :class="{ on: view === 'cards' }" :aria-pressed="view === 'cards'" :aria-label="t('db.viewCards')" @click="setView('cards')"><Icon name="grid" :size="17" /></button>
    </div>
  </div>
  <AnimatePresence>
  <motion.div v-if="filtersOpen" key="scrim" class="sheet-scrim" @click="filtersOpen = false"
    :initial="{ opacity: 0 }" :animate="{ opacity: 1 }" :exit="{ opacity: 0 }" :transition="{ duration: 0.16 }" />
  <motion.form v-if="filtersOpen" key="panel" class="surface filter-panel" @submit.prevent
    :initial="{ opacity: 0, y: 16 }" :animate="{ opacity: 1, y: 0 }" :exit="{ opacity: 0, y: 10 }" :transition="springSoft">
    <div class="panel-head">
      <strong>{{ t('db.filters') }}</strong>
      <button class="icon-btn" type="button" @click="filtersOpen = false" :aria-label="t('common.close')"><Icon name="x" :size="19" /></button>
    </div>
    <label>{{ t('db.status') }} <select class="input" v-model="status"><option value="all">{{ t('db.all') }}</option><option value="legacy_published">{{ t('status.legacy_published') }}</option><option value="evidence_reviewed">{{ t('status.evidence_reviewed') }}</option><option value="under_review">{{ t('status.under_review') }}</option><option value="disputed">{{ t('status.disputed') }}</option></select></label>
    <label>{{ t('db.sort') }} <select class="input" v-model="sort"><option value="newest">{{ t('db.sortNewest') }}</option><option value="oldest">{{ t('db.sortOldest') }}</option><option value="id_desc">{{ t('db.sortIdDesc') }}</option><option value="id_asc">{{ t('db.sortIdAsc') }}</option><option value="name">{{ t('db.sortName') }}</option><option value="reports">{{ t('db.sortReports') }}</option></select></label>
    <div class="panel-actions">
      <button class="btn" type="button" @click="reset">{{ t('db.reset') }}</button>
      <button class="btn primary" type="button" @click="filtersOpen = false">{{ t('common.close') }}</button>
    </div>
  </motion.form>
  </AnimatePresence>
  <p v-if="!data && !error" class="surface card state">{{ t('common.loading') }}</p>
  <p v-if="error" class="surface card state">{{ t('common.error') }} <button class="btn" @click="load">{{ t('common.retry') }}</button></p>
  <template v-if="data">
    <p ref="resultsTop" class="muted count on-bg">{{ result.total }} {{ t('db.results') }}</p>
    <div v-if="view === 'cards'" class="cards-grid"><Reveal v-for="(p, i) in result.items" :key="p.id" :index="i"><ProfileCard :profile="p" /></Reveal></div>
    <div v-else class="result-list"><Reveal v-for="(p, i) in result.items" :key="p.id" :index="i"><ProfileRow :profile="p" /></Reveal></div>
    <p v-if="!result.items.length" class="surface card state empty-state"><Icon name="database" :size="28" weight="duotone" /><span>{{ t('db.empty') }}</span></p>
    <Pagination :page="page" :pages="result.pages" @change="goToPage" />
  </template>
</template>
<style scoped>
.chip-row{display:flex;gap:var(--sp-2);flex-wrap:nowrap;overflow-x:auto;padding:2px 2px var(--sp-1);margin-bottom:var(--sp-3);position:relative}
.tab-pill{position:absolute;left:0;top:0;background:var(--accent);border-radius:var(--r-pill);pointer-events:none}
.tab-pill.ready{transition:transform var(--dur-slow) var(--ease-out), width var(--dur-slow) var(--ease-out), height var(--dur-slow) var(--ease-out), opacity var(--dur-fast) ease}
.tab-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;min-height:42px;padding:.5rem .95rem;border-radius:var(--r-pill);
  border:1px solid var(--glass-border);background:var(--glass-bg-strong);color:var(--text);cursor:pointer;font:inherit;font-size:.92rem;
  position:relative;isolation:isolate;transition:transform var(--dur-instant) var(--ease-out), background-color var(--dur-fast) ease, color var(--dur-fast) ease}
.tab-chip:hover{background:var(--hover)}
.tab-chip:active{transform:scale(.98)}
.tab-chip.on{background:transparent;border-color:transparent;color:#fff;font-weight:600}
.tab-label,.tab-count{position:relative}
.tab-count{font-size:var(--fs-caption);opacity:.72;font-variant-numeric:tabular-nums}
.search-row{display:flex;gap:var(--sp-2);align-items:stretch}
.search-box{flex:1;min-width:0;display:flex;align-items:center;gap:var(--sp-2);padding:4px var(--sp-3) 4px var(--sp-4);
  border-radius:var(--r-pill);background:var(--glass-bg-strong);
  transition:box-shadow var(--dur-normal) var(--ease-out), background-color var(--dur-normal) ease}
.search-box:focus-within{outline:2px solid var(--focus);outline-offset:2px;box-shadow:0 12px 30px rgba(10,18,38,.18);background:var(--input-bg)}
.search-icn{color:var(--muted);flex:0 0 auto}
.search-input{flex:1;min-width:0;border:0;background:transparent;color:var(--text);font:inherit;min-height:44px;padding:0}
.search-input::placeholder{color:var(--muted)}
.search-input:focus-visible{outline:none}
.filter-btn{flex:0 0 auto;border-radius:var(--r-pill);padding:.55rem var(--sp-4)}
.sheet-scrim{display:none}
.filter-panel{margin-top:var(--sp-3);padding:var(--sp-4);display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-3) var(--sp-4);align-items:end}
.filter-panel label{display:grid;gap:.35rem;font-size:var(--fs-small);font-weight:550}
.panel-head{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between}
.panel-actions{display:flex;gap:var(--sp-2);grid-column:1/-1;justify-content:flex-end}
.icon-btn{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:var(--r-sm);
  border:1px solid transparent;background:transparent;color:var(--text);cursor:pointer}
.icon-btn:hover{background:var(--hover)}
.count{margin:var(--sp-4) 0 var(--sp-3);font-size:var(--fs-small)}
.result-list{display:flex;flex-direction:column;gap:var(--sp-2)}
.view-toggle{display:flex;align-items:center;background:var(--glass-bg-strong);border:1px solid var(--glass-border);border-radius:var(--r-pill);padding:3px;gap:3px;flex:0 0 auto}
.view-toggle button{display:inline-flex;align-items:center;justify-content:center;width:40px;height:38px;border:0;background:transparent;color:var(--muted);border-radius:var(--r-pill);cursor:pointer}
.view-toggle button.on{background:var(--accent);color:#fff}
.state{margin-top:var(--sp-4)}
.empty-state{display:flex;flex-direction:column;align-items:center;gap:var(--sp-2);text-align:center;color:var(--muted);padding:var(--sp-5)}
.pager{display:flex;gap:var(--sp-3);align-items:center;justify-content:center;margin:var(--sp-5) 0 var(--sp-2)}
.pager-btn{min-height:40px;padding:.4rem 1rem}
.pager-info{font-size:var(--fs-small);color:var(--muted);font-variant-numeric:tabular-nums}
@media (max-width:860px){
  .sheet-scrim{display:block;position:fixed;inset:0;z-index:55;background:rgba(4,7,14,.45)}
  .filter-panel{position:fixed;z-index:60;left:var(--sp-2);right:var(--sp-2);bottom:var(--sp-2);margin:0;
    grid-template-columns:1fr;max-height:80vh;overflow:auto;border-radius:var(--r-lg);
    padding-bottom:calc(var(--sp-4) + var(--safe-b));box-shadow:var(--shadow-soft)}
  .panel-actions{justify-content:stretch}
  .panel-actions .btn{flex:1}
}
@media (max-width:380px){
  .filter-btn{padding:.55rem var(--sp-3)}
}
</style>

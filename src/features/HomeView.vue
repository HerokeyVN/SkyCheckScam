<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { loadDataset, type Dataset } from '../infrastructure/repository'
import { searchProfiles } from '../domain/search'
import { performFbLookup, performUidLookup, shouldUseFbFlow, type FbLookupResult } from '../domain/fbLookup'
import { profileUrlForUid } from '../domain/facebook'
import UidAssistancePanel from '../components/UidAssistancePanel.vue'
import type { SearchHit } from '../domain/types'
import ProfileCard from '../components/ProfileCard.vue'
import TrustedEntry from '../components/TrustedEntry.vue'
import { toTrustedEntry } from '../domain/trusted'
import Icon from '../components/Icon.vue'
import Reveal from '../components/Reveal.vue'
import { m as motion } from 'motion-v'
import { entrance } from '../animations/tokens'
const { t } = useI18n(); const router = useRouter()
const data = ref<Dataset | null>(null); const error = ref(false); const q = ref(''); const hits = ref<SearchHit[]>([]); const searched = ref(false)
const fbResult = ref<FbLookupResult | null>(null)
async function load() { error.value = false; try { data.value = await loadDataset() } catch { error.value = true } }
const narrow = ref(false)
const mq = window.matchMedia('(max-width: 600px)')
function syncNarrow() { narrow.value = mq.matches }
const placeholder = computed(() => t(narrow.value ? 'home.searchPlaceholderShort' : 'home.searchPlaceholder'))
onMounted(() => { load(); syncNarrow(); mq.addEventListener('change', syncNarrow) })
onUnmounted(() => mq.removeEventListener('change', syncNarrow))
function doSearch() {
  if (!data.value) return
  searched.value = true
  if (shouldUseFbFlow(q.value)) { fbResult.value = performFbLookup(data.value, q.value); hits.value = []; return }
  fbResult.value = null; hits.value = searchProfiles(data.value.profiles, q.value, 20)
}
function onPanelUid(uid: string) { if (data.value) fbResult.value = performUidLookup(data.value, uid) }
</script>
<template>
  <motion.div class="home-head" v-bind="entrance(0)">
    <h1 class="display on-bg">{{ t('home.heroTitle') }}</h1>
    <p class="page-intro intro intro-full">{{ t('home.heroSub') }}</p>
    <p class="page-intro intro intro-short">{{ t('home.heroSubShort') }}</p>
  </motion.div>
  <motion.form class="search-pill glass" @submit.prevent="doSearch" role="search" v-bind="entrance(1)">
    <input class="search-input" type="search" v-model="q" :placeholder="placeholder" :aria-label="t('home.searchPlaceholder')" />
    <button class="search-go" type="submit" :aria-label="t('home.search')">
      <span class="search-go-disc"><Icon name="search" :size="19" /></span>
    </button>
  </motion.form>
  <motion.nav class="shortcuts" :aria-label="t('home.browseDb')" v-bind="entrance(2)">
    <RouterLink class="shortcut glass" to="/database"><Icon name="database" :size="20" weight="duotone" /><span>{{ t('home.browseDbShort') }}</span></RouterLink>
    <RouterLink class="shortcut glass" to="/check"><Icon name="shield" :size="20" weight="duotone" /><span>{{ t('home.advancedCheck') }}</span></RouterLink>
  </motion.nav>
  <motion.nav class="quick" :aria-label="t('home.browseDb')" v-bind="entrance(2)">
    <RouterLink class="tile glass" to="/database"><Icon name="database" :size="24" weight="duotone" /><span>{{ t('home.browseDb') }}</span></RouterLink>
    <RouterLink class="tile glass" to="/check"><Icon name="link" :size="24" weight="duotone" /><span>{{ t('home.fbCheck') }}</span></RouterLink>
    <RouterLink class="tile glass" to="/check"><Icon name="search" :size="24" weight="duotone" /><span>{{ t('home.scan') }}</span></RouterLink>
    <RouterLink class="tile glass" to="/report"><Icon name="report" :size="24" weight="duotone" /><span>{{ t('home.submit') }}</span></RouterLink>
  </motion.nav>
  <p v-if="!data && !error" class="surface card state">{{ t('common.loading') }}</p>
  <p v-if="error" class="surface card state">{{ t('common.error') }} <button class="btn" @click="load">{{ t('common.retry') }}</button></p>
  <section v-if="searched" class="section">
    <template v-if="fbResult">
      <UidAssistancePanel v-if="fbResult.status === 'uid_required'" :hits="fbResult.usernameHits" @check-uid="onPanelUid" />
      <div v-else-if="fbResult.status === 'exact_match' || fbResult.status === 'no_exact_match'" class="pop-in">
        <h3 class="sub-title on-bg">{{ t('check2.exactTitle') }}</h3>
        <div class="cards-grid">
          <Reveal v-for="(h, i) in fbResult.exactHits" :key="h.profile.id" :index="i"><ProfileCard :profile="h.profile" preview /></Reveal>
        </div>
        <p v-if="fbResult.status === 'no_exact_match'" class="surface card state">{{ t('check2.noUidMatch') }}</p>
        <p class="muted small on-bg"><a :href="profileUrlForUid(fbResult.uid || '')" target="_blank" rel="noopener noreferrer">{{ t('check2.verifyProfile') }}</a></p>
        <div v-if="fbResult.trustedHits.length" class="trusted-hits">
          <h3 class="sub-title on-bg"><Icon name="shield" :size="18" /> {{ t('trusted2.uidHitTitle') }}</h3>
          <p class="muted small on-bg">{{ t('trusted2.uidHitNote') }}</p>
          <TrustedEntry v-for="e in fbResult.trustedHits" :key="e.id" :entry="e" />
        </div>
      </div>
      <p v-else class="surface card state">{{ t('check2.invalidFb') }}</p>
    </template>
    <template v-else>
      <div class="cards-grid">
        <Reveal v-for="(h, i) in hits" :key="h.profile.id" :index="i"><ProfileCard :profile="h.profile" preview /></Reveal>
      </div>
      <p v-if="!hits.length" class="surface card state">{{ t('check.noMatch') }}</p>
    </template>
  </section>
  <section v-if="data && !searched" class="section">
    <div class="section-head">
      <h2 class="on-bg">{{ t('home.recent') }}</h2>
      <RouterLink class="view-all" to="/database">{{ t('home.viewAll') }} <Icon name="chevron" :size="15" /></RouterLink>
    </div>
    <div class="cards-grid">
      <Reveal v-for="(p, i) in data.profiles.slice(-6).reverse()" :key="p.id" :index="i"><ProfileCard :profile="p" preview /></Reveal>
    </div>
    <p class="stats-strip on-bg">
      <span><strong>{{ data.stats.totalProfiles }}</strong> {{ t('home.published') }}</span>
      <span class="dot" aria-hidden="true"></span>
      <span><strong>{{ data.stats.totalLegit }}</strong> {{ t('home.trustedCount') }}</span>
    </p>
    <p class="note muted">{{ t('home.disclaimer') }}</p>
  </section>
  <section v-if="data" class="section surface card trusted">
    <h2>{{ t('nav.trusted') }}</h2>
    <div class="tlist-home">
      <TrustedEntry v-for="l in data.legit.slice(0, 8)" :key="l.id" :entry="toTrustedEntry(l)" compact />
    </div>
    <p style="margin-top:.7rem"><RouterLink class="btn" to="/trusted">{{ t('home.viewAll') }}</RouterLink></p>
    <p class="muted small">{{ t('trusted2.noGuarantee') }}</p>
  </section>
</template>
<style scoped>
.home-head{margin:var(--sp-2) 0 var(--sp-5)}
.display{font-size:var(--fs-display);line-height:var(--lh-display);letter-spacing:-.02em;margin:0 0 var(--sp-3);font-weight:700}
.intro{font-size:1.02rem;margin:0}
.search-pill{display:flex;align-items:center;gap:var(--sp-2);height:58px;padding:5px 6px 5px var(--sp-4);
  border-radius:999px;background:var(--glass-bg-strong);max-width:760px;box-shadow:0 6px 20px rgba(0,0,0,.10);
  transition:background-color var(--dur-normal) ease, border-color var(--dur-normal) ease}
html[data-theme="dark"] .search-pill{background:rgba(22,29,47,.76);border-color:rgba(210,222,255,.10)}
.search-pill:focus-within{border-color:rgba(190,201,245,.28);background:var(--input-bg)}
html[data-theme="dark"] .search-pill:focus-within{background:rgba(25,33,53,.86)}
.search-input{flex:1;min-width:0;width:0;border:0;background:transparent;color:var(--text);font:inherit;font-size:.95rem;min-height:44px;padding:0}
.search-input::placeholder{color:var(--muted);opacity:1}
.search-input:focus-visible{outline:none}
.search-input::-webkit-search-cancel-button{display:none}
/* Borderless lavender glass submit: the button keeps a 44px touch area while
   the visible disc is 40px (38px on small screens). Only the disc is painted. */
.search-go{flex:0 0 auto;width:44px;height:44px;padding:0;border:none;border-radius:50%;background:transparent;
  box-shadow:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.search-go-disc{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;
  background:rgba(177,188,232,.27);color:#F2F3FF;
  transition:background-color var(--dur-fast) ease, transform var(--dur-fast) var(--ease-out)}
@media (hover:hover) and (pointer:fine){ .search-go:hover .search-go-disc{background:rgba(177,188,232,.38)} }
.search-go:active .search-go-disc{transform:scale(.97)}
.search-go:focus-visible{outline:2px solid var(--focus);outline-offset:3px}
html[data-theme="dark"] .search-go:focus-visible{outline-color:#c7d2fe}
html[data-theme="light"] .search-go-disc{background:rgba(101,126,205,.20);color:#33477e}
html[data-theme="light"] .search-go:hover .search-go-disc{background:rgba(101,126,205,.30)}
@media (max-width:600px){
  .search-pill{height:55px}
  .search-input{font-size:.875rem}
  .search-go-disc{width:38px;height:38px}
}
.intro-short{display:none}
.shortcuts{display:none}
@media (max-width:899px){
  .intro-full{display:none}
  .intro-short{display:block}
  nav.quick{display:none}
  .shortcuts{display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-3);margin-top:var(--sp-3);max-width:760px}
  .home-head{margin-bottom:var(--sp-4)}
  .section{margin-top:var(--sp-5)}
}
.shortcut{display:flex;align-items:center;gap:var(--sp-2);min-height:52px;padding:var(--sp-2) var(--sp-3);
  border-radius:var(--r-md);color:var(--text);text-decoration:none;font-weight:600;font-size:.93rem;line-height:1.25}
.shortcut .icon{color:var(--accent-strong);flex:0 0 auto}
.quick{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--sp-3);margin-top:var(--sp-4);max-width:860px}
@media (min-width:900px){ .quick{grid-template-columns:repeat(4,1fr)} }
.tile{display:flex;align-items:center;gap:var(--sp-3);min-height:68px;padding:var(--sp-3) var(--sp-4);
  border-radius:var(--r-md);color:var(--text);text-decoration:none;font-weight:550;font-size:.95rem;line-height:1.3;
  transition:transform var(--dur-fast) var(--ease-out), box-shadow var(--dur-fast) ease, background-color var(--dur-fast) ease}
.tile .icon{color:var(--accent-strong);flex:0 0 auto}
@media (hover:hover) and (pointer:fine){ .tile:hover{box-shadow:0 14px 34px rgba(10,18,38,.2);transform:translateY(-2px)} }
.tile:active{transform:scale(.99)}
.shortcut{transition:transform var(--dur-instant) var(--ease-out), background-color var(--dur-fast) ease}
.shortcut:active{transform:scale(.99)}
.stats-strip{display:flex;align-items:center;flex-wrap:wrap;gap:.35rem .6rem;margin:var(--sp-4) 0 0;color:var(--muted);font-size:var(--fs-small)}
.stats-strip strong{color:var(--text);font-size:1.05rem}
.stats-strip .dot{width:4px;height:4px;border-radius:50%;background:var(--muted)}
.section{margin-top:var(--sp-6)}
.section-head{display:flex;align-items:baseline;justify-content:space-between;gap:var(--sp-3);margin-bottom:var(--sp-4)}
.section-head h2{margin:0;font-size:1.3rem}
.view-all{display:inline-flex;align-items:center;gap:3px;color:var(--accent-strong);text-decoration:none;font-weight:600;font-size:var(--fs-small);white-space:nowrap}
.view-all:hover{text-decoration:underline}
.state{margin-top:var(--sp-5)}
.note{font-size:var(--fs-caption);line-height:var(--lh-caption);margin-top:var(--sp-4);max-width:75ch}
.trusted{padding:var(--sp-5)}
.sub-title{display:flex;align-items:center;gap:.4rem;font-size:.98rem;margin:.2rem 0 .5rem}
.trusted-hits{margin-top:.9rem;display:grid;gap:.5rem}
.tlist-home{display:grid;gap:.55rem}
.plain{list-style:none;padding:0;margin:0 0 var(--sp-3);display:grid}
.plain li{padding:.55rem 0;border-bottom:1px solid var(--glass-border);display:flex;gap:var(--sp-2);align-items:baseline;flex-wrap:wrap}
.plain li:last-child{border-bottom:0}
.small{font-size:var(--fs-small)}
</style>

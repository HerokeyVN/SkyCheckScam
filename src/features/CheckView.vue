<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { loadDataset, type Dataset } from '../infrastructure/repository'
import { classifyFbInput, profileUrlForUid } from '../domain/facebook'
import { searchProfiles } from '../domain/search'
import type { SearchHit } from '../domain/types'
import { analyzeScreenshots } from './scanner/detection/detector'
import type { DetectionStatus } from './scanner/detection/types'
import ProfileCard from '../components/ProfileCard.vue'
import Reveal from '../components/Reveal.vue'
import Icon from '../components/Icon.vue'
import StatusResult from '../components/StatusResult.vue'
import ScreenshotScanner from './scanner/ScreenshotScanner.vue'

// One tool, three input methods. Panels stay mounted (v-show) so switching
// tabs never discards a typed link, a pasted chat or selected screenshots.
const { t } = useI18n()
const data = ref<Dataset | null>(null)
onMounted(async () => { try { data.value = await loadDataset() } catch { /* lookups simply unavailable */ } })

type Tool = 'facebook' | 'screenshot' | 'chat'
const initialTool = new URLSearchParams(window.location.search).get('tool')
const tool = ref<Tool>(initialTool === 'screenshot' || initialTool === 'chat' ? initialTool : 'facebook')
const tools: { id: Tool; icon: string; labelKey: string }[] = [
  { id: 'facebook', icon: 'facebook', labelKey: 'check2.tabFb' },
  { id: 'screenshot', icon: 'image', labelKey: 'check2.tabShot' },
  { id: 'chat', icon: 'chat', labelKey: 'check2.tabChat' }
]
function selectTool(id: Tool) { tool.value = id }
function onTabKeys(e: KeyboardEvent) {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
  const idx = tools.findIndex(x => x.id === tool.value)
  const next = (idx + (e.key === 'ArrowRight' ? 1 : -1) + tools.length) % tools.length
  tool.value = tools[next].id
  nextTick(() => document.querySelector<HTMLElement>('.tool-tab.active')?.focus())
}

// --- Facebook lookup: numeric UID is the primary identifier. A username
// search is a separate, explicitly unverified state (uid_required) and never
// borrows the exact-match result semantics. ---
type FbState = 'idle' | 'exact_match' | 'no_exact_match' | 'uid_required' | 'invalid_input'
const fbInput = ref(''); const fbState = ref<FbState>('idle')
const exactHits = ref<SearchHit[]>([]); const userHits = ref<SearchHit[]>([])
const searchedUid = ref(''); const uidInput = ref('')
function runUidLookup(uid: string) {
  searchedUid.value = uid
  exactHits.value = data.value ? searchProfiles(data.value.profiles, uid, 20) : []
  fbState.value = exactHits.value.length ? 'exact_match' : 'no_exact_match'
}
function doFb() {
  exactHits.value = []; userHits.value = []; searchedUid.value = ''
  const c = classifyFbInput(fbInput.value)
  if (c.type === 'uid') { runUidLookup(c.uid); return }
  if (c.type === 'username') {
    userHits.value = data.value ? searchProfiles(data.value.profiles, c.username, 20) : []
    fbState.value = 'uid_required'; return
  }
  fbState.value = 'invalid_input'
}
function doUid() {
  const c = classifyFbInput(uidInput.value)
  if (c.type === 'uid') { runUidLookup(c.uid); return }
  if (c.type === 'username') { fbState.value = 'uid_required'; return }
  fbState.value = 'invalid_input'
}

// --- Chat excerpt analysis (same engine as screenshots, three-state result) ---
const chatText = ref(''); const chatStatus = ref<DetectionStatus | null>(null)
function doChat() { chatStatus.value = analyzeScreenshots([{ text: chatText.value }]).public.status }
</script>
<template>
  <h1 class="page-title">{{ t('check.title') }}</h1>
  <p class="muted page-sub">{{ t('check2.sub') }}</p>

  <div class="tool-tabs glass" role="tablist" :aria-label="t('check.title')" @keydown="onTabKeys">
    <button v-for="tb in tools" :key="tb.id" type="button" role="tab" :id="'tab-' + tb.id"
      :aria-selected="tool === tb.id" :aria-controls="'panel-' + tb.id" :tabindex="tool === tb.id ? 0 : -1"
      class="tool-tab" :class="{ active: tool === tb.id }" @click="selectTool(tb.id)">
      <Icon :name="tb.icon" :size="18" :weight="tool === tb.id ? 'fill' : 'regular'" /> {{ t(tb.labelKey) }}
    </button>
  </div>

  <section class="glass card panel">
    <div v-show="tool === 'facebook'" role="tabpanel" id="panel-facebook" aria-labelledby="tab-facebook">
      <h2 class="panel-title"><Icon name="facebook" :size="20" /> {{ t('check.fbTitle') }}</h2>
      <form class="row" @submit.prevent="doFb">
        <input class="input" v-model="fbInput" :placeholder="t('check.fbPlaceholder')" />
        <button class="btn primary">{{ t('check.checkDb') }}</button>
      </form>
      <p v-if="fbState === 'invalid_input'" class="err pop-in" role="alert">{{ t('check2.invalidFb') }}</p>
      <div v-if="fbState === 'exact_match' || fbState === 'no_exact_match'" class="pop-in">
        <h3 class="sub-title">{{ t('check2.exactTitle') }}</h3>
        <div class="cards-grid"><Reveal v-for="(h, i) in exactHits" :key="h.profile.id" :index="i"><ProfileCard :profile="h.profile" /></Reveal></div>
        <p v-if="fbState === 'no_exact_match'" class="muted">{{ t('check2.noUidMatch') }}</p>
        <p class="muted small">
          <a :href="profileUrlForUid(searchedUid)" target="_blank" rel="noopener noreferrer">{{ t('check2.verifyProfile') }}</a>
        </p>
      </div>
      <div v-if="fbState === 'uid_required'" class="guide-panel pop-in">
        <h3 class="sub-title"><Icon name="shield" :size="18" /> {{ t('check2.guideTitle') }}</h3>
        <p class="muted">{{ t('check2.guideDesc') }}</p>
        <ol class="steps">
          <li>{{ t('check2.step1') }}</li>
          <li>{{ t('check2.step2') }}</li>
          <li>{{ t('check2.step3') }}</li>
        </ol>
        <p><a class="btn" href="https://id.traodoisub.com/" target="_blank" rel="noopener noreferrer"><Icon name="external" :size="16" /> {{ t('check2.openTool') }}</a></p>
        <p class="muted small">{{ t('check2.thirdParty') }}</p>
        <form class="row" @submit.prevent="doUid">
          <input class="input" v-model="uidInput" inputmode="numeric" :placeholder="t('check2.uidPlaceholder')" :aria-label="t('check2.uidSearch')" />
          <button class="btn primary">{{ t('check2.uidSearch') }}</button>
        </form>
        <div v-if="userHits.length">
          <h3 class="sub-title">{{ t('check2.refsTitle') }}</h3>
          <p class="muted small">{{ t('check2.refsNote') }}</p>
          <div class="cards-grid"><Reveal v-for="(h, i) in userHits" :key="h.profile.id" :index="i"><ProfileCard :profile="h.profile" /></Reveal></div>
        </div>
      </div>
    </div>

    <div v-show="tool === 'screenshot'" role="tabpanel" id="panel-screenshot" aria-labelledby="tab-screenshot">
      <h2 class="panel-title"><Icon name="image" :size="20" /> {{ t('scan.title') }}</h2>
      <ScreenshotScanner />
    </div>

    <div v-show="tool === 'chat'" role="tabpanel" id="panel-chat" aria-labelledby="tab-chat">
      <h2 class="panel-title"><Icon name="chat" :size="20" /> {{ t('check.rulesTitle') }}</h2>
      <p class="muted intro">{{ t('check2.chatIntro') }}</p>
      <textarea class="input chat-box" v-model="chatText" :placeholder="t('check.rulesPlaceholder')" rows="7"></textarea>
      <div class="row">
        <button class="btn primary" type="button" :disabled="!chatText.trim()" @click="doChat">{{ t('check2.chatRun') }}</button>
      </div>
      <StatusResult v-if="chatStatus" :status="chatStatus" />
    </div>
  </section>

  <p class="muted small guide-line">
    <Icon name="shield" :size="15" /> <RouterLink to="/guide">{{ t('check2.guideLink') }}</RouterLink>
  </p>
</template>
<style scoped>
.page-sub{margin:-.4rem 0 1rem;max-width:56ch}
.tool-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:.25rem;padding:.3rem;border-radius:var(--r-pill);margin-bottom:1rem}
.tool-tab{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;white-space:nowrap;min-width:0;
  background:transparent;border:none;cursor:pointer;color:var(--muted);font:inherit;font-weight:600;font-size:.92rem;
  padding:.55rem .25rem;border-radius:var(--r-pill);transition:color var(--dur-fast) ease, background-color var(--dur-fast) ease}
.tool-tab.active{background:var(--accent-soft)}
.tool-tab.active{color:var(--accent-strong)}
.tool-tab:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.panel{padding:1.1rem 1.1rem 1.2rem}
.panel-title{display:flex;align-items:center;gap:.45rem;margin:.1rem 0 .6rem;font-size:1.05rem}
.row{display:flex;gap:.6rem;flex-wrap:wrap;margin:.5rem 0;align-items:center}
.row .input{flex:1;min-width:200px}
.small{font-size:.82rem}
.intro{margin:.1rem 0 .5rem}
.chat-box{width:100%;resize:vertical;min-height:9rem}
.sub-title{display:flex;align-items:center;gap:.4rem;font-size:.98rem;margin:.7rem 0 .35rem}
.guide-panel{border:1px solid var(--border);border-radius:var(--r-md);padding:.9rem 1rem;margin-top:.7rem;background:var(--surface-muted)}
.guide-panel .steps{margin:.4rem 0 .6rem;padding-left:1.25rem}
.guide-panel .steps li{margin:.15rem 0}
.guide-line{display:flex;align-items:center;gap:.4rem;margin:.2rem 0 0}
.guide-line a{color:var(--accent-strong)}
</style>

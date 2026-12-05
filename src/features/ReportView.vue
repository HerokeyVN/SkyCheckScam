<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { emptyDraft, validateStep, buildDescription, buildDetailsBlock, composeContactInfo, cleanEvidenceUrls, type ReportCategory } from '../domain/report'
import { classifyFbInput } from '../domain/facebook'
import { searchProfiles } from '../domain/search'
import { loadDataset, type Dataset } from '../infrastructure/repository'
import { buildPrefillUrl, submitReport, type SubmissionState } from '../infrastructure/reportSubmission'
import { runOcr, extractCandidates } from '../infrastructure/ocr'
import { providerById, showsController, sensitiveWarnings } from '../domain/linking'
import LinkingSection from '../components/LinkingSection.vue'
import UidAssistancePanel from '../components/UidAssistancePanel.vue'
import ProfileCard from '../components/ProfileCard.vue'
import Reveal from '../components/Reveal.vue'
import Icon from '../components/Icon.vue'

const { t } = useI18n()
const draft = reactive(emptyDraft())
const step = ref(1)
const errorCodes = ref<string[]>([])
const submitState = ref<SubmissionState>('idle')
const data = ref<Dataset | null>(null)
onMounted(async () => { try { data.value = await loadDataset() } catch { /* duplicate check is optional */ } })

const CATS: { key: ReportCategory; icon: string; label: string; desc: string }[] = [
  { key: 'scam', icon: 'bank', label: 'report2.catScam', desc: 'report2.catScamD' },
  { key: 'unauthorized_linking', icon: 'link', label: 'report2.catLinking', desc: 'report2.catLinkingD' },
  { key: 'account_takeover', icon: 'user', label: 'report2.catTakeover', desc: 'report2.catTakeoverD' },
  { key: 'other', icon: 'report', label: 'report2.catOther', desc: 'report2.catOtherD' },
]
const STEP_KEYS = ['report2.s1', 'report2.s2', 'report2.s3', 'report2.s4', 'report2.s5']
const fbClass = computed(() => classifyFbInput(draft.fbUrl))
function onFbUrl() {
  const c = fbClass.value
  if (c.type === 'uid' && !draft.fbUid) draft.fbUid = c.uid
}
const dupHits = computed(() => {
  if (!data.value) return []
  const needle = draft.fbUid.trim() || draft.fbUrl.trim() || draft.fbName.trim()
  if (!needle) return []
  return searchProfiles(data.value.profiles, needle, 12).filter(h => h.kind === 'exact-identifier' || h.kind === 'exact-name').slice(0, 3)
})
const ERR_KEY: Record<string, string> = { identity: 'report2.errIdentity', uidFormat: 'report2.errUid', description: 'report2.errDesc', subtype: 'report2.errSubtype', confirm: 'report2.errConfirm', linkingEmpty: 'link2.errEmpty', linkingProvider: 'link2.errEmpty', linkingDuplicate: 'link2.errEmpty' }
function goNext() {
  const errs = validateStep(draft, step.value)
  errorCodes.value = errs
  if (errs.length) return
  if (step.value < 5) step.value++
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
function goBack() { errorCodes.value = []; if (step.value > 1) step.value-- }
function jumpTo(n: number) { errorCodes.value = []; step.value = n }
// OCR suggestions (on-device only, inserted only after user confirmation)
const ocrBusy = ref(false); const ocrPct = ref(0); const ocrText = ref('')
const ocrCandidates = computed(() => extractCandidates(ocrText.value))
function onOcrFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  ocrBusy.value = true; ocrPct.value = 0
  const h = runOcr(file, (_ph, p) => { ocrPct.value = p })
  h.promise.then(res => { ocrText.value = res.text }).catch(() => { ocrText.value = '' }).finally(() => { ocrBusy.value = false })
}
function insertOcr(line: string) { draft.description = (draft.description ? draft.description + '\n' : '') + line }
const TX_LABEL: Record<string, string> = { 'Sky account trading': 'report2.txAccount', 'Hearts': 'report2.txHearts', 'IAP': 'report2.txIap', 'Season Pass': 'report2.txPass', 'Middleman transaction': 'report2.txMidman', 'Other': 'report2.txOther' }
function yn(v: string): string { return v === 'yes' ? t('report2.yes') : v === 'no' ? t('report2.no') : v === 'partial' ? t('report2.deliveredPartial') : t('report2.unknown') }
const reviewLines = computed(() => {
  const lines: { label: string; value: string }[] = []
  const add = (label: string, value: string) => { if (value && value.trim()) lines.push({ label: t(label), value: value.trim() }) }
  const addYn = (label: string, v: string) => lines.push({ label: t(label), value: yn(v) })
  if (draft.category === 'scam') {
    if (draft.transactionType) add('report2.rvTxType', TX_LABEL[draft.transactionType] ? t(TX_LABEL[draft.transactionType]) : draft.transactionType)
    add('report2.rvAgreed', draft.agreed); add('report2.rvAmount', draft.amount)
    addYn('report2.rvTransferred', draft.transferred); addYn('report2.rvDelivered', draft.delivered)
  } else if (draft.category === 'unauthorized_linking') {
    const ST: Record<string, string> = { linked: 'link2.stLinked', not_linked: 'link2.stNotLinked', previously_linked: 'link2.stPreviously', unknown: 'link2.stUnknown' }
    const CB: Record<string, string> = { owner: 'link2.cbOwner', other: 'link2.cbOther', shared: 'link2.cbShared', unknown: 'link2.cbUnknown' }
    const AZ: Record<string, string> = { authorized: 'link2.azAuthorized', unauthorized: 'link2.azUnauthorized', unknown: 'link2.azUnknown', not_applicable: 'link2.azNa' }
    for (const e of draft.linking.entries) {
      const p = providerById(e.provider)
      const parts = [t(ST[e.status])]
      if (showsController(e)) parts.push(t(CB[e.controlledBy]))
      parts.push(t(AZ[e.authorization]))
      if (e.identifier.trim()) parts.push(e.identifier.trim())
      if (e.notes.trim()) parts.push(e.notes.trim())
      lines.push({ label: p.name + (p.short ? ' (' + p.short + ')' : ''), value: parts.join(' · ') })
    }
    if (draft.linking.unknownProvider) lines.push({ label: t('link2.reviewTitle'), value: t('link2.reviewUnknown') })
    for (const inc of draft.linking.incidentTypes) lines.push({ label: t('link2.incidentQ'), value: t('link2.inc_' + inc) })
    addYn('report2.rvCanLogin', draft.canLogin); addYn('report2.rvSupport', draft.supportContacted)
  } else if (draft.category === 'account_takeover') {
    add('report2.rvAffectedLogin', draft.accessHow); addYn('report2.rvCanLogin', draft.canLogin)
    add('report2.rvChanges', draft.changesObserved); add('report2.rvRecovery', draft.recoveryAttempts); addYn('report2.rvSupport', draft.supportContacted)
  }
  if (draft.incidentDate) add('report2.incidentDate', draft.incidentDate)
  return lines
})
async function doSubmit() {
  if (submitState.value === 'submitting') return
  const errs = validateStep(draft, 5)
  errorCodes.value = errs
  if (errs.length) {
    if (errs.includes('identity') || errs.includes('uidFormat')) step.value = 2
    else if (errs.includes('description') || errs.includes('subtype') || errs.includes('linkingEmpty')) step.value = 3
    else if (errs.includes('evidence')) step.value = 4
    return
  }
  submitState.value = 'submitting'
  submitState.value = await submitReport(draft)
}
function newReport() { Object.assign(draft, emptyDraft()); submitState.value = 'idle'; errorCodes.value = []; step.value = 1 }
const evidenceList = computed(() => cleanEvidenceUrls(draft))
</script>
<template>
  <div class="wizard">
    <h1 class="page-title">{{ t('report.title') }}</h1>
    <div class="progress-head">
      <span class="muted">{{ t('report2.stepOf', { n: step }) }} · {{ t(STEP_KEYS[step - 1]) }}</span>
      <div class="progress-track"><div class="progress-fill" :style="{ width: (step / 5 * 100) + '%' }" /></div>
    </div>

    <section v-if="step === 1" class="surface card block">
      <h2>{{ t('report2.s1') }}</h2>
      <div class="cat-grid">
        <button v-for="c in CATS" :key="c.key" type="button" class="cat-card" :class="{ active: draft.category === c.key }" :aria-pressed="draft.category === c.key" @click="draft.category = c.key">
          <Icon :name="c.icon" :size="22" weight="duotone" />
          <strong>{{ t(c.label) }}</strong>
          <span class="muted small">{{ t(c.desc) }}</span>
        </button>
      </div>
    </section>

    <section v-if="step === 2" class="surface card block">
      <h2>{{ t('report2.s2') }}</h2>
      <label>{{ t('report2.fbUrl') }} <input class="input" v-model="draft.fbUrl" @change="onFbUrl" placeholder="https://www.facebook.com/..." /></label>
      <UidAssistancePanel v-if="fbClass.type === 'username'" @check-uid="(u: string) => { draft.fbUid = u }" />
      <label>{{ t('report2.fbUid') }} <input class="input" v-model="draft.fbUid" inputmode="numeric" /></label>
      <label>{{ t('report2.fbName') }} <input class="input" v-model="draft.fbName" /></label>
      <label>{{ t('report2.otherId') }} <input class="input" v-model="draft.otherId" /></label>
      <div v-if="dupHits.length" class="dup-box">
        <h3>{{ t('report2.dupTitle') }}</h3>
        <p class="muted small">{{ t('report2.dupNote') }}</p>
        <div class="cards-grid"><Reveal v-for="(h, i) in dupHits" :key="h.profile.id" :index="i"><ProfileCard :profile="h.profile" preview /></Reveal></div>
      </div>
    </section>

    <section v-if="step === 3" class="surface card block">
      <h2>{{ t('report2.s3') }}</h2>
      <template v-if="draft.category === 'scam'">
        <label>{{ t('report2.subtype') }} *
          <select class="input" v-model="draft.scamSubtype">
            <option value="">-</option><option>Account Theft</option><option>Payment Without Delivery</option><option>Fake Middleman</option><option>Fake Screenshots/Evidence</option><option>Other</option>
          </select>
        </label>
        <label>{{ t('report2.transactionType') }}
          <select class="input" v-model="draft.transactionType">
            <option value="">-</option>
            <option value="Sky account trading">{{ t('report2.txAccount') }}</option>
            <option value="Hearts">{{ t('report2.txHearts') }}</option>
            <option value="IAP">{{ t('report2.txIap') }}</option>
            <option value="Season Pass">{{ t('report2.txPass') }}</option>
            <option value="Middleman transaction">{{ t('report2.txMidman') }}</option>
            <option value="Other">{{ t('report2.txOther') }}</option>
          </select>
        </label>
        <label>{{ t('report2.agreed') }} <input class="input" v-model="draft.agreed" /></label>
        <label>{{ t('report2.amount') }} <input class="input" v-model="draft.amount" /></label>
        <label>{{ t('report2.transferred') }}
          <select class="input" v-model="draft.transferred"><option value="yes">{{ t('report2.yes') }}</option><option value="no">{{ t('report2.no') }}</option><option value="unknown">{{ t('report2.unknown') }}</option></select>
        </label>
        <label>{{ t('report2.delivered') }}
          <select class="input" v-model="draft.delivered"><option value="yes">{{ t('report2.yes') }}</option><option value="no">{{ t('report2.no') }}</option><option value="partial">{{ t('report2.deliveredPartial') }}</option><option value="unknown">{{ t('report2.unknown') }}</option></select>
        </label>
      </template>
      <template v-else-if="draft.category === 'unauthorized_linking'">
        <p class="warn">{{ t('report2.privacyWarn') }}</p>
        <LinkingSection :model="draft.linking" />
        <label>{{ t('report2.canLogin') }}
          <select class="input" v-model="draft.canLogin"><option value="yes">{{ t('report2.yes') }}</option><option value="no">{{ t('report2.no') }}</option><option value="unknown">{{ t('report2.unknown') }}</option></select>
        </label>
        <label>{{ t('report2.supportContacted') }}
          <select class="input" v-model="draft.supportContacted"><option value="yes">{{ t('report2.yes') }}</option><option value="no">{{ t('report2.no') }}</option><option value="unknown">{{ t('report2.unknown') }}</option></select>
        </label>
      </template>
      <template v-else-if="draft.category === 'account_takeover'">
        <label>{{ t('report2.affectedLogin') }} <input class="input" v-model="draft.accessHow" /></label>
        <label>{{ t('report2.canLogin') }}
          <select class="input" v-model="draft.canLogin"><option value="yes">{{ t('report2.yes') }}</option><option value="no">{{ t('report2.no') }}</option><option value="unknown">{{ t('report2.unknown') }}</option></select>
        </label>
        <label>{{ t('report2.changesObserved') }} <textarea class="input" v-model="draft.changesObserved"></textarea></label>
        <label>{{ t('report2.recoveryAttempts') }} <textarea class="input" v-model="draft.recoveryAttempts"></textarea></label>
        <label>{{ t('report2.supportContacted') }}
          <select class="input" v-model="draft.supportContacted"><option value="yes">{{ t('report2.yes') }}</option><option value="no">{{ t('report2.no') }}</option><option value="unknown">{{ t('report2.unknown') }}</option></select>
        </label>
      </template>
      <label>{{ t('report2.incidentDate') }} <input class="input" v-model="draft.incidentDate" placeholder="25/12/2026" /></label>
      <label>{{ t('report2.tlStart') }} <textarea class="input" v-model="draft.timelineStart"></textarea></label>
      <label>{{ t('report2.tlAgreed') }} <textarea class="input" v-model="draft.timelineAgreed"></textarea></label>
      <label>{{ t('report2.tlHappened') }} <textarea class="input" v-model="draft.timelineHappened"></textarea></label>
      <label>{{ t('report2.tlOutcome') }} <textarea class="input" v-model="draft.timelineOutcome"></textarea></label>
      <label>{{ t('report2.descFree') }} <textarea class="input" v-model="draft.description"></textarea></label>
    </section>

    <section v-if="step === 4" class="surface card block">
      <h2>{{ t('report2.s4') }}</h2>
      <p class="warn">{{ t('report2.privacyWarn') }}</p>
      <label>{{ t('report2.evidence') }}</label>
      <div v-for="(u, i) in draft.evidenceUrls" :key="i" class="row">
        <input class="input" v-model="draft.evidenceUrls[i]" placeholder="https://..." />
        <button v-if="draft.evidenceUrls.length > 1" type="button" class="btn" @click="draft.evidenceUrls.splice(i, 1)"><Icon name="trash" :size="15" /></button>
      </div>
      <p><button type="button" class="btn" @click="draft.evidenceUrls.push('')"><Icon name="report" :size="15" /> {{ t('report2.addEvidence') }}</button></p>
      <label>{{ t('report2.warnLinks') }} <textarea class="input" v-model="draft.warningLinks"></textarea></label>
      <label>{{ t('report2.reporterContact') }} <input class="input" v-model="draft.reporterContact" /></label>
      <div class="ocr-box">
        <h3>{{ t('report2.ocrTitle') }}</h3>
        <input type="file" accept="image/png,image/jpeg,image/webp" @change="onOcrFile" />
        <p v-if="ocrBusy" class="muted">OCR {{ ocrPct }}%</p>
        <template v-if="!ocrBusy && ocrText">
          <p class="muted small">{{ t('report2.ocrSuggest') }}</p>
          <p v-if="!ocrCandidates.length" class="muted small">{{ t('report2.ocrNone') }}</p>
          <div v-for="(c, i) in ocrCandidates" :key="i" class="row"><code class="ocr-line">{{ c }}</code><button type="button" class="btn" @click="insertOcr(c)">{{ t('report2.ocrInsert') }}</button></div>
        </template>
      </div>
    </section>

    <section v-if="step === 5 && submitState === 'unverified'" class="surface card block done-box">
      <div class="done-icon"><Icon name="check-circle" :size="54" weight="duotone" /></div>
      <h2>{{ t('report2.doneTitle') }}</h2>
      <p class="muted">{{ t('report2.doneText') }}</p>
      <p class="row done-actions"><button type="button" class="btn primary" @click="newReport">{{ t('report2.newReport') }}</button><RouterLink class="btn" to="/">{{ t('report2.doneHome') }}</RouterLink></p>
    </section>
    <section v-if="step === 5 && submitState !== 'unverified'" class="surface card block">
      <h2>{{ t('report2.s5') }}</h2>
      <h3>{{ t('report2.reviewCategory') }} <button type="button" class="btn mini" @click="jumpTo(1)">{{ t('report2.edit') }}</button></h3>
      <p>{{ t('report2.cat' + (draft.category === 'scam' ? 'Scam' : draft.category === 'unauthorized_linking' ? 'Linking' : draft.category === 'account_takeover' ? 'Takeover' : 'Other')) }}</p>
      <h3>{{ t('report2.reviewIdentity') }} <button type="button" class="btn mini" @click="jumpTo(2)">{{ t('report2.edit') }}</button></h3>
      <p class="pre">{{ composeContactInfo(draft) || t('report2.none') }}</p>
      <h3>{{ t('report2.reviewDetails') }} <button type="button" class="btn mini" @click="jumpTo(3)">{{ t('report2.edit') }}</button></h3>
      <p class="pre">{{ buildDescription(draft) || t('report2.none') }}</p>
      <ul class="review-lines" v-if="reviewLines.length">
        <li v-for="(l, i) in reviewLines" :key="i"><span class="muted">{{ l.label }}:</span> {{ l.value }}</li>
      </ul>
      <h3>{{ t('report2.reviewEvidence') }} <button type="button" class="btn mini" @click="jumpTo(4)">{{ t('report2.edit') }}</button></h3>
      <p class="pre">{{ evidenceList.length ? evidenceList.join('\n') : t('report2.none') }}</p>
      <h3>{{ t('report2.reviewContact') }}</h3>
      <p>{{ draft.reporterContact || t('report2.none') }}</p>
      <p v-if="draft.category === 'unauthorized_linking' && sensitiveWarnings(draft.linking).length" class="warn" role="alert">{{ t('link2.sensitiveWarn') }}</p>
      <label class="confirm"><input type="checkbox" v-model="draft.confirmAccurate" /> {{ t('report2.confirmLabel') }}</label>
      <p><button type="button" class="btn primary" :disabled="submitState === 'submitting'" @click="doSubmit">{{ submitState === 'submitting' ? t('report2.sending') : t('report.submit') }}</button></p>
      <p v-if="submitState === 'failed'" class="err" role="alert">{{ t('report2.failedMsg') }}</p>
      <p v-if="submitState === 'failed'"><button type="button" class="btn" @click="newReport">{{ t('report2.newReport') }}</button></p>
      <details class="fallback">
        <summary>{{ t('report2.fallbackTitle') }}</summary>
        <p class="muted small"><a :href="buildPrefillUrl(draft)" target="_blank" rel="noopener noreferrer">{{ t('report2.fallbackLink') }}</a></p>
      </details>
    </section>

    <p v-if="errorCodes.length" class="err" role="alert">
      <span v-for="c in errorCodes" :key="c">{{ t(ERR_KEY[c] || 'report2.errIdentity') }}<br /></span>
    </p>
    <div class="wizard-nav" v-if="!(step === 5 && submitState === 'unverified')">
      <button v-if="step > 1" type="button" class="btn" @click="goBack">{{ t('report2.back') }}</button>
      <span v-else />
      <button v-if="step < 5" type="button" class="btn primary" @click="goNext">{{ t('report2.next') }}</button>
    </div>
  </div>
</template>
<style scoped>
.wizard{max-width:780px;margin:0 auto}
.progress-head{display:grid;gap:.4rem;margin-bottom:1rem}
.progress-track{height:6px;border-radius:999px;background:var(--surface-muted);overflow:hidden}
.progress-fill{height:100%;background:var(--accent);border-radius:999px;transition:width .22s ease}
.block{display:grid;gap:.9rem}
.block label{display:grid;gap:.35rem}
.cat-grid{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.cat-card{display:grid;gap:.3rem;text-align:left;padding:.85rem;border:1px solid var(--border);border-radius:var(--r-md);background:var(--surface-muted);color:var(--ink);cursor:pointer;min-height:44px}
.cat-card.active{border-color:var(--accent);background:var(--accent-soft)}
.warn{border:1px solid var(--warn);padding:.7rem;border-radius:12px}
.err{color:var(--danger)}
.ok{color:var(--ok)}
.pre{white-space:pre-wrap;word-break:break-word}
.mini{min-height:30px;padding:.1rem .6rem;font-size:.8rem}
.block .confirm{display:flex;align-items:flex-start;gap:.6rem;text-align:left;cursor:pointer;line-height:1.5}
.block .confirm input[type=checkbox]{width:20px;height:20px;flex:none;margin:0;margin-top:.15rem;accent-color:var(--accent)}
.wizard-nav{display:flex;justify-content:space-between;gap:.6rem;margin-top:1rem}
.dup-box{border:1px solid var(--border);border-radius:var(--r-md);padding:.8rem}
.ocr-box{border-top:1px solid var(--border);padding-top:.8rem;display:grid;gap:.5rem}
.ocr-line{word-break:break-all;font-size:.82rem}
.review-lines{list-style:none;padding:0;margin:.2rem 0;display:grid;gap:.25rem}
.fallback summary{cursor:pointer;color:var(--muted)}
.done-box{text-align:center;display:grid;gap:.6rem;justify-items:center;padding:2.2rem 1.2rem}
.done-icon{color:var(--accent)}
.done-actions{justify-content:center}
@media (max-width:640px){.cat-grid{grid-template-columns:1fr}}
@media (prefers-reduced-motion: reduce){.progress-fill{transition:none}}
</style>

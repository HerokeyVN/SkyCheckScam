<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { loadDataset, type Dataset } from '../../infrastructure/repository'
import { runOcr, extractCandidates, terminateOcr, type OcrResult } from '../../infrastructure/ocr'
import { searchProfiles } from '../../domain/search'
import type { SearchHit } from '../../domain/types'
import { analyzeScreenshots } from './detection/detector'
import type { DetectionStatus } from './detection/types'
import ProfileCard from '../../components/ProfileCard.vue'
import StatusResult from '../../components/StatusResult.vue'
import Reveal from '../../components/Reveal.vue'
import Icon from '../../components/Icon.vue'

// Screenshot scanner (spec: Smart Screenshot Analysis). Everything runs on
// the device: OCR via the lazy tesseract wrapper, detection via the local
// rule engine, database lookup via the published dataset. Screenshots and
// extracted text live only in this component's memory; object URLs are
// revoked on remove, clear and unmount. The UI receives ONLY the three-state
// public result - internal detections never leave the engine call.
const { t } = useI18n()
const data = ref<Dataset | null>(null)
onMounted(async () => { try { data.value = await loadDataset() } catch { /* lookup simply unavailable */ } })

interface Item { id: number; file: File; url: string; name: string; state: 'ready' | 'reading' | 'done' | 'error'; pct: number; prep: boolean }
const items = ref<Item[]>([])
const sameTx = ref(false)
const phase = ref<'idle' | 'reading' | 'analyzing' | 'done' | 'failed'>('idle')
const status = ref<DetectionStatus | null>(null)
const dbHits = ref<SearchHit[]>([])
const notice = ref('')
let seq = 0
let handle: ReturnType<typeof runOcr> | null = null
let cancelled = false

const MAX_FILES = 6
const MAX_BYTES = 10 * 1024 * 1024
async function sniffImage(f: File): Promise<boolean> {
  if (f.size > MAX_BYTES) return false
  const buf = new Uint8Array(await f.slice(0, 12).arrayBuffer())
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true // PNG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true // JPEG
  const riff = String.fromCharCode(...buf.slice(0, 4)); const webp = String.fromCharCode(...buf.slice(8, 12))
  return riff === 'RIFF' && webp === 'WEBP'
}
async function addFiles(files: File[]) {
  let skipped = false
  for (const f of files) {
    if (items.value.length >= MAX_FILES) { skipped = true; break }
    if (!(await sniffImage(f))) { skipped = true; continue }
    items.value.push({ id: ++seq, file: f, url: URL.createObjectURL(f), name: f.name || t('scan.imageN', { n: seq }), state: 'ready', pct: 0, prep: false })
  }
  notice.value = skipped ? t('scan.fileError') : ''
  if (items.value.length) { status.value = null; phase.value = 'idle' }
}
function onPick(e: Event) { const el = e.target as HTMLInputElement; if (el.files) void addFiles([...el.files]); el.value = '' }
function onDrop(e: DragEvent) { dragOver.value = false; const fs = e.dataTransfer?.files; if (fs?.length) void addFiles([...fs]) }
function onPaste(e: ClipboardEvent) { const fs = e.clipboardData?.files; if (fs?.length) { e.preventDefault(); void addFiles([...fs]) } }
const dragOver = ref(false)
const fileEl = ref<HTMLInputElement | null>(null)
function openPicker() { fileEl.value?.click() }
function removeItem(it: Item) { URL.revokeObjectURL(it.url); items.value = items.value.filter(x => x.id !== it.id) }
function clearAll() {
  for (const it of items.value) URL.revokeObjectURL(it.url)
  items.value = []; dbHits.value = []; status.value = null; phase.value = 'idle'; notice.value = ''
}
onUnmounted(() => { for (const it of items.value) URL.revokeObjectURL(it.url); void terminateOcr() })

async function analyze() {
  if (!items.value.length || phase.value === 'reading') return
  cancelled = false
  phase.value = 'reading'; status.value = null; dbHits.value = []; notice.value = ''
  const results: OcrResult[] = []
  let failures = 0
  for (const [idx, it] of items.value.entries()) {
    if (cancelled) break
    it.state = 'reading'; it.pct = 0; it.prep = true
    handle = runOcr(it.file, (ph, pct) => { it.prep = ph === 'preparing'; it.pct = pct }, idx)
    try {
      const res = await handle.promise
      results.push(res); it.state = 'done'
    } catch { it.state = 'error'; failures++ }
    finally { handle = null }
  }
  const texts = results.map(r => r.text)
  if (cancelled) { phase.value = 'idle'; return }
  phase.value = 'analyzing'
  // Pattern analysis: only the public three-state result is kept.
  const outcome = analyzeScreenshots(results.map(r => ({ text: r.text, blocks: r.blocks, ocrQuality: r.confidence })), { grouped: sameTx.value })
  status.value = outcome.public.status
  // Database cross-reference stays a separate, clearly labelled lookup.
  if (data.value) {
    const hits = new Map<string, SearchHit>()
    for (const text of texts) {
      for (const cand of extractCandidates(text)) {
        for (const h of searchProfiles(data.value.profiles, cand, 5)) hits.set(h.profile.id, h)
      }
    }
    dbHits.value = [...hits.values()].slice(0, 12)
  }
  if (failures && failures === items.value.length) { phase.value = 'failed'; status.value = 'insufficient_data' }
  else { phase.value = 'done'; if (failures) notice.value = t('scan.failed') }
}
async function cancel() { cancelled = true; if (handle) await handle.cancel() }
</script>
<template>
  <div class="scanner">
    <p class="muted intro">{{ t('scan2.introShort') }}</p>
    <p class="privacy-line"><Icon name="shield" :size="15" /> {{ t('scan2.privacyShort') }}</p>
    <div class="drop" :class="{ over: dragOver }" tabindex="0" role="button" :aria-label="t('scan.choose')"
      @click="openPicker" @keydown.enter.prevent="openPicker" @keydown.space.prevent="openPicker"
      @dragover.prevent="dragOver = true" @dragleave="dragOver = false" @drop.prevent="onDrop" @paste="onPaste">
      <Icon name="image" :size="30" weight="duotone" />
      <span class="drop-main">{{ t('scan2.dropMain') }}</span>
      <span class="muted small">{{ t('scan2.formats') }}</span>
      <input ref="fileEl" type="file" accept="image/png,image/jpeg,image/webp" multiple class="hidden-file" @change="onPick" @click.stop />
    </div>
    <div v-if="items.length" class="previews">
      <figure v-for="it in items" :key="it.id" class="preview pop-in">
        <img :src="it.url" alt="" />
        <figcaption>
          <span class="pname">{{ it.name }}</span>
          <span class="muted small">{{ it.state === 'reading' ? (it.prep ? t('scan2.phasePreparing') : t('scan.reading') + ' ' + it.pct + '%') : it.state === 'done' ? t('scan.doneRead') : it.state === 'error' ? t('scan.stateIns') : t('scan.ready') }}</span>
        </figcaption>
        <button class="icon-btn" type="button" :aria-label="t('scan.remove')" @click="removeItem(it)"><Icon name="x" :size="15" /></button>
      </figure>
    </div>
    <label v-if="items.length > 1" class="row check"><input type="checkbox" v-model="sameTx" /> {{ t('scan.sameTx') }}</label>
    <div class="row">
      <button class="btn primary" type="button" :disabled="!items.length || phase === 'reading' || phase === 'analyzing'" @click="analyze">{{ t('scan.analyze') }}</button>
      <button v-if="phase === 'reading'" class="btn" type="button" @click="cancel">{{ t('scan.cancel') }}</button>
      <button v-if="items.length" class="btn" type="button" @click="clearAll"><Icon name="trash" :size="16" /> {{ t('scan.clear') }}</button>
      <span v-if="phase === 'analyzing'" class="muted">{{ t('scan.analyzing') }}...</span>
    </div>
    <p v-if="notice" class="err" role="alert">{{ notice }}</p>
    <StatusResult v-if="status" :status="status" />
    <div v-if="dbHits.length" class="pop-in">
      <h3>{{ t('scan.dbMatches') }}</h3>
      <p class="muted small">{{ t('scan.dbNote') }}</p>
      <div class="cards-grid"><Reveal v-for="(h, i) in dbHits" :key="h.profile.id" :index="i"><ProfileCard :profile="h.profile" /></Reveal></div>
    </div>
    <details class="how">
      <summary>{{ t('scan2.howItWorks') }}</summary>
      <p class="muted small">{{ t('scan.privacy') }}</p>
    </details>
  </div>
</template>
<style scoped>
.row{display:flex;gap:.6rem;flex-wrap:wrap;margin:.5rem 0;align-items:center}
.small{font-size:.82rem}.check{gap:.45rem;font-size:.9rem}
.intro{margin:.1rem 0 .3rem}.privacy-line{display:flex;align-items:center;gap:.35rem;font-size:.85rem;color:var(--muted);margin:.1rem 0 .2rem}
.drop{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3rem;text-align:center;cursor:pointer;
  border:1.5px dashed var(--border-strong);border-radius:var(--r-md);
  padding:1.4rem 1rem;margin:.6rem 0;color:var(--muted);transition:border-color var(--dur-fast) ease, background-color var(--dur-fast) ease}
.drop-main{color:var(--text);font-weight:600}
.hidden-file{display:none}
.how{margin-top:.9rem}.how summary{cursor:pointer;color:var(--muted);font-size:.88rem}.how p{margin:.45rem 0 0}
.drop.over{border-color:var(--accent);background:var(--accent-soft);color:var(--text)}
.drop:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.drop input[type="file"]{display:none}
.previews{display:flex;gap:.6rem;flex-wrap:wrap;margin:.4rem 0}
.preview{position:relative;margin:0;width:104px}
.preview img{width:104px;height:76px;object-fit:cover;border-radius:var(--r-sm);border:1px solid var(--border);display:block}
.preview figcaption{display:flex;flex-direction:column;gap:.05rem;margin-top:.25rem}
.pname{font-size:.72rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.preview .icon-btn{position:absolute;top:4px;right:4px;background:var(--surface);border:1px solid var(--border);border-radius:50%;width:24px;height:24px;padding:0}
</style>

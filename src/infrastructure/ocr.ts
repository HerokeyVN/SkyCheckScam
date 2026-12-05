// Layout-aware local OCR (tesseract.js, lazy-loaded so it never enters the
// initial bundle). One worker is created on first use and REUSED across
// images and runs; jobs are serialized through a queue so a phone never runs
// two WASM recognitions at once. A selective second pass (upscale +
// grayscale/contrast) runs only when the first pass yields too little text
// or low confidence - never by default, and never with binarization, which
// would destroy Vietnamese diacritics. Everything stays on the device.
export interface OcrTextBlock {
  text: string
  confidence?: number
  boundingBox?: { x: number; y: number; width: number; height: number }
  imageIndex: number
  regionType?: string
}
export interface OcrResult { text: string; blocks: OcrTextBlock[]; confidence: number; enhanced: boolean }
export type OcrPhase = 'preparing' | 'reading'
export interface OcrHandle { promise: Promise<OcrResult>; cancel: () => Promise<void> }

type WorkerLike = {
  recognize: (img: unknown, opts?: unknown, output?: unknown) => Promise<{ data: TessData }>
  terminate: () => Promise<unknown>
}
interface TessWord { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }
interface TessLine { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number }; words?: TessWord[] }
interface TessBlock { lines?: TessLine[] }
interface TessData { text: string; confidence?: number; blocks?: TessBlock[] }

let workerPromise: Promise<WorkerLike> | null = null
let chain: Promise<unknown> = Promise.resolve()
let currentCancel: (() => Promise<void>) | null = null

async function getWorker(onProgress: (phase: OcrPhase, pct: number) => void): Promise<WorkerLike> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const mod = await import('tesseract.js')
      const w = await mod.createWorker(['eng', 'vie'], 1, {
        logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') onProgress('reading', Math.round(m.progress * 100)) }
      })
      return w as unknown as WorkerLike
    })()
  }
  return workerPromise
}
export async function terminateOcr(): Promise<void> {
  if (workerPromise) { try { const w = await workerPromise; await w.terminate() } catch { /* gone */ } workerPromise = null }
}

// --- image preparation -------------------------------------------------
const MAX_EDGE = 2200
async function loadCanvas(file: File, mode: 'plain' | 'enhanced'): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file)
  try {
    let scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height))
    if (mode === 'enhanced' && bmp.width < 1600) scale = Math.min(2, 1600 / bmp.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bmp.width * scale))
    canvas.height = Math.max(1, Math.round(bmp.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) return canvas
    if (mode === 'enhanced') { try { ctx.filter = 'grayscale(1) contrast(1.25)' } catch { /* filter unsupported: draw plain */ } }
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally { bmp.close() }
}

// --- result shaping ------------------------------------------------------
export function blocksFromData(data: TessData, imageIndex: number): OcrTextBlock[] {
  const out: OcrTextBlock[] = []
  for (const block of data.blocks || []) {
    for (const line of block.lines || []) {
      const text = (line.text || '').trim()
      if (!text) continue
      out.push({
        text,
        confidence: typeof line.confidence === 'number' ? line.confidence : undefined,
        boundingBox: line.bbox ? { x: line.bbox.x0, y: line.bbox.y0, width: line.bbox.x1 - line.bbox.x0, height: line.bbox.y1 - line.bbox.y0 } : undefined,
        imageIndex
      })
    }
  }
  if (out.length) return out
  // Fallback when the engine returns no layout: one block per text line.
  return data.text.split(/\r?\n/).map(t => t.trim()).filter(Boolean).map(text => ({ text, imageIndex }))
}
export function assessQuality(text: string, confidence: number): 'good' | 'low' {
  const chars = text.replace(/\s/g, '').length
  return chars >= 120 && confidence >= 55 ? 'good' : 'low'
}
function scoreOf(r: OcrResult): number { return r.text.replace(/\s/g, '').length + r.confidence }

async function recognizeOnce(worker: WorkerLike, image: unknown, imageIndex: number): Promise<OcrResult> {
  const { data } = await worker.recognize(image, {}, { blocks: true, text: true })
  return { text: data.text || '', blocks: blocksFromData(data, imageIndex), confidence: data.confidence ?? 0, enhanced: false }
}

export function runOcr(file: File, onProgress: (phase: OcrPhase, pct: number) => void, imageIndex = 0): OcrHandle {
  let cancelled = false
  const job = async (): Promise<OcrResult> => {
    if (cancelled) throw new Error('cancelled')
    onProgress('preparing', 0)
    const worker = await getWorker(onProgress)
    if (cancelled) throw new Error('cancelled')
    const plain = await loadCanvas(file, 'plain')
    let best = await recognizeOnce(worker, plain, imageIndex)
    if (cancelled) throw new Error('cancelled')
    if (assessQuality(best.text, best.confidence) === 'low') {
      // Selective enhancement pass: only for low-yield images.
      onProgress('preparing', 0)
      const enhancedCanvas = await loadCanvas(file, 'enhanced')
      const second = await recognizeOnce(worker, enhancedCanvas, imageIndex)
      second.enhanced = true
      if (scoreOf(second) > scoreOf(best)) best = second
    }
    return best
  }
  const promise = chain.then(job, job)
  chain = promise.catch(() => undefined)
  const cancel = async () => { cancelled = true; await terminateOcr() }
  currentCancel = cancel
  return { promise, cancel }
}
export async function cancelCurrentOcr(): Promise<void> { if (currentCancel) await currentCancel() }

export function extractCandidates(text: string): string[] {
  const out = new Set<string>()
  for (const m of text.matchAll(/\b\d{9,17}\b/g)) out.add(m[0])
  for (const m of text.matchAll(/facebook\.com\/[A-Za-z0-9./=?&_-]+/g)) out.add(m[0])
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim()
    if (t.length >= 4 && t.length <= 60 && /[A-Za-zÀ-ỹ]/.test(t)) out.add(t)
  }
  return [...out].slice(0, 20)
}

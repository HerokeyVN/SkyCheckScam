// Lazy OCR: tesseract.js is imported dynamically so it never enters the initial bundle.
export interface OcrHandle { promise: Promise<string>; cancel: () => Promise<void> }
export function runOcr(file: File, onProgress: (pct: number) => void): OcrHandle {
  let worker: { recognize: (f: File) => Promise<{ data: { text: string } }>; terminate: () => Promise<unknown> } | null = null
  const w = () => worker as unknown as { recognize: (f: File) => Promise<{ data: { text: string } }>; terminate: () => Promise<unknown> }
  let cancelled = false
  const promise = (async () => {
    const mod = await import('tesseract.js')
    if (cancelled) throw new Error('cancelled')
    worker = await mod.createWorker(['eng', 'vie'], 1, {
      logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') onProgress(Math.round(m.progress * 100)) }
    })
    if (cancelled) throw new Error('cancelled')
    try {
      const { data } = await w().recognize(file)
      return data.text
    } finally {
      // Free the worker after each image so multi-screenshot runs do not pile
      // up WASM workers on low-end devices.
      try { await w().terminate() } catch { /* already gone */ }
      worker = null
    }
  })()
  return { promise, cancel: async () => { cancelled = true; if (worker) await w().terminate() } }
}
export function extractCandidates(text: string): string[] {
  const out = new Set<string>()
  for (const m of text.matchAll(/\b\d{9,17}\b/g)) out.add(m[0])
  for (const m of text.matchAll(/facebook\.com\/[A-Za-z0-9.\/=?&_-]+/g)) out.add(m[0])
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim()
    if (t.length >= 4 && t.length <= 60 && /[A-Za-zÀ-ỹ]/.test(t)) out.add(t)
  }
  return [...out].slice(0, 20)
}

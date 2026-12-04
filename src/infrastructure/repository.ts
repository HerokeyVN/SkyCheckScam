import type { PublicProfile, LegitProfile, Manifest, Stats } from '../domain/types'

export interface Dataset { profiles: PublicProfile[]; legit: LegitProfile[]; manifest: Manifest; stats: Stats }
let cache: Promise<Dataset> | null = null

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url)
  return res.json() as Promise<T>
}

export function loadDataset(signal?: AbortSignal): Promise<Dataset> {
  if (!cache) {
    cache = (async () => {
      const base = import.meta.env.BASE_URL + 'data/'
      const manifest = await getJson<Manifest>(base + 'manifest.json', signal)
      const stats = await getJson<Stats>(base + 'stats.json', signal)
      const chunks = await Promise.all(manifest.chunks.map(c => getJson<{ data: PublicProfile[] }>(base + 'profiles/' + c, signal)))
      const legitRes = await getJson<{ data: LegitProfile[] }>(base + 'legit.json', signal)
      return { profiles: chunks.flatMap(c => c.data), legit: legitRes.data, manifest, stats }
    })()
    cache.catch(() => { cache = null })
  }
  return cache
}
export function resetDatasetCache(): void { cache = null }

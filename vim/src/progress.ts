import type { ReplayVersion } from './editor.ts'
import { activities, type Activity } from './course.ts'
import { actionLimit, counted } from './practice.ts'

export const legacyPrefix = 'vim-field-workshop/v1/'
export const prefix = 'vim-field-workshop/v2/'
const inbox = prefix + 'pending/'
export const policy = 1
export const recentLimit = 4
export const pendingLimit = 16

export interface Result {
  id: string
  activity: string
  version: number
  policy: number
  status: 'started' | 'stopped' | 'complete'
  actions: number
  assisted: boolean
  comparable: boolean
  activeMs: number | null
  elapsedMs?: number | null
  replayVersion?: ReplayVersion
  endedAt?: number
  date: number
  recommended: string
  sequence?: string[]
}
interface Journal {
  receipt?: string
  visits: number
  completions: number
  recent: Result[]
  bests: Result[]
}
const empty = (): Journal => ({visits:0, completions:0, recent:[], bests:[]})
export function current(r: Result, a: Activity) {
  return r.activity === a.id && r.version === a.version && r.policy === policy
}
export function best(records: Result[], a: Activity, assisted: boolean) {
  const scores = records.filter(r => current(r,a) && r.status === 'complete' && r.comparable && r.assisted === assisted)
  return scores.length ? Math.min(...scores.map(r => r.actions)) : null
}
export function recommend(records: Result[], counts: Record<string,{completions:number}> = {}) {
  return (activities.find(a => !counts[a.id]?.completions && !records.some(r => current(r,a) && r.status === 'complete')) ?? activities[0]).id
}
const bucket = (r: Result) => prefix + [r.activity,r.version,r.policy].join('/')
function valid(r: Result) {
  return r && typeof r.id === 'string' && activities.some(a => a.id === r.activity)
    && Number.isInteger(r.version) && Number.isInteger(r.policy) && ['started','stopped','complete'].includes(r.status)
    && Number.isSafeInteger(r.actions) && r.actions >= 0 && typeof r.assisted === 'boolean'
    && typeof r.comparable === 'boolean' && (r.activeMs === null || Number.isFinite(r.activeMs))
    && Number.isFinite(r.date) && (r.sequence === undefined || (Array.isArray(r.sequence)
      && r.sequence.length <= actionLimit && r.sequence.every(k => typeof k === 'string' && k.length <= 32)
      && r.sequence.filter(counted).length === r.actions))
}
function read(storage: Storage, key: string) {
  try { return JSON.parse(storage.getItem(key) ?? 'null') } catch { return null }
}
function journal(storage: Storage, key: string): Journal {
  const j = read(storage,key)
  return j && Number.isSafeInteger(j.visits) && Number.isSafeInteger(j.completions) &&
    Array.isArray(j.recent) && Array.isArray(j.bests) && [...j.recent,...j.bests].every(valid) ? j : empty()
}
function timestamp(ms: number | undefined) {
  if (typeof ms !== 'number') return null
  const time = new Date(ms)
  return Number.isFinite(time.getTime()) ? time : null
}
export function reviewHistory(records: Result[], activity: Activity) {
  return records.filter(r => r.activity === activity.id).map(result => {
    const end = timestamp(result.endedAt)
    return {result, stamp:end ?? timestamp(result.date), finished:end !== null}
  }).sort((a,b) => (b.stamp?.getTime() ?? -Infinity) - (a.stamp?.getTime() ?? -Infinity)
    || b.result.id.localeCompare(a.result.id))
}
function chronological(a: Result, b: Result) {
  return a.date - b.date || a.id.localeCompare(b.id)
}
function archived(j: Journal, id: string) {
  return j.receipt === id || j.recent.some(r => r.id === id) || j.bests.some(r => r.id === id)
}
export function append(j: Journal, r: Result): Journal {
  if (archived(j,r.id)) return j
  const recent = [...j.recent,r].sort(chronological).reverse().slice(0,recentLimit)
  const previous = j.bests.find(item => item.assisted === r.assisted)
  const bests = r.status === 'complete' && r.comparable && (!previous || r.actions < previous.actions)
    ? [r,...j.bests.filter(item => item.assisted !== r.assisted)] : j.bests
  return {receipt:r.id,recent,bests,visits:j.visits+1,completions:j.completions+Number(r.status === 'complete')}
}

export function load(storage: Storage) {
  const byId = new Map<string,Result>()
  const counts: Record<string,{visits:number, completions:number}> = {}
  const count = (id: string) => counts[id] ??= {visits:0, completions:0}
  const receipts = new Set<string>()
  const pending: Result[] = []
  for (const key of Object.keys(storage)) {
    if (key.startsWith(legacyPrefix) || key.startsWith(inbox)) {
      const r = read(storage,key)
      if (!valid(r)) continue
      if (key === inbox + r.id) { pending.push(r); continue }
      if (key !== legacyPrefix + r.id) continue
      // Read-through migration. Keep original records and compare their scores
      // under the original scoring policy. Version 1 recorded no sequences.
      delete r.sequence
      byId.set(r.id,r)
      if (activities.some(a => current(r,a))) {
        count(r.activity).visits++
        count(r.activity).completions += Number(r.status === 'complete')
      }
    } else if (key.startsWith(prefix)) {
      const j = journal(storage,key)
      if (j.receipt) receipts.add(j.receipt)
      for (const r of [...j.recent,...j.bests]) byId.set(r.id,r)
      const a = activities.find(a => key === prefix + [a.id,a.version,policy].join('/'))
      if (a) { count(a.id).visits += j.visits; count(a.id).completions += j.completions }
    }
  }
  for (const r of pending) if (!byId.has(r.id) && !receipts.has(r.id)) {
    byId.set(r.id,r)
    if (activities.some(a => current(r,a))) {
      count(r.activity).visits++
      count(r.activity).completions += Number(r.status === 'complete')
    }
  }
  return {records:[...byId.values()].sort(chronological), counts}
}
// Save synchronously before pagehide can end the process. A shared origin
// lock serializes folding these small terminal records into bounded journals.
export function enqueue(storage: Storage, r: Result) {
  // A disabled archiver or quota failure must not turn the spill area into
  // an unbounded second history. The UI retains this visit in memory on error.
  if (Object.keys(storage).filter(key => key.startsWith(inbox)).length >= pendingLimit)
    throw new Error('Attempt archive is full')
  storage.setItem(inbox + r.id, JSON.stringify(r))
}
export function compact(storage: Storage) {
  const pending: Result[] = []
  for (const key of Object.keys(storage).filter(key => key.startsWith(inbox))) {
    const r = read(storage,key)
    if (!valid(r) || key !== inbox + r.id) continue
    // A process may have exited between writing a bucket and deleting its
    // pending row. Acknowledge prior receipts before any bucket can advance.
    if (archived(journal(storage,bucket(r)), r.id)) storage.removeItem(key)
    else pending.push(r)
  }
  for (const r of pending.sort(chronological)) {
    const name = bucket(r)
    storage.setItem(name, JSON.stringify(append(journal(storage,name),r)))
    storage.removeItem(inbox + r.id)
  }
}
export function resetProgress(storage: Storage) {
  for (const key of Object.keys(storage)) if (key.startsWith(prefix) || key.startsWith(legacyPrefix)) storage.removeItem(key)
}

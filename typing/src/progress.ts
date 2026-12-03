import type { Result as MeasuredResult } from './attempt.ts'
import type { Lesson } from './course.ts'

const legacyPrefix = 'typing-workshop/v1/'
const prefix = 'typing-workshop/v2/attempt/'
const preferenceKey = 'typing-workshop/v2/preferences'

export type Result = Omit<MeasuredResult, 'activeMs' | 'wallMs'> & {
  activeMs: number | null
  wallMs: number | null
}

export interface HistoryEntry {
  schema: 1 | 2
  id: string
  date: number
  result: Result
  initialSubmission?: Result
}

export const thresholds = [50, 75, 80, 85, 90, 95, 100]
export const defaults = { liveTimer: false, gate: false, threshold: 90 }
export type Preferences = typeof defaults

export function readPreferences(storage: Storage): Preferences {
  const stored = storage.getItem(preferenceKey)
  if (stored) {
    try {
      const pref = JSON.parse(stored)
      if (pref?.schema === 2 && typeof pref.liveTimer === 'boolean' && typeof pref.gate === 'boolean' && thresholds.includes(pref.threshold))
        return { liveTimer: pref.liveTimer, gate: pref.gate, threshold: pref.threshold }
    } catch (error) { if (!(error instanceof SyntaxError)) throw error }
  }
  return { ...defaults }
}

export function savePreferences(storage: Storage, prefs: Preferences) {
  storage.setItem(preferenceKey, JSON.stringify({ ...prefs, schema: 2 }))
}

export function repeatRequired(r: Result, prefs: Preferences) {
  if (!prefs.gate) return false
  if (r.repairDemonstrated != null) return !r.repairDemonstrated
  return r.finalMatch !== true || r.accuracy === null || r.accuracy < prefs.threshold
}

function finite(value: unknown) { return typeof value === 'number' && Number.isFinite(value) && value >= 0 }
function nullable(value: unknown) { return value === null || finite(value) }
function counts(value: unknown) { return finite(value) && Number.isInteger(value) }

function validResult(r: Result) {
  return r &&
    typeof r.exercise === 'string' && counts(r.version) && ['completed', 'submitted', 'stopped'].includes(r.status) &&
    typeof r.timed === 'boolean' && [r.activeMs, r.wallMs, r.gross, r.corrected, r.accuracy].every(nullable) &&
    [r.breaks, r.focusPauses, r.firstTried, r.firstCorrect, r.insertions, r.submissions, r.backspaces, r.deletions, r.repairs].every(counts) &&
    [r.firstMatch, r.finalMatch].every(v => v === null || typeof v === 'boolean') &&
    r.errors && typeof r.errors === 'object' && !Array.isArray(r.errors) && Object.values(r.errors).every(counts) &&
    Array.isArray(r.exclusions) && r.exclusions.every(e => typeof e === 'string')
}

export function readHistory(storage: Storage): HistoryEntry[] {
  const history: HistoryEntry[] = []
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)!
    if (!key?.startsWith(prefix) && !key?.startsWith(legacyPrefix)) continue
    try {
      const record = JSON.parse(storage.getItem(key) ?? 'null')
      const expectedVersion = key.startsWith(legacyPrefix) ? 1 : 2
      if (record?.schema === expectedVersion && typeof record.id === 'string' &&
          key === (expectedVersion === 1 ? legacyPrefix : prefix) + record.id && finite(record.date) &&
          validResult(record.result) && (!record.initialSubmission || validResult(record.initialSubmission))) {
        history.push(record)
      }
    } catch (e) {
      if (!(e instanceof SyntaxError)) throw e
    }
  }
  return history.sort((a, b) => a.date - b.date || a.id.localeCompare(b.id))
}

export function save(storage: Storage, record: HistoryEntry & { schema: 2 }) {
  storage.setItem(prefix + record.id, JSON.stringify(record))
}

export function reset(storage: Storage) {
  for (let i = storage.length - 1; i >= 0; i--) {
    const key = storage.key(i)
    if (key?.startsWith(prefix) || key?.startsWith(legacyPrefix)) storage.removeItem(key)
  }
}

export function historyFor(history: HistoryEntry[], lesson: Lesson) {
  return history.filter(entry => entry.result.exercise === lesson.id && entry.result.version === lesson.version)
}

export function wrong(r: Result) {
  return Object.values(r.errors).reduce((a, b) => a + b, 0)
}

export function practiceErrors(r: Result, lesson: Lesson) {
  const errors = { ...r.errors }
  if (r.repairDemonstrated) {
    const key = lesson.target.at(-1)!
    if (errors[key] === 1) delete errors[key]
    else if (errors[key] > 1) errors[key]--
  }
  return errors
}

function steady(r: Result) {
  if (r.repairDemonstrated != null) return r.repairDemonstrated && wrong(r) === 1 && !r.exclusions.length
  return r.status === 'completed' && r.firstMatch === true && !wrong(r) && !r.exclusions.length
}

export function progression(records: HistoryEntry[]) {
  const last = records.at(-1)?.result
  const completed = records.some(r => r.result.status === 'completed')
  const practiced = records.some(r => r.result.insertions > 0)
  const consistent = records.length >= 2 && records.slice(-2).every(r => steady(r.result))
  const revisit = !!last && (!steady(last))
  return { completed, practiced, consistent, revisit, repeated: records.length > 1, encountered: !!last }
}

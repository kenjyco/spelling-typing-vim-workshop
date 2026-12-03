import type { Lesson } from './course.ts'

export type Phase = 'ready' | 'active' | 'paused' | 'completed' | 'submitted' | 'stopped'
export type PauseReason = 'break' | 'focus'
export type Exclusion = 'paste' | 'repeat' | 'composition' | 'replacement' | 'unsupported input'

export class Attempt {
  lesson: Lesson
  phase: Phase = 'ready'
  start: number | null = null
  intervalStart = 0
  activeMs = 0
  end: number | null = null
  draft = ''
  submissions: string[] = []
  firstTried = 0
  firstCorrect = 0
  insertions = 0
  backspaces = 0
  deletions = 0
  repairs = 0
  errors: Record<string, number> = {}
  exclusions = new Set<Exclusion>()
  breaks = 0
  focusPauses = 0

  constructor(lesson: Lesson) {
    this.lesson = lesson
  }

  private accept(now: number) {
    if (this.phase === 'ready') {
      this.start = this.intervalStart = now
      this.phase = 'active'
    }
    return this.phase === 'active'
  }

  elapsed(now: number) {
    return this.activeMs + (this.phase === 'active' ? now - this.intervalStart : 0)
  }

  get rehearsalLine() {
    return this.lesson.rehearsalKey ? this.lesson.target.slice(0, -1) + this.lesson.rehearsalKey : null
  }

  insert(char: string, now: number) {
    if (!/^[ -~]$/.test(char) || !this.accept(now)) return
    this.insertions++
    this.append(char)
  }

  private append(char: string) {
    const i = this.draft.length
    const expected = this.lesson.target[i]
    const correct = char === expected
    if (expected && i === this.firstTried) {
      this.firstTried++
      if (correct) this.firstCorrect++
    }
    if (!correct) {
      const key = expected ?? 'past end'
      this.errors[key] = (this.errors[key] ?? 0) + 1
    }
    this.draft += char
  }

  get canRepair() {
    return this.phase === 'submitted' && this.submissions.length === 1 && this.draft === this.rehearsalLine
  }

  backspace(now: number) {
    if (this.canRepair) {
      this.intervalStart = now
      this.phase = 'active'
      this.end = null
    }
    if (!this.accept(now)) return
    this.backspaces++
    if (this.draft.length === 0) return
    const i = this.draft.length - 1
    if (this.draft[i] !== this.lesson.target[i]) this.repairs++
    this.deletions++
    this.draft = this.draft.slice(0, -1)
  }

  submit(now: number) {
    if (!this.accept(now)) return
    // Line separators belong to the copy. A final Enter submits even a mismatched final line.
    if (this.draft.split('\n').length < this.lesson.target.split('\n').length) {
      this.append('\n')
      return
    }
    this.submissions.push(this.draft)
    const exact = this.draft === this.lesson.target
    const repaired = !this.lesson.rehearsalKey || (this.submissions[0] === this.rehearsalLine && this.repairs > 0)
    this.finish(exact && repaired ? 'completed' : 'submitted', now)
  }

  exclude(reason: Exclusion) {
    if (this.phase === 'ready' || this.phase === 'active') this.exclusions.add(reason)
  }

  pause(now: number, reason: PauseReason) {
    if (this.phase !== 'active') return
    this.activeMs += now - this.intervalStart
    this.phase = 'paused'
    this.breaks++
    if (reason === 'focus') this.focusPauses++
  }

  resume(now: number) {
    if (this.phase !== 'paused') return
    this.intervalStart = now
    this.phase = 'active'
  }

  stop(now: number) {
    if (this.phase === 'active' || this.phase === 'paused') this.finish('stopped', now)
  }

  private finish(phase: 'completed' | 'submitted' | 'stopped', now: number) {
    if (this.phase === 'active') this.activeMs += now - this.intervalStart
    this.phase = phase
    this.end = now
  }

  summary() {
    if (this.phase !== 'completed' && this.phase !== 'submitted' && this.phase !== 'stopped') throw new Error('Attempt still open')
    const target = this.lesson.target
    const agreement = (s?: string) => s === undefined ? null : s === target
    const minutes = this.activeMs / 60000
    const eligible = this.phase === 'completed' && minutes > 0 && this.exclusions.size === 0
    return {
      repairDemonstrated: this.lesson.kind === 'Correction practice'
        ? this.phase === 'completed' && this.submissions[0] === this.rehearsalLine && this.repairs > 0
        : null,
      exercise: this.lesson.id, version: this.lesson.version, status: this.phase,
      timed: true, activeMs: this.activeMs,
      wallMs: this.end! - this.start!, breaks: this.breaks, focusPauses: this.focusPauses,
      firstTried: this.firstTried, firstCorrect: this.firstCorrect,
      accuracy: this.firstTried ? this.firstCorrect / this.firstTried * 100 : null,
      firstMatch: agreement(this.submissions[0]), finalMatch: agreement(this.submissions.at(-1)),
      submissions: this.submissions.length, insertions: this.insertions,
      errors: { ...this.errors }, backspaces: this.backspaces, deletions: this.deletions, repairs: this.repairs,
      exclusions: [...this.exclusions], gross: eligible ? this.insertions / 5 / minutes : null,
      corrected: eligible ? target.replaceAll('\n', '').length / 5 / minutes : null
    }
  }
}
export type Result = ReturnType<Attempt['summary']>

import { Editor, currentReplayVersion, type ReplayVersion } from './editor.ts'
import { matches, type Activity } from './course.ts'

export const actionLimit = 256
export const hintEvent = '[hint]'
export const restartEvent = '[restart]'
export const pasteEvent = '[paste blocked]'
export const pasteKeys = ['Ctrl-v', 'Ctrl-Shift-v', 'Shift-Insert']

export interface Action {
  key: string
  context: string
  changed: boolean
  command?: {text: string, status: 'pending' | 'executed' | 'unsupported' | 'failed' | 'cancelled'}
  outcome: 'failed' | 'changed' | 'no-op' | 'unsupported' | 'blocked' | 'workshop'
}
export function label(key: string) {
  if (key === 'Escape') return 'Esc'
  if (key === ' ') return 'Space'
  return key.replace(/^(Ctrl-(?:Shift-)?)([a-z])$/, (_, prefix, letter: string) => prefix + letter.toUpperCase())
}
export const counted = (key: string) => key !== hintEvent && key !== restartEvent && key !== pasteEvent

export class Practice {
  readonly editor: Editor
  readonly actions: Action[] = []
  readonly activity: Activity
  private readonly initiallyAtGoal: boolean
  step = 0
  complete = false

  constructor(activity: Activity, version: ReplayVersion = currentReplayVersion) {
    this.activity = activity
    this.editor = new Editor(activity.fixture.split('\n'), activity.point, 0, 5, version)
    this.initiallyAtGoal = this.objectiveMet
  }

  get objectiveMet() {
    return matches(this.editor, this.activity, this.activity.target)
  }

  get techniqueFeedback() {
    if (this.activity.id !== 'phrase' || this.complete || !this.objectiveMet) return ''
    const recovery = this.editor.undoRestores(this.activity.fixture)
      ? 'Press u to restore the text, then try the selection.'
      : 'Restart to try the selection on the original text.'
    return 'The resulting text is correct. This lesson is practicing Visual selection. ' + recovery
  }

  get keyCount() {
    return this.actions.filter(action => counted(action.key)).length
  }

  apply(key: string) {
    const e = this.editor
    if (!counted(key) || pasteKeys.includes(key)) {
      this.actions.push({key, context:'Workshop', changed:false, outcome:pasteKeys.includes(key) || key === pasteEvent ? 'blocked' : 'workshop'})
      return
    }
    const context = e.mode === 'Command' ? e.command.startsWith(':') ? 'Colon command line' : 'Search' : e.mode
    const before = e.stateStamp()
    const prevCommand = e.command
    const selectedRange = e.commandRange
    const beforeText = e.text
    const selectedRows = e.anchor && [Math.min(e.anchor[0], e.row), Math.max(e.anchor[0], e.row)]
    const wasDirty = e.dirty
    const visualSource = e.anchor && this.activity.steps.at(-1)
    const fromSelection = visualSource && matches(e, this.activity, visualSource.target)
    e.press(key)
    const changed = before !== e.stateStamp()
    const unsupported = e.message.startsWith('Unsupported')
    const failed = ['No previous search','Pattern not found','E37 · Unsaved changes'].includes(e.message)
    const action: Action = {key, context, changed,
      outcome:unsupported ? 'unsupported' : failed ? 'failed' : changed ? 'changed' : 'no-op'}
    if (prevCommand && e.mode !== 'Command') {
      const status = key !== 'Enter' ? 'cancelled' : unsupported ? 'unsupported' : failed ? 'failed' : 'executed'
      action.command = {text:prevCommand + '<' + key + '>', status}
    } else if (!unsupported && e.command && (!prevCommand || key.length === 1 || key === 'Backspace')) {
      action.command = {text:e.command, status:'pending'}
    }
    this.actions.push(action)

    const a = this.activity
    const next = a.steps[this.step]
    // Search checkpoints must be reached by executing the query, rather than
    // consulting the last-pattern register left behind by another command.
    const ranSearch = context === 'Search' && key === 'Enter' && !e.message
    const searchStep = next?.key === 'Enter' && next.target.search !== undefined
    if (changed && !failed && !unsupported && next && (!next.key || next.key === key) &&
        (!searchStep || ranSearch) && matches(e, a, next.target)) this.step++
    const visualDelete = a.id === 'whole' || a.id === 'phrase'
    const techniqueMet = this.step === a.steps.length && (!visualDelete || ((key === 'd' || key === 'x') && fromSelection)) &&
      (a.id !== 'query' || ranSearch) &&
      (a.id !== 'indent' || (context === 'Visual line' && key === '>' && selectedRows?.[0] === 1 && selectedRows[1] === 2)) &&
      (a.id !== 'discard' || (key === 'Enter' && prevCommand === ':q!' && wasDirty)) &&
      (a.id !== 'sub' || (key === 'Enter' && prevCommand.startsWith(':%s/') && beforeText !== e.text)) &&
      (a.id !== 'range' || (key === 'Enter' && prevCommand.startsWith(":'<,'>s/") &&
        selectedRange?.[0] === 1 && selectedRange[1] === 2 && !e.message && beforeText !== e.text))
    this.complete = !!(changed && !failed && !unsupported && techniqueMet &&
      (!this.initiallyAtGoal || a.steps.length > 0) && this.objectiveMet)
  }
}

// Replay executes every supplied key, even if a prefix happened to reach a
// goal. This allows an independently reviewed sequence to be judged at its end.
export function replay(activity: Activity, keys: readonly string[], version: ReplayVersion = currentReplayVersion) {
  const practice = new Practice(activity, version)
  for (const key of keys) practice.apply(key)
  return practice
}

// Render from the interpreted actions. A non-command event (including a chord
// or hint inside a command line) stays in order and breaks the display group.
export function grouped(actions: readonly Action[]) {
  const groups: string[] = []
  let pending: {index: number, text: string} | undefined
  for (const action of actions) {
    if (action.command) {
      if (pending) {
        if (pending.index === groups.length - 1) groups.pop()
        else groups[pending.index] = pending.text + ' · entered'
      }
      const {text, status} = action.command
      pending = status === 'pending' ? {index:groups.length, text} : undefined
      groups.push(text + ' · ' + status)
    } else {
      const rejected = action.outcome === 'unsupported' && ['Colon command line','Search'].includes(action.context)
      groups.push(label(action.key) + (rejected ? ' · unsupported' : ''))
    }
  }
  return groups
}

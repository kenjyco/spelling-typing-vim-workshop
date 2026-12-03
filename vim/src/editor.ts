// One ASCII character is one screen column. Public coordinates are zero-based.
export type ReplayVersion = 1 | 2 | 3
export const currentReplayVersion: ReplayVersion = 3
export type Point = [number, number]
type Mode = 'Normal' | 'Insert' | 'Visual line' | 'Visual' | 'Command'
type Snapshot = { lines: string[], point: Point }
type Deletion = 'x' | 'dd' | 'dw' | 'd0' | 'd$'
type LastChange =
  | {kind: 'delete', op: Deletion, count: number}
  | {kind: 'shift', right: boolean, rows: number}
  | {kind: 'deferred', family: string}

type Change = { before: Snapshot, after: Snapshot, from: number, to: number }
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
const firstText = (s: string) => s.search(/[^ ]/) < 0 ? Math.max(0, s.length - 1) : s.search(/[^ ]/)

export class Editor {
  lines: string[]
  saved: string[]
  row: number
  col: number
  preferred: number
  top: number
  height: number
  mode: Mode = 'Normal'
  anchor: Point | null = null
  pending = ''
  count = ''
  command = ''
  message = ''
  numbered = false
  closed = false
  search = ''
  direction = 1
  private readonly replayVersion: ReplayVersion
  private get legacy() { return this.replayVersion === 1 }
  private lastChange?: LastChange
  private history: Change[] = []
  private future: Change[] = []
  private revision = 0
  private serial = 0
  private savedRevision = 0
  private halfPage: number
  private range: [number, number] | null = null
  private insertion?: Snapshot
  private insertStart = 0
  private insertChanged = false

  constructor(lines: string[], point: Point = [0, 0], top = 0, height = 5, replayVersion: ReplayVersion = currentReplayVersion) {
    this.replayVersion = replayVersion
    this.lines = [...lines]
    this.saved = [...lines]
    ;[this.row, this.col] = point
    this.preferred = this.col
    this.top = top
    this.height = height
    this.halfPage = Math.max(1, Math.floor(height / 2))
  }
  // Compare observable state and history revisions during a key dispatch. Nothing
  // here is kept in the action journal or written to browser storage.
  stateStamp() {
    return JSON.stringify([this.lines, this.saved, this.row, this.col, this.preferred,
      this.top, this.mode, this.anchor, this.pending, this.count, this.command, this.numbered,
      this.closed, this.search, this.direction, this.revision, this.serial, this.halfPage,
      this.range, this.dirty])
  }
  get visible() { return this.lines.slice(this.top, this.top + this.height) }
  get dirty() { return this.savedRevision !== this.revision || this.insertChanged }
  get text() { return this.lines.join('\n') }
  get line() { return this.lines[this.row] }
  get offset() { return this.offsetOf([this.row, this.col]) }
  offsetOf([row, col]: Point) { return this.lines.slice(0, row).reduce((n,s) => n + s.length + 1, col) }
  private at(offset: number): Point {
    const before = this.text.slice(0, offset).split('\n')
    return [before.length - 1, before.at(-1)!.length]
  }
  private move(row: number, col: number, vertical = false) {
    this.row = clamp(row, 0, this.lines.length - 1)
    this.col = clamp(col, 0, Math.max(0, this.line.length - (this.mode === 'Normal' ? 1 : 0)))
    if (!vertical) this.preferred = this.col
    // Vim recenters a distant jump. Adjacent motions scroll only as far as needed.
    const distance = Math.max(this.top - this.row, this.row - (this.top + this.height - 1))
    if (distance >= this.height - 1 || this.top - this.row >= Math.ceil(this.height / 2) - 1) this.top = clamp(this.row - Math.floor(this.height / 2), 0, Math.max(0, this.lines.length - this.height))
    else this.top = clamp(this.top, Math.max(0, this.row - this.height + 1), this.row)
  }
  private snapshot(): Snapshot { return { lines: [...this.lines], point: [this.row, this.col] } }
  private record(before: Snapshot, redoPoint: Point = before.point, changed = true) {
    if (!changed) return
    const to = ++this.serial
    this.history.push({before, after: {lines: [...this.lines], point: redoPoint}, from: this.revision, to})
    this.revision = to
    this.future = []
  }
  // An empty exclusive delete can consume one undo without marking the file modified.
  private recordEmptyDelete(point: Snapshot) {
    this.history.push({before:point, after:point, from:this.revision, to:this.revision})
    this.future = []
  }
  undoRestores(text: string) {
    return this.history.at(-1)?.before.lines.join('\n') === text
  }
  private restore(redo: boolean) {
    const change = (redo ? this.future : this.history).pop()
    if (!change) { this.message = redo ? 'Already at newest change' : 'Already at oldest change'; return }
    const state = redo ? change.after : change.before
    this.lines = [...state.lines]
    this.move(...state.point)
    this.revision = redo ? change.to : change.from
    ;(redo ? this.history : this.future).push(change)
  }
  private replace(start: number, end: number, value: string) {
    if (this.insertion && (end > start || value)) this.insertChanged = true
    this.lines = (this.text.slice(0, start) + value + this.text.slice(end)).split('\n')
    this.move(...this.at(start + value.length))
  }
  private insert(key: string) {
    if (key === 'Escape') {
      this.mode = 'Normal'
      this.move(this.row, this.col - 1)
      this.record(this.insertion!, this.insertion!.point, this.insertChanged)
      this.insertChanged = false
      this.insertion = undefined
    } else if (key === 'Backspace') {
      if (this.offset > this.insertStart) this.replace(this.offset - 1, this.offset, '')
    } else if (key === 'Enter' || /^[ -~]$/.test(key)) {
      this.replace(this.offset, this.offset, key === 'Enter' ? '\n' : key)
    } else this.unsupported(key)
  }
  private startInsert(append: boolean) {
    this.lastChange = {kind:'deferred', family:'Insert and word-change sessions'}
    this.insertion = this.snapshot()
    this.mode = 'Insert'
    if (append && this.line.length) this.move(this.row, this.col + 1)
    this.insertStart = this.offset
    this.insertion.point = [this.row, this.col]
  }
  private deleteLines(first: number, last: number, visual = false) {
    const before = this.snapshot()
    let undoCol = this.col
    if (visual) undoCol = this.visualUndoColumn(first, last)
    else if (last === first) undoCol = Math.min(undoCol, firstText(this.lines[first]))
    before.point = [first, undoCol]
    this.lines.splice(first, last - first + 1)
    if (!this.lines.length) this.lines.push('')
    const row = Math.min(first, this.lines.length - 1)
    this.move(row, firstText(this.lines[row]))
    this.record(before, [Math.min(row, first), row < first ? firstText(this.line) : before.point[1]])
  }
  private word(key: string, count: number) {
    // Vim separates keyword runs and punctuation runs. An empty line is a word for w/b.
    const tokens = [...this.text.matchAll(/[A-Za-z0-9_]+|[^ A-Za-z0-9_\n]+|^$/gm)]
    const positions = tokens.filter(t => key !== 'e' || t[0].length)
      .map(t => t.index! + (key === 'e' ? t[0].length - 1 : 0))
    const ahead = key !== 'b'
    const targets = ahead ? positions.filter(n => n > this.offset) : positions.filter(n => n < this.offset).reverse()
    return targets[count - 1] ?? (ahead ? this.text.length : 0)
  }
  private motion(key: string, n: number, counted: boolean) {
    const lastRow = this.lines.length - 1
    switch (key) {
      case 'h': this.move(this.row, this.col - n); break
      case 'l': this.move(this.row, this.col + n); break
      case 'k': case 'j': this.move(this.row + (key === 'j' ? n : -n), this.preferred, true); break
      case 'Enter': {
        if (this.replayVersion < 3) return false
        if (this.row < lastRow) {
          const row = Math.min(lastRow, this.row + n)
          this.move(row, firstText(this.lines[row]))
        }
        break
      }
      case '0': this.move(this.row, 0); break
      case '^': this.move(this.row, firstText(this.line)); break
      case '$': this.move(this.row + n - 1, Infinity); this.preferred = Infinity; break
      case 'w': case 'e': case 'b': this.move(...this.at(this.word(key, n))); break
      case 'gg': case 'G': {
        const row = counted || key === 'gg' ? Math.min(n - 1, lastRow) : lastRow
        this.move(row, firstText(this.lines[row])); break
      }
      case 'H': case 'M': case 'L': {
        const end = Math.min(lastRow, this.top + this.height - 1)
        const row = key === 'H' ? Math.min(end, this.top + n - 1)
          : key === 'L' ? Math.max(this.top, end - n + 1) : Math.floor((this.top + end) / 2)
        this.move(row, firstText(this.lines[row])); break
      }
      default: return false
    }
    return true
  }
  private scroll(delta: number) {
    this.top = clamp(this.top + delta, 0, this.lines.length - 1)
    const row = clamp(this.row, this.top, Math.min(this.lines.length - 1, this.top + this.height - 1))
    if (row !== this.row) this.move(row, this.preferred, true)
  }
  private halfScroll(down: boolean, count: number) {
    if (down ? this.row === this.lines.length - 1 : this.row === 0) return
    if (count) this.halfPage = Math.min(this.height, count)
    const delta = (down ? 1 : -1) * this.halfPage
    const lastFullTop = Math.max(0, this.lines.length - this.height)
    this.top = down ? Math.max(this.top, Math.min(lastFullTop, this.top + delta)) : Math.max(0, this.top + delta)
    const row = clamp(this.row + delta, 0, this.lines.length - 1)
    this.move(row, firstText(this.lines[row]))
  }
  private changeWord(inner: boolean) {
    const run = [...this.line.matchAll(/[a-zA-Z0-9_]+| +|[^ a-zA-Z0-9_]+/g)]
      .find(m => m.index! <= this.col && this.col < m.index! + m[0].length)
    if (!run) { this.unsupported('change on an empty line'); return }
    const base = this.offset - this.col
    const start = base + (inner ? run.index! : this.col)
    this.startInsert(false)
    this.insertion!.point = this.at(start)
    this.replace(start, base + run.index! + run[0].length, '')
    this.insertStart = start
  }
  private visualUndoColumn(first: number, last: number) {
    return !this.legacy && this.row === first && last > first ? this.col : 0
  }
  private shiftSelection(right: boolean) {
    const first = Math.min(this.anchor![0], this.row)
    const last = Math.max(this.anchor![0], this.row)
    this.lastChange = this.mode === 'Visual line' ? {kind:'shift', right, rows:last-first+1}
      : {kind:'deferred', family:'characterwise Visual indentation'}
    this.anchor = null
    this.mode = 'Normal'
    this.shiftLines(first, last, right, [first, this.visualUndoColumn(first, last)])
  }
  private shiftLines(first: number, last: number, right: boolean, undoPoint: Point) {
    const before = this.snapshot()
    before.point = undoPoint
    for (let row = first; row <= last; row++) {
      const line = this.lines[row]
      if (!line.length) continue
      const leading = line.length - line.trimStart().length
      const levels = right ? Math.floor(leading / 2) + 1 : Math.max(0, Math.ceil(leading / 2) - 1)
      this.lines[row] = ' '.repeat(2 * levels) + line.slice(leading)
    }
    this.move(first, firstText(this.lines[first]))
    this.record(before)
  }
  private find(direction: number, count: number) {
    if (!this.search) { this.message = 'No previous search'; return }
    const matches: number[] = []
    for (let i = this.text.indexOf(this.search); i >= 0; i = this.text.indexOf(this.search, i + this.search.length)) matches.push(i)
    if (!matches.length) { this.message = 'Pattern not found'; return }
    let next = direction > 0 ? matches.findIndex(n => n > this.offset) : matches.filter(n => n < this.offset).length - 1
    if (next < 0) next = direction > 0 ? 0 : matches.length - 1
    const index = ((next + direction * (count - 1)) % matches.length + matches.length) % matches.length
    this.move(...this.at(matches[index]))
  }
  private commandKey(key: string) {
    if (key === 'Backspace' && this.command.length > 1) { this.command = this.command.slice(0,-1); return }
    if (key === 'Escape' || key === 'Backspace') { this.mode = 'Normal'; this.command = ''; return }
    if (key !== 'Enter') {
      if (/^[ -~]$/.test(key)) this.command += key
      else this.unsupported(key)
      return
    }
    const input = this.command
    this.command = ''
    this.mode = 'Normal'
    if (input[0] !== ':') {
      const pattern = input.slice(1)
      if (!/^[a-zA-Z0-9_ -]*$/.test(pattern)) { this.unsupported('search pattern'); return }
      this.search = pattern || this.search
      this.direction = input[0] === '/' ? 1 : -1
      this.find(this.direction, 1)
      return
    }
    const sub = /^:(%|'<,'>)?s\/([a-zA-Z0-9_ -]+)\/([a-zA-Z0-9_ -]*)(?:\/(g?))?$/.exec(input)
    if (sub && (this.replayVersion >= 3 || sub[4] !== undefined)) {
      const [, address, pattern, replacement, global] = sub
      const range = address === '%' ? [0, this.lines.length - 1] : address ? this.range : [this.row, this.row]
      if (!range) { this.unsupported('unset selection range'); return }
      this.search = pattern
      const before = this.snapshot()
      let last = -1
      for (let i = range[0]; i <= Math.min(range[1], this.lines.length - 1); i++) {
        if (!this.lines[i].includes(pattern)) continue
        if (last < 0) before.point = [i, 0]
        this.lines[i] = global ? this.lines[i].replaceAll(pattern, replacement) : this.lines[i].replace(pattern, replacement)
        last = i
      }
      if (last < 0) this.message = 'Pattern not found'
      else { this.move(last, firstText(this.lines[last])); this.record(before) }
      return
    }
    switch (input) {
      case ':set nonu': case ':set nonumber':
        if (this.legacy) this.unsupported(input)
        else this.numbered = false
        break
      case ':set number': case ':set nu':
        if (this.legacy && input === ':set nu') this.unsupported(input)
        else this.numbered = true
        break
      case ':w': case ':wq':
        this.saved = [...this.lines]; this.savedRevision = this.revision
        this.message = 'Practice copy saved'; this.closed = input === ':wq'; break
      case ':q!':
        this.lines = [...this.saved]; this.revision = this.savedRevision; this.move(this.row, this.col)
        this.closed = true; break
      case ':q':
        if (this.dirty) this.message = 'E37 · Unsaved changes'
        else this.closed = true
        break
      default: this.unsupported(input)
    }
  }
  // A typed range string alone is not evidence of an actual Visual selection.
  get commandRange(): readonly [number, number] | null {
    return this.mode === 'Command' && this.command.startsWith(":'<,'>") ? this.range : null
  }
  private unsupported(key: string) { this.message = 'Unsupported here · ' + key }
  private visualDelete() {
    this.lastChange = {kind:'deferred', family:'Visual deletion'}
    const anchor = this.anchor!
    const linewise = this.mode === 'Visual line'
    this.mode = 'Normal'
    this.anchor = null
    if (linewise) this.deleteLines(Math.min(anchor[0], this.row), Math.max(anchor[0], this.row), true)
    else {
      const before = this.snapshot()
      const a = this.offsetOf(anchor), b = this.offset
      before.point = this.at(Math.min(a,b))
      this.replace(Math.min(a,b), Math.max(a,b) + 1, '')
      if (before.lines.join('\n') !== this.text) this.record(before)
      else if (!this.legacy) this.recordEmptyDelete(before)
    }
  }
  private deleteNormal(op: Deletion, count: number) {
    const last = Math.min(this.row + count - 1, this.lines.length - 1)
    // Both motions need a following line when the count is greater than one.
    if ((op === 'd$' || (!this.legacy && op === 'dd')) && count > 1 && last === this.row) return
    this.lastChange = {kind:'delete', op, count}
    if (op === 'dd' || (op === 'dw' && !this.line && this.row < this.lines.length - 1)) {
      this.deleteLines(this.row, op === 'dd' ? this.row + count - 1 : this.row)
      return
    }
    if (op === 'd$' && last !== this.row && !this.line.slice(0, this.col).trim()) {
      this.deleteLines(this.row, last)
      return
    }
    let start = this.offset
    let end = start
    switch (op) {
      case 'x': end += Math.min(count, this.line.length - this.col); break
      case 'd$': end = this.offsetOf([last, this.lines[last].length]); break
      case 'd0': start -= this.col; break
      case 'dw':
        if (this.legacy && !this.line) { this.unsupported(op); return }
        end = Math.min(this.word('w', 1), start - this.col + this.line.length)
        break
    }
    if (end === start) {
      if (!this.legacy && op !== 'd$') this.recordEmptyDelete(this.snapshot())
      return
    }
    const before = this.snapshot()
    before.point = this.at(start)
    this.replace(start, end, '')
    this.record(before)
  }
  private repeatChange(count?: number) {
    const change = this.lastChange
    if (!change) { this.message = 'No previous change to repeat'; return }
    if (change.kind === 'deferred') { this.unsupported('dot-repeat for ' + change.family); return }
    if (change.kind === 'shift') {
      const last = Math.min(this.row + change.rows - 1, this.lines.length - 1)
      this.shiftLines(this.row, last, change.right, [this.row, this.col])
      return
    }
    if (change.op === 'dw' && count !== undefined && count !== 1) {
      this.unsupported('counted dw repeat'); return
    }
    this.deleteNormal(change.op, count ?? change.count)
  }
  press(key: string) {
    if (this.closed) return
    this.message = ''
    if (this.mode === 'Insert') { this.insert(key); return }
    if (this.mode === 'Command') { this.commandKey(key); return }
    if (key === 'Escape') {
      this.mode = 'Normal'; this.pending = ''; this.count = ''; this.anchor = null
      if (this.col >= this.line.length) this.move(this.row, this.col)
      return
    }
    if (/^[0-9]$/.test(key) && (key !== '0' || this.count) && !this.pending) {
      this.count = String(Math.min(999999, Number(this.count + key))); return
    }
    const prefix = this.pending
    const counted = !!this.count
    const n = Number(this.count) || 1
    if (!prefix && (key === 'g' || ((key === 'd' || key === 'c') && !this.anchor))) { this.pending = key; return }
    if (prefix === 'c' && key === 'i' && !counted) { this.pending = 'ci'; return }
    this.pending = ''; this.count = ''
    if (this.motion(prefix + key, n, counted)) return
    if (this.anchor) {
      if ((key === 'd' || (!this.legacy && key === 'x')) && !counted && !prefix) this.visualDelete()
      else if (!prefix && !counted && key === ':') {
        this.range = [Math.min(this.row, this.anchor[0]), Math.max(this.row, this.anchor[0])]
        const first = Math.min(this.offsetOf(this.anchor), this.offset)
        const start = this.at(first)
        if (this.replayVersion >= 3) {
          if (this.mode === 'Visual line' && this.row >= this.anchor[0]) start[1] = 0
          // Ex leaves Visual mode. Its cursor rests on a character, even
          // when the selection endpoint was the virtual end of a line.
          this.mode = 'Normal'
        }
        this.move(...start)
        this.mode = 'Command'; this.command = ":'<,'>"; this.anchor = null
      } else if (!prefix && !counted && (key === '>' || key === '<')) this.shiftSelection(key === '>')
      else if (!prefix && !counted && (key === 'v' || key === 'V')) {
        const shape = key === 'V' ? 'Visual line' : 'Visual'
        if (this.mode === shape) { this.mode = 'Normal'; this.anchor = null; this.move(this.row, this.col) }
        else this.mode = shape
      } else this.unsupported(prefix + key)
      return
    }
    if ((prefix === 'c' || prefix === 'ci') && key === 'w' && !counted) { this.changeWord(prefix === 'ci'); return }
    const op = prefix + key
    if (op === 'x' || op === 'dd' || (op === 'dw' && !counted) ||
        (!this.legacy && (op === 'd0' || op === 'd$' || op === 'D'))) {
      this.deleteNormal(op === 'D' ? 'd$' : op, n)
      return
    }
    if (!this.legacy && op === '.') { this.repeatChange(counted ? n : undefined); return }
    if (prefix) { this.unsupported(op); return }
    if (key === 'Ctrl-u' || key === 'Ctrl-d') { this.halfScroll(key === 'Ctrl-d', counted ? n : 0); return }
    if (key === 'Ctrl-e' || key === 'Ctrl-y') { this.scroll(n * (key === 'Ctrl-e' ? 1 : -1)); return }
    if (key === 'n' || key === 'N') { this.find(this.direction * (key === 'n' ? 1 : -1), n); return }
    if (counted) { this.unsupported(n + key); return }
    switch (key) {
      case 'i': case 'a': this.startInsert(key === 'a'); break
      case 'u': case 'Ctrl-r': this.restore(key === 'Ctrl-r'); break
      case 'V': case 'v':
        this.anchor = [this.row, this.col]; this.mode = key === 'V' ? 'Visual line' : 'Visual'; break
      case ':': case '/': case '?': this.range = null; this.mode = 'Command'; this.command = key; break
      default: this.unsupported(key)
    }
  }
}

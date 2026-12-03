import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { course, stages } from '../src/course.ts'
import { guidance } from '../src/keyboard.ts'

test('all 95 printable US characters resolve to the expected finger, home and opposite Shift', () => {
  // Independent answer sheet, including both legends on every punctuation key.
  const assignments = [
    ["1!qQaAzZ`~", 'left little', 'a'], ['2@wWsSxX', 'left ring', 's'],
    ['3#eEdDcC', 'left middle', 'd'], ['4$5%rRtTfFgGvVbB', 'left index', 'f'],
    ['6^7&yYuUhHjJnNmM', 'right index', 'j'], ['8*iIkK,<', 'right middle', 'k'],
    ['9(oOlL.>', 'right ring', 'l'], ["0)-_=+pP[{]}\\|;:'\"/?", 'right little', ';'],
    [' ', 'either thumb', 'Space']
  ]
  const all = new Set<string>()
  for (const [chars, finger, home] of assignments) for (const c of chars) {
    const guide = guidance(c)
    all.add(c)
    assert.equal(guide.finger, finger, c)
    assert.equal(guide.home, home, c)
    const shifted = /[A-Z~!@#$%^&*()_+{}|:"<>?]/.test(c)
    assert.equal(guide.shift, shifted ? (finger.startsWith('left') ? 'ShiftRight' : 'ShiftLeft') : '', c)
  }
  assert.equal(all.size, 95)
  const bases = "`1234567890-=[]\\;',./"
  const shifts = '~!@#$%^&*()_+{}|:"<>?'
  for (const [i, c] of [...shifts].entries()) assert.equal(guidance(c).base, bases[i])
  for (const key of ['Enter', 'Backspace', 'ShiftRight']) assert.equal(guidance(key).home, ';')
  assert.equal(guidance('ShiftLeft').home, 'a')
})

test('every stage runs, every introduction is practiced, and all prerequisites come earlier', () => {
  const taught = new Set<string>()
  const shiftedBases: Record<string,string> = { '?': '/', '"': "'", '!': '1', '%': '5', '$': '4', '+': '=' }
  assert.deepEqual(course.slice(0, 4).map(l => l.newKeys), [['f','j'], [' '], ['g'], ['d','k']])
  assert.deepEqual(course.slice(0, 3).map(l => l.target), ['fjfjfj', 'fj jf', 'fgf jfgf'])
  assert.deepEqual([...new Set(course.map(l => l.stage))], stages.map((_, i) => i))
  assert.equal(new Set(course.map(l => l.id)).size, course.length)
  for (const l of course) {
    assert(l.target.trim().length && l.instruction.length && l.title.length)
    const needed = new Set<string>()
    for (const c of l.target + (l.rehearsalKey ?? '')) {
      assert(c >= ' ' && c <= '~')
      if (/[A-Z]/.test(c)) { needed.add('Shift'); needed.add(c.toLowerCase()) }
      else if (c in shiftedBases) { needed.add('Shift'); needed.add(shiftedBases[c]); needed.add(c) }
      else needed.add(c)
    }
    for (const k of l.newKeys) { assert(!taught.has(k), l.id); assert(needed.has(k), l.id) }
    for (const k of l.prerequisites) assert(taught.has(k), l.id + ' needs ' + k)
    assert.deepEqual(new Set([...l.prerequisites, ...l.newKeys]), needed)
    l.newKeys.forEach(k => taught.add(k))
    if (l.kind === 'Speed passage') assert(l.target.length >= 100)
  }
  for (const k of "abcdefghijklmnopqrstuvwxyz 0123456789;,.?/'\"%!$-=+") assert(taught.has(k), k)
})

test('version 1 lesson identities and scoring content remain stable', () => {
  const v1 = course.filter(l => l.version === 1)
  // Freeze IDs, target bytes, lesson kind, sequence and taught keys for saved records.
  const data = v1.map(l => [l.id, l.stage, l.kind, l.newKeys, l.target, l.rehearsalKey])
  assert.equal(createHash('sha256').update(JSON.stringify(data)).digest('hex'), 'ec574acd56a931c67d0e6762f8658d010e43edb413bd2b0284419800c798b72a')
})

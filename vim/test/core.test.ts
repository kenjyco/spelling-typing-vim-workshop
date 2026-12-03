import test from 'node:test'
import assert from 'node:assert/strict'
import { Editor } from '../src/editor.ts'

function keys(e: Editor, ...keys: string[]) { for (const key of keys) e.press(key) }

test('missing initial: insertion gap, Escape, undo, redo, refusal and both endings', () => {
  for (const ending of ['wq', 'q!']) {
    const e = new Editor(['ake'])
    keys(e, 'i', 'c')
    assert.deepEqual([e.mode, e.col, e.lines], ['Insert', 1, ['cake']])
    keys(e, 'Escape', 'u')
    assert.deepEqual([e.mode, e.col, e.lines, e.dirty], ['Normal', 0, ['ake'], false])
    keys(e, 'Ctrl-r', ':', 'q', 'Enter')
    assert.match(e.message, /E37/)
    assert.deepEqual([e.col, e.lines, e.saved, e.closed], [0, ['cake'], ['ake'], false])
    keys(e, ':', ...ending, 'Enter')
    assert.deepEqual([e.closed, e.saved], [true, [ending === 'wq' ? 'cake' : 'ake']])
  }
})

test('word deletion preserves leading spaces, exclusive endpoint and line breaks', () => {
  const e = new Editor(['  red kite'], [0, 6])
  keys(e, '0', 'w', 'd')
  assert.deepEqual([e.pending, e.col, e.lines], ['d', 2, ['  red kite']])
  keys(e, 'w')
  assert.deepEqual([e.lines, e.col], [['  kite'], 2])
  const edge = new Editor(['  red', 'kite'], [0, 2])
  keys(edge, 'd', 'w')
  assert.deepEqual([edge.lines, edge.col], [['  ', 'kite'], 1])
})

test('five-row tree list retains cursor until scrolled out', () => {
  const e = new Editor('ash bay elm fir oak pine reed yew'.split(' '), [1, 0])
  keys(e, 'Ctrl-y')
  assert.deepEqual([e.top, e.row], [0, 1])
  keys(e, 'Ctrl-e')
  assert.deepEqual([e.visible, e.row], [['bay','elm','fir','oak','pine'], 1])
  keys(e, 'Ctrl-e')
  assert.deepEqual([e.visible, e.row], [['elm','fir','oak','pine','reed'], 2])
})

test('linewise selection exposes both endpoints, cancels or deletes', () => {
  for (const ending of ['Escape', 'd']) {
    const e = new Editor(['north','rain','wind','south'], [1, 1])
    keys(e, 'V', 'j')
    assert.deepEqual([e.anchor, e.row, e.col, e.mode], [[1,1], 2, 1, 'Visual line'])
    keys(e, ending)
    assert.deepEqual([e.mode, e.lines, e.row, e.col], ending === 'd'
      ? ['Normal', ['north','south'], 1, 0] : ['Normal', ['north','rain','wind','south'], 2, 1])
  }
})

test('unsupported input and bad Ex syntax cannot partially edit or close the practice copy', () => {
  for (const input of [':s/a/z/g|q',':%s/a.*/bad/',':w elsewhere',':!date',':source settings','Q','dZ','ciZ']) {
    const e = new Editor(['aaa','bbb'])
    keys(e,...input)
    if (input.startsWith(':')) e.press('Enter')
    assert.deepEqual([e.lines,e.saved,e.closed,e.dirty,e.pending],[['aaa','bbb'],['aaa','bbb'],false,false,''])
    assert.match(e.message,/Unsupported/)
  }
})
test('insert grouping, Backspace, saved revision and redo after branching', () => {
  const e = new Editor(['red kite'], [0,4])
  keys(e,'c','i','w','b','x','Backspace','i','r','d','Escape',':','w','Enter')
  assert.deepEqual(e.saved,['red bird']); assert.equal(e.dirty,false)
  keys(e,'u'); assert.deepEqual(e.lines,['red kite']); assert.equal(e.dirty,true)
  keys(e,'Ctrl-r'); assert.equal(e.dirty,false)
  keys(e,'u','x','Ctrl-r'); assert.deepEqual(e.lines,['red ite']); assert.match(e.message,/newest/)
})
test('search cancel, no match, empty previous search, and unsupported patterns', () => {
  const e = new Editor(['cold cold'])
  keys(e,'/','z','Escape'); assert.equal(e.search,''); assert.equal(e.col,0)
  keys(e,'n'); assert.match(e.message,/No previous/)
  keys(e,'/','z','Enter'); assert.match(e.message,/not found/); assert.equal(e.col,0)
  keys(e,'/','.','Enter'); assert.match(e.message,/Unsupported/); assert.equal(e.search,'z')
  keys(e,'/',...'cold','Enter'); assert.equal(e.col,5)
  keys(e,'/','Enter'); assert.equal(e.col,0)
})
test('motion boundaries, preferred column and cancellation of counts/operators', () => {
  const e = new Editor(['abcd','','abcdef'], [0,3])
  keys(e,'l','k','j'); assert.deepEqual([e.col,e.preferred],[0,3])
  keys(e,'j'); assert.equal(e.col,3)
  keys(e,'$','k','k','j','j'); assert.equal(e.col,5)
  keys(e,'9','9','d','Escape','h'); assert.deepEqual([e.pending,e.count,e.col,e.dirty],['','',4,false])
})

test('new delete operators use inclusive end and exclusive start', () => {
  const e = new Editor(['   fog  '],[0,3])
  keys(e,'d','0')
  assert.deepEqual([e.text,e.col],['fog  ',0])
  keys(e,'u','Ctrl-r','l','d','$')
  assert.deepEqual([e.text,e.col],['f',0])
  keys(e,'u')
  assert.deepEqual([e.text,e.col],['fog  ',1])
  keys(e,'Ctrl-r','d','Escape','l')
  assert.deepEqual([e.text,e.col,e.pending],['f',0,''])
})

test('dot leaves each deferred transaction intact and explains the limit', () => {
  for (const route of [
    ['i','a','b','Escape'], ['a','Escape'], ['c','i','w','q','Escape'],
    ['v','l','x'], ['V','d'], ['v','>']
  ]) {
    const e = new Editor(['blue moon','east'])
    keys(e,'x',...route)
    const before = e.stateStamp()
    keys(e,'.')
    assert.equal(e.stateStamp(),before)
    assert.match(e.message,/Unsupported here · dot-repeat for/)
  }
  const e = new Editor(['one two three'])
  keys(e,'d','w','2','.')
  assert.equal(e.text,'two three')
  assert.match(e.message,/counted dw/)
  keys(e,'.')
  assert.equal(e.text,'three')
})

test('number command uses exact allowlisted spellings and can be cancelled', () => {
  const e = new Editor(['rain'])
  for (const [command,value] of [[':set nu',true],[':set nonu',false],[':set number',true],[':set nonumber',false]] as const) {
    keys(e,...command,'Enter')
    assert.equal(e.numbered,value)
  }
  keys(e,...':set nu','Escape')
  assert.equal(e.numbered,false)
  keys(e,...':set nu|q','Enter')
  assert.match(e.message,/Unsupported/)
  assert.deepEqual([e.numbered,e.closed],[false,false])
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { Attempt } from '../src/attempt.ts'
import { course } from '../src/course.ts'
import { interpret } from '../src/input.ts'
import { historyFor, progression, readHistory, reset, save, defaults, repeatRequired } from '../src/progress.ts'

function type(a: Attempt, line: string, now = 0) { for (const c of line) a.insert(c, now) }

test('correcting before Enter preserves first-pass, insertion and deletion evidence', () => {
  const a = new Attempt(course[1])
  a.backspace(0)
  type(a, 'fj jj')
  a.backspace(8000)
  a.insert('f', 12000)
  a.submit(15000)
  const r = a.summary()
  assert.equal(r.status, 'completed')
  assert.equal(r.firstMatch, true)
  assert.equal(r.finalMatch, true)
  assert.equal(r.accuracy, 80)
  assert.equal(r.insertions, 6)
  assert.deepEqual(r.errors, { f: 1 })
  assert.deepEqual([r.backspaces, r.deletions, r.repairs], [2,1,1])
  assert.deepEqual(a.submissions, ['fj jf'])
  assert.equal(r.activeMs, 15000)
  assert.equal(r.corrected, 4)
})

test('empty, extra, wrong-case and literal-space mismatches stay submitted', () => {
  for (const value of ['', 'fj  jf', 'Fj jf', 'fj jf ']) {
    const a = new Attempt(course[1])
    type(a, value)
    a.submit(12)
    assert.equal(a.phase, 'submitted')
    a.backspace(18)
    type(a, a.lesson.target, 20)
    a.stop(25)
    const r = a.summary()
    assert.deepEqual(a.submissions, [value])
    assert.equal(r.finalMatch, false)
    assert.equal(r.status, 'submitted')
    assert.equal(r.activeMs, value ? 12 : 0)
    if (value === 'fj jf ') assert.equal(r.errors['past end'], 1)
  }
})

test('gross counts direct insertions once, effective counts target once, time excludes breaks once', () => {
  const l = course.at(-1)!
  const a = new Attempt(l)
  a.insert('x', 9000)
  a.backspace(11000)
  a.pause(12000, 'focus')
  a.pause(13000, 'break')
  a.insert('z', 13050)
  a.backspace(13100)
  a.submit(14000)
  assert.equal(a.draft, '')
  assert.equal(a.submissions.length, 0)
  a.resume(42000)
  a.resume(43000)
  type(a, l.target, 44000)
  a.submit(99000)
  a.stop(105000)
  const r = a.summary()
  assert.deepEqual([r.activeMs,r.wallMs,r.breaks,r.focusPauses], [60000,90000,1,1])
  assert.equal(r.gross, (l.target.length + 1)/5)
  assert.equal(r.corrected, l.target.length/5)
  assert.equal(r.accuracy, (l.target.length-1)/l.target.length*100)
})

test('retries of a position do not inflate first-pass statistics', () => {
  const a = new Attempt(course[0])
  type(a,'ff')
  a.backspace(5)
  a.insert('x', 5)
  a.backspace(5)
  a.insert('j', 5)
  a.backspace(5)
  a.stop(30)
  const r = a.summary()
  assert.equal(r.accuracy, 50)
  assert.deepEqual(r.errors, {j: 2})
  assert.equal(r.repairs, 2)
  assert.equal(r.deletions, 3)
})

test('first accepted edit starts timing, including a miss, after idle and excluded inputs', () => {
  const a = new Attempt(course[0])
  a.pause(100, 'focus')
  a.exclude('paste')
  a.insert('Ω', 200)
  assert.equal(a.phase, 'ready')
  assert.equal(a.start, null)
  a.insert('x', 9000)
  assert.equal(a.start, 9000)
  a.backspace(9500)
  type(a, a.lesson.target, 9800)
  a.submit(10000)
  assert.equal(a.elapsed(60000), 1000)
  assert.equal(a.summary().wallMs, 1000)
  assert.equal(a.summary().errors.f, 1)
})

test('zero time, stop and exceptional input withhold rates for measured attempts', () => {
  for (const condition of ['zero','stop','paste','composition','repeat','replacement','unsupported input'] as const) {
    const a = new Attempt(course[1])
    if (condition === 'stop') {
      a.insert('f', 10)
      a.pause(15, 'break')
      a.stop(30)
      assert.equal(a.summary().activeMs, 5)
    } else {
      if (condition !== 'zero') a.exclude(condition)
      type(a, a.lesson.target, 10)
      a.submit(condition === 'zero' ? 10 : 10000)
    }
    assert.equal(a.summary().corrected, null, condition)
    assert.equal(a.summary().gross, null, condition)
    assert.equal(a.summary().finalMatch, condition === 'stop' ? null : true)
  }
})

test('multiline Markdown preserves indentation, blank lines and trailing spaces or newline', () => {
  for (const target of ['# Note  \n\n  - item', '> line\n', '\n\n']) {
    const a = new Attempt({...course[0], target})
    for (const char of target) {
      if (char === '\n') a.submit(15)
      else a.insert(char, 15)
      assert.equal(a.phase, 'active')
      assert.equal(a.submissions.length, 0)
    }
    assert.equal(a.draft, target)
    a.submit(30)
    assert.deepEqual(a.submissions, [target])
    assert.equal(a.summary().status, 'completed')
    assert.equal(a.summary().activeMs, 15)
    a.submit(60)
    assert.deepEqual(a.submissions, [target])
  }
})

test('direct keys, navigation, shortcuts, held keys, composition and replacement', () => {
  const key = (key: string, fields = {}, selected = false) => interpret({ key, ctrlKey:false, altKey:false, metaKey:false, repeat:false, keyCode:0, isComposing:false, ...fields }, selected)
  for (const k of [' ', 'A', '?']) assert.deepEqual(key(k), {type:'insert', char:k})
  for (const k of ['Tab','ArrowLeft','Shift','Escape']) assert.equal(key(k).type, 'native')
  assert.equal(key('r',{metaKey:true}).type, 'native')
  assert.equal(key('f',{ctrlKey:true}).type, 'native')
  assert.equal(key('Enter').type,'submit')
  assert.equal(key('Backspace').type,'backspace')
  assert.deepEqual(key('Backspace',{repeat:true}),{type:'exclude',reason:'repeat'})
  assert.deepEqual(key('e',{isComposing:true}),{type:'exclude',reason:'composition'})
  assert.deepEqual(key('f',{},true),{type:'exclude',reason:'replacement'})
})

test('summary-only local records survive reopening, independent writers, corruption and selective reset', () => {
  const storage = new Map<string,string>()
  const db = { get length(){return storage.size}, key:(i:number)=>[...storage.keys()][i],
    getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>storage.set(k,v),removeItem:(k:string)=>storage.delete(k) } as Storage
  const a = new Attempt(course[0])
  a.backspace(0)
  a.stop(2)
  const legacy = {schema:1,id:'a',date:0,result:{...a.summary(), timed:false, activeMs:null, wallMs:null}}
  db.setItem('typing-workshop/v1/a', JSON.stringify(legacy))
  const b = new Attempt(course[0])
  type(b, b.lesson.target)
  b.submit(10)
  for (const id of ['b','c']) save(db, {schema:2,id,date:1,result:b.summary()})
  db.setItem('typing-workshop/v1/7',JSON.stringify({schema:1,id:7,date:1,result:b.summary()}))
  db.setItem('typing-workshop/v1/broken','{}')
  db.setItem('typing-workshop/v1/truncated','{')
  db.setItem('another-app','keep')
  const records = historyFor(readHistory(db),course[0])
  assert.equal(records.length,3)
  assert.equal(progression(records.slice(0,1)).revisit,true)
  assert.equal(progression(records.slice(0,1)).practiced,false)
  assert.deepEqual(progression(records),{consistent:true,completed:true,encountered:true,practiced:true,repeated:true,revisit:false})
  assert.deepEqual(historyFor(records,{...course[0],version:2}),[])
  assert(!db.getItem('typing-workshop/v2/attempt/b')!.includes(b.draft))
  assert.deepEqual(records[0], legacy)
  assert.equal(db.getItem('typing-workshop/v1/a'), JSON.stringify(legacy))
  reset(db)
  assert.equal(db.length,1)
  assert.equal(db.getItem('another-app'),'keep')
})

test('deliberate repair keeps its observed miss and earns a repair-specific repeat signal', async () => {
  const { practiceErrors } = await import('../src/progress.ts')
  const l = course.find(l => l.kind === 'Correction practice')!
  const a = new Attempt(l)
  type(a, l.target.slice(0,-1) + 'x')
  a.submit(10)
  const checkpoint = a.summary()
  assert.equal(checkpoint.status, 'submitted')
  assert.equal(checkpoint.activeMs, 10)
  assert.equal(a.elapsed(14), 10)
  a.backspace(15)
  a.insert('p', 18)
  a.submit(20)
  const r = a.summary()
  assert.equal(r.repairDemonstrated,true)
  assert.equal(r.activeMs, 15)
  assert.equal(r.firstMatch, false)
  assert.equal(r.finalMatch, true)
  assert.equal(repeatRequired(r, {...defaults, gate:true, threshold:100}), false)
  assert.deepEqual(r.errors,{p:1})
  assert.deepEqual(practiceErrors(r,l),{})
  assert.deepEqual(practiceErrors({...r,errors:{p:2,m:1}},l),{p:1,m:1})
  const entry = {schema:1 as const,id:'first',date:20,result:r}
  assert.equal(progression([entry]).revisit,false)
  assert.equal(progression([entry,{...entry,id:'second'}]).consistent,true)
  const direct = new Attempt(l)
  type(direct, l.target)
  direct.submit(10)
  assert.equal(direct.summary().repairDemonstrated,false)
  assert.equal(direct.summary().status, 'submitted')
  assert.equal(repeatRequired(direct.summary(), {...defaults, gate:true}), true)
  assert.equal(progression([{...entry,result:direct.summary()}]).revisit,true)
})

test('the gate distinguishes exact agreement from observed first-pass accuracy', () => {
  const a = new Attempt(course[1])
  type(a, 'fj jj')
  a.backspace(1)
  a.insert('f', 2)
  a.submit(3)
  assert.equal(repeatRequired(a.summary(), defaults), false)
  assert.equal(repeatRequired(a.summary(), {...defaults, gate:true, threshold:80}), false)
  assert.equal(repeatRequired(a.summary(), {...defaults, gate:true, threshold:85}), true)
  const short = new Attempt(course[1])
  type(short, 'fj')
  short.submit(3)
  assert.equal(short.summary().accuracy, 100)
  assert.equal(repeatRequired(short.summary(), {...defaults, gate:true}), true)
})

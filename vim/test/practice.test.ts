import test from 'node:test'
import assert from 'node:assert/strict'
import { activities } from '../src/course.ts'
import { Practice, replay, grouped, counted, hintEvent, restartEvent } from '../src/practice.ts'
import { compact, enqueue, load, best, policy, legacyPrefix, recentLimit, pendingLimit, type Result } from '../src/progress.ts'
import { decode, routes } from './routes.ts'

const activity = (id: string) => activities.find(a => a.id === id)!
const play = (id: string, route: string) => replay(activity(id),decode(route))

test('all course routes auto-complete on their final action', () => {
  for (const a of activities) {
    const p = new Practice(a)
    for (const key of decode(routes[a.id])) {
      assert.equal(p.complete,false,a.id + ' completed before ' + key)
      p.apply(key)
    }
    assert.equal(p.complete,true,a.id)
  }
})
test('automatic goals distinguish state, command boundaries and live technique', () => {
  for (const [id, route] of [
    ['cake','ic'],['east','vl'],['east','2l:'],['east','2ld'],
    ['query',':%s/dew/dew/<CR>G7l'],['repeat','/mist<CR>jj'],['upsearch','3G6l1G6l3G6l'],
    ['whole','Vj<Esc>k2dd'],['phrase','v4l<Esc>05x'],['range','j:s/draft/final/<CR>j:s/draft/final/<CR>'],
    ['range',':s/draft/final/<CR>j:s/draft/final/<CR>V:s/nomatch/x/<CR>'],
    ['range',':s/draft/final/<CR>jV:s/draft/final/<CR>'],
    ['range',":'<,'>s/draft/final/<CR>"],
    ['range','Vj:s/draft/final/<CR>Vj:s/final/final/<CR>'],
    ['golf-weather','2ddx']
  ]) assert.equal(play(id,route).complete,false,id + ' ' + route)
  for (const route of ['Vjd','2dd']) assert.equal(play('golf-weather',route).complete,true)
  const already = new Practice({...activities[0],point:[0,2]})
  for (const key of ['z','l','d','Escape']) { already.apply(key); assert.equal(already.complete,false) }
})
test('a replay recreates corrections, modes, checkpoints, writes and no-op evidence', () => {
  const a = activity('recover')
  const keys = [hintEvent,...decode('hzix<BS>c<Esc>u<C-r>')]
  const p = replay(a,keys)
  assert.equal(p.complete,true)
  assert.equal(p.actions.length,10)
  assert.equal(keys.filter(counted).length,9)
  assert.deepEqual(p.actions.map(k => k.outcome).slice(0,4),['workshop','no-op','unsupported','changed'])
  assert.equal(p.actions.find(k => k.key === 'Backspace')!.context,'Insert')
  assert.equal(replay(a,p.actions.map(k => k.key)).editor.stateStamp(),p.editor.stateStamp())
  assert.equal(play('query','/dew<CR>').actions.at(-1)!.context,'Search')
  assert.equal(play('numbers',':set number<CR>').actions.at(-1)!.context,'Colon command line')
  const review = replay(a,[hintEvent,'Ctrl-v','Shift-Insert','z',restartEvent])
  assert.deepEqual(review.actions.map(a => a.outcome),['workshop','blocked','blocked','unsupported','workshop'])
  assert.equal(review.actions.filter(a => counted(a.key)).length,3)
})
class MemoryStorage {
  getItem(key: string) { return Object.hasOwn(this,key) ? Reflect.get(this,key) : null }
  setItem(key: string, value: string) { Reflect.set(this,key,value) }
  removeItem(key: string) { Reflect.deleteProperty(this,key) }
}
test('v1 counts survive read-through; v2 compaction bounds history and preserves both bests and cumulative counts', () => {
  const storage = new MemoryStorage() as unknown as Storage
  const a = activity('golf-weather')
  const old: Result = {id:'old',activity:a.id,version:1,policy,status:'complete',actions:3,assisted:false,
    comparable:true,activeMs:null,date:1,recommended:'east'}
  const original = JSON.stringify(old)
  storage.setItem(legacyPrefix + old.id, original)
  for (let i = 0; i < 30; i++) {
    const r = {...old, id:'new'+i, date:i+2, assisted:i%2===1, sequence:[...Array(i).fill('h'),...'Vjd'], actions:i+3}
    enqueue(storage,r)
    compact(storage)
    enqueue(storage,r) // Simulate a crash between the journal write and inbox removal.
    compact(storage)
  }
  const data = load(storage)
  assert.equal(storage.getItem(legacyPrefix + old.id),original)
  assert.equal(Object.keys(storage).length,2)
  assert.deepEqual(data.counts[a.id],{visits:31,completions:31})
  assert.equal(data.records.length,1+recentLimit+2)
  assert.equal(best(data.records,a,false),3)
  assert.equal(best(data.records,a,true),4)
  assert.deepEqual(data.records.find(r => r.id === 'new1')?.sequence,['h','V','j','d'])
})

test('an unavailable archiver cannot cause unbounded pending records', () => {
  const storage = new MemoryStorage() as unknown as Storage
  const base: Result = {id:'0',activity:'east',version:1,policy,status:'complete',actions:2,assisted:false,
    comparable:true,activeMs:null,date:1,recommended:'return',sequence:['l','l']}
  for (let i=0; i<pendingLimit; i++) enqueue(storage,{...base,id:String(i)})
  assert.throws(() => enqueue(storage,{...base,id:'overflow'}),/full/)
  compact(storage)
  assert.equal(load(storage).counts.east.completions,pendingLimit)
})

test('interrupted archive and delayed older records keep exact totals and chronological recent routes', () => {
  const storage = new MemoryStorage() as unknown as Storage
  const row = (i: number): Result => ({id:'r'+i,activity:'east',version:1,policy,status:'stopped',actions:1,
    assisted:false,comparable:true,activeMs:null,date:i,recommended:'east',sequence:['z']})
  enqueue(storage,row(1)); compact(storage)
  for (const i of [6,5,4,3,2,1]) enqueue(storage,row(i))
  compact(storage)
  assert.deepEqual(load(storage).counts.east,{visits:6,completions:0})
  assert.deepEqual(load(storage).records.map(r => r.id), ['r3','r4','r5','r6'])
  // This older, delayed attempt counts even though it never enters the recent
  // window. Its explicit receipt survives a crash before removal from pending.
  enqueue(storage,row(0)); compact(storage)
  enqueue(storage,row(0))
  assert.equal(load(storage).counts.east.visits,7)
  compact(storage)
  assert.equal(load(storage).counts.east.visits,7)
})

test('Visual deletion recognizes the selected span in either direction and Golf accepts alternate edits', () => {
  for (const route of ['v4ld','v4lx','4lv4hd','4lv4hx']) assert.equal(play('phrase',route).complete,true,route)
  for (const route of ['dw','v4l<Esc>0dw','3lv3hx']) assert.equal(play('phrase',route).complete,false,route)
  for (const route of ['Vjx','j$Vkx']) assert.equal(play('whole',route).complete,true,route)
  for (const route of ['dw','v3lx','4x']) assert.equal(play('golf-label',route).complete,true,route)
  assert.equal(play('query','/sun<CR>').complete,false)
})

test('completed, failed, cancelled and pending commands group without changing replay or score', () => {
  const keys = decode(':set number<CR>:set nu<CR>/sun<CR>?mist<CR>:qz<CR>/miss<CR>/mi<Esc>:<BS>/sux<BS>n')
  const a = {...activity('east'),fixture:'sun mist'}
  const p = replay(a,keys)
  assert.deepEqual(grouped(p.actions),[
    ':set number<Enter> · executed',':set nu<Enter> · executed','/sun<Enter> · executed',
    '?mist<Enter> · executed',':qz<Enter> · unsupported','/miss<Enter> · failed',
    '/mi<Escape> · cancelled',':<Backspace> · cancelled','/sun · pending'
  ])
  assert.equal(p.actions.filter(a => counted(a.key)).length,keys.length)
  assert.deepEqual(p.actions.map(a => a.key),keys)
  assert.equal(replay(a,keys).editor.stateStamp(),p.editor.stateStamp())
  const interleaved = replay(a,[...':set','Ctrl-f','é',...' nu','Enter','x',...':q','Enter'])
  assert.deepEqual(grouped(interleaved.actions),[':set · entered','Ctrl-F · unsupported','é · unsupported',
    ':set nu<Enter> · executed','x',':q<Enter> · failed'])
  assert.equal(grouped(play('sub',':%s/absent/x/<CR>').actions).at(-1),':%s/absent/x/<Enter> · failed')
})

test('dot executes one semantic change for one raw key, with prior replay rules preserved', () => {
  const a = {...activity('east'),fixture:'abcdef'}
  const keys = decode('2x.u<C-r>')
  const p = replay(a,keys)
  assert.deepEqual([p.editor.text,p.editor.col,p.actions.length],['ef',0,5])
  assert.deepEqual(p.actions.map(a => a.key),keys)
  const old = replay(a,decode('2x.:set nu<CR>'),1)
  assert.deepEqual([old.editor.text,old.editor.numbered],['cdef',false])
})

test('a correct buffer explains the missing Visual technique and offers a working recovery', () => {
  const p = play('phrase','dw')
  assert.equal(p.objectiveMet,true)
  assert.equal(p.complete,false)
  assert.equal(p.techniqueFeedback,'The resulting text is correct. This lesson is practicing Visual selection. Press u to restore the text, then try the selection.')
  p.apply('u')
  assert.equal(p.editor.text,p.activity.fixture)
  assert.equal(p.techniqueFeedback,'')
  for (const key of 'v4lx') p.apply(key)
  assert.equal(p.complete,true)
  assert.equal(p.techniqueFeedback,'')
  const several = play('phrase','xxxxx')
  assert.equal(several.objectiveMet,true)
  assert.match(several.techniqueFeedback,/Restart/)
  assert.doesNotMatch(several.techniqueFeedback,/Press u/)
  assert.equal(play('phrase','x').techniqueFeedback,'')
  assert.equal(play('golf-label','dw').complete,true)
})

test('literal Visual substitutions preserve the supplied prefix, raw score and historical replay', () => {
  const a = {...activity('inside'), fixture:'amber amber\nother amber',point:[0,8] as [number,number]}
  const keys = decode('v:s/amber/blue<CR>')
  const p = replay(a,keys)
  assert.equal(p.editor.text,'blue amber\nother amber')
  assert.equal(p.editor.search,'amber')
  assert.deepEqual(p.actions.map(a => a.key),keys)
  assert.equal(p.keyCount,keys.length)
  assert.deepEqual(grouped(p.actions),['v',":'<,'>s/amber/blue<Enter> · executed"])
  for (const version of [1,2] as const) {
    const old = replay(a,keys,version)
    assert.equal(old.editor.text,a.fixture)
    assert.equal(old.actions.at(-1)?.command?.status,'unsupported')
    assert.equal(replay(a,decode('v:s/amber/blue/<CR>'),version).editor.text,p.editor.text)
  }
})

test('unsupported Visual substitutions reject the entire input before changing any line or the search', () => {
  for (const command of ['s/am.er/blue', 's/amber/blue/i', 's//blue', 's/amber/b&', 's/amber/blue/g|q', 's#amber#blue#']) {
    const p = play('range','/draft<CR>Vk:' + command + '<CR>')
    assert.equal(p.editor.text,p.activity.fixture)
    assert.equal(p.editor.dirty,false)
    assert.equal(p.editor.search,'draft')
    assert.equal(p.actions.at(-1)?.command?.status,'unsupported')
  }
})

test('Enter in a recorded motion uses the rules that counted the original key', () => {
  const a = activity('end')
  for (const version of [1,2,3] as const) {
    const p = replay(a,['Enter','$'],version)
    const historical = version < 3
    assert.deepEqual(p.actions[0], {key:'Enter', context:'Normal', changed:!historical,
      outcome:historical ? 'unsupported' : 'changed'})
    assert.deepEqual([p.editor.row,p.editor.col], historical ? [0,3] : [1,13])
    assert.equal(p.complete,!historical)
    assert.equal(p.keyCount,2)
    assert.equal(p.editor.text,a.fixture)

    const insert = replay(a,['i','Enter','Escape'],version)
    assert.equal(insert.editor.text,'\n' + a.fixture)
    const command = replay(a,decode(':set number<CR>/shore<CR>'),version)
    assert.equal(command.editor.numbered,true)
    assert.deepEqual([command.editor.row,command.editor.col],[1,9])
    assert.deepEqual(grouped(command.actions),[':set number<Enter> · executed','/shore<Enter> · executed'])
  }
})

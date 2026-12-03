import test from 'node:test'
import assert from 'node:assert/strict'
import { activities, matches } from '../src/course.ts'
import { Editor } from '../src/editor.ts'
import { best, recommend, policy, type Result } from '../src/progress.ts'

import { routes, decode } from './routes.ts'

for (const a of activities) test(a.id + ' has a playable route through its checkpoints', () => {
  const e = new Editor(a.fixture.split('\n'), a.point)
  assert.ok(!matches(e,a,a.target) || a.steps.length)
  let step = 0
  for (const key of decode(routes[a.id])) {
    e.press(key)
    assert.doesNotMatch(e.message,/Unsupported/)
    const next = a.steps[step]
    if (next && (!next.key || next.key === key) && matches(e,a,next.target)) step++
  }
  assert.equal(step,a.steps.length)
  assert.ok(matches(e,a,a.target), JSON.stringify([e.lines,e.row,e.col,e.top]))
})

test('Golf accepts equivalent edits and rejects damage, pending operators and Insert', () => {
  const a = activities.find(a => a.id === 'golf-weather')!
  for (const sequence of ['Vjd','2dd','dddd','2ddx','2ddd','2ddi']) {
    const e = new Editor(a.fixture.split('\n'), a.point)
    for (const key of decode(sequence)) e.press(key)
    assert.equal(matches(e,a,a.target), ['Vjd','2dd','dddd'].includes(sequence))
  }
})
test('best and recommendation respect completion, assistance, comparability and versions', () => {
  const a = activities[0]
  const base: Result = {id:'t',activity:a.id,version:a.version,policy,status:'complete',actions:7,
    assisted:false,comparable:true,activeMs:null,date:1,recommended:'return'}
  const rows = [base,{...base,assisted:true,actions:4},{...base,comparable:false,actions:1},
    {...base,version:0,actions:2},{...base,policy:0,actions:3},{...base,status:'stopped' as const,actions:0}]
  assert.equal(best(rows,a,false),7); assert.equal(best(rows,a,true),4)
  assert.equal(recommend(rows),'return')
})
test('navigation alone gives no evidence of repeating a backward search', () => {
  const a = activities.find(a => a.id === 'upsearch')!
  const e = new Editor(a.fixture.split('\n'),a.point)
  let step = 0
  for (const key of decode('3G6l1G6l3G6l')) {
    e.press(key)
    const next = a.steps[step]
    if (next && (!next.key || next.key === key) && matches(e,a,next.target)) step++
  }
  assert.equal(step,0)
})

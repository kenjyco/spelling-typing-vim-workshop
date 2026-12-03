import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { Editor, type Point } from '../src/editor.ts'
import { activities } from '../src/course.ts'
import { decode, routes } from './routes.ts'

function compare(name: string, lines: string[], point: Point, sequence: string) {
  test(name + ' · ' + sequence, () => {
    const keys = decode(sequence)
    const output = execFileSync('python3',[fileURLToPath(new URL('observe.py',import.meta.url))],
      {input:JSON.stringify([lines,point,keys]),encoding:'utf8'})
    const e = new Editor(lines,point)
    for (const key of keys) e.press(key)
    assert.deepEqual([e.lines,e.row,e.col,e.top,e.top+e.visible.length,+e.dirty,+e.numbered], JSON.parse(output))
  })
}
for (const a of activities.filter(a => !a.target.closed)) compare(a.id,a.fixture.split('\n'),a.point,routes[a.id])

const list = ['ash','  bay','elm','fir','    oak','pine','reed','yew']
for (const keys of ['<C-y>','<C-e>','2<C-e>','7<C-e>','L','2H','2L','3<C-d><C-u>',
  '9<C-d>','3<C-d><C-d>','G<C-d>','G<C-u>','2<C-e><C-d>']) compare('window',list,[1,1],keys)
for (const keys of ['0','^','$','w','3w','2e','G','2gg','999G','gg','b','x','dw','cwZ<Esc>','ciwZ<Esc>',
  'aXY<Esc>u','aXY<Esc>u<C-r>','iX<CR>Y<Esc>u<C-r>','2dd','2ddu','2ddu<C-r>','Vjdu','Vjdu<C-r>','vljd','Vj>','Vj<'])
  compare('whitespace and history',['  red kite','','    wind','end'],[0,3],keys)
for (const keys of ['/sun<CR>','?sun<CR>','/sun<CR>nN','?sun<CR>N','/missing<CR>','/sun<Esc>','/sun<CR>//<CR>'])
  compare('search',['sun sun','sun'],[0,0],keys.replace('//','/'))
for (const keys of [':s/aa/x/<CR>',':%s/aa/x/g<CR>', 'Vj:s/aa/x/g<CR>', 'vlj:s/aa/x/g<CR>'])
  compare('literal range',['   aa aa',' aa','outer aa'],[0,3],keys)
compare('exclusive end at line break',['  red','kite'],[0,2],'dw')
compare('empty line',['','kite'],[0,0],'dw')
compare('short window midpoint',['a','b','c','d'],[0,0],'M')
for (const sequence of ['v$d','v$hd','v9ljd','vj$d','v$<Esc>','vjl:<Esc>','V$j<Esc>',
  'ciwZ<Esc>u','cwZ<Esc>u<C-r>','aXY<BS>Z<Esc>'])
  compare('selection and transactions',['  abc','    cd','  ','done'],[0,2],sequence)
for (const sequence of ['9G','10G','6j','Gll<C-d>','ll<C-u>'])
  compare('jump and scroll boundaries',Array.from({length:12},(_,i) => 'row ' + i),[0,0],sequence)
for (const sequence of ['/aa<CR>n','?aa<CR>N',':%s/a/x/<CR>n'])
  compare('overlapping literals and last pattern',['aaaaa','aa'],[0,0],sequence)
for (const sequence of ['iX<BS><Esc>','i<Esc>',':s/aa/aa/<CR>','V<','ciwaa<Esc>','iX<BS><Esc>u'])
  compare('dirty after equivalent edits',['aa'],[0,0],sequence)
for (const sequence of [':s/a/b/<CR>u',':s/a/b/<CR>u<C-r>','?a<CR>:%s/a/b/<CR>n'])
  compare('substitution history and reverse search',[' aa aa','a',' aa'],[0,4],sequence)

for (const keys of ['<CR>', '2<CR>', 'G$<CR>', 'V<CR>d'])
  compare('Enter as a line motion',['abc','  def','   '],[0,1],keys)

const note = ['  red kite', 'wind  ', '', '   ', ' mist dew', 'last']
for (const route of ['v2lx','v2lxu','v2lxu<C-r>','v$jx','Vjx','Vjxu','Vjxu<C-r>',
  'd$','D','d$u','d$u<C-r>','2D','2d$u<C-r>','99d$','d0','2d0','d0u','d0u<C-r>',
  'd<Esc>l','2d<Esc>x','0d0','3Gd$','3Gvx','G$vx','G2D',
  ':set nu<CR>',':set nu<CR>:set nonu<CR>',':set number<CR>:set nonumber<CR>',':set nu<Esc>'])
  compare('owner command boundaries',note,[0,4],route)
for (const route of ['2d$','2d$u','2d$u<C-r>','2D','2D.u','3G2d$','3Gd0','4Gd0',
  '$d0','jd$','G$d$','Vj<Esc>','jVkkx','4Gv$x'])
  compare('line and whitespace boundaries',note,[0,1],route)
for (const route of ['2xj.','2xj3.','2xj3.G0.','xj.u','xj.u<C-r>',
  'dd.','2dd.','dwj.','d0j$.','d$j.','2D.','x0d0ll.','dd3GxG.',
  'xG2Dgg.','xd<Esc>j.','xu.','x/sun<Esc>j.', 'x:set nu<CR>j.',
  'x:s/red/ruby/<CR>G.','Vj>j.','Vj>j2.','Vj>G$.u','Vj>G$.u<C-r>',
  'Vj<j.','Vj>G.gg.'])
  compare('semantic dot repeat',note,[0,4],route)
for (const route of ['2ddG.', 'xG2ddgg.', 'G2dd', 'jVggxu', 'jVggxu<C-r>', 'jVgg>u', 'jVgg>u<C-r>'])
  compare('reverse selection and EOF repeat',[' abc','  c','!'],[0,0],route)
for (const route of ['xjd0u','xjd0uu','xjd0u<C-r>','xjxu','xjvxu','xjdwu','xjd$u','xj2Du',
  'jd0u<C-r>', 'xjxu<C-r>', 'xjd0uu<C-r><C-r>'])
  compare('empty deletion undo boundary',['ab',''],[0,0],route)

const colors = ['  amber amber', '', 'middle', '  amber amber', 'outer amber']
for (const route of ['V:s/amber/blue<CR>', 'V:s/amber/blue/<CR>', 'vl:s/amber/blue<CR>',
  'v3j:s/amber/blue/g<CR>', '3jV3k:s/amber/blue<CR>', 'V3j:s/amber/<CR>',
  'V3j:s/amber/blue<CR>u', 'V3j:s/amber/blue<CR>u<C-r>',
  'V3j:s/amber/amber<CR>', 'jV:s/amber/blue<CR>', 'jVj:s/amber/blue<CR>',
  'Vj:s/missing/blue<CR>', 'V:<Esc>', 'v$:<Esc>', 'G$Vk:s/missing/blue<CR>',
  '?amber<CR>Vk:s/amber/blue<CR>n', 'V3j:s/amber/blue<CR>N'])
  compare('Visual line addresses and optional delimiter',colors,[0,6],route)

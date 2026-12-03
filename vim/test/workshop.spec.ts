import { test, expect, chromium, type Page } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { activities } from '../src/course.ts'
import { decode, routes } from './routes.ts'
import { prefix, legacyPrefix } from '../src/progress.ts'

const btn = (p: Page, name: string) => p.getByRole('button', {name,exact:true})
const field = (p: Page) => p.getByRole('textbox', {name:'Vim practice editor'})
async function open(p: Page, id: string) {
  const a = activities.find(a => a.id === id)!
  await p.locator('#stage').selectOption(a.stage)
  await p.getByRole('navigation').getByRole('button',{name:a.title}).click()
  await expect(field(p)).toBeFocused()
}
async function keys(p: Page, sequence: string) {
  for (const key of decode(sequence)) {
    if (key.length === 1) await p.keyboard.press(key === ' ' ? 'Space' : key)
    else await p.keyboard.press(key.replace('Ctrl-','Control+'))
  }
}
async function rows(p: Page) {
  return p.evaluate(prefix => {
    const result = Object.keys(localStorage).filter(k => k.startsWith(prefix)).flatMap(k => {
      const entry = JSON.parse(localStorage[k])
      return entry.recent ?? [entry]
    })
    return [...new Map(result.map(r => [r.id,r])).values()]
  },prefix)
}
for (const stage of new Set(activities.map(a => a.stage))) {
  test('play every activity in ' + stage, async ({page}) => {
    await page.goto('/')
    for (const a of activities.filter(a => a.stage === stage)) {
      await open(page, a.id); await keys(page,routes[a.id])
      await expect(page.locator('.readout')).toContainText('Objective reached.')
    }
  })
}
test('Golf compares equivalent routes, counts mistakes and locks each completion once', async ({page}) => {
  await page.goto('/'); await open(page,'golf-weather')
  await keys(page,'zVjd')
  await expect(page.locator('.readout')).toContainText('Objective reached')
  await keys(page,'x') // The completed copy is frozen.
  expect((await rows(page))[0]).toMatchObject({actions:4,sequence:['z','V','j','d'],assisted:false,status:'complete'})
  await btn(page,'Try again').click(); await keys(page,'2dd')
  await expect(page.locator('.journal div').last()).toContainText('3')
  await btn(page,'Show hint').click(); await btn(page,'Try again').click(); await keys(page,'Vjd')
  const saved = await rows(page)
  expect(saved).toHaveLength(3)
  expect(saved.find(r => r.assisted)).toMatchObject({sequence:['V','j','d'],actions:3})
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading',{name:'Find the beacon'})).toBeVisible()
  await expect(field(page)).toBeFocused()
})
test('Tab, blur, hidden tab, shortcuts, repeat, paste and composition', async ({page}) => {
  await page.goto('/'); await open(page,'cake')
  await page.keyboard.press('i')
  await field(page).dispatchEvent('keydown',{key:'x',repeat:true})
  await page.keyboard.press('Control+f')
  await expect(page.locator('.readout')).toContainText('Unsupported')
  await page.keyboard.press('Tab'); await expect(field(page)).not.toBeFocused()
  await page.keyboard.press('z'); await field(page).click()
  await field(page).dispatchEvent('paste'); await field(page).dispatchEvent('compositionstart')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(page.locator('.readout')).toContainText('paused')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.evaluate(() => {
    Object.defineProperty(document,'hidden',{configurable:true,value:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete (document as unknown as {hidden?:boolean}).hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await keys(page,'c')
  await expect(page.locator('.readout')).not.toContainText('Objective reached')
  await keys(page,'<Esc>')
  expect((await rows(page))[0]).toMatchObject({actions:4,sequence:['i','Ctrl-f','c','Escape'],comparable:false,status:'complete',activeMs:expect.any(Number)})
})
test('navigating away from a pending operator preserves its command, count and timing on focus', async ({page}) => {
  await page.clock.install()
  await page.goto('/'); await open(page,'golf-weather')
  await keys(page,'Vjd'); await page.getByLabel('Show live timer').check()
  await btn(page,'Try again').click(); await keys(page,'2d')
  await page.clock.fastForward(1000)
  await page.keyboard.press('Tab')
  await expect(field(page)).not.toBeFocused()
  await page.clock.fastForward(15000)
  await keys(page,'xz')
  await expect(page.locator('.status')).toContainText('2d')
  await field(page).click()
  await page.clock.fastForward(1000)
  await keys(page,'d')
  const timed = (await rows(page)).find(r => r.sequence.join('') === '2dd')
  expect(timed.sequence).toEqual(['2','d','d'])
  expect(timed.activeMs).toBeGreaterThanOrEqual(2000)
  expect(timed.activeMs).toBeLessThan(4000)
  expect(timed.elapsedMs - timed.activeMs).toBeGreaterThanOrEqual(14900)
})
test('confirmation scopes history reset and a nearby cursor stays open', async ({page}) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('unrelated/sentinel','keep'))
  await open(page,'east'); await keys(page,'l')
  await expect(page.locator('.readout')).not.toContainText('Objective reached')
  await keys(page,'l')
  await btn(page,'Reset Vim progress').click(); await btn(page,'Keep progress').click()
  expect(await rows(page)).toHaveLength(1)
  await btn(page,'Reset Vim progress').click(); await btn(page,'Erase Vim progress').click()
  await expect(page.locator('.journal')).toContainText('0 / 0')
  expect(await rows(page)).toHaveLength(0)
  expect(await page.evaluate(() => localStorage.getItem('unrelated/sentinel'))).toBe('keep')
})
test('same profile reopens v1 and v2 Golf history, replays the new route and preserves original best', async ({baseURL}) => {
  const dir = await mkdtemp(join(tmpdir(),'vim-workshop-profile-'))
  const launch = () => chromium.launchPersistentContext(dir,{baseURL,channel:process.env.VIM_BROWSER_CHANNEL})
  let context = await launch()
  try {
    let page = await context.newPage(); await page.goto('/')
    await page.evaluate(prefix => localStorage.setItem(prefix+'old',JSON.stringify({id:'old',activity:'golf-weather',
      version:1,policy:1,status:'complete',actions:3,assisted:false,comparable:true,activeMs:null,date:1,recommended:'east'})),legacyPrefix)
    await page.reload(); await open(page,'golf-weather'); await keys(page,'hzVjd')
    await context.close(); context = await launch()
    page = await context.newPage(); await page.goto('/'); await open(page,'golf-weather')
    await expect(page.locator('.journal')).toContainText('2 / 2')
    await expect(page.locator('.journal div').last()).toContainText('3')
    await page.getByText('Review saved attempts').click()
    await expect(page.locator('.saved-attempt')).toHaveCount(2)
    await expect(page.locator('.saved-attempt').first()).toContainText('Finished')
    await expect(page.locator('.saved-attempt').last()).toContainText('End time unavailable')
    await expect(page.locator('.saved-attempt').last().locator('details, pre')).toHaveCount(0)
    await expect(page.locator('.review .sequence')).toHaveText('h · z · V · j · d')
    await expect(page.locator('.replay')).toHaveText('north\nsouth')
    await expect(page.getByText(/earlier result stores the action count only/)).toBeVisible()
  } finally { await context.close(); await rm(dir,{recursive:true,force:true}) }
})
test('horizontal view follows a long insertion at narrow width', async ({page}) => {
  await page.setViewportSize({width:390,height:720})
  await page.goto('/'); await open(page,'cake'); await keys(page,'i'+'x'.repeat(70))
  const visible = await field(page).evaluate(element => {
    const caret = element.querySelector('.cursor')!.getBoundingClientRect()
    const bounds = element.getBoundingClientRect()
    return { scroll:element.scrollLeft, left:caret.left - bounds.left, right:bounds.right - caret.right, width:bounds.width }
  })
  expect(visible.scroll).toBeGreaterThan(0)
  expect(visible.left).toBeGreaterThanOrEqual(0)
  expect(visible.right).toBeGreaterThanOrEqual(0)
  expect(visible.width).toBeLessThan(390)
  await keys(page,'<Esc>0')
  expect(await field(page).evaluate(element => element.scrollLeft)).toBe(0)
})

test('paste chords alone exclude Golf comparability without capturing clipboard text', async ({page}) => {
  await page.goto('/')
  for (const chord of ['Meta+v','Meta+Shift+v','Control+Shift+v']) {
    await open(page,'golf-weather')
    await page.keyboard.press(chord)
    await keys(page,'2dd')
    const result = (await rows(page)).sort((a,b) => b.date - a.date)[0]
    expect(result.comparable).toBe(false)
    expect(result.actions).toBe(chord.startsWith('Meta') ? 3 : 4)
    expect(result.sequence.slice(1)).toEqual(['2','d','d'])
  }
})
test('wrong range and failed substitution keep lesson open', async ({page}) => {
  await page.goto('/'); await open(page,'range')
  await keys(page,':s/draft/final/<CR>j:s/draft/final/<CR>V:s/nomatch/x/<CR>')
  await expect(page.locator('.readout')).toContainText('Pattern not found')
  await expect(page.locator('.readout')).not.toContainText('Objective reached')
  expect(await rows(page)).toHaveLength(0)
})

test('archived completion survives later stops and remains marked in the sidebar', async ({page}) => {
  await page.goto('/'); await open(page,'east')
  await field(page).dispatchEvent('paste')
  await keys(page,'ll')
  for (let i=0; i<5; i++) {
    await open(page,'east')
    await keys(page,'z')
    await btn(page,'Restart').click()
  }
  await page.reload()
  await expect(page.getByRole('navigation').getByRole('button',{name:/Across the label completed/})).toBeVisible()
  await expect(page.locator('.journal')).toContainText('1 / 6')
  await expect(page.locator('.next button')).toContainText('Back to shore')
})
test('history limit ends a bounded attempt and retains every event through restart', async ({page}) => {
  await page.goto('/'); await open(page,'cake')
  await page.evaluate(() => {
    const editor = document.activeElement!
    for (let i=0; i<256; i++) editor.dispatchEvent(new KeyboardEvent('keydown',{key:'z',bubbles:true}))
  })
  await expect(page.locator('.readout')).toContainText('history is full')
  await keys(page,'i')
  const bounded = (await rows(page))[0]
  expect(bounded.actions).toBe(256)
  expect(bounded.sequence).toHaveLength(256)
  await btn(page,'Restart').click()
  await btn(page,'Show hint').click(); await field(page).focus()
  await keys(page,'i'); await btn(page,'Restart').click()
  expect((await rows(page)).find(r => r.assisted)).toMatchObject({actions:1,sequence:['[hint]','i','[restart]'],status:'stopped'})
})

test('without origin locks the bounded pending rows remain readable across tabs and reloads', async ({context,page}) => {
  await context.addInitScript(() => Object.defineProperty(navigator,'locks',{value:undefined,configurable:true}))
  await page.goto('/')
  const second = await context.newPage()
  await second.goto('/')
  await open(second,'golf-weather'); await keys(second,'2dd')
  await page.bringToFront()
  for (let i=0; i<16; i++) {
    await open(page,'east'); await keys(page,'ll')
  }
  await expect(page.getByText(/archive is full.*unsaved/)).toBeVisible()
  await expect(page.locator('.journal')).toContainText('16 / 16')
  await expect(page.getByText('Review attempts (includes unsaved)')).toBeVisible()
  await page.reload()
  await expect(page.locator('.journal')).toContainText('15 / 15')
  await open(page,'golf-weather')
  await expect(page.locator('.journal')).toContainText('1 / 1')
})

test('timer starts at the first captured key, freezes at success and survives navigation as a preference', async ({page}) => {
  await page.clock.install()
  await page.goto('/')
  const toggle = page.getByLabel('Show live timer')
  await toggle.check()
  await btn(page,'Show hint').click()
  await field(page).focus()
  for (const key of ['Shift','NumLock','FnLock']) await field(page).dispatchEvent('keydown',{key})
  await page.clock.fastForward(9000)
  await expect(page.locator('.clock')).toHaveText('0.0 s active')
  await keys(page,'z')
  await page.clock.fastForward(1500)
  await expect(page.locator('.clock')).toContainText(/1\.[5-9] s active/)
  await keys(page,'ll')
  await expect(page.locator('.readout')).toContainText('Objective reached')
  const result = (await rows(page))[0]
  expect(result).toMatchObject({actions:3, sequence:['[hint]','z','l','l'], assisted:true})
  expect(result.elapsedMs).toBeLessThan(3000)
  expect(result.activeMs).toBeGreaterThanOrEqual(1500)
  const finalTime = await page.locator('.clock').innerText()
  await page.clock.fastForward(5000)
  await expect(page.locator('.clock')).toHaveText(finalTime)
  await btn(page,'Try again').click()
  await expect(toggle).toBeChecked()
  await expect(page.locator('.clock')).toHaveText('0.0 s active')
  await open(page,'numbers')
  await expect(toggle).toBeChecked()
  await page.reload()
  await expect(toggle).toBeChecked()
})

test('hidden clock measures from a no-op, excludes unfocused time and retains wall time', async ({page}) => {
  await page.clock.install()
  await page.goto('/')
  await expect(page.getByLabel('Show live timer')).not.toBeChecked()
  await page.clock.fastForward(4500)
  await keys(page,'h')
  await page.clock.fastForward(1100)
  await page.keyboard.press('Tab')
  await page.clock.fastForward(5000)
  await page.clock.setSystemTime(new Date(await page.evaluate(() => Date.now() + 60000)))
  await keys(page,'z')
  await field(page).focus()
  await page.clock.fastForward(700)
  await keys(page,'ll')
  const result = (await rows(page))[0]
  expect(result).toMatchObject({sequence:['h','l','l'],actions:3,status:'complete',assisted:false})
  expect(result.activeMs).toBeGreaterThanOrEqual(1800)
  expect(result.activeMs).toBeLessThan(3000)
  expect(result.elapsedMs).toBeGreaterThanOrEqual(66800)
  await expect(page.locator('.clock')).toHaveCount(0)
})

test('human command history, raw scoring and technique are visible at narrow width', async ({page}) => {
  await page.setViewportSize({width:320,height:740})
  await page.goto('/'); await open(page,'query')
  await keys(page,'/sun<CR>/DEW<CR>?mis<Esc>:set nu<CR>/de')
  const recent = page.locator('article > .sequence')
  for (const summary of ['/sun<Enter> · executed','/DEW<Enter> · failed','?mis<Escape> · cancelled',
    ':set nu<Enter> · executed','/de · pending']) await expect(recent).toContainText(summary)
  await keys(page,'w<CR>')
  await expect(page.locator('.readout')).toContainText('Objective reached')
  await page.getByText('Review saved attempts').click()
  await expect(page.locator('.review .sequence')).toContainText('/dew<Enter> · executed')
  await page.getByText('Action details').click()
  const record = (await rows(page))[0]
  expect(record.actions).toBe(record.sequence.length)
  await expect(page.locator('.review li')).toHaveCount(record.actions)
  await open(page,'phrase')
  await keys(page,'dw')
  await expect(page.locator('.readout')).toHaveText('The resulting text is correct. This lesson is practicing Visual selection. Press u to restore the text, then try the selection.')
  await expect(page.locator('.journal')).toContainText('0 / 1')
  expect((await rows(page)).filter(r => r.activity === 'phrase')).toHaveLength(0)
  await keys(page,'u')
  await expect(field(page)).toContainText('very still pond')
  await expect(page.locator('.readout')).not.toContainText('resulting text is correct')
  await keys(page,'4lv4h')
  await expect(page.locator('.steps .done')).toHaveCount(1)
  await keys(page,'x')
  await expect(page.locator('.readout')).toContainText('Objective reached')
  const gap = await page.evaluate(() => document.querySelector('.controls')!.getBoundingClientRect().top -
    document.querySelector('.terminal')!.getBoundingClientRect().bottom)
  expect(gap).toBeGreaterThanOrEqual(8)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('old v2 raw sequence retains original meaning alongside a newly timed result', async ({page}) => {
  await page.goto('/')
  const bucket = prefix + 'golf-weather/1/1'
  const old = {id:'pre-fidelity',activity:'golf-weather',version:1,policy:1,status:'complete',actions:4,
    assisted:false,comparable:true,activeMs:null,date:2,recommended:'east',sequence:['V','j','x','d']}
  const receipt = JSON.stringify({visits:1,completions:1,recent:[old],bests:[old]})
  await page.evaluate(([key,json]) => localStorage.setItem(key,json),[bucket,receipt])
  await page.reload(); await open(page,'golf-weather')
  expect(await page.evaluate(key => localStorage.getItem(key),bucket)).toBe(receipt)
  await page.getByText('Review saved attempts').click()
  await expect(page.locator('.replay')).toHaveText('north\nsouth')
  await page.getByText('Action details').click()
  await expect(page.locator('.review li').nth(2)).toContainText('unsupported')
  await field(page).focus(); await keys(page,'Vjx')
  const saved = await rows(page)
  expect(saved.find(r => r.id === old.id)).toEqual(old)
  expect(saved.find(r => r.id !== old.id)).toMatchObject({actions:3,sequence:['V','j','x'],replayVersion:3,
    activeMs:expect.any(Number),elapsedMs:expect.any(Number)})
  await expect(page.locator('.journal')).toContainText('2 / 2')
})

test('one dot repeats a linewise shift and the saved raw history replays its undo and redo', async ({page}) => {
  await page.goto('/'); await open(page,'golf-weather')
  await keys(page,'Vj>j.')
  const lines = field(page).locator('.row code')
  expect(await lines.allTextContents()).toEqual(['north ','  rain ','    wind ','  south '])
  await keys(page,'u<C-r>')
  await btn(page,'Restart').click()
  const result = (await rows(page))[0]
  expect(result).toMatchObject({actions:7,status:'stopped',sequence:['V','j','>','j','.','u','Ctrl-r','[restart]']})
  await page.getByText('Review saved attempts').click()
  expect(await page.locator('.replay').textContent()).toBe('north\n  rain\n    wind\n  south')
})

test('stacked review compares retained routes and stops at narrow width after reload', async ({page}) => {
  await page.setViewportSize({width:320,height:740})
  await page.clock.install()
  await page.goto('/'); await open(page,'golf-weather')
  await keys(page,'2dd')
  await btn(page,'Try again').click()
  await keys(page,'Vjd')
  await btn(page,'Try again').click()
  await btn(page,'Show hint').click(); await field(page).focus()
  await keys(page,'dd.')
  await btn(page,'Try again').click()
  await keys(page,'2d')
  await page.clock.fastForward(3000)
  await btn(page,'Restart').click()
  const stopped = (await rows(page)).find(r => r.status === 'stopped')
  expect(stopped.endedAt - stopped.date).toBeGreaterThanOrEqual(3000)
  await page.reload(); await open(page,'golf-weather')
  await page.getByText('Review saved attempts').click()
  const cards = page.locator('.saved-attempt')
  await expect(cards).toHaveCount(4)
  await expect(cards.locator('.sequence')).toHaveText(['2 · d · [restart]', '[hint] · d · d · .', 'V · j · d', '2 · d · d'])
  await expect(cards.first()).toContainText('Stopped · Assisted · 2 Vim actions')
  await expect(cards.first()).toContainText('Objective open')
  await expect(cards.first()).toContainText('Pending 2d')
  await expect(cards.first().locator('time')).toHaveAttribute('datetime',new Date(stopped.endedAt).toISOString())
  await expect(cards.nth(1)).toContainText('Completed · Assisted · 3 Vim actions')
  await expect(cards.nth(2)).toContainText('Completed · Unassisted · 3 Vim actions')
  await expect(cards.nth(2)).toContainText('Objective reached')
  await expect(cards.nth(2).locator('.replay')).toHaveText('north\nsouth')
  await cards.nth(2).locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(cards.nth(2).locator('li')).toHaveCount(3)
  await expect(cards.locator('details[open]')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('Visual substitution without a final slash completes the range lesson and replays every key', async ({page}) => {
  await page.goto('/'); await open(page,'range')
  await keys(page,'jVk:')
  await expect(page.locator('.status code')).toHaveText(":'<,'>")
  await keys(page,'s/draft/final<CR>')
  await expect(page.locator('.readout')).toContainText('Objective reached')
  await page.getByText('Review saved attempts').click()
  await expect(page.locator('.review .sequence')).toHaveText("j · V · k · :'<,'>s/draft/final<Enter> · executed")
  await expect(page.locator('.replay')).toHaveText('draft map\nfinal tide\nfinal sky')
  const [result] = await rows(page)
  expect(result.sequence).toEqual(decode('jVk:s/draft/final<CR>'))
  expect(result.actions).toBe(result.sequence.length)
})

test('an incomplete historical record leaves all available evidence reviewable', async ({page}) => {
  await page.goto('/')
  const old = {id:'older-fixture',activity:'numbers',version:0,policy:1,status:'stopped',actions:1,
    assisted:false,comparable:true,activeMs:null,date:1e30,recommended:'numbers',sequence:['V']}
  await page.evaluate(([key,json]) => localStorage.setItem(key,json),
    [prefix+'numbers/0/1',JSON.stringify({visits:1,completions:0,recent:[old],bests:[]})])
  await page.reload(); await open(page,'numbers')
  await keys(page,'Vj'); await btn(page,'Restart').click()
  await keys(page,':set nu<CR>')
  await page.getByText('Review saved attempts').click()
  const cards = page.locator('.saved-attempt')
  await expect(cards).toHaveCount(3)
  await expect(cards.first()).toContainText('Line numbers on')
  await expect(cards.nth(1)).toContainText('Selection starts at Ln 1, Col 1')
  await expect(cards.last()).toContainText('End time unavailable')
  await expect(cards.last().locator('time')).toHaveCount(0)
  await expect(cards.last()).toContainText('Replay unavailable for the recorded version')
  await cards.last().getByText('Recorded events').click()
  await expect(cards.last().locator('li')).toHaveText('V')
  await expect(page.locator('.journal')).toContainText('1 / 2')
})

test('reopening stopped historical attempts preserves the original journal and current Enter still advances', async ({page}) => {
  await page.goto('/')
  const bucket = prefix + 'end/1/1'
  const recent = [1,2].map(version => ({id:'old-' + version, activity:'end', version:1, policy:1,
    status:'stopped', replayVersion:version, actions:2, sequence:['Enter','$'], assisted:false, comparable:true,
    date:1000 * version, endedAt:1000 * version + 250, activeMs:200, elapsedMs:250, recommended:'end'}))
  const original = JSON.stringify({visits:2, completions:0, recent, bests:[]})
  await page.evaluate(([key,value]) => localStorage.setItem(key,value),[bucket,original])
  for (let visit=0; visit<2; visit++) {
    await page.reload(); await open(page,'end')
    await page.getByText('Review saved attempts').click()
    const cards = page.locator('.saved-attempt')
    await expect(cards).toHaveCount(2)
    for (const [i,record] of recent.toReversed().entries()) {
      const card = cards.nth(i)
      await expect(card).toContainText('Recorded · Stopped · Unassisted · 2 Vim actions')
      await expect(card).toContainText('Replay · Objective open · Normal · Ln 1, Col 4')
      await expect(card.locator('time')).toHaveAttribute('datetime',new Date(record.endedAt).toISOString())
      await card.getByText('Action details').click()
      await expect(card.locator('li')).toHaveText(['Enter · Normal · unsupported','$ · Normal · changed'])
    }
    await expect(page.locator('.journal')).toContainText('0 / 2')
    expect(await page.evaluate(() => ({...localStorage}))).toEqual({[bucket]:original})
  }
  await field(page).focus(); await keys(page,'<CR>$')
  await expect(page.locator('.readout')).toContainText('Objective reached')
  await expect(page.locator('.saved-attempt').first()).toContainText('Replay · Objective reached · Normal · Ln 2, Col 14')
  const saved = await rows(page)
  expect(saved).toHaveLength(3)
  expect(saved).toContainEqual(expect.objectContaining({status:'complete', actions:2, sequence:['Enter','$'], replayVersion:3}))
  await keys(page,'<CR>')
  const next = activities[activities.findIndex(a => a.id === 'end') + 1]
  await expect(page.getByRole('heading',{name:next.title})).toBeVisible()
  expect(await rows(page)).toHaveLength(3)
})

test('review preserves the recorded status when replay metadata is unknown or the outcome disagrees', async ({page}) => {
  await page.goto('/')
  const bucket = prefix + 'end/1/1'
  const base = {activity:'end',version:1,policy:1,status:'stopped',actions:2,sequence:['Enter','$'],
    assisted:false,comparable:true,activeMs:null,date:1,recommended:'end'}
  const original = JSON.stringify({visits:4,completions:0,bests:[],recent:[
    {...base,id:'untagged'}, {...base,id:'null',replayVersion:null}, {...base,id:'future',replayVersion:99},
    {...base,id:'disagrees',replayVersion:3}
  ]})
  await page.evaluate(([key,value]) => localStorage.setItem(key,value),[bucket,original])
  await page.reload(); await open(page,'end'); await page.getByText('Review saved attempts').click()
  const card = (id: string) => page.locator('[aria-labelledby="attempt-' + id + '"]')
  await expect(card('untagged')).toContainText('Replay · Objective open · Normal · Ln 1, Col 4')
  for (const id of ['null','future']) {
    await expect(card(id)).toContainText('Replay unavailable for the recorded version')
    await card(id).getByText('Recorded events').click()
    await expect(card(id).locator('li')).toHaveText(['Enter','$'])
  }
  await expect(card('disagrees')).toContainText('Recorded · Stopped')
  await expect(card('disagrees')).toContainText('Cannot reproduce the recorded status')
  await expect(card('disagrees')).not.toContainText('Objective reached')
  expect(await page.evaluate(key => localStorage.getItem(key),bucket)).toBe(original)
})

test('historical three-action Golf solutions still replay together with their saved scores', async ({page}) => {
  await page.goto('/')
  const bucket = prefix + 'golf-weather/1/1'
  const recent = [{version:1,route:'2dd'},{version:2,route:'Vjx'}].map(({version,route}) => ({
    id:route,activity:'golf-weather',version:1,policy:1,replayVersion:version,status:'complete',actions:3,
    sequence:[...route],assisted:false,comparable:true,activeMs:null,date:version,recommended:'east'
  }))
  const original = JSON.stringify({visits:2,completions:2,recent,bests:[recent[0]]})
  await page.evaluate(([key,value]) => localStorage.setItem(key,value),[bucket,original])
  await page.reload(); await open(page,'golf-weather'); await page.getByText('Review saved attempts').click()
  const cards = page.locator('.saved-attempt')
  await expect(cards.locator('.sequence')).toHaveText(['V · j · x','2 · d · d'])
  await expect(cards.locator('.replay')).toHaveText(['north\nsouth','north\nsouth'])
  for (const card of await cards.all()) {
    await expect(card).toContainText('Recorded · Completed · Unassisted · 3 Vim actions')
    await expect(card).toContainText('Replay · Objective reached')
  }
  await expect(page.locator('.journal div').last().locator('b')).toHaveText('3')
  expect(await page.evaluate(key => localStorage.getItem(key),bucket)).toBe(original)
})

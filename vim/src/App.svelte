<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { currentReplayVersion } from './editor.ts'
  import { Practice, replay, actionLimit, hintEvent, restartEvent, label, grouped, pasteEvent, pasteKeys } from './practice.ts'
  import { activities, commands, type Activity } from './course.ts'
  import { best, compact, reviewHistory, enqueue, load, policy, recommend, resetProgress, type Result } from './progress.ts'

  const stages = [...new Set(activities.map(a => a.stage))]
  let activity = $state<Activity>(activities[0])
  let stage = $state(activities[0].stage)
  let practice = $state.raw(new Practice(activities[0]))
  const editor = $derived(practice.editor)
  let revision = $state(0)
  const screen = $derived.by(() => { void revision; return {
    groups: grouped(practice.actions), keyCount: practice.keyCount, step: practice.step, lines: editor.visible, mode: editor.mode, label: ['d','c','ci'].includes(editor.pending) ? 'Operator-pending' : editor.mode, row: editor.row, col: editor.col, top: editor.top,
    anchor: editor.anchor, pending: editor.count + editor.pending, command: editor.command,
    techniqueFeedback: practice.techniqueFeedback, message: editor.message, closed: editor.closed, numbered: editor.numbered, dirty: editor.dirty
  } })
  let field: HTMLDivElement
  $effect(() => {
    void screen
    const cursor = field?.querySelector('.cursor')
    if (!cursor) return
    if (screen.col === 0) { field.scrollLeft = 0; return }
    const bounds = field.getBoundingClientRect()
    const block = cursor.getBoundingClientRect()
    if (block.right > bounds.right - 12) field.scrollLeft += block.right - bounds.right + 12
    else if (block.left < bounds.left + 12) field.scrollLeft += block.left - bounds.left - 12
  })
  let phase = $state<'ready' | 'active' | 'paused' | 'stopped' | 'complete'>('ready')
  let records = $state<Result[]>([])
  let attempt = $state<Result | null>(null)
  let counts = $state<ReturnType<typeof load>['counts']>({})
  const history = $derived(reviewHistory(records, activity))
  const total = $derived(counts[activity.id] ?? {visits:0, completions:0})
  let hint = $state(false)
  let exposed = $state(false)
  const timerPreference = 'vim-field-workshop/preferences/live-timer'
  let showTimer = $state(false)
  let wallStart: number | null = null
  let liveMs = $state(0)
  $effect(() => {
    if (!showTimer || phase !== 'active') return
    const interval = window.setInterval(() => { liveMs = activeTime() }, 100)
    return () => clearInterval(interval)
  })
  function toggleTimer(checked: boolean) {
    showTimer = checked
    liveMs = activeTime()
    try { localStorage.setItem(timerPreference, String(checked)) }
    catch { storageNotice = 'The timer preference lasts for this visit.' }
  }
  let notice = $state('')
  let storageNotice = $state('')
  let since = 0
  let confirmReset = $state(false)
  const isGolf = $derived(activity.stage === 'Vim Golf')
  const recommended = $derived(activities.find(a => a.id === recommend(records, counts))!)
  const available = $derived(activities.filter(a => a.stage === stage))

  let volatileResults = $state<Result[]>([])
  const volatileIds = $derived(new Set(volatileResults.map(r => r.id)))
  function refresh() {
    try {
      const saved = load(localStorage)
      for (const r of volatileResults) {
        if (saved.records.some(item => item.id === r.id)) continue
        saved.records.push(r)
        const count = saved.counts[r.activity] ??= {visits:0, completions:0}
        count.visits++
        count.completions += Number(r.status === 'complete')
      }
      ;({records, counts} = saved)
    }
    catch { storageNotice = 'Browser storage is unavailable.' }
  }
  async function fold() {
    try {
      // Without origin locks, keep unique pending records readable. Compaction
      // needs an atomic read/modify/write across all tabs sharing this origin.
      if (!navigator.locks) return
      await navigator.locks.request('vim-field-workshop/v2/journal', () => compact(localStorage))
      refresh()
    } catch { storageNotice = 'Browser storage could not archive this attempt.' }
  }
  function activeTime(now = performance.now()) {
    return (attempt?.activeMs ?? 0) + (phase === 'active' && wallStart !== null ? now - since : 0)
  }
  function startClock() {
    if (wallStart !== null) return
    wallStart = Date.now()
    since = performance.now()
  }
  function freeze(now = performance.now()) {
    liveMs = activeTime(now)
    if (attempt) attempt.activeMs = liveMs
  }
  function pause() {
    if (phase !== 'active') return
    freeze()
    phase = 'paused'
    notice = 'Practice paused. Focus the buffer to continue.'
  }
  function resume() {
    if (phase !== 'paused' || document.hidden || document.activeElement !== field || !document.hasFocus()) return
    phase = 'active'
    since = performance.now()
    notice = ''
  }
  function finish(status: 'stopped' | 'complete') {
    if (!attempt || !['active','paused'].includes(phase)) return
    const end = performance.now()
    freeze(end)
    attempt.endedAt = Date.now()
    attempt.elapsedMs = wallStart === null ? null : Math.max(0, attempt.endedAt - wallStart)
    phase = status
    attempt.status = status
    attempt.actions = practice.keyCount
    const result = {...attempt, sequence:practice.actions.map(action => action.key)}
    result.recommended = recommend([...records,result],counts)
    records = [...records,result]
    counts = {...counts, [activity.id]:{visits:total.visits + 1, completions:total.completions + Number(status === 'complete')}}
    try { enqueue(localStorage,result); void fold() }
    catch (error) {
      volatileResults.push(result)
      const reason = error instanceof Error && error.message === 'Attempt archive is full'
        ? 'The pending attempt archive is full.' : 'Browser storage is unavailable.'
      storageNotice = reason + ' This attempt is unsaved and lasts for this visit.'
    }
    notice = status === 'complete' ? 'Objective reached.' : 'Attempt stopped.'
  }
  async function prepare() {
    practice = new Practice(activity)
    attempt = null
    phase = 'ready'
    wallStart = null
    liveMs = 0
    revision++
    notice = ''
    await tick()
    field.focus()
  }
  function choose(a: Activity) {
    finish('stopped')
    activity = a
    stage = a.stage
    hint = false
    exposed = false
    void prepare()
  }
  function restart() {
    if (attempt && ['active','paused'].includes(phase)) {
      practice.apply(restartEvent)
      finish('stopped')
    }
    void prepare()
  }
  const nextActivity = $derived(activities[activities.findIndex(a => a.id === activity.id) + 1])
  function next() {
    if (nextActivity) choose(nextActivity)
    else restart()
  }
  function begin() {
    attempt = {id:crypto.randomUUID(), activity:activity.id, version:activity.version, policy,
      status:'started', actions:0, assisted:exposed, comparable:true, activeMs:0, replayVersion:currentReplayVersion,
      date:Date.now(), recommended:activity.id}
    phase = 'active'
    since = performance.now()
  }
  function enforceLimit() {
    if (practice.actions.length < actionLimit) return
    finish('stopped')
    notice = 'Action history is full. Restart for a fresh attempt.'
  }
  function assist() {
    hint = !hint
    if (!hint) return
    exposed = true
    if (phase === 'ready' && !attempt) {
      begin()
      pause()
    }
    if (attempt && ['active','paused'].includes(phase)) {
      attempt.assisted = true
      practice.apply(hintEvent)
      revision++
      enforceLimit()
    }
  }
  function exclude(reason: string) {
    if (attempt) attempt.comparable = false
    notice = reason + ' blocked. This attempt is practice only.'
  }
  function externalInput(event: Event) {
    if (!['ready','active'].includes(phase) || document.activeElement !== field) return
    event.preventDefault()
    if (!attempt) begin()
    exclude(event.type === 'compositionstart' ? 'Composition' : 'External input')
  }
  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Tab' || document.activeElement !== field || document.hidden || !document.hasFocus()) return
    if (phase === 'complete') {
      if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        event.preventDefault()
        if (!event.repeat) next()
      }
      return
    }
    if (phase === 'stopped') return
    if (event.metaKey && !event.altKey && event.key.toLowerCase() === 'v') {
      event.preventDefault()
      if (event.repeat) return
      resume()
      if (!attempt) begin()
      startClock()
      practice.apply(pasteEvent)
      exclude('Paste')
      revision++
      enforceLimit()
      return
    }
    if (event.metaKey || event.altKey) return
    if (['Control','Meta','Alt','Shift','CapsLock','AltGraph','NumLock','ScrollLock','Fn','FnLock','Hyper','Super','Symbol','SymbolLock'].includes(event.key)) return
    resume()
    if (phase !== 'ready' && phase !== 'active') return
    event.preventDefault()
    if (event.repeat || editor.closed) return
    if (!attempt) begin()
    if (event.isComposing || event.key === 'Process' || event.key === 'Dead') { exclude('Composition'); return }
    startClock()
    const key = event.ctrlKey ? 'Ctrl-' + (event.shiftKey ? 'Shift-' : '') + event.key.toLowerCase()
      : event.shiftKey && event.key === 'Insert' ? 'Shift-Insert' : event.key
    notice = ''
    practice.apply(key.length <= 32 ? key : 'Unidentified')
    revision++
    if (pasteKeys.includes(key)) exclude('Paste')
    if (practice.complete) finish('complete')
    else if (editor.closed) { finish('stopped'); notice = 'Practice copy closed. Restart to try the objective again.' }
    else enforceLimit()
  }
  function selected(row: number, col: number) {
    const anchor = screen.anchor
    if (!anchor) return false
    if (screen.mode === 'Visual line') return row >= Math.min(anchor[0], screen.row) && row <= Math.max(anchor[0], screen.row)
    const point = editor.offsetOf([row,col])
    const from = editor.offsetOf(anchor), to = editor.offset
    return point >= Math.min(from,to) && point <= Math.max(from,to)
  }
  async function reset() {
    try {
      if (navigator.locks) await navigator.locks.request('vim-field-workshop/v2/journal', () => resetProgress(localStorage))
      else resetProgress(localStorage)
    } catch { storageNotice = 'Could not clear browser storage.'; return }
    volatileResults = []; records = []; counts = {}; attempt = null; choose(activities[0]); confirmReset = false
  }
  onMount(() => {
    try { showTimer = localStorage.getItem(timerPreference) === 'true' }
    catch { storageNotice = 'Browser storage is unavailable.' }
    refresh()
    void fold()
    field.focus()
    function visibility() { if (document.hidden) pause(); else resume() }
    function leave() { finish('stopped') }
    window.addEventListener('storage',refresh); window.addEventListener('blur',pause)
    window.addEventListener('focus',resume); window.addEventListener('pagehide',leave)
    document.addEventListener('visibilitychange',visibility)
    return () => {
      window.removeEventListener('storage',refresh); window.removeEventListener('blur',pause)
      window.removeEventListener('focus',resume); window.removeEventListener('pagehide',leave)
      document.removeEventListener('visibilitychange',visibility)
    }
  })
</script>

<header>Spelling, Typing &amp; Vim <span class="header-path">/ &nbsp; Field workshop</span></header>
<main>
  <aside>
    <div class="overline">Workshop index</div>
    <h1>Vim field <br>workshop</h1>
    <label for="stage">Practice series</label>
    <select id="stage" value={stage} onchange={e => choose(activities.find(a => a.stage === e.currentTarget.value)!)}>
      {#each stages as name}<option value={name}>{name}</option>{/each}
    </select>
    <nav aria-label="Activities">
      {#each available as a}
        <button aria-current={a.id === activity.id ? 'page' : undefined} onclick={() => choose(a)}>
          <span>{a.title}</span><span aria-label={counts[a.id]?.completions ? 'completed' : undefined}>
            {counts[a.id]?.completions ? '✓' : a.id === activity.id ? '→' : ''}
          </span>
        </button>
      {/each}
    </nav>
    <div class="next"><small>Recommended next</small><button onclick={() => choose(recommended)}>{recommended.title} ↗</button></div>
  </aside>
  <article>
    <div class="overline">{stage} <span>/</span> {available.findIndex(a => a.id === activity.id) + 1} of {available.length}</div>
    <h2>{activity.title}</h2>
    <p class="goal" id="goal">{activity.instruction}</p>
    {#if activity.steps.length}<ol class="steps">{#each activity.steps as s, i}<li class:done={i < screen.step}>{i < screen.step ? '✓ ' : ''}{s.label}</li>{/each}</ol>{/if}
    <section class="terminal" aria-label="Editor panel">
      <div class="bar"><b>Practice buffer</b><span>{screen.closed ? 'Closed' : screen.dirty ? 'Modified' : 'Saved copy'}</span></div>
      <div class="field" role="textbox" aria-multiline="true" aria-label="Vim practice editor" aria-describedby="goal keyboard-help" tabindex="0" bind:this={field}
        onkeydown={handleKey} onfocus={resume} onblur={pause} onpaste={externalInput} ondrop={externalInput}
        oncompositionstart={externalInput} onbeforeinput={externalInput}>
        {#each screen.lines as line, i}
          {@const row = i + screen.top}
          <div class="row" class:current={row === screen.row} class:whole={screen.mode === 'Visual line' && selected(row,0)}>
            {#if screen.numbered}<span class="gutter">{row + 1}</span>{/if}<code>{#each [...line, ' '] as char, col}<span class:sel={selected(row,col)} class:cursor={!screen.closed && screen.row === row && screen.col === col} class:gap={screen.mode === 'Insert'}>{char}</span>{/each}</code>
          </div>
        {/each}
      </div>
      <div class="status"><strong>{screen.label}</strong><code>{screen.command || screen.pending}</code><span>Rows {screen.top+1}–{screen.top+screen.lines.length} · Ln {screen.row+1}, Col {screen.col+1}</span></div>
    </section>
    <span class="sr-only" role="status">{screen.label}, line {screen.row+1}, column {screen.col+1}. {screen.anchor ? 'Selection starts at line ' + (screen.anchor[0]+1) + ', column ' + (screen.anchor[1]+1) : ''} {screen.command || screen.pending}</span>
    <div class="controls">
      {#if phase === 'complete'}<button class="primary" onclick={next}>{nextActivity ? 'Next activity' : 'Repeat activity'}</button>{/if}
      <button onclick={restart}>{phase === 'complete' ? 'Try again' : 'Restart'}</button>
      <button aria-expanded={hint} onclick={assist}>{hint ? 'Hide hint' : 'Show hint'}</button>
      <label class="timing"><input type="checkbox" checked={showTimer} onchange={e => toggleTimer(e.currentTarget.checked)}> Show live timer</label>
      {#if showTimer}<span class="clock" aria-label="Active time">{(liveMs/1000).toFixed(1)} s active</span>{/if}
    </div>
    <p class="readout" class:complete={phase === 'complete'} aria-live="polite">{notice || (phase === 'ready' ? 'Ready · Type in the buffer. Tab leaves the editor.' : '')}
      {#if screen.message} {screen.message}{/if}
      {#if phase === 'complete'} Press Enter to {nextActivity ? 'continue to ' + nextActivity.title : 'repeat this activity'}.{/if}
      {#if phase === 'active' || phase === 'paused'} {screen.techniqueFeedback}{/if}
    </p>
    {#if screen.groups.length}<p class="sequence"><small>Recent actions</small> <code>{screen.groups.slice(-12).join(' · ')}</code></p>{/if}
    {#if hint}<div class="hint">{activity.hint}</div>{/if}
    <section class="journal">
      <div><small>{isGolf ? 'Golf actions' : 'Key actions'}</small><b>{attempt ? screen.keyCount : '—'}</b></div>
      <div><small>Completed / visits</small><b>{total.completions} / {total.visits + Number(phase === 'active' || phase === 'paused')}</b></div>
      {#if isGolf}<div><small>Best · {attempt?.assisted ? 'assisted' : 'unassisted'}</small><b>{best(records,activity,attempt?.assisted ?? false) ?? '—'}</b></div>{/if}
    </section>
    {#if attempt}<p class="fine">{attempt.assisted ? 'Hint used' : 'No hint used'} · {attempt.comparable ? 'Direct input' : 'Practice only'}</p>{/if}
    {#if history.length}<details class="review"><summary>{history.some(({result}) => volatileIds.has(result.id)) ? 'Review attempts (includes unsaved)' : 'Review saved attempts'}</summary>
      <p>{history.length} retained · Newest first</p>
      {#each history as {result: r, stamp, finished}, i (r.id)}
        <!-- The first journals with sequences predate the replayVersion field. -->
        {@const version = r.replayVersion === undefined ? 1 : r.replayVersion}
        {@const supported = r.version === activity.version && r.policy === policy && [1,2,currentReplayVersion].includes(version)}
        {@const playback = r.sequence && supported ? replay(activity, r.sequence, version) : null}
        {@const state = playback?.editor}
        <section class="saved-attempt" aria-labelledby={'attempt-' + r.id}>
          <h3 id={'attempt-' + r.id}>Retained attempt {history.length - i}</h3>
          <p>Recorded · {r.status === 'complete' ? 'Completed' : r.status === 'stopped' ? 'Stopped' : 'Started'} · {r.assisted ? 'Assisted' : 'Unassisted'}{volatileIds.has(r.id) ? ' · Unsaved' : ''} · {r.actions} Vim {r.actions === 1 ? 'action' : 'actions'}</p>
          <p>{#if stamp}{finished ? 'Finished' : 'Recorded'} <time datetime={stamp.toISOString()}>{stamp.toLocaleString()}</time>{/if}{#if !finished}{stamp ? ' · ' : ''}End time unavailable{/if}</p>
          {#if r.activeMs != null || r.elapsedMs != null}
            <p>{[r.activeMs != null ? (r.activeMs/1000).toFixed(1) + ' s active' : '', r.elapsedMs != null ? (r.elapsedMs/1000).toFixed(1) + ' s elapsed' : ''].filter(Boolean).join(' · ')}</p>
          {/if}
          {#if playback && state}
            <p class="sequence"><code>{grouped(playback.actions).join(' · ') || 'No recorded actions'}</code></p>
            <p>Replay · {playback.complete !== (r.status === 'complete') ? 'Cannot reproduce the recorded status' : playback.complete ? 'Objective reached' : 'Objective open'} · {state.mode} · Ln {state.row + 1}, Col {state.col + 1} · Rows {state.top + 1}–{state.top + state.visible.length} · {state.closed ? 'Closed' : state.dirty ? 'Modified' : 'Saved copy'}</p>
            {#if state.numbered || activity.target.numbered !== undefined}<p>Line numbers {state.numbered ? 'on' : 'off'}</p>{/if}
            {#if state.anchor}<p>Selection starts at Ln {state.anchor[0] + 1}, Col {state.anchor[1] + 1}</p>{/if}
            {#if state.search}<p>Last search <code>{state.direction > 0 ? '/' : '?'}{state.search}</code></p>{/if}
            {#if state.command || state.count || state.pending}<p>Pending <code>{state.command || state.count + state.pending}</code></p>{/if}
            <pre class="replay">{state.text}</pre>
            <details><summary>Action details<span class="sr-only"> for retained attempt {history.length - i}</span></summary><ol>{#each playback.actions as a}<li><code>{label(a.key)}</code> · {a.context} · {a.outcome}{a.changed && a.outcome !== 'changed' ? ' · state changed' : ''}</li>{/each}</ol></details>
          {:else if r.sequence}
            <p>Replay unavailable for the recorded version.</p>
            <details><summary>Recorded events</summary><ol>{#each r.sequence as key}<li><code>{label(key)}</code></li>{/each}</ol></details>
          {:else}<p>This earlier result stores the action count only. Replay is unavailable.</p>{/if}
        </section>
      {/each}
    </details>{/if}
    <details><summary>Keyboard &amp; real Vim reference</summary><p id="keyboard-help">Type in the focused buffer. Tab leaves it. Focus it again to continue at the same position. Escape returns to Normal mode. When the objective is reached, Enter advances.</p>
      <p>{activity.prior}. In terminal Vim, open <code>:help {activity.help}</code>.</p><p class="keys">{commands}</p>
      <p>Use plain ASCII text. Literal searches wrap. Saving and quitting apply to this practice copy. A colon opens one command line. Persistent Ex mode is outside this workshop.</p></details>
    <footer><button onclick={() => {confirmReset = true}}>Reset Vim progress</button>
      {#if confirmReset}<div role="group" aria-label="Confirm progress reset">Erase all Vim attempts in this browser? <button onclick={reset}>Erase Vim progress</button><button onclick={() => confirmReset = false}>Keep progress</button></div>{/if}
      {#if storageNotice}<p role="status">{storageNotice}</p>{/if}</footer>
  </article>
</main>

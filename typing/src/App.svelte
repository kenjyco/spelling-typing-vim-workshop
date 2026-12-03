<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { course, stages } from './course'
  import { Attempt } from './attempt'
  import type { Exclusion, PauseReason } from './attempt'
  import { interpret } from './input'
  import { guidance, keyName, rows } from './keyboard'
  import { defaults, historyFor, practiceErrors, progression, readHistory, readPreferences, repeatRequired, reset, save, savePreferences, thresholds, wrong } from './progress'
  import type { HistoryEntry, Preferences, Result } from './progress'

  let index = 0
  let attempt = new Attempt(course[0])
  let history: HistoryEntry[] = []
  let field: HTMLTextAreaElement
  let nextButton: HTMLButtonElement
  let prefs = { ...defaults }
  let clock = 0
  let checkpoint: Result | undefined
  let guide = true
  let confirmReset = false
  let notice = ''
  let storageMessage = ''
  let attemptId = ''
  let section = 'practice'
  const numbers = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })
  const percent = (n: number | null) => n === null ? '—' : numbers.format(n) + '%'
  const rate = (n: number | null) => n === null ? '—' : numbers.format(n)
  const agree = (match: boolean | null) => match === null ? 'No submission' : match ? 'Match' : 'Mismatch'

  $: lesson = course[index]
  $: records = historyFor(history, lesson)
  $: states = course.map(l => progression(historyFor(history, l)))
  $: completeCount = states.filter(s => s.completed).length
  $: nextOpen = states.findIndex(s => !s.completed)
  $: encountered = [...new Set(course.flatMap((l, i) => states[i].encountered || (attempt.start !== null && i === index) ? [...l.prerequisites, ...l.newKeys] : []))]
  $: active = attempt.phase === 'active'
  $: paused = attempt.phase === 'paused'
  $: ready = attempt.phase === 'ready'
  $: ongoing = active || paused
  $: results = attempt.end !== null
  $: required = results && repeatRequired(attempt.summary(), prefs)
  $: nextLabel = required ? 'Repeat exercise to continue' : index === course.length - 1 ? 'View progress' : 'Next exercise →'
  $: seconds = (attempt.elapsed(Math.max(clock, attempt.intervalStart)) / 1000).toFixed(1)
  $: draft = attempt.draft
  $: mismatch = [...draft].findIndex((c, i) => lesson.target[i] !== c)
  $: submitRehearsal = !attempt.submissions.length && draft === attempt.rehearsalLine
  $: rehearsalKey = !attempt.submissions.length && lesson.rehearsalKey && draft === lesson.target.slice(0, -1) ? lesson.rehearsalKey : null
  $: nextChar = rehearsalKey ?? (submitRehearsal ? 'Enter' : mismatch >= 0 ? 'Backspace' : lesson.target[draft.length] ?? 'Enter')
  $: hint = guidance(nextChar === '\n' ? 'Enter' : nextChar)
  $: recent = results ? attempt.summary() : records.at(-1)?.result
  $: recommendation = states[index].revisit ? index : nextOpen
  $: practiceAreas = course.flatMap((l, i) => {
    const last = historyFor(history, l).at(-1)?.result
    const errors = last ? practiceErrors(last, l) : {}
    return Object.keys(errors).length ? [{ i, title: l.title, keys: trouble(errors) }] : []
  })

  function reloadHistory() {
    try { history = readHistory(localStorage); prefs = readPreferences(localStorage) }
    catch { storageMessage = 'Browser storage is unavailable. This visit can still be practiced.' }
  }

  onMount(() => {
    reloadHistory()
    const last = history.at(-1)?.result
    const retry = last && repeatRequired(last, prefs)
      ? course.findIndex(l => l.id === last.exercise && l.version === last.version)
      : -1
    const next = course.findIndex(l => !progression(historyFor(history, l)).completed)
    choose(retry >= 0 ? retry : Math.max(next, 0))
    const timer = window.setInterval(() => {
      if (active && prefs.liveTimer) clock = performance.now()
    }, 100)
    window.addEventListener('storage', reloadHistory)
    return () => {
      clearInterval(timer)
      window.removeEventListener('storage', reloadHistory)
    }
  })

  function recordEnd() {
    const result = attempt.summary()
    if (attempt.canRepair) checkpoint = result
    const record = { schema: 2 as const, id: attemptId, date: Date.now(), result, initialSubmission: checkpoint === result ? undefined : checkpoint }
    history = [...history.filter(entry => entry.schema !== 2 || entry.id !== attemptId), record]
    try { save(localStorage, record) }
    catch { storageMessage = 'This attempt is available for this visit. Browser storage could not save it.' }
  }

  function stop() {
    if (attempt.phase !== 'active' && attempt.phase !== 'paused') return
    attempt.stop(performance.now())
    recordEnd()
    attempt = attempt
    notice = 'Attempt stopped.'
  }

  function pause(reason: PauseReason) {
    if (attempt.phase !== 'active') return
    attempt.pause(performance.now(), reason)
    attempt = attempt
    notice = reason === 'focus' ? 'Paused when the practice field lost focus.' : 'Paused for a break.'
  }

  function resume() {
    if (attempt.phase !== 'paused') return
    field.focus()
    if (document.activeElement !== field || document.hidden || !document.hasFocus()) return
    attempt.resume(performance.now())
    attempt = attempt
    notice = ''
  }

  async function choose(i: number) {
    stop()
    index = i
    section = 'practice'
    attempt = new Attempt(course[i])
    attemptId = crypto.randomUUID()
    checkpoint = undefined
    confirmReset = false
    notice = ''
    await tick()
    field?.focus()
  }

  function updatePrefs(change: Partial<Preferences>) {
    prefs = { ...prefs, ...change }
    try { savePreferences(localStorage, prefs) }
    catch { storageMessage = 'Preferences apply to this visit. Browser storage could not save them.' }
  }

  async function advance() {
    if (required) await choose(index)
    else if (index < course.length - 1) await choose(index + 1)
    else section = 'progress'
  }

  async function repair() {
    if (!attempt.canRepair) return
    attempt.backspace(performance.now())
    attempt = attempt
    notice = ''
    await tick()
    field.focus()
  }

  async function resultsKey(event: KeyboardEvent) {
    if (!results || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.isComposing) return
    if (event.key === 'Enter' && event.currentTarget !== nextButton) return
    if (event.key !== 'Enter' && event.key !== 'r' && !(event.key === 'Backspace' && attempt.canRepair)) return
    event.preventDefault()
    if (event.repeat || !event.isTrusted) return
    if (event.key === 'r') await choose(index)
    else if (event.key === 'Backspace') await repair()
    else await advance()
  }

  function exclude(event: Event, reason: Exclusion) {
    event.preventDefault()
    if (!ready && !active) return
    attempt.exclude(reason)
    attempt = attempt
    notice = 'Input skipped (' + reason + '). Tap one key at a time.'
  }

  async function keydown(event: KeyboardEvent) {
    if ((!ready && !active) || document.hidden || !document.hasFocus()) return
    // Holding the progression key across a lesson boundary leaves the new attempt untouched.
    if (ready && event.key === 'Enter' && event.repeat) { event.preventDefault(); return }
    if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'v') || (event.shiftKey && event.key === 'Insert')) {
      exclude(event, 'paste')
      return
    }
    const action = interpret(event, field.selectionStart !== field.selectionEnd)
    if (action.type === 'native') return
    event.preventDefault()
    if (action.type === 'exclude') { exclude(event, action.reason); return }
    if (!event.isTrusted) { exclude(event, 'unsupported input'); return }
    notice = ''
    clock = performance.now()
    if (action.type === 'backspace') attempt.backspace(clock)
    if (action.type === 'insert') attempt.insert(action.char, clock)
    if (action.type === 'submit') {
      attempt.submit(clock)
      if (attempt.end !== null) {
        recordEnd()
        notice = attempt.phase === 'completed' ? 'Exact match. Exercise complete.' :
          attempt.draft === lesson.target ? 'Exact copy saved. The planned repair still needs practice.' : 'Mismatch. Submission saved.'
      }
    }
    attempt = attempt
    await tick()
    if (attempt.end !== null) nextButton?.focus()
    else if (field) field.setSelectionRange(field.value.length, field.value.length)
  }

  function resetHistory() {
    try {
      reset(localStorage)
      history = []
      attempt = new Attempt(lesson)
      checkpoint = undefined
      attemptId = crypto.randomUUID()
      confirmReset = false
      storageMessage = ''
      notice = 'Local progress reset.'
    } catch { storageMessage = 'The browser could not reset local progress.' }
  }

  function outcome(r: Result) {
    if (r.status === 'submitted') return r.finalMatch ? 'Exact copy' : 'Mismatch'
    return r.status === 'completed' ? 'Completed' : 'Stopped'
  }

  function trouble(errors: Result['errors']) {
    return Object.entries(errors).sort((a, b) => b[1] - a[1]).map(([key, n]) => (key === ' ' ? 'Space' : key) + ' × ' + n).join(', ')
  }

  function progressLabel(i: number, s: ReturnType<typeof progression>) {
    if (s.consistent) return course[i].kind === 'Correction practice' ? 'Two successful repairs' : 'Two accurate copies'
    if (s.revisit) return s.completed ? 'Completed · revisit' : 'Try again'
    return s.completed ? 'Completed' : s.practiced ? 'Practiced' : s.encountered ? 'Encountered' : 'Open'
  }
</script>

<svelte:window on:blur={() => pause('focus')} on:pagehide={stop}/>
<svelte:document on:visibilitychange={() => { if (document.hidden) pause('focus') }}/>

<header><div class="bar">
  <div class="brand">Typing workshop</div>
  <nav aria-label="Workshop">
    <button aria-current={section === 'practice' ? 'page' : undefined} class:chosen={section === 'practice'} on:click={async () => { section = 'practice'; await tick(); if (ready) field.focus(); else if (results) nextButton?.focus() }}>Practice</button>
    <button aria-current={section === 'progress' ? 'page' : undefined} class:chosen={section === 'progress'} on:click={() => { pause('focus'); section = 'progress' }}>Progress</button>
  </nav>
</div></header>

<main>
  {#if storageMessage}<p role="alert">{storageMessage}</p>{/if}
  {#if section === 'practice'}
    <div class="layout">
      <aside aria-label="Course navigator">
        <h2>Your course</h2>
        <p>{completeCount} of {course.length} completed</p>
        <progress value={completeCount} max={course.length} aria-label="Course completion"></progress>
        <label for="stage">Practice stage</label>
        <select id="stage" value={lesson.stage} on:change={e => choose(course.findIndex(l => l.stage === Number(e.currentTarget.value)))}>
          {#each stages as stage, i}<option value={i}>{i + 1}. {stage}</option>{/each}
        </select>
        <ol class="lesson-list">
          {#each course as l, i}
            {#if l.stage === lesson.stage}
              <li><button class:selected={index === i} aria-current={index === i ? 'step' : undefined} on:click={() => choose(i)}>
                <span class="lesson-number">{String(i + 1).padStart(2, '0')}</span>
                <span>{l.title}<small>{progressLabel(i, states[i])}</small></span>
              </button></li>
            {/if}
          {/each}
        </ol>
      </aside>

      <article>
        <div class="eyebrow">{stages[lesson.stage]} <span>/</span> {lesson.kind}</div>
        <h1>{lesson.title}</h1>
        <p class="lead">{lesson.instruction}</p>
        {#if index === 0}<p>Rest the other left fingers over A, S, D and the right fingers over K, L, semicolon. Let your thumbs hover by Space.</p>{/if}
        <div class="card">
          <div class="cardhead"><h2>Copy this line</h2><span>{index + 1} / {course.length}</span></div>
          <div class="sr-only">Target text: {lesson.target}</div>
          <div class="target" aria-hidden="true">
            {#each [...lesson.target] as char, i}<span aria-hidden="true" class:current={i === (mismatch >= 0 ? mismatch : draft.length)} class:right={i < draft.length && draft[i] === char} class:wrong={i < draft.length && draft[i] !== char}>{char}</span>{/each}
          </div>
          {#if ready || ongoing}
            <label for="draft">Your line</label>
            <textarea id="draft" rows="2" readonly bind:this={field} value={draft} aria-describedby="editing feedback" spellcheck="false"
              on:keydown={keydown} on:blur={() => pause('focus')}
              on:paste={e => exclude(e, 'paste')} on:drop={e => exclude(e, 'replacement')}
              on:beforeinput={e => exclude(e, 'unsupported input')} on:compositionstart={e => exclude(e, 'composition')}></textarea>
            <p id="editing" class="small">Type to start. Backspace erases one character. {lesson.target.includes('\n') ? 'Enter inserts a line break. On the last line, Enter submits.' : 'Enter submits.'} Tab leaves the field.</p>
          {/if}
          <p id="feedback" role="status" class="feedback">{notice || (ready || ongoing ? (rehearsalKey ? 'For this rehearsal, type ' + rehearsalKey + ' in place of the last letter.' : submitRehearsal ? 'Press Enter to compare the planned change before repairing it.' : mismatch >= 0 ? 'Check position ' + (mismatch + 1) + '. Backspace to that spot.' : draft.length === lesson.target.length ? 'Line matches. Press Enter to finish.' : 'Next: ' + (nextChar === ' ' ? 'Space' : nextChar === '\n' ? 'Enter' : nextChar) + ' · ' + draft.length + ' of ' + lesson.target.length + ' entered.') : '')}</p>
          {#if prefs.liveTimer}<p class="small">Active time <span data-testid="live-time">{seconds} s</span></p>{/if}
          {#if results}
            <p id="result-keys">Enter {required ? 'repeats this exercise' : index < course.length - 1 ? 'opens the next exercise' : 'opens Progress'}. Press r for a fresh attempt.{attempt.canRepair ? ' Press Backspace to remove the planned x and continue the repair.' : ''}</p>
            {#if required}<p>{lesson.rehearsalKey ? 'The accuracy gate uses the planned repair for this exercise.' : 'To advance with the gate on, submit an exact copy with at least ' + prefs.threshold + '% first-pass accuracy.'}</p>{/if}
          {/if}
          <div class="actions">
            {#if ongoing}
              {#if paused}<button class="primary" on:click={resume}>Resume</button>{/if}
              <button on:mousedown|preventDefault on:click={() => pause('break')} disabled={paused}>Pause</button>
              <button on:mousedown|preventDefault on:click={async () => { stop(); await tick(); nextButton?.focus() }}>Stop</button>
              <button on:mousedown|preventDefault on:click={() => choose(index)}>Restart</button>
            {:else if results}
              <button class="primary" bind:this={nextButton} aria-describedby="feedback result-keys" on:keydown={resultsKey} on:click={advance}>{nextLabel}</button>
              <button on:keydown={resultsKey} on:click={() => choose(index)}>Repeat exercise</button>
              {#if attempt.canRepair}<button on:keydown={resultsKey} on:click={repair}>Erase x and continue repair</button>{/if}
            {/if}
          </div>
          {#if attempt.submissions.length}
            <details><summary on:keydown={resultsKey}>Submitted lines ({attempt.submissions.length})</summary><ol>{#each attempt.submissions as line}<li><code>{line || '(empty)'}</code> · {line === lesson.target ? 'Match' : 'Mismatch'}</li>{/each}</ol></details>
          {/if}
        </div>
        {#if !ongoing && recent}
          <div class="result">
            <h2>{results ? 'Attempt results' : 'Last attempt'}</h2>
            <p>{outcome(recent)} · {percent(recent.accuracy)} first-pass accuracy · {wrong(recent)} incorrect attempts</p>
            <p>Backspaces {recent.backspaces} · Characters removed {recent.deletions} · Wrong characters removed {recent.repairs}</p>
            <p>Final agreement · {agree(recent.finalMatch)}</p>
            {#if recent.timed}<p>{rate(recent.activeMs! / 1000)} s active · {rate(recent.wallMs! / 1000)} s elapsed</p>
              {#if recent.gross !== null}<p>{lesson.kind === 'Speed passage' ? 'Rates' : 'Short-sample estimates'} · Gross {rate(recent.gross)} WPM · Corrected {rate(recent.corrected)} WPM · {rate(recent.gross * 5)} gross CPM</p>{/if}
            {/if}
            {#if recent.exclusions.length}<p>Rates unavailable after {recent.exclusions.join(', ')}.</p>{/if}
            {#if recent.repairDemonstrated != null}<p>{recent.repairDemonstrated ? 'Repair demonstrated. The planned final-letter miss counts in the statistics.' : 'To practice the repair, submit the line ending in x, erase x, type p and submit again.'}</p>{/if}
            {#if Object.keys(practiceErrors(recent, lesson)).length}<p>Practice again on this line for {trouble(practiceErrors(recent, lesson))}.</p>{/if}
            {#if states[index].consistent}<p>{progressLabel(index, states[index])} in a row.</p>{/if}
          </div>
        {/if}

        <section class="card" aria-label="Practice settings">
          <h2>Practice settings</h2>
          <label class="toggle"><input type="checkbox" checked={prefs.liveTimer} on:change={e => updatePrefs({liveTimer: e.currentTarget.checked})}> Show live timer</label>
          <label class="toggle"><input type="checkbox" checked={prefs.gate} on:change={e => updatePrefs({gate: e.currentTarget.checked})}> Require first-pass accuracy to advance</label>
          {#if prefs.gate}
            <label for="threshold">First-pass accuracy threshold</label>
            <select id="threshold" value={prefs.threshold} on:change={e => updatePrefs({threshold: Number(e.currentTarget.value)})}>
              {#each thresholds as value}<option value={value}>{value}%</option>{/each}
            </select>
            <p class="small">The repair exercise uses its planned correction. You can select any exercise in the course.</p>
          {/if}
        </section>
        <section class="guide">
          <div class="cardhead"><h2>Finger guide</h2><label class="toggle"><input type="checkbox" bind:checked={guide}> Show keyboard</label></div>
          <p>{hint.cue}</p>
          {#if guide}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users can scroll the diagram on narrow screens.) -->
            <div class="keyboard" tabindex="0" role="region" aria-label="US keyboard diagram">
              {#each rows as row, r}
                <div class="keyrow" aria-hidden="true">
                  {#if r === 1}<kbd class="tabkey">Tab</kbd>{/if}
                  {#if r === 2}<kbd class="capskey">Caps</kbd>{/if}
                  {#if r === 3}<kbd class="leftshift" class:lit={hint.shift === 'ShiftLeft'}>Shift</kbd>{/if}
                  {#each [...row] as key}<kbd class:wide={r === 1 && key === row.at(-1)} class:anchor={key === 'f' || key === 'j'} class:lit={hint.base === key}>{keyName(key)}</kbd>{/each}
                  {#if r === 0}<kbd class="backspace" class:lit={hint.base === 'Backspace'}>⌫</kbd>{/if}
                  {#if r === 2}<kbd class="enter" class:lit={hint.base === 'Enter'}>Enter</kbd>{/if}
                  {#if r === 3}<kbd class="rightshift" class:lit={hint.shift === 'ShiftRight'}>Shift</kbd>{/if}
                </div>
              {/each}
              <div class="keyrow" aria-hidden="true"><kbd class="space" class:lit={hint.base === ' '}>Space</kbd></div>
            </div>
          {/if}
          <details><summary>Find home and prepare for this exercise</summary>
            <p>Use a physical US QWERTY keyboard with Caps Lock off. Let your shoulders relax. Feel for the F and J bumps, or glance down to find them. Rest the left fingers over A S D F and the right over J K L semicolon. Let your thumbs hover by Space.</p>
            <p>New in this exercise: {lesson.newKeys.map(keyName).join(' · ') || 'review of familiar keys'}. Familiar keys used: {lesson.prerequisites.map(keyName).join(' · ') || 'none'}.</p>
            <p>Ask someone to watch a reach and return. Tell them how it feels. Take a break whenever you like.</p>
          </details>
        </section>
      </article>
    </div>
  {:else}
    <section class="progresspage">
      <div class="eyebrow">Your course</div><h1>Practice progress</h1>
      <p class="lead">{completeCount} of {course.length} exercises completed.</p>
      <p>Keys encountered in started exercises: {encountered.map(keyName).join(' · ') || 'None yet'}.</p>
      {#if recommendation >= 0}<button class="primary" on:click={() => choose(recommendation)}>Suggested practice · {course[recommendation].title}</button>{/if}
      {#if practiceAreas.length}
        <h2>Keys to revisit</h2>
        <p>These keys had a miss on your latest try at the listed exercise.</p>
        {#each practiceAreas as area}<p><button on:click={() => choose(area.i)}>{area.title} · {area.keys}</button></p>{/each}
      {/if}
      <h2>Exercise history</h2><p>Open any exercise to see each attempt and practice it again.</p>
      {#each stages as stage, s}
        <h3>{stage}</h3>
        {#each course as l, i}{#if l.stage === s}
          {@const attempts = historyFor(history, l)}
          <details class="entry"><summary>{l.title} <small>{progressLabel(i, states[i])}</small></summary>
            <p>{attempts.length} finished attempts · {states[i].practiced ? 'Practiced' : 'No character practice recorded'}{states[i].repeated ? ' · Repeated' : ''}</p>
            {#each attempts.slice().reverse() as entry}
              {@const r = entry.result}
              <div class="historyrow">
                <b>{outcome(r)}</b> · {new Date(entry.date).toLocaleString()}
                <p>{percent(r.accuracy)} first pass ({r.firstCorrect}/{r.firstTried}). First submission: {agree(r.firstMatch)}. Final: {agree(r.finalMatch)}.</p>
                <p>{wrong(r)} incorrect · {r.backspaces} Backspace · {r.deletions} removed · {r.repairs} wrong removed · {r.breaks} pauses ({r.focusPauses} focus).</p>
                {#if r.repairDemonstrated}<p>Planned repair demonstrated.</p>{/if}
                {#if wrong(r)}<p>Observed misses: {trouble(r.errors)}.</p>{/if}
                {#if entry.initialSubmission}<p>Before repair · {agree(entry.initialSubmission.finalMatch)} · {percent(entry.initialSubmission.accuracy)} first pass · {rate(entry.initialSubmission.activeMs! / 1000)} s active.</p>{/if}
                {#if r.timed}<p>{rate(r.activeMs! / 1000)} s active · {rate(r.wallMs! / 1000)} s elapsed.{#if r.gross !== null} {l.kind === 'Speed passage' ? 'Rates' : 'Short-sample estimates'} · {rate(r.gross)} gross WPM · {rate(r.corrected)} corrected WPM · {rate(r.gross * 5)} gross CPM.{/if}</p>{:else}<p>Untimed practice.</p>{/if}
                {#if r.exclusions.length}<p>Skipped input: {r.exclusions.join(', ')}.</p>{/if}
              </div>
            {/each}
            <button on:click={() => choose(i)}>Practice this exercise</button>
          </details>
        {/if}{/each}
      {/each}
      <h2>Local records</h2><p>Saved in this browser profile. Only attempt summaries are kept. Technique and comfort need observation at the keyboard.</p>
      {#if ongoing}<p>Finish or stop the current attempt to reset progress.</p>
      {:else if confirmReset}
        <p>Erase all saved workshop attempts from this browser?</p>
        <button on:click={resetHistory}>Erase all attempts</button> <button on:click={() => confirmReset = false}>Keep progress</button>
      {:else}<button on:click={() => confirmReset = true}>Reset local progress</button>{/if}
    </section>
  {/if}
</main>

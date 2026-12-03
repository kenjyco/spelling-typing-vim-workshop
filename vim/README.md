# Vim field workshop

Operate a small editor with a physical keyboard. The 37 activities include 33 lessons and four Vim Golf challenges. Choose any series from the index. Selecting an activity focuses its practice buffer. Type a command immediately. The editor checks each finished action and shows the checkpoints you reach. On completion, the buffer freezes and Enter opens the next activity. Hints stay available during an attempt.

The colors and typography follow the proposed Kenjyco Visual Identity Kit v2.1 (November 2026). Both IBM Plex families use local or system font fallbacks. Owner QA approved the overall visual direction.

## Run locally

From the child repository with Node 24 and npm installed, run

```sh
cd vim
npm ci
npm run dev
```

Open **http://127.0.0.1:5185/**. Use the same address and browser profile on later visits. Ctrl-C in the terminal stops the server. The browser runs the TypeScript engine locally. Terminal Vim is needed only for the optional reference tests and for practice in the full editor.

## Practice model

The initial buffer, cursor and home window belong to the selected activity. Restart saves the current attempt as stopped and prepares a fresh copy. Selecting another activity also ends the current attempt. Tab leaves the editor. Editor blur, window blur and a hidden tab pause focused time for the attempt. Focusing the editor again resumes the same mode, cursor, pending command, insertion gap and key history. Modifier keys alone cost zero actions.

| Series | Supported operations |
| --- | --- |
| Orientation | Normal and Insert, h/j/k/l, i before the cursor and a after it, printable ASCII, Enter to split, Backspace over text entered in the current insertion, Escape, u and Ctrl-R. One insertion or word change forms one undo transaction. |
| Motion and editing | 0 for column one, ^ for the first nonblank, $ for line end, w/b/e for keyword and punctuation runs, gg/G and numbered jumps, Enter for the first nonblank on the next line, x, dd, dw, d0, d$, D, cw and ciw. d0 removes the characters before the cursor. d$ and D include the character under the cursor through line end. A pending operator waits for its second key. Escape cancels it. |
| Viewport | Five unwrapped text rows, scrolloff zero, Ctrl-E/Y, H/M/L, Ctrl-D/U. An uncounted half-window starts at two rows. A count changes the half-window distance for later uses within the copy. |
| Search | / and ? enter a case-sensitive literal query. Enter searches, Escape cancels, n repeats and N reverses. Searches wrap around the buffer. An empty query reuses the last pattern. A miss leaves the cursor in place. |
| Selections | V selects whole lines. v selects characters inclusively. Move to extend, Escape to cancel, d or x to delete. > and < shift the addressed lines using spaces, shiftwidth two and shiftround. |
| Command line | :w saves the in-memory copy. :q closes a clean copy and refuses unsaved edits. :q! discards them. :wq saves and closes. :set nu and :set number show addresses. :set nonu and :set nonumber hide them. Closing the copy ends the attempt. |
| Literal substitution | :s/old/new/ changes the first match on the current line. % before s addresses all lines. The closing slash is optional when flags are omitted. Append /g after the replacement to change every match per addressed line. Typing : in Visual supplies the selected line range. Substitution addresses complete lines even for a characterwise highlight. |

Each colon starts **one command line**. Press Enter to execute it. Vim also has a persistent Ex mode entered with Q. That mode is deferred. The command allowlist has no shell, script, arbitrary path or filesystem operation. The saved buffer lasts for the current practice copy. Progress lives separately.

**Boundaries.** Use ASCII letters, digits, spaces, underscores and hyphens in search patterns and literal substitution arguments. A replacement may be empty. Case matters. Prefix counts apply to h/j/k/l, word motions, $, gg/G, x, dd, d0, d$, D, scrolling, H/L and n/N. Put the count before the entire command. For example, 2d$ reaches through the end of the following line. Vim promotes this deletion to whole lines when only blanks precede the start. A count on d0 still targets the first column. Word changes target a run on a nonempty line. The simulator uses linear undo/redo, one buffer, one fixed-height window and fixed settings. Insert mode accepts direct text, Enter, Backspace and Escape. Unsupported commands show a message. Browser and operating-system shortcuts intercepted before a key reaches the page may take focus.

Blockwise Ctrl-V, named registers, macros, general patterns, marks, jumps through history, multiple buffers/windows, folding, plugins, shell commands and wide-character rectangular edits remain deferred. The exercises use unwrapped ASCII with one column per character. Long inserted lines scroll horizontally. Window positioning and history implement the exercise subset of terminal Vim.

## Repeat a change

In Normal mode, `.` costs one key and applies the last supported edit at the current cursor. Try `2x`, move to another line and press `.` to delete two characters there. Use `3.` to replace the count with three. The next plain dot keeps that count. Each change has its own undo and redo step.

Dot supports `x`, `dd`, uncounted `dw`, `d0`, and `d$` or `D`. For a linewise Visual shift, `Vj>` followed by `j.` shifts the next two addressed rows, starting at the new cursor. The remembered selection height clips at the last line. Vim ignores a count on dot for this Visual operation. Search, colon commands and ordinary movement leave the remembered edit available.

After an Insert or word-change session, Visual deletion or characterwise Visual shift, dot leaves the buffer in place and explains which edit it cannot repeat. A count greater than one on a word-deletion repeat also reports a limit. For the reference behavior, use terminal `:help .`, `:help visual-repeat`, `:help v_x`, `:help D`, `:help 0`, `:help $` and `:help 'number'`.

## Golf and local progress

A Golf result depends on exact text, Normal mode with no unfinished command, and the specified cursor or visible rows. Movement and view objectives also preserve all original text. The first finished action that reaches the objective completes and saves the attempt once. Counts, pending operators and unfinished command lines keep it open. Editing goals normally require Escape back to Normal mode. Search activities need a search or repeat in the appropriate direction. Cut a qualifier checks that the learner highlights the word and its space in Visual mode and deletes that selection. Highlighting the same span backwards also works. Golf accepts alternative solutions. A personal best records an observed count for this challenge version and scoring policy.

One printable key, digit, Escape, Enter, Backspace or delivered Ctrl chord counts as one action, including failed commands and recovery. Holding a key down suppresses repeats. Paste, drop and composition are blocked and exclude that attempt from comparable bests. Meta and Alt browser shortcuts are ignored while editing. Hints label assistance separately. An opened hint counts for the current visit to that activity, including retries. Revisiting starts fresh assistance tracking. Assisted and unassisted attempts have separate bests.

**Show live timer** controls the visible readout across attempts, series and reloads. Every new attempt measures time from its first captured editor key, including an unsupported key or a motion at a boundary. Initial focus, opening a hint and modifier-only keys leave the clock at zero. Active time counts focused time in the visible editor. Elapsed wall time includes interruptions. Refocusing resumes the same attempt. Both measurements end when the editor recognizes success or the attempt stops. Restart prepares a new clock. Golf ranks results by key count and keeps assisted and unassisted bests separately.

**Recent actions** and **Review saved attempts** group command lines such as `:set nu<Enter> · executed`, `/sun<Enter> · executed` and `?mis<Escape> · cancelled`. An unfinished line shows its current prefix. An unsupported command and a failed search or substitution show their respective outcomes. Open the review to compare all retained results for this activity, newest first. Each entry shows its assistance, action count and available times. New entries record the instant the attempt completed or stopped. Older entries identify their recorded time and any missing end time. Each recorded sequence replays from the fixture and shows its outcome, buffer, mode, cursor, visible rows and save state. **Action details** identifies the mode in which each key was used, including search or colon entry, changes, blocked input, unsupported keys and no-ops. Help and restart markers cost zero actions. A hint seen on the same visit also marks later retries as assisted. The sequence comes only from the focused practice field and its own help and restart controls.

Each attempt holds up to 256 events, including help and restart markers. At the limit it ends with its complete sequence. For each activity version and scoring policy, the version 2 journal retains cumulative visit and completion totals, the four most recent results, and the best comparable result for each assistance category. Older bests remain reviewable when newer attempts have higher scores. The journal stores each raw key once. Grouping affects only its display. New results tag their replay rules and store active and elapsed time. Previously recorded sequences retain their original substitution syntax during replay. Earlier version 2 sequences use the original command behavior, including keys that were unsupported when recorded. Existing time values and scores carry forward. Existing version 1 results under `vim-field-workshop/v1/` are read with their original counts, bests and timing. They have no recorded sequence. Version 2 uses `vim-field-workshop/v2/` on the same browser origin. If browser storage fills, the workshop labels the result unsaved and keeps it for the current visit. Browsers without origin locks can retain up to 16 pending results for the archive. An abrupt process exit can lose an unfinished attempt. Reset clears both Vim namespaces after confirmation.

## Hands-on owner review

Start the local server as described above. For owner QA, open its address in a fresh temporary browser profile. On macOS with Google Chrome, run this in a second terminal. Keep this profile open for the full walkthrough.

```sh
open -na "Google Chrome" --args --user-data-dir="$(mktemp -d)" http://127.0.0.1:5185/
```

1. In **Across the label**, enable **Show live timer**, then click the buffer. Press Shift and wait. The clock stays at zero. Press `z` and wait for it to advance. Tab out, wait and refocus. Press `ll` to finish. The time freezes. Review the saved three actions, active time and elapsed time. Choose **Try again** to see a fresh clock. Switch to **Command line**, then reload and check the timer preference.
2. In **Finding text → Locate a reading**, execute `/sun` with Enter. The cursor finds sun and the lesson stays open. Try `/missing` and Enter, then `?mis` and Escape. Type `/de` and inspect the pending prefix. Finish with `w` and Enter. Compare the grouped outcomes with every raw key in **Review saved attempts → Action details**.
3. In **Selections → Cut a qualifier**, type `dw`. The buffer reads `still pond` and the lesson stays open. Read the Visual selection feedback, press `u` to restore the original text, type `v4l`, inspect the five highlighted characters and checked checkpoint, then press `x`. Retry with `4lv4hd` to delete the same highlight backwards.
4. In **Vim Golf → Repair a repeated label**, type `d$`. Only `Low ` remains on the first line, including its space. Undo with `u`, then type `d0`. The first line reads `low tide`. Undo and press Ctrl-R to compare the buffer and cursor. Restart and use `dw` to complete Golf.
5. In **Vim Golf → Keep the compass points**, enter `:set nu`, `:set nonu`, `:set number` and `:set nonumber`, pressing Enter after each. Watch the gutter. Try `Vj>j.` and inspect the repeated two-row indent. Undo and redo the repeat. Restart, use `2dd`, then retry with `Vjx`. Both Golf routes finish in three actions. Open **Review saved attempts** to compare their sequences and replayed buffers together. Expand **Action details** within either attempt.
6. Disable **Show live timer**, restart the Golf challenge, open a hint, refocus and type `2d`. Tab away for several seconds, refocus and press `d`. Review the assisted three-action result and its two time measurements. Compare both bests and reload the same profile to verify persistence. In **Command line → Limit the revision**, type `Vj:`. After the supplied range, type `s/draft/final` and press Enter. Check that the first line still reads `draft map` and the other two begin with `final`. Inspect the grouped command and its individual keys in the saved attempt. Close the temporary browser and stop the server with Ctrl-C.

For the Visual range and optional final slash, see the Vim help topics [Visual operators](https://vimhelp.org/visual.txt.html#visual-operators) and [substitution](https://vimhelp.org/change.txt.html#%3Asubstitute).

The recorded terminal walkthrough gives the four starting files, significant spaces, one-based positions, option settings and real Vim help tags. Each browser activity includes a relevant terminal help tag. [Four edits and movements in real Vim](../examples/vim-reference.md)

## Verification

```sh
npm test
npm run build
npm run test:vim
npx playwright install chromium
npm run test:browser
```

The third command uses Python 3, POSIX pseudo-terminals and terminal Vim with timers. It starts a clean Vim in a disposable directory for each fixture and reads the resulting text, position, visible bounds, modified flag and line-number option. The reference setup uses a 40-column, six-row terminal with five text rows. The matching local reference build is Vim 9.0, patches 1–2136 and 2142. Consult the help shipped with your Vim for version-specific behavior.

The browser suite uses its own loopback port 5186 and temporary profiles. With a local Google Chrome installation you can skip the Chromium download and run `VIM_BROWSER_CHANNEL=chrome npm run test:browser` instead. It exercises every activity with browser key events and reopens a persistent test profile in a second browser process.

# Vim reference states and editing fundamentals

The first Vim foundation should let a
reviewer answer four questions in real Vim. What did the keystroke mean in
this mode? Which characters did the motion give the operator? Did the cursor
move when the window scrolled? Which lines did the selection cover before
they disappeared? One short case for each question keeps the distinctions
visible.

The destination is independent editing in real Vim, including using its help
to solve unfamiliar problems. Spelling and typing practice are independent
paths. The pilot draws on the [north star](../.context/NORTH-STAR.md),
[Vim progression](../.context/CURRICULUM-SCOPE.md),
[learning contracts](../.context/LEARNING-CONTRACTS.md) and
[verification references](../.context/REFERENCES.md).

## What makes a case reproducible

Give the reviewer the exact starting lines, including significant spaces and
line breaks, the starting mode and cursor, the keys in order, and the expected
lines, cursor and mode. Use one-based **(buffer line, byte column)** and short
ASCII text with ordinary spaces throughout this pilot. In Normal mode the
column identifies the character under the cursor. In Insert mode identify
the insertion point as the gap before or after a named character. Spell out
literal input, special keys and simultaneous Ctrl chords separately.

Include a checkpoint wherever the difference would disappear in the final
text. For a selection give its shape, anchor, moving end and covered text.
For a view give the text-window size and visible buffer lines, separately
from the cursor. For other cases, fit the whole passage in view and say so
once. Name the effective settings that affect each claim. Specify how to
restore the starting state, including any history or view the case depends
on. A readable passage and a few annotated steps are sufficient.

## Four reference cases

1. **Insert a missing initial and recover.** Start on the first letter of a
   nonempty line at (1, 1) in Normal mode in a fresh copy. Press `i`, type one
   literal letter before the original first letter, then press Escape. Show
   the insertion point advancing and the Normal cursor on the inserted letter
   at (1, 1). Escape leaves the edit in place. One Normal-mode `u` restores the
   original line. An immediate Ctrl-R reapplies that single change. Keep the
   insertion uninterrupted, with positive `undolevels` and no `u` flag in
   `cpoptions`. Record the cursor after each history step. Escape leaves
   Insert mode, undo reverses a change, reset opens a fresh baseline, and
   stopping can leave the session open with edits still unsaved. For a quit
   demonstration start with one unmodified, writable practice copy in one
   window with `nohidden`, `noconfirm` and `noautowriteall`. After redo, type
   `:q` and press Enter. Vim refuses to quit and the edit is still present.
   From there, `:wq` saves and closes the copy. On a separate fresh replay,
   `:q!` discards the unsaved edit and closes the copy. Compare the files on
   disk. [Insertion](https://vimhelp.org/insert.txt.html#i)
   · [Undo and redo](https://vimhelp.org/undo.txt.html#undo-commands)
   · [Quitting](https://vimhelp.org/editing.txt.html#%3Aquit)

2. **Reach a word and delete it with its separator.** Use one line with two
   leading spaces, a three-letter word, one space and a second word. Start at
   (1, 7) on the second word's first letter in Normal mode. Press `0` to reach
   the first space at (1, 1), then `w` to reach the first letter at (1, 3). Neither move edits
   text. Press `d` then `w`. The motion supplies an exclusive endpoint at the
   start of the second word. Original columns 3–6 disappear, the two leading
   spaces survive, and the cursor rests at (1, 3) on the second word's
   first letter in Normal mode. Use lowercase ASCII letters with ordinary
   Vim word classification. Explain why this interior-word result needs a
   word on the same line after the space. With the operated word at the end
   of a line, Vim has a special rule that spares the line break. This case
   builds on recognizing Normal commands and gives `d` a concrete extent.
   [Line and word motions](https://vimhelp.org/motion.txt.html#word-motions)
   · [Deletion](https://vimhelp.org/change.txt.html#d)

3. **Scroll the same window twice.** Use at least eight short, distinct,
   unindented lines. Start in Normal mode at (2, 1) with lines 1–5 visible
   in a window five text rows high and 40 columns wide. Use one screen row
   per buffer line, `nowrap`, `nofoldenable`, `scrolloff=0`, no diff filler
   or horizontal offset, and no count. Press Ctrl-E once. Lines 2–6 are
   visible and the cursor still points at (2, 1). Press it again. Lines 3–7
   are visible and the cursor has moved to (3, 1) to stay on screen. Text and
   mode stay the same. From the **restored starting view**, Ctrl-Y cannot
   expose a line before line 1. Expect lines 1–5 and cursor (2, 1). Count text
   rows inside the window, excluding status and command lines. This case
   needs only a buffer position and a notion of what fits on screen. A parent
   can ask which line came into view and which line the cursor points to.
   [Scrolling and cursor visibility](https://vimhelp.org/scroll.txt.html#scrolling)
   · [Scroll margin](https://vimhelp.org/options.txt.html#%27scrolloff%27)

4. **Select two whole lines and remove them.** Use four distinct, unindented
   lines of at least three letters each. In Normal mode on (2, 2), press
   uppercase `V`, then `j`. Check the active linewise Visual selection
   before applying `d`. The anchor is (2, 2) and the moving end is (3, 2).
   All of lines 2 and 3 are selected, including their first and last letters.
   Ordinary Normal-mode `j` from the same start reaches (3, 2) without a
   selection. In the Visual branch, `d` removes both complete lines. Original
   lines 1 and 4 remain separate, the selection ends, and with `startofline`
   the Normal cursor is on the new line 2 at column 1. Set `selectmode=`,
   `selection=inclusive` and `virtualedit=`. During setup, use `0` then `l`
   on line 2 to establish both the actual and desired column. Escape at the
   selection checkpoint cancels the selection and preserves the text. Replay
   from the baseline for deletion. This reuses mode recovery and the familiar delete
   operator while making its operand visible.
   [Visual mode](https://vimhelp.org/visual.txt.html#V)
   · [Visual delete](https://vimhelp.org/change.txt.html#v_d)

## Evidence for Stage C acceptance

- Author the short buffers and literal keystrokes, predict the checkpoints
  from command help, then replay each path in a fresh, disposable **real Vim**
  session. Record the build and patch level from `:version`, the invocation
  and effective option values. A suitable starting point is
  `vim -N -u NONE -i NONE -n --cmd 'set nomodeline noundofile'` on a fresh
  copy. This gives the reviewer Vim defaults and unmapped keys, skips plugins
  and isolates the replay from saved history.
  Name the help tags a reviewer can open in that same build. Use a fresh
  session for reset so an undo branch or saved view cannot change a replay.
- Compare the actual lines (including spaces), positions and modes against
  each prediction. Pause with `showmode` and `ruler` enabled to read the
  current mode and cursor and inspect the live highlight. Entering an Ex
  command changes mode, and marks from a past selection cannot establish the
  current one. Use a visible Vim window for the scrolling case, redraw and
  confirm its actual dimensions and first/last visible lines before the first
  key and after each scroll. Built-ins such as `winheight(0)`, `winwidth(0)`,
  `line('w0')` and `line('w$')` can corroborate the view. Keep setup and
  inspection separate from the tested keys. Give enough setup detail for a
  second reviewer to reproduce the view. Report predicted and observed states,
  boundary results and any discrepancy before calling a case verified.
- Label the learner aim. Reproducing undo/redo or demonstrating Visual
  selection requires the stated technique and its intermediate state. For
  the practical outcome “remove the two middle lines,” any method preserving
  both surrounding lines succeeds. Record the reference cursor and mode for
  replay and grade them only when the aim depends on them. Favor understandable
  edits without a timer or shortest-sequence score.

## What follows the pilot

| Build on | Later capability and reason for the dependency |
|---|---|
| A known buffer position | Extend character, word and line movement to `$`, document targets `1G` and `G`, and counted motions. Check whitespace, short lines and file limits before combining jumps. |
| Cursor versus visible window | Add `H`, `M`, `L` relative to the current view and Ctrl-Y/Ctrl-E in both directions with margins. Contrast Ctrl-U/Ctrl-D, which use `'scroll'` (initially half a window) and move the cursor when possible. A supplied count changes subsequent half-window scrolling. Vary wrapping, `'startofline'`, margins and buffer ends deliberately. |
| A target and direction | Search forward with `/` and backward with `?`, repeat in the original or opposite direction with `n` and `N`, then use marks and jumps to return. Repeated matches make direction observable. |
| Operator extent and selection shape | Add change, yank, put, text objects and dot repeat. Compare characterwise `v`, linewise `V` and rectangular Ctrl-V, then apply block deletion and line indentation using `>` and `<`. Columns, ragged lines and indent settings matter for these tasks. |
| A selection spanning known lines | Introduce Ex ranges and substitutions. From Visual mode `:` supplies the range `'<,'>`. An ordinary substitution on that range addresses whole lines, so it can match outside highlighted columns. |
| Edits one can repeat and recover from | Choose registers, record and replay macros, work across buffers and windows, and consult built-in `:help` for unfamiliar commands. Combine these skills to repair a paragraph, reshape a list, revise notes and edit Markdown. Help is available in real Vim from the first case onward. |

These are dependencies for choosing future tasks. They impose no unlocks.
Future browser releases should grow through these capabilities, identify what
each release supports, report unsupported commands explicitly, and let the
learner carry the same passage and task into real Vim.

## Deliverable and review

Keep the four portable, human-readable references under
`examples/` with a link in its index. Explain why each
change occurs, identify helpful prerequisites and include
a short parent or learner bridge where useful.

Verify the cases and boundaries against official help
and controlled real Vim. Obtain independent read-only
review of the states and any corrections. Give the owner
the verification evidence and remaining decisions for
QA. Lessons, drills, games, browser engine and simulator
design, application infrastructure and other paths
require separate scope.

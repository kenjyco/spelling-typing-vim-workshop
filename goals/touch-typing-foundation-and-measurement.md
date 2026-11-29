# Touch typing on US QWERTY and measuring a copied line

**Touch-typing foundation brief.**
The long-term aim is comfortable, fluent typing without routinely looking at
the physical keyboard. Speed and accuracy tracking are intended capabilities.
These first examples should let a reviewer check a movement recommendation
at a keyboard and work out exactly what a copied line can tell a parent.
Foundation examples come first, teaching arrangement second, interaction third.
See the [curriculum scope](../.context/CURRICULUM-SCOPE.md) and
[learning contracts](../.context/LEARNING-CONTRACTS.md).

## Movements to author

Use a physical US QWERTY keyboard with Caps Lock off. Declare the available
text keys, modifiers (none here), starting position, movement and return for
each example. Keycap names below are uppercase. Copy targets are lowercase.

| Example | What the author should make possible |
|---|---|
| Find home and alternate hands | Locate the home row, using the F/J marks if present or looking briefly to orient. Set the left index on F and the right on J, with the other fingers resting lightly over A/S/D and K/L/semicolon. Only F and J produce target text here. Use a short nonword alternation. |
| Add Space | Keep the index fingers oriented, tap Space with whichever thumb feels comfortable, release it and continue with the next group. Use the five-character target `fj jf` (one ordinary space) for the measurement cases. |
| Reach and return | Introduce G. Reach one key right from F with the left index, release G and return that finger to F. Request an F immediately after G so the target actually calls for the return. |

G adds one text key and demonstrates an index leaving its home position.
D and K are home positions for the middle fingers. Save those two presses for
the next extension, where a new finger on each hand is the point of the example.
Use original, GNU Typist-style structured combinations. These movement choices
draw on the [Typing Jungle handbook, Home Row](https://s.typingclub.com/m/edclubdocs/media/pdf/typing-jungle-handbook.pdf),
[English Typing Basics, lesson 1](https://prts-mppolice.nic.in/archive/e-Courses/Content%20of%20English%20Typing.pdf)
and the [project's typing design references](../.context/REFERENCES.md).

Give each example an untimed option with no countdown, rate or speed target.
Introduce Backspace (backward Delete on some keyboards) for removing the
preceding character at the end of the line, and Enter/Return for submitting.
After a control-key reach, allow time to find home again. Describe pause,
resume and stop as actions with no extra key binding required. Preserve the
draft on pause. An incorrect submission stays available for comparison while
the learner edits a copy or stops. Starting again opens a fresh attempt.

Include a short explanation for the learner and a parent bridge for each
movement. A parent can watch where the index returns, ask how the reach feels,
and offer a rest or another untimed try. Keystrokes and matching text cannot
establish finger choice, posture, gaze or comfort.

Later examples can add keys and reaches, eligible words, Shift, punctuation,
phrases and longer text for comfortable fluency. Optional Typespeed-style
games come later. A spelling word qualifies only once every required key and
operation has been introduced. Visible copying records exposure. Independent
spelling recall and Vim practice remain available on their own paths.

## How to score one attempt

- **Agreement.** Preserve every submitted line verbatim and in order, before
  feedback. Compare the first and the last submitted line separately against
  the whole target, character for character, including case and every space.
  Enter submits without adding a newline. Each result is match or mismatch.
  With no submission both are unavailable. A stopped draft stays labeled as
  a draft, even if it differs from the last submission.
- **Edits.** Describe observed text changes in order, including what was
  deleted or replaced, and whether each change preceded or followed the first
  submission. Keep a submitted mismatch distinct from a mismatch visible
  only in a draft. A deletion can remove correct text. A Backspace command
  can change nothing. Neither its count nor a perfect final line establishes
  an error count. Missing edit history means unknown.
- **Time.** In a timed scenario the explicit Start in focus opens the first
  interval on an empty draft. End at the first exact submission, or at Stop
  if the learner finishes earlier. A mismatch leaves the attempt open for
  repair. Wall seconds run from Start to End. Focused seconds sum the open
  intervals between those boundaries, including thinking, feedback and editing
  while active. Pause or focus loss closes an open interval once. Regaining
  focus leaves it closed until explicit Resume in focus. Keep the draft
  frozen and accept no submissions during that interval. Stop remains
  available. If the history shows a draft change during the break, flag the
  unexplained change and withhold the rate. Use ordered exercise-relative
  timestamps. With inadequate
  timing, report only durations supported by the history. Untimed practice
  needs no timestamps.
- **Rate.** Use corrected completion WPM = (completed target characters / 5)
  × (60 / focused seconds). Count each target letter and literal space once,
  including target punctuation if later introduced. Controls, deleted text
  and earlier mismatched submissions add no characters to that count. The
  denominator includes all active time in this attempt through completion.
  Require a timed, exactly completed target, a complete history with known
  direct input and a positive, verifiable focused duration. Ordinary direct
  corrections stay eligible. Report an unavailable rate with the reason for
  an untimed or unfinished attempt, zero or uncertain duration, or exceptional
  input as defined below. Use unrounded values for checking. A rate from any
  of these tiny lines serves only to check arithmetic. Keep details optional
  and out of ordinary practice feedback. A longer comparable sample will be
  needed to interpret speed or progress.

For this first direct-entry rate, flag selection replacement, paste, held-key
repeat, composition, automatic replacement and unknown origin as ineligible
anywhere in the attempt. Preserve available submission comparisons. Describe
a replacement by its before/after span and its known cause, a paste by the
inserted text, and repeat by the text actually produced. For composition use
the committed text once and distinguish interim states. Label automatic
changes as such. These are input conditions and carry no error penalty.
These decisions apply to authored exercise histories. Browser support for
identifying each condition needs separate testing.

## Scenarios and acceptance checks for Stage C

Author fictional, exercise-scoped histories and a separate answer key.
Use the Space example throughout. Start each timed case in focus at 0 seconds.
Record enough ordered actions, draft changes, submission snapshots and time
boundaries for someone else to reconstruct each answer. In the table, direct
entry means a sequence of individual insertions. A match ends the case.

| Case to author | Evidence the answer key must recover |
|---|---|
| Direct copy, submit at 10 s | One exact submission, both comparisons match, no observed edit of existing text. Wall and focused each 10 s, 6 WPM. |
| Correct before submitting at 12 s | Enter a final j in place of f, delete it and enter f. Both comparisons match on the single submission. One deletion and re-entry before submission. Wall and focused each 12 s, 5 WPM. |
| Submit the same wrong ending at 8 s, repair and submit at 15 s | First line `fj jj` mismatches. Final `fj jf` matches. The deletion and re-entry follow the first submission. Wall and focused each 15 s, 4 WPM. |
| Pause at 4 s, lose focus at 6 s, regain focus at 12 s, resume at 24 s, submit at 30 s | Carry the partial line through the break and finish it directly. One exact submission, no observed correction. Wall 30 s, focused 4 + 6 = 10 s, 6 WPM. With Pause omitted, focus loss closes the first interval at 6 s. Focused time totals 12 s, giving 5 WPM. |
| Replace a selected wrong ending with a pasted f before submitting at 10 s | Preserve the selected j and the one replacement with its paste origin. Both comparisons match. Wall and focused each 10 s. Withhold the rate even though the text and times match the direct-copy case. |

Include short boundary checks in the answer key. Stop before any submission,
stop after a mismatch, try an untimed exact copy, and consider a recorded
exact copy with zero duration. For each, identify the available comparisons
and the reason for withholding WPM. Where a rate is unavailable, keep the
observations that can still be supported.

A separate reviewer should be able to check every target against its introduced
characters and controls, trace each history without seeing the answer key,
then compare submissions, edits, active intervals, both durations, and the
rate or exclusion reason. Give a parent one example of two identical final
lines with different histories. Check sources, arithmetic, relative links
and portability. Record independent review findings separately from owner QA.
Physical reach, gaze and comfort require observation at a real keyboard and
the learner's report. Actual focus transitions, input origins and committed
text under different browsers or input methods require later browser testing.

## Foundation-example scope

The three physical examples include constrained drills, explanations, recovery
guidance and parent bridges. The five fictional histories, interruption variant
and boundary checks have independently reproducible answers under these
measurement rules. The materials belong under `examples/`, linked from its
index. Verification covers source review, introduced keys and controls,
independent replay, arithmetic, links and portability. Review findings identify
any remaining human or browser checks.

This pass covers foundation content only. Teaching sequences, software,
event collection, games, UI, accounts, servers, databases, audio, spelling
expansion, Vim examples or emulation, and generalized curriculum infrastructure
are outside it. Publishing and commit execution require separate authorization.

# Answer key for the copied line

Use this after replaying the [practice sheet](typing-practice.md). The target
is `fj jf`. Compare whole submissions exactly, including case and the single
space. If there is just one submission, it supplies both comparisons.

## What was submitted?

| History | Saved submissions in order | First / final agreement | What happened in the draft |
|---|---|---|---|
| A | `fj jf` | Match / match | Five direct insertions. No existing text was edited. |
| B | `fj jf` | Match / match | The draft ended in `jj`. Backspace removed its last `j` and a direct `f` completed the repair before Enter. |
| C | `fj jj` then `fj jf` | Mismatch / match | The wrong ending was submitted. Backspace removed the final `j` from a working copy and a direct `f` took its place before the second Enter. |
| D | `fj jf` | Match / match | The partial draft `fj` survived the break. Three direct taps finished it. No correction observed. |
| D, focus loss only | `fj jf` | Match / match | Same draft, inputs and submission as D. |
| E | `fj jf` | Match / match | Selecting the last `j` left the draft intact. Pasting `f` replaced that one-character span, changing `fj jj` to `fj jf` before Enter. |

**For a parent.** A and B finish with exactly the same line. In B you can
point to the deleted `j` and the new `f` even though the parent first sees a
match at submission. With only the submitted line, prior corrections would
be unknown. A Backspace can also remove correct text or do nothing on an empty
draft. Counting presses cannot tell you how many mistakes someone made.

## How much time counted?

Wall time runs from Start to the first exact submission, or to Stop if the
attempt ends earlier. Focused exercise time sums the active intervals within
those bounds, including thinking, feedback and correction. A mismatch keeps
the clock running while active. Pause or loss of focus closes an open interval
once. Regaining focus leaves it closed until an explicit Resume in focus.
The draft is frozen and submissions are suspended during a break.

Corrected completion WPM = (completed target characters / 5) × (60 / focused
seconds). Count the four target letters and the space once. Controls,
discarded text and the earlier mismatch add zero to that numerator. For an
eligible attempt here the calculation reduces to 60 divided by focused seconds.

| History | Active intervals (seconds since Start) | Wall seconds | Focused seconds | Corrected completion WPM |
|---|---|---:|---:|---|
| A | 0–10 | 10 | 10 | 60 / 10 = **6** |
| B | 0–12 | 12 | 12 | 60 / 12 = **5** |
| C | 0–15, including the repair after 8 | 15 | 15 | 60 / 15 = **4** |
| D | 0–4 and 24–30 | 30 | 4 + 6 = 10 | 60 / 10 = **6** |
| D, focus loss only | 0–6 and 24–30 | 30 | 6 + 6 = 12 | 60 / 12 = **5** |
| E | 0–10 | 10 | 10 | **Unavailable.** The selected ending was replaced by paste. |

## Where agreement and rate come apart

| Short check | Saved submissions and comparisons | Draft and correction evidence | Wall / focused seconds | WPM decision |
|---|---|---|---|---|
| 1. Stop before Enter | None. First and final unavailable. | Only a directly entered `fj` draft at Stop. | 4 / 4 (active 0–4) | Unavailable. No completed submission. |
| 2. Stop after a mismatch | Only `fj jj`. First and final both mismatch. | After Enter the last `j` was deleted and `f` typed. The exact `fj jf` at Stop is still a draft. | 12 / 12 (active 0–12) | Unavailable. The repaired draft was never submitted. |
| 3. Untimed exact copy | Only `fj jf`. Both match. | Direct entry with no observed correction. | Both unmeasured | Unavailable. Practice was untimed. |
| 4. Recorded zero duration | Only `fj jf`. Both match. | Direct entry with no observed correction. Order is known despite the tied timestamps. | 0 / 0 as recorded | Unavailable. A zero denominator gives no rate. |

A direct correction can qualify when the history is complete and the focused
duration is positive and verifiable. Selection replacement, paste, held-key
repeat, composition, automatic replacement or unknown input origin anywhere
in an attempt makes this direct-entry rate unavailable. Preserve the text
comparisons. These conditions carry no error penalty. If a draft changes
during a break, flag the unexplained change and withhold the rate. If clock
events are missing or ambiguous, report only the durations they support.
See the [full measurement rules](../goals/touch-typing-foundation-and-measurement.md).

These five-character rates check the arithmetic. A judgment about fluency
needs a longer comparable sample. Seeing the target gives the learner exposure
to it. An exact submission establishes only that the text matches the visible
target. Record copying as observed when you see the learner use the target to
enter the line. Independent spelling recall needs
its own prompt. To learn how a movement was made or felt, watch at the
keyboard and ask the learner.

# Learning contracts

## Status and purpose

This document defines planned learning, evidence, and feedback behavior for
Spelling, Typing & Vim Workshop V2. It does not establish completed content,
implemented features, verified measurements, educational effectiveness, or
owner acceptance. The three paths must remain independently usable. Short
visits, untimed practice, stopping, and recovery are supported intentions;
spelling recall has no speed requirement.

Build correct minimal examples and concise explanations first, arrange teaching
material after review, and implement interaction later. Definitions, contrasts,
prerequisites, drills, lessons, and activities are different artifacts. Neither
one source group nor one word requires its own lesson, file, or goal.

## Coverage and example quality

Account for every supplied spelling group and word as usable, reviewed learning
content, preserving source traceability privately. Every source group also needs
reviewed additional words selected for a clear instructional purpose, such as a
prerequisite, contrast, condition, limit, or later application example. An inventory
alone does not complete coverage. A small pilot checks the approach; it does not
reduce this complete-course commitment.

Spelling coverage includes sound–spelling relationships, syllable features,
bases and affixes, ending changes, contractions, capitalization, word boundaries,
meaning-dependent forms, and related families. Keep supplied wording separate
from newly authored explanations. Review compressed or inaccurate source claims
independently; do not invent a teacher-designated irregular-word subset.

A useful example establishes the target, meaning, feature, worked contrast,
necessary context, answer policy, concise explanation, limits, and intended
spoken prompt. Add a parent bridge when useful. Use only structure that supports
checking and reuse. Track coverage and prerequisites without mandatory unlocks.
Verify instructional claims against the sources in [References](REFERENCES.md).

## Evidence and adaptation

Learning recommendations must consider relevant evidence from all in-platform
attempts, supplemented by reviewed outside observations. They must distinguish
performance types rather than combine them into one success score.

Preserve each submission verbatim before feedback or hints. Later correction is
new evidence linked to the original, not an overwrite. If help is requested
during an unfinished draft, retain an appropriate exercise-scoped snapshot and
label it as a draft; do not invent a completed submission.

For an interpretable attempt, retain its activity and target identity, content
version, applicable audio identity/version, submission, assistance and exposure,
result, and relevant timing or sequence. Distinguish copying, unaided recall,
hinted work, immediate correction, delayed recall, and application in a new
context. Exposure in another path can matter: copying or editing a recently
seen spelling is additional exposure, not independent recall evidence.

Feedback should identify an observable difference and explain the relevant
spelling relationship. A missing letter, changed ending, or different word
boundary does not reveal why it occurred. Model-generated classifications are
tentative proposals. Child-facing instructional hints must use reviewed content;
unreviewed generated explanations must not silently become teaching authority.

Adaptation can recommend revisiting a contrast, requesting context, trying a
different example, or returning later. Give a comprehensible reason tied to
actual evidence and allow the learner or parent to decline. A conditional rule
may be sufficient; no machine-learning system or live-model architecture is
required. A single success does not establish mastery, and repeated difficulty
does not establish a diagnosis. Record uncertainties and allow interpretations
to change when better evidence arrives.

## Spelling prompts, answers, and audio

For spelling recall, provide sentence context with a missing-word position and
explicitly speak the intended target. The authored prompt must make clear which
word to spell. Record the spoken context and target separately from the written
answer; choose the exact delivery sequence during content review.

Keep the written target hidden during unaided recall. Revealing it records
exposure and changes how subsequent performance should be interpreted.

A sentence containing only a blank is a context or vocabulary inference task.
Several completions may fit. Do not score it as spelling one prespecified word
unless that target has been identified. A dictionary-valid response may still
be the wrong word for an established meaning; sound alone cannot resolve a
homophone. Missing context remains missing.

Define acceptance deliberately, including capitalization, apostrophes,
punctuation, word boundaries, and any normalization. Preserve the original even
when normalization is permitted. Paper-first answers and reported typing slips
remain self-report rather than independently verified performance.

Plan later mixed practice, selected unfamiliar examples of taught relationships,
and brief writing use. Keep immediate repair separate from later recall and
transfer. Help must explain the immediate issue, offer available related
material, and return to the unfinished activity. Do not advertise unwritten
explanations as functioning help.

The learner should consume owner-reviewed static audio without synthesis tools,
credentials, or a live service. Keep canonical answers, pronunciation overrides,
spoken text, generated bytes, and provenance distinct. Generation, integrity
checks, adult listening approval, child comprehension, and device playback are
separate evidence. Approval must identify the reviewed bytes; changed audio
requires renewed review. Ordinary word speech synthesis does not establish
accurate isolated-phoneme instruction. The separate engine comparison remains
an experiment until its results are reviewed.

## Private parent submissions

Plan intake for typed observations, original work images, and compiled
error-to-correction logs. Preserve the submitted artifact privately. Image
transcription is a reviewable draft; retain unclear characters and ask only for
context that would change the next useful decision.

The minimum useful record contains the reported attempted form, intended target
or uncertainty, source kind, and available context. Dates, original sentences,
task type, assistance, and production method may be unknown. A compiled log
does not establish original sentences or independent attempt dates. Confirming
a reported target does not confirm a proposed explanation for the error.

Return a concrete comparison, a reviewed account of how the target spelling
works, bounded possible interpretations, and a small follow-up that could
clarify them. Permit transcription corrections, target changes, added context,
and rejected interpretations without erasing the original evidence.

Repeated records are not necessarily independent performances. Deduplicate
imports without discarding provenance. Selectively collected observations do
not provide an overall error-rate denominator. Link subsequent practice and
outside observations without claiming representative sampling.

Keep identities, photographs, correspondence, and attempt histories private and
out of public source. Require no full name, school, or teacher identity for
analysis. Plan parent control over export, deletion, and any external processing;
do not assume permission to send private submissions to another service.

## Typing content and measurement

Plan orientation, home positions, fingers and return, controlled reaches,
combinations and words, spaces, Shift and capitalization, punctuation, longer
phrases, correction, and comfortable fluency. GNU Typist-inspired structured
practice and Typespeed-inspired word games are design references, not proof of
instructional effectiveness or permission to reproduce their material.

Each constrained drill declares introduced physical keys, finger/reach demands,
and modifiers. A spelling word is eligible only when every required key and
operation is appropriate for that drill. Otherwise use suitable typing material.
Later free practice is visibly different. Visible-copy typing records exposure,
not spelling recall. Keyboard events cannot establish which finger was used or
whether the posture was comfortable; those require observation.

Define these measures separately before implementation:

- First-submission agreement: whether the first submitted line matches under
  the declared comparison policy.
- Final-text agreement: how the final submitted text matches; an alignment-based
  percentage requires an explicit insertion/deletion/substitution policy.
- Entry observations: edits and corrections actually captured within the
  exercise. A perfect submitted line does not prove error-free entry.
- Wall time: the declared start-to-finish interval, including interruptions.
- Focused exercise time: eligible intervals under explicit pause, focus-loss,
  and resume rules. It includes thinking while focused; it is not inferred
  finger-motion time.
- Rate: a named character-count convention and denominator. A candidate corrected
  completion rate uses completed-target characters, including spaces and
  punctuation, divided by five and eligible minutes. It includes correction
  time and must not be presented as raw error-free typing speed.

Define when timing starts and ends, incomplete attempts, zero-duration cases,
and rate eligibility. Handle selection replacement, paste, held-key repeat,
composition, automatic replacement, lost focus, pause, and resume explicitly.
Composition is an input mechanism, not automatically an error. Unknown input
origin or inadequate timing evidence may require a qualified result or no rate.
Backspace counts are not error counts; keydown counts are not text length.

Collect only exercise-scoped evidence needed for the chosen measures, never
system-wide keystrokes. Detailed metrics should be unobtrusive and optional to
display. Aggregate compatible records with their actual durations and scope;
never infer a whole-session denominator from a truncated recent-attempt feed.
Keep games optional and timing separate from spelling recall.

## Vim toward practical fluency

Plan the complete progression: cursor and modes; insertion, Escape, safe
stopping, undo/redo and reset; character, word, line and document movement;
counts and target finding; operators and motions; delete/change/yank/put; text
objects, visual selection and dot repeat; search, marks, jumps, ranges and
substitution; registers, macros, buffers, windows and help; integrated editing
and later simple Markdown. Keep customization, plugins, shell integration and
editor programming separate from core proficiency.

Every reference example specifies an initial buffer, cursor, mode, relevant
settings, action sequence, and expected buffer/cursor/mode. Verify against
official Vim documentation and, when authorized, controlled real-Vim examples.
Check boundary behavior rather than generalizing from one convenient buffer.

An eventual browser implementation must declare its bounded supported subset
and handle unsupported commands honestly. Plan a transition to real Vim;
simulation is not the permanent definition of the subject. Make undo, reset,
mode recovery and safe stopping understandable from the beginning.

Distinguish a reference sequence from learner success. An outcome task accepts
valid alternate editing methods; a technique task states its required method.
Require final cursor or mode only when relevant to the objective. Reward the
intended edit and understanding, not command golf. Normal-mode commands are
editing actions, not typing-copy characters. Reused spelling content is exposure,
and ordinary spelling remains available independently.

## Pilot review questions

A small representative pilot should answer these questions without claiming
full coverage or authorizing additional work:

- Can ending/plural contrasts, a contraction and a contextual homophone express
  accurate explanations, limits, target identity and answer policy?
- Do prompts distinguish identified-target recall from ambiguous blank filling?
- Can preserved submissions support targeted hints and understandable revisit
  recommendations without unsupported conclusions?
- Can a clear outside observation and an uncertain log entry retain different
  evidence limits and produce useful next steps?
- Do typing scenarios distinguish correct first submission, correction before
  submission, later repair, and interruption or exceptional input?
- Do Vim examples verify states while allowing appropriate alternate solutions
  and recovery?

Open decisions include exact audio delivery, text normalization, event retention,
rate eligibility, review scheduling, private processing, and the first supported
Vim subset. Record later source inspection, automated checks, independent review,
owner QA and explicit acceptance separately.

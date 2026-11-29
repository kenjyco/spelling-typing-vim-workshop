# Curriculum scope

## Complete coverage commitment

The intended spelling foundation accounts for the supplied source set's **25 groups, 375 source occurrences, and 374 exact distinct written forms**. Coverage means usable, reviewed learning content for the complete set, with appropriate explanations, meaning and prompt information, and practice opportunities. An inventory or a set of metadata labels alone does not complete that commitment.

Every source group also needs additional fitting words. Choose additions for a stated purpose: a clearer example, a necessary contrast, an important limit, a related family, or later practice with an unfamiliar example of a taught pattern. Do not impose a fixed expansion quota or pad a group with weak matches. Added words require the same instructional and pronunciation review as initial targets.

Preserve source occurrences and original group order in private traceability records, including repeated forms. Teaching may combine, split, reorder, and revisit material. Public examples should be understandable without access to those records. One source entry does not require one lesson, goal, file, or game.

## Spelling knowledge and metadata

The foundation must cover:

| Area | Required distinctions |
|---|---|
| Sounds and spellings | Short vowels, vowel teams, diphthongs, consonant blends and multi-letter sound spellings; distinguish letters from sounds and acknowledge pronunciation variation. |
| Syllables and stress | Useful short-vowel, open/closed, consonant-le, and VCCCV representations; stress and schwa; checked limits rather than absolute syllable rules. |
| Vowel families | R-controlled spellings and the varied relationships represented by au/augh/ou/ough, ei/eigh, and oo-related spellings. Shared letters do not guarantee one pronunciation. |
| Bases and endings | Plurals, unchanged bases, consonant doubling, final-e changes, and conditional y changes; distinguish regular patterns from forms that require a different explanation. |
| Word parts | Compounds, productive prefixes and suffixes, meaningful related families, and relevant spelling or pronunciation changes. Actual words may require more than the source heading suggests. |
| Meaning and conventions | Contextual homophones, contractions and their expansions, capitalization, apostrophes, and word boundaries. A valid dictionary word can still be unintended in context. |
| Final syllables | Reviewed examples and contrasts for -tion, -ture, and -sion, with pronunciation and meaning specified where needed. |

Each group needs checked skill and pattern metadata. Allow a word to link to several relevant skills. Record the intended feature, useful prerequisites, contrasts or limits, and the evidence supporting the explanation. Add word-specific meaning or pronunciation information when a group-level account is insufficient. Keep source labels distinguishable from new instructional classifications.

Spelling practice should support audio-led targets with context when needed. Canonical written answers, spoken prompts, pronunciation choices, generated audio, and approval remain distinct. The learner should eventually use reviewed static audio without synthesis software, credentials, or a live model. Ordinary word TTS does not automatically provide suitable isolated phoneme instruction.

Provide revisits across visits, later mixed practice, selected unfamiliar pattern examples, and brief writing use. Preserve copying, immediate repair, delayed recall, and transfer as different observations. Paper-first answers and reports of typing slips remain labeled self-report.

## Physical typing progression

Plan a complete gradual path:

1. Keyboard orientation, comfortable posture and reach, home positions, and locating keys physically.
2. Fingers, return to home, controlled reaches, and deliberate practice of introduced keys.
3. Useful combinations, short words, and spaces, expanding the available key set deliberately.
4. Shift, capitalization, punctuation, and the coordination they require.
5. Longer phrases and sentences, correction, pauses, and comfortable fluency.
6. Meaningful timing, accuracy, and progress comparisons on appropriately defined exercises.

Use GNU Typist-like progression and nonword key drills as design references. Early exercises can practice positions and reaches without forcing unsuitable vocabulary into a tiny key set. Constrained drills must use introduced text keys and explicitly taught controls. Later free practice must be visibly different.

Typespeed-inspired optional games can offer another way to practice. A game using spelling words must respect the introduced keys, including any required capitals or punctuation. Time pressure is optional and must not become a requirement for ordinary spelling access or evidence of independent spelling recall.

Before implementation, define first-submission agreement, final-text agreement, observed entry errors and corrections, wall time, the chosen exercise-time measure, and any rate convention. Handle pauses, focus, selection replacement, paste, repeat, composition, and automatic changes honestly. Detailed measures remain exercise-scoped and unobtrusive. See [LEARNING-CONTRACTS.md](LEARNING-CONTRACTS.md); physical comfort and finger use still need observation at the actual keyboard.

## Vim toward practical fluency

Keep all six areas in the intended progression:

| Area | Intended capability |
|---|---|
| 1. Modes and recovery | Understand cursor and mode; insert text; use Escape; undo/redo; reset; stop safely; distinguish unsaved changes; obtain basic help. |
| 2. Movement | Move by character, word, line, and document; use counts; find deliberate targets; understand where motions stop. |
| 3. Composed editing | Combine operators and motions; delete, change, yank, and put; use text objects, visual selection, and dot repeat. |
| 4. Finding and addressing | Search and repeat searches; use marks and jumps; understand ranges and substitutions. |
| 5. Repeated and multi-buffer work | Use registers and macros, repeat useful edits, manage buffers and windows, and consult help effectively. |
| 6. Integrated tasks | Repair paragraphs, reshape lists, revise repeated wording, organize notes, and later edit simple Markdown. |

Choose the teaching order by dependencies and useful examples. Advanced customization, plugins, shell integration, and editor programming are separate from core proficiency.

The required navigation and editing sequence builds from finding a place in a note to revising a whole passage.

1. Jump to a location. In Normal mode, `0` reaches the first character of the current line, including leading whitespace, and `$` reaches its end. `1G` and `G` reach the first and last buffer lines. A count before `G` names a buffer line, with counts beyond the end landing on the last line.
2. Keep context in a long note. `Ctrl-Y` scrolls the window one line toward the start and `Ctrl-E` one toward the end. The cursor keeps its buffer position when possible and moves when needed to stay visible with the `'scrolloff'` margin. `Ctrl-U` and `Ctrl-D` scroll up and down by `'scroll'` (half a window by default) and move the cursor the same distance when possible. A count sets `'scroll'` for this and subsequent uses. Account for wrapping, file boundaries, and the cursor column under `'startofline'`. Use `H`, `M`, and `L` to reach the high, middle, and low lines of the current view. Their buffer line numbers depend on the view, and `'scrolloff'` can adjust the outer targets.
3. Find repeated wording. Search forward with `/` or backward with `?`. Repeat in the original search direction with `n` or in the opposite direction with `N`.
4. Edit by selection shape. Extend `v` with motions to select characters, `V` to select whole lines, and `Ctrl-V` to select a rectangular block. Move a phrase, shift selected whole lines right with `>` or left with `<`, then use blockwise `d` to remove unwanted leading columns from several lines.
5. Revise wording across a passage. Pressing `:` in Visual mode supplies the line range `'<,'>`. Use `:'<,'>s/draft/final/g` to substitute on the addressed lines. Matches can extend outside the highlighted columns even when the selection was characterwise or blockwise.

For each reference example, specify settings and initial and expected buffer, cursor, window, selection, and mode. Verify those states and boundary cases against official Vim documentation and, when authorized, controlled real-Vim examples. Plan to extend the browser simulator through this sequence as examples are verified. Each release must identify its supported subset and explicitly report unsupported commands. Carry the same editing tasks into real Vim.

Learner success should match the intended editing result. Require a particular technique only when the activity explicitly teaches it. Do not make command golf or speed the measure of understanding. Normal-mode commands and inserted text must remain distinguishable from typing evidence.

## Parent companion and independent paths

Parent support and adaptation are core scope throughout the curriculum. Support importing or recording actual outside-work observations, reviewing workshop evidence, identifying useful contrasts, checking proposed explanations, linking existing teaching, proposing additions, and revisiting recommendations as evidence changes. Preserve uncertainty and original records without publishing personal histories.

Typing measurement scenarios and Vim state examples belong to separate bounded authoring goals. Pilot selection sets the order of authoring. Learners can enter each path independently.

The phase gates in [NORTH-STAR.md](NORTH-STAR.md) apply. This document states intended scope; examples, teaching, audio, adaptation, games, and interaction still require bounded authorization, implementation, review, and acceptance.

# Physical keyboard workshop

Practice 43 exercises with a physical US QWERTY keyboard and Caps Lock off. From this directory with Node 24 and npm installed, run

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173/** in the same browser profile each visit. Ctrl+C in the terminal stops the server. Practice runs locally once the dependencies are installed.

The navy, cool workspace surfaces and blue focus treatments follow the proposed Kenjyco visual identity kit v2.1 (November 2026). The app uses locally available IBM Plex Sans and Mono or system fallbacks. These choices await owner visual QA.

## At the keyboard

Select any exercise and type in **Your line**. Selection prepares and focuses an empty field. The first accepted character, Backspace or Enter starts measurement. A wrong first character counts. Backspace edits from the end. Tab leaves the field. A started attempt pauses on field blur, window blur or a hidden tab. **Resume** returns to the same draft. **Pause**, **Stop** and **Restart** are available while practicing.

Enter submits the current line and freezes the results, including a mismatch. The primary result button receives focus. Press Enter again to advance, or **r** to repeat with a fresh draft. The last exercise opens Progress. The course list and the result buttons also work with a mouse or Tab. Open **Submitted lines** to inspect the exact text before leaving the attempt.

**Repair the last letter** asks for a specific sequence. Submit the line ending in x. The mismatch and its time are saved immediately. Press Backspace on the results or choose **Erase x and continue repair**. Type p and submit. The practice clock resumes at the repair action. Both comparisons and the first submission's measurements remain available. A direct exact copy records agreement but leaves the repair to practice.

## Measurement and progression

- Active time sums intervals from the first accepted edit or explicit resume to submission, stop, pause or focus loss. It includes thinking and corrections during those intervals. Wall time spans the first action to the end, including breaks. Viewing a ready exercise costs zero time. **Show live timer** changes the display only and persists independently of scoring.
- First-pass accuracy is 100 × correct first insertions at target positions / distinct target positions tried. Erasing a character preserves its first observation. Untried positions are outside the denominator. No tried position leaves accuracy unavailable. Each incorrect insertion, including a repeated miss or extra character past the end, counts once. Backspace presses, deleted characters and deleted incorrect characters are separate counts.
- A submission preserves exact agreement, including case and whitespace. A stopped draft leaves the most recent submission's comparison intact. Directly copied characters record exposure. Two consecutive exact first submissions with zero misses or skipped inputs give a repeatability signal for that line. The repair lesson instead uses two successful planned repairs. Its x remains an error in the statistics and is discounted once when suggesting keys to revisit.
- Gross CPM is direct printable insertions / active minutes. Gross WPM divides gross CPM by five. Corrected completion WPM uses the target's printable length / five / active minutes. Spaces, capitals and punctuation count once. Controls cost time. Rates require a completed exercise, positive active time and direct input throughout. Drills outside the two speed passages label their rates **short-sample estimates**.
- The optional **Require first-pass accuracy to advance** setting defaults off. When on, the normal next action repeats the exercise until an exact submission meets the selected percentage. A missing portion can have high accuracy over tried positions and still fail final agreement. For the repair exercise, the demonstrated repair takes the place of the percentage. You can change the setting, disable it, or select another lesson at any time. Speed has no role in advancement. Check finger use and comfort at the physical keyboard.
- The field blocks paste, drop, held repeats, composition and text replacement and excludes rates after such input. Enter, Backspace and direct printable ASCII are supported. Modifier-only presses, browser shortcuts and Tab preserve ordinary navigation. The results shortcuts work on the focused result controls.
- Attempt summaries and preferences live in this origin's local storage. New summaries use version 2. The reader retains version 1 records in place, including their original untimed values. The repair result retains its initial submitted summary. Verbatim drafts stay in the current exercise view. Stop, restart, exercise selection and ordinary page exit save an open attempt. A sudden process kill can lose an in-progress draft. **Reset local progress** asks for confirmation and clears this app's attempts. Preferences are retained.
- For a future multiline exercise, each Enter between target lines inserts one literal newline. Enter on the final required line submits, including a mismatch. An intentional trailing newline requires an Enter for the separator and another to submit. The results action handles the following Enter. Indentation, blank lines and trailing spaces participate in exact comparison. A test-only Markdown fixture exercises these rules.

The opening lines and error measures come from the [physical practice](../examples/typing-practice.md) and [worked histories](../examples/typing-answer-key.md). Small key groups, reviews and separate speed passages draw on the [KTouch handbook](https://docs.kde.org/stable_kf6/en/ktouch/ktouch/extending.html) and [GNU Typist manual](https://www.gnu.org/software/gtypist/doc/gtypist.html).

## Owner checks

1. In a disposable browser profile, select **Find F and J**. Feel for the home bumps. Wait several seconds, press Shift and release, then type `fjfjfj` and press Enter. Inspect the stopped time and short-sample rate. Leave the result up briefly, then press Enter. The Space exercise should be ready.
2. Type `fj jj` and submit. Inspect the mismatch and the marked target. Press r. In the fresh attempt type `fj jj`, press Backspace, type f and submit. Expect an exact copy with 80% first pass, one incorrect insertion and one wrong character removed. Both attempts should appear separately in Progress.
3. Enable the accuracy gate at 95% on that result. The next action should offer a repeat. Use it, repeat the repaired 80% copy, then disable the gate and use Enter on **Next exercise**. The next target should be ready.
4. Choose **Repair the last letter** and enable a 100% gate. Type `mend the torn max` and submit, wait, then press Backspace, p and Enter. Inspect the planned miss, repaired agreement, and preserved first submission in Progress. The primary action should advance.
5. Toggle **Show live timer**. Start a short line, Tab away, wait and resume. Finish the line. Repeat with the clock hidden. Both results report active and elapsed seconds. Try a longer fluency passage to compare rates for that same passage across visits.
6. Quit and reopen the disposable profile at the same address. Revisit Progress to check the attempts, settings and earlier completions. Try canceling the reset, then confirm only if you want to erase the disposable attempts.

Run the deterministic tests, type check, build and browser suite with

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

With local Google Chrome, use `TYPING_BROWSER_CHANNEL=chrome npm run test:browser` in place of the Chromium installation and browser command. The suite uses loopback port 5174 and disposable profiles.

The keyboard reference covers the 95 printable ASCII characters and their physical keys, plus exercise controls. The course introduces the alphabet, number row, Space, opposite-hand Shift and selected punctuation and symbols. Function keys, the numeric keypad, touch keyboards, dictation, IME entry, mid-line editing, and drills for the remaining symbols are outside this release.

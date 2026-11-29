# Four edits and movements in real Vim

## Set up a practice copy

Start in a terminal with Vim and a POSIX-style shell. Run the first line and
check that it succeeds. Use this new directory for all the shell commands below.

```sh
practice=$(mktemp -d) && cd "$practice"
practice_vim() {
  vim -N -u NONE -i NONE -n --cmd 'set nomodeline noundofile' -c 'set showmode ruler' "$@"
}
```

Each example creates a writable file with one LF (line feed) after every line.
The launch skips startup files, plugins, saved Vim history and swap files.
Each invocation opens a fresh Vim session. For a reset, press Escape, wait
for the mode label to clear, then enter `:q!` to discard this practice copy's
unsaved edits. Recreate its starting file and repeat its launch command.
For a pause, you can leave Vim open with your work still in memory.

Positions are **(buffer line, byte column)**, both starting at 1. Each letter
and ordinary space here takes one byte. Read the ruler for the cursor. Read
`-- INSERT --` or `-- VISUAL LINE --` for the active mode. Each colon command
ends with Enter. A Ctrl chord means hold Ctrl while tapping the named letter.
Except in the scrolling example, keep the whole passage visible.

## Insert a missing letter and choose what to keep

Restore the missing initial in `ake`. Practice leaving Insert mode, reversing
the edit, then deciding whether the corrected word belongs on disk.

```sh
printf 'ake\n' > save.txt
cp save.txt discard.txt
practice_vim -c 'set undolevels=1000 cpoptions-=u nohidden noconfirm noautowriteall' save.txt
```

Start with one file and one window. The positive undo limit keeps the edit in
history. Removing the `u` flag selects Vim's undo behavior. Keep the insertion
uninterrupted.

| Press, in order | Predicted line in memory | Predicted mode and position |
|---|---|---|
| Start | `ake` | Normal, (1, 1) on `a` |
| `i` | `ake` | Insert, (1, 1), gap before `a` |
| Type literal `c` | `cake` | Insert, (1, 2), gap between `c` and `a` |
| Escape | `cake` | Normal, (1, 1) on `c` |
| `u` | `ake` | Normal, (1, 1) on `a` |
| Ctrl-R | `cake` | Normal, (1, 1) on `c` |
| `:q` | `cake` | Vim refuses to quit (E37). Press Enter if prompted. Back in Normal mode, (1, 1) on `c` |

Escape finishes the insertion. Undo takes that change out of the buffer and
leaves it available for redo. A reset starts again with fresh text and history.
Ask a learner which word they would see if they read the file from another
terminal before saving.

**Choose the ending.** In the still-open `save.txt` session, enter `:wq`.
Predict that Vim writes the corrected word and exits. For the discard branch,
run the same launch command with `discard.txt` in place of `save.txt`. Repeat
the table from the start, including the refused quit. This time enter `:q!`.
Predict that Vim exits with the original word on disk.

**Observed in Vim.** Both runs followed every position, mode and line in the
table. The disk file contained `ake` plus LF throughout, including after the
refused quit. Both final commands closed Vim. Inspect the two files from
the shell with `od -An -tx1 save.txt` and `od -An -tx1 discard.txt`.
The saved bytes were `63 61 6b 65 0a` (`cake` plus LF). The discarded copy
contained `61 6b 65 0a` (`ake` plus LF).

Vim help tags: `:help i`, `:help i_<Esc>`, `:help undo-commands`, `:help :quit`, `:help :wq`.

## Delete a word and its separator

Shorten an indented label to `kite` while keeping its two leading spaces.
Start on the `k`. The setup moves six characters right from the first space.

```sh
printf '%s\n' '  red kite' > label.txt
practice_vim -c 'normal! 06l' label.txt
```

**Predict the extent.** Start in Normal mode at
(1, 7). Press `0` (zero) to reach (1, 1), the first space. Press `w` to
reach (1, 3), the `r`. Both moves leave the line intact. Now press `d` then
`w`. After `d` alone, Vim is in Operator-pending mode at (1, 3). The
text stays intact while Vim waits for the motion. From `r`, the next word starts at `k`
in column 7. That endpoint is exclusive. Vim deletes columns 3 through 6,
the three letters and their following space. The `k` survives and moves
under the cursor at (1, 3). The word classification here is Vim's
`iskeyword=@,48-57,_,192-255`.

**Check the line break.** Quit the practice copy with `:q!`. Put the next
word on its own line and start on `r` again.

```sh
printf '%s\n' '  red' 'kite' > edge.txt
practice_vim -c 'normal! 02l' edge.txt
```

Press `d` then `w`. With the operated word flush against the end of line 1,
the operator stops at the end of that word. Predict that line 1 keeps its
two spaces and its line break, with the cursor on the second space at (1, 2).
Line 2 still reads `kite`.

**Observed in Vim.** The first run visited columns 7, 1 and 3 before
deletion. Pausing on `d` gave mode `no` (Operator-pending) at column 3.
Completing `dw` removed exactly `"red "` and left `"  kite"` at (1, 3).
The boundary run removed `"red"` and left two lines, `"  "` and `"kite"`,
at (1, 2). Quotes delimit the strings here. Both deletions ended in Normal
mode. To inspect spaces yourself, enter `:echo string(getline(1,'$'))`
after the deletion. The spaces inside the quotes are part of the text.

Vim help tags: `:help 0`, `:help w`, `:help exclusive`, `:help word-motions`, `:help d`.

## Scroll a list while keeping your place

Look farther down a list while keeping the current item in sight. Give Vim
a terminal area **40 columns wide and 6 rows high**. With the settings below,
five rows show text and the sixth holds the command line and ruler. Resize
the terminal or its pane before starting Vim.

```sh
printf '%s\n' ash bay elm fir oak pine reed yew > list.txt
practice_vim -c 'set laststatus=0 cmdheight=1 nowrap nofoldenable nodiff scrolloff=0 nonumber norelativenumber signcolumn=no foldcolumn=0' -c 'normal! gg0ztj' list.txt
```

Setup puts line 1 at the top, then moves to (2, 1) on `bay`. Each buffer line
fits on one row, with zero horizontal offset. Check `:echo winheight(0) winwidth(0)`
for `5 40` and `:echo line('w0') line('w$')` for `1 5`. Redraw with
`:redraw!` and compare the visible names with the first row below. Use the
chords once per step, without a count.

| Press | Predicted visible lines, top to bottom | Predicted cursor |
|---|---|---|
| Start | 1-5: ash, bay, elm, fir, oak | (2, 1) on bay, second row |
| Ctrl-E | 2-6: bay, elm, fir, oak, pine | (2, 1) on bay, top row |
| Ctrl-E again | 3-7: elm, fir, oak, pine, reed | (3, 1) on elm, top row |
| From a fresh start, Ctrl-Y | 1-5: ash, bay, elm, fir, oak | (2, 1) on bay, second row |

Ctrl-E brings one more line from below into view. With `scrolloff=0`, the
cursor can stay on `bay` at the top edge. On the second scroll, `bay` has
left the window, so Vim moves the cursor onto `elm`. For the last row,
quit with `:q` and repeat the launch. Ctrl-Y requests an earlier line when
line 1 is already at the top. Ask which name came into view and which name
the cursor points to after each key.

**Observed in Vim.** The redrawn terminal showed exactly the names in each
row of the table. Vim reported a 5-by-40 text area throughout, with first
and last visible lines `1 5`, `2 6`, `3 7` and, after the boundary key,
`1 5`. The ruler showed `2,1`, `2,1`, `3,1`, `2,1`. All eight buffer
lines stayed intact and Vim remained in Normal mode.

Vim help tags: `:help CTRL-E`, `:help CTRL-Y`, `:help 'scrolloff'`.

## Select two complete lines and remove them

Keep the first and last entries in a four-line note. To see how the selection
determines what gets removed, try each branch in a fresh session.

```sh
printf '%s\n' north rain wind south > note.txt
practice_vim -c 'set startofline selectmode= selection=inclusive virtualedit=' -c 'normal! j0l' note.txt
```

From the initial file position, setup moves to line 2, then uses zero and
lowercase L to establish column 2 for the next vertical motion. Every branch
starts in Normal mode at (2, 2) on the `a` of `rain`.

To read both endpoints live, you can enter this display setting before
pressing `V`. During selection it shows the anchor on the left and the
moving cursor on the right, for example `2,2->3,2` after `Vj`.

```vim
:set laststatus=2 statusline=%{line('v')},%{col('v')}->%l,%c
```

| Branch | Keys and predicted checkpoints |
|---|---|
| Move | Press `j`. The cursor reaches (3, 2) on the `i` of `wind`. Vim stays in Normal mode with four lines and no selection. |
| Select and cancel | Press uppercase `V`. All of `rain` is selected. Press `j` and pause. The linewise selection is anchored at (2, 2), with its moving end at (3, 2). Both whole lines, `rain` and `wind`, are selected. Press Escape. The selection clears, all four lines remain, and the Normal cursor stays at (3, 2). |
| Select and delete | Press uppercase `V`, then `j`. Inspect the same live selection. Press `d`. The two middle lines disappear, leaving `north` on line 1 and `south` on line 2. The selection ends. With `startofline` set, the Normal cursor lands on the first nonblank of the surviving line, (2, 1) on `s`. |

After each branch, use `:q!` and repeat the launch for the next one. The
file on disk still has its original four lines. At the pause, look for
`-- VISUAL LINE --` and the highlight reaching from the first through the
last letter of both words. Both endpoints are in column 2, but uppercase
`V` chooses whole lines. Demonstrating that technique requires the live
selection. For the practical aim, any method succeeds if the final note is
exactly two lines, `north` then `south`.

**Observed in Vim.** Plain `j` and cancelled `Vj` both finished at (3, 2)
with the original four lines. During `Vj`, the terminal showed both selected
lines. While the highlight was active, Vim reported mode `V`, anchor
`getpos('v')` at (2, 2) and cursor at (3, 2). Deletion produced the two
predicted lines and ended in Normal mode at (2, 1).

Vim help tags: `:help j`, `:help V`, `:help v_<Esc>`, `:help v_d`, `:help 'startofline'`.

## Verification conditions

Replayed in terminal Vim 9.0 on macOS arm64, patches 1-2136 and 2142.
Predictions used the command help shipped with that build. The runs used
the launch options above, with a separate disposable observer to read Vim's
state between keystrokes. The observer redrew the window and sampled the
live mode, cursor, buffer lines and view without entering a colon command.
The checks also compared rendered terminal rows, selected text, deleted
characters and file bytes. You can inspect the help tags in a separate Vim
session to keep your practice window at its original size.

One early sample, about 0.17 seconds after a standalone Escape, still saw
Insert or Visual mode. This terminal Vim allowed up to 1000 ms to resolve
an escape sequence. Replays with the same keys and a 1.45-second pause
showed the cleared mode label and the Normal cursor positions above.
On your terminal, wait for the mode label to clear before reading the cursor.

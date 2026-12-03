import { baseKey } from './keyboard.ts'

export const stages = ['Home anchors', 'Home row', 'Upper row', 'Lower row', 'Words and phrases', 'Shift and punctuation', 'Numbers and symbols', 'Fluency']
export type Kind = 'Movement' | 'Review' | 'Word practice' | 'Sentence' | 'Speed passage' | 'Correction practice'

export interface Lesson {
  id: string
  version: number
  stage: number
  title: string
  kind: Kind
  newKeys: string[]
  prerequisites: string[]
  target: string
  instruction: string
  rehearsalKey?: string
}

export function requiredKeys(target: string) {
  const keys = new Set<string>()
  for (const char of target) {
    keys.add(baseKey(char))
    if (char !== baseKey(char)) {
      keys.add('Shift')
      if (!/[A-Z]/.test(char)) keys.add(char)
    }
  }
  return [...keys]
}

function lesson(stage: number, id: string, title: string, kind: Kind, additions: string, target: string, instruction: string, rehearsalKey?: string): Lesson {
  const newKeys = additions === 'Shift' ? ['Shift'] : [...additions]
  return { id, version: 1, stage, title, kind, newKeys, prerequisites: requiredKeys(target + (rehearsalKey ?? '')).filter(k => !newKeys.includes(k)), target, instruction, rehearsalKey }
}

export const course = [
  lesson(0, 'find-home', 'Find F and J', 'Movement', 'fj', 'fjfjfj', 'Feel for the bumps on F and J. Rest an index finger on each. Alternate hands, releasing each key before the next tap.'),
  lesson(0, 'thumb-space', 'Leave a thumb-sized gap', 'Movement', ' ', 'fj jf', 'Keep both index fingers at home. Use whichever thumb feels comfortable for the single space.'),
  lesson(0, 'return-to-f', 'Reach to G and return', 'Movement', 'g', 'fgf jfgf', 'Slide your left index one place right to G. Release, come back to F, then press F.'),
  lesson(1, 'middle-pair', 'Wake up D and K', 'Movement', 'dk', 'dfd kjk dk kd', 'Let your middle fingers tap their own home keys. Keep the index fingers light.'),
  lesson(1, 'paired-taps', 'Tap twice, then change hands', 'Review', '', 'ff jj dd kk fgf dk', 'Release between repeated letters. Settle both index fingers at home after G.'),
  lesson(1, 'ring-pair', 'Meet S and L', 'Movement', 'sl', 'sds lkl sl ls', 'Tap S and L with the ring fingers. Let each neighboring middle finger wait over its key.'),
  lesson(1, 'outer-home', 'Find the outside home keys', 'Movement', 'a;', 'asa ;l; a; ;a', 'Rest your little fingers on A and semicolon. Try one side and then the other.'),
  lesson(1, 'inside-h', 'Return from H', 'Movement', 'h', 'jhj had ash glad', 'Move the right index left from J to H and come back. Use that reach in a word.'),
  lesson(1, 'home-words', 'Read a home-row phrase', 'Word practice', '', 'a lad has a flask', 'Look ahead one short word. Let a thumb separate the words.'),
  lesson(2, 'middle-up', 'Reach up to E and I', 'Movement', 'ei', 'ded kik did lid feed', 'Reach up from D or K with a middle finger. Feel the home row again after each reach.'),
  lesson(2, 'ring-up', 'Reach up to W and O', 'Movement', 'wo', 'sws lol owl low slow', 'Use the ring finger from S for W and from L for O. Keep the other hand relaxed.'),
  lesson(2, 'willow', 'Follow the owl', 'Review', '', 'a wise owl hid a seed', 'Type in word-sized groups. Reorient at F and J between groups if you like.'),
  lesson(2, 'index-up', 'Reach up to R and U', 'Movement', 'ru', 'frf juj fur rug ruler', 'Let each index reach up from its bump. Alternate sides in fur and rug.'),
  lesson(2, 'index-diagonal', 'Reach across to T and Y', 'Movement', 'ty', 'ftf jyj try yet tidy', 'Use the left index for T and the right index for Y. Release before traveling home.'),
  lesson(2, 'gentle-rhythm', 'Keep a quiet rhythm', 'Review', '', 'the otter slides as it goes', 'Choose a pace that leaves time for each return. Leave one space at each word break.'),
  lesson(2, 'outer-up', 'Reach up to Q and P', 'Movement', 'qp', 'aqa ;p; quiet quilt pup', 'Use the little finger on each side. Find A or semicolon again before the next reach.'),
  lesson(2, 'upper-words', 'Put the quilt away', 'Word practice', '', 'put the quilt aside', 'Let your eyes follow the words. Use the bumps if your hands drift.'),
  lesson(3, 'middle-down', 'Reach down to C and comma', 'Movement', 'c,', 'dcd k,k cool, clear', 'Reach down from D for C and from K for comma. Tap the space after the comma.'),
  lesson(3, 'ring-down', 'Reach down to X and period', 'Movement', 'x.', 'sxs l.l six wax dots.', 'Use the ring fingers for X and period. Notice the gap after six and the stop after dots.'),
  lesson(3, 'mark-the-end', 'Place a stop and a pause', 'Review', '', 'red wax, soft clay.', 'Release the letter key before the punctuation. Read the space as a separate tap.'),
  lesson(3, 'index-down', 'Reach down to V and M', 'Movement', 'vm', 'fvf jmj move a slim vase', 'Reach down with each index finger. In move, start with the right hand and visit the left.'),
  lesson(3, 'inner-down', 'Reach inward to B and N', 'Movement', 'bn', 'fbf jnj bend a tin band', 'Use your left index for B and your right index for N. Return each to its bump.'),
  lesson(3, 'outer-down', 'Reach down to Z and slash', 'Movement', 'z/', 'aza ;/; zip/unzip', 'Use the little fingers. Separate two actions with a slash and leave out spaces.'),
  lesson(3, 'all-rows', 'Travel across three rows', 'Review', '', 'zip the bag, mix the clay.', 'Try the changes of row slowly. See if you can find each new word from home.'),
  lesson(4, 'repeat-word', 'Repeat a word with space', 'Word practice', '', 'tap tap tap the drum', 'Keep the same light motion for each tap and release the space bar between words.'),
  lesson(4, 'repair-line', 'Repair the last letter', 'Correction practice', '', 'mend the torn map', 'Type x in place of the final p on purpose. Press Enter to compare, Backspace once, then type p and submit again.', 'x'),
  lesson(4, 'two-actions', 'Join two actions', 'Word practice', '', 'fold the map, tuck it away.', 'Look ahead to the comma. Give the thumb its own beat before the next action.'),
  lesson(5, 'capital-pair', 'Hold the opposite Shift', 'Movement', 'Shift', 'Ff Jj Ada Jo', 'Hold right Shift for a left-hand letter and left Shift for a right-hand letter. Release Shift for the lowercase letter.'),
  lesson(5, 'name-a-place', 'Start a sentence with a name', 'Sentence', '', 'Mira sat on a flat rock.', 'Capitalize the name with the other hand. Release Shift before the rest of the word.'),
  lesson(5, 'apostrophe', 'Tap an apostrophe', 'Sentence', "'", "It's Jo's turn.", 'Reach outward with the right little finger for the straight apostrophe. Keep the word together.'),
  lesson(5, 'question', 'Ask a question', 'Sentence', '?', 'Can we go now?', 'For a question mark, hold left Shift while the right little finger taps slash.'),
  lesson(5, 'quotes', 'Give a short reply', 'Sentence', '"', 'Jo said, "We can go."', 'Type each double quote with left Shift and the apostrophe key. Copy the period inside the quotes.'),
  lesson(6, 'inner-numbers', 'Count with 4 and 7', 'Movement', '47', 'f4f j7j 4 cups, 7 lids', 'Lift each index toward the number row. Come back to F or J before the next group.'),
  lesson(6, 'middle-numbers', 'Reach up to 3 and 8', 'Movement', '38', 'd3d k8k 3 jars, 8 nuts', 'Use your middle fingers for 3 and 8. Bring the fingertips back over D and K.'),
  lesson(6, 'pack-list', 'Read a packing list', 'Review', '', 'Pack 3 hats, 4 maps, 7 pens and 8 pins.', 'Switch between digits and words. Take a breath at each comma.'),
  lesson(6, 'ring-numbers', 'Reach up to 2 and 9', 'Movement', '29', 's2s l9l 2 bags, 9 kits', 'Reach from S and L with the ring fingers. Release the digit before coming home.'),
  lesson(6, 'outer-numbers', 'Reach up to 1 and 0', 'Movement', '10', 'a1a ;0; 10 steps, 1 hop', 'Let the little fingers reach toward the ends of the number row.'),
  lesson(6, 'center-numbers', 'Reach inward to 5 and 6', 'Movement', '56', 'f5f j6j 5 plums, 6 figs', 'Reach inward with the left index for 5 and the right index for 6. Reset on the bumps.'),
  lesson(6, 'small-signs', 'Put signs beside numbers', 'Sentence', '%!$', 'Save 5% on 2 pens! Pay $4.', 'Use the opposite Shift for percent above 5, exclamation above 1, and dollar above 4.'),
  lesson(6, 'range-sum', 'Type a range and a sum', 'Word practice', '-=+', '4-6 taps. 2 + 3 = 5.', 'Reach past zero with the right little finger for hyphen or equals. Left Shift turns equals into plus.'),
  lesson(7, 'steady-note', 'Read a note in steady groups', 'Review', '', "It's a crisp day. Put on a hat, zip the bag, and step into the sun.", 'Keep an even pace through the commas. Rest and find home between sentences.'),
  lesson(7, 'dock-note', 'A note from the dock', 'Speed passage', '', 'At the dock, Mira puts a red flag on a pole. A gull dips low and skims the calm water. Jo waves from the deck.', 'Read the note first. Copy it at a comfortable pace, then compare your accuracy and timing across attempts.'),
  lesson(7, 'shop-note', 'A note for the shop', 'Speed passage', '', 'We need 3 limes, 2 ripe pears, and a bag of oats. Can you fit it all in the cart? Keep the slip for Jo.', 'Work in short phrases. Pause if you need a break. Compare accuracy before looking at speed.')
]

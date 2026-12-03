import { Editor, type Point } from './editor.ts'

type Target = { text?: string, point?: Point, top?: number, visible?: string[], mode?: Editor['mode'],
  search?: string, direction?: number, anchor?: Point, saved?: string, closed?: boolean, numbered?: boolean, dirty?: boolean }
export interface Activity {
  id: string
  version: number
  stage: string
  title: string
  instruction: string
  hint: string
  help: string
  fixture: string
  point: Point
  target: Target
  prior: string
  steps: { label: string, target: Target, key?: string }[]
}

const trees = 'ash\nbay\nelm\nfir\noak\npine\nreed\nyew'
const weather = 'north\nrain\nwind\nsouth'
const log = 'Dawn: mist\nNoon: sun\nDusk: mist\nNight: dew'
const trail = '  ridge path\n\n  river path\n    return home'
const ledger = 'draft map\ndraft tide\ndraft sky'
export const commands = 'h j k l · 0 ^ $ · w b e · gg G · i a Esc · u Ctrl-R · x dd dw d0 d$ D cw ciw · . repeat · Ctrl-E/Y/D/U · H M L · / ? n N · v V d x > < · :w :q :q! :wq :set nu / nonu · literal :s'
function activity(stage: string, prior: string) {
  return (id: string, title: string, instruction: string, fixture: string, point: Point, target: Target,
    hint: string, help: string, steps: Activity['steps'] = []): Activity =>
    ({id, version: 1, stage, title, instruction, fixture, point, target, hint, help, prior, steps})
}
const start = activity('Orientation', 'Start here')
const move = activity('Motion & editing', 'Normal mode and movement')
const view = activity('The viewport', 'Line movement and counts')
const find = activity('Finding text', 'Normal mode and line positions')
const select = activity('Selections', 'Motions and deletion')
const ex = activity('Command line', 'Normal mode and unsaved edits')
const golf = activity('Vim Golf', 'Try the related lessons first, or explore freely')
export const activities = [
  start('east','Across the label','In Normal mode, lowercase l moves one character right. Move to the p in map. The block marks your current character.','map',[0,0],{point:[0,2]},'Press lowercase l twice. h moves left.','l'),
  start('return','Back to shore','Use h to move left from the final e to the s in shore.','shore',[0,4],{point:[0,0]},'Press h four times. At the first character, h stops.','h'),
  start('depth','Keep your column','Use j to go down through the short line to the final t in chart.','coast\nbay\nchart',[0,4],{point:[2,4]},'Press j twice. On bay the cursor stops at y, then recovers its preferred column. k goes up.','j'),
  start('climb','Read upstream','Use k to move up to the a in lake.','lake\ncove\nreed',[2,1],{point:[0,1]},'Use k twice.','k'),
  start('cake','Restore an initial','Press i to insert before the cursor. Type c before ake and use Escape to return to Normal mode.','ake',[0,0],{text:'cake',point:[0,0]},'Press i, type c, then press Escape. The gap becomes a character cursor.','i_<Esc>'),
  start('append','Finish the label','Use a to insert after the cursor. Append s to turn map into maps. Return to Normal mode.','map',[0,2],{text:'maps'},'Use a to open the gap after p. Type s and press Escape.','a'),
  start('recover','Bring an edit back','Restore cake, undo the change, then redo it. Watch the saved-copy indicator.','ake',[0,0],{text:'cake'},'Use i, c, Escape. In Normal mode press u, then hold Ctrl and tap r.','undo-commands',[
    {label:'Restore cake and leave Insert',target:{text:'cake'}},
    {label:'Undo to the saved copy',key:'u',target:{text:'ake',dirty:false}},
    {label:'Redo the correction',key:'Ctrl-r',target:{text:'cake',dirty:true}}]),
  move('margin','Find the margin','Reach the first space, then the first letter of this indented note.','   low tide',[0,7],{point:[0,3]},'0 reaches column one. ^ reaches the first nonblank.','^',[
    {label:'Reach column one',target:{point:[0,0]}}]),
  move('end','End of the observation','Reach the last character of the second line without changing the note.','near\na longer shore',[0,0],{point:[1,13]},'j goes down. $ reaches the end of the line.','$'),
  move('word','Across word starts','Reach the first letter of bells. Spaces separate the words.','hear two bells',[0,0],{point:[0,9]},'w visits the next word start. Try 2w to move twice.','w'),
  move('back','Back through punctuation','From red, move back to the start of blue. The comma is a separate word for this motion.','blue, red',[0,6],{point:[0,0]},'Two b motions visit the comma and then b in blue.','b'),
  move('edge','Find a word ending','Reach the last letter of silver.','soft silver sand',[0,0],{point:[0,10]},'Press e to reach the end of soft, then e again.','e'),
  move('jump','Address a line','Visit the last line, then land on the first nonblank of line 3.','dock\n  inlet\n  moor\nbeacon',[0,0],{point:[2,2]},'G goes to the last line. 3G addresses line 3. gg returns to the first line.','G',[
    {label:'Visit the last line',target:{point:[3,0]}}]),
  move('extra','Remove a doubled letter','Repair the note so it reads still water.','stilll water',[0,4],{text:'still water'},'x deletes the character under the cursor.','x'),
  move('label','Shorten an indented label','Remove red and its space. Keep both leading spaces and kite.','  red kite',[0,6],{text:'  kite'},'0 then w lands on red. Press d to begin an operator, then w for the exclusive endpoint.','word-motions'),
  move('replace','Change a description','Change dim to pale. Keep the space before moon.','dim moon',[0,0],{text:'pale moon'},'cw on a word changes through its end. Type pale and press Escape.','cw'),
  move('inside','Revise from inside a word','Change amber to blue while preserving both neighboring words.','the amber sky',[0,5],{text:'the blue sky'},'ciw selects the inner word from inside it and enters Insert. Type blue and press Escape.','iw'),
  view('scroll','Watch the window move','Scroll down one row while bay stays under the cursor. Then scroll once more until elm is the top row and holds the cursor.',trees,[1,0],{top:2,point:[2,0],visible:['elm','fir','oak','pine','reed']},'Press Ctrl-E twice, pausing to compare the top line with the cursor line.','CTRL-E',[
    {label:'Put bay at the top',target:{point:[1,0],top:1}}]),
  view('reverse','Bring a row back','Scroll until fir is at the top, then bring elm back to the top with the cursor still on fir.',trees,[3,0],{top:2,point:[3,0]},'Use 3 then Ctrl-E. Ctrl-Y brings one earlier row into view.','CTRL-Y',[
    {label:'Scroll fir to the top',target:{point:[3,0],top:3}}]),
  view('window','Read the visible rows','Visit the low, middle and high rows of the initial five-row window in order.',trees,[1,0],{point:[0,0],top:0},'L goes to oak, M to elm, and H to ash. These are uppercase letters.','H',[
    {label:'Visit oak',target:{point:[4,0],top:0}},{label:'Visit elm',target:{point:[2,0],top:0}}]),
  view('half','Move half a window','Move down half a five-row window. Bring elm to the top with the cursor on fir.',trees,[1,0],{top:2,point:[3,0]},'Ctrl-D moves by two rows here. Ctrl-U goes up. A count changes the distance for later uses.','CTRL-D'),
  find('query','Locate a reading','Find dew in the night observation.',log,[0,0],{point:[3,7],search:'dew',direction:1},'Type /dew and press Enter. Escape cancels a query before Enter.','/'),
  find('repeat','Repeat a search','Find the first mist, then find its next occurrence.',log,[0,0],{point:[2,6]},'Search /mist, press Enter, then use n.','n',[
    {label:'Find the dawn reading',key:'Enter',target:{point:[0,6],search:'mist',direction:1}},
    {label:'Repeat forward to dusk',key:'n',target:{point:[2,6],search:'mist',direction:1}}]),
  find('upsearch','Look back through the log','Search backward for mist. Repeat backward to the dawn reading, then reverse direction to return to dusk.',log,[3,7],{point:[2,6]},'Use ?mist and Enter, then n and N. Searches wrap at either end.','N',[
    {label:'Search backward to dusk',key:'Enter',target:{point:[2,6],search:'mist',direction:-1}},
    {label:'Repeat backward to dawn',key:'n',target:{point:[0,6],search:'mist',direction:-1}},
    {label:'Reverse direction to dusk',key:'N',target:{point:[2,6],search:'mist',direction:-1}}]),
  select('whole','Select two entries','Select the whole rain and wind lines, then delete the selection.',weather,[1,1],{text:'north\nsouth'},'V selects a whole line. j extends the highlight. d deletes both lines.','v_d',[
    {label:'Extend the linewise selection',target:{mode:'Visual line',anchor:[1,1],point:[2,1]}}]),
  select('phrase','Cut a qualifier','Use Visual mode to highlight very and its following space, then delete the highlight with d or x. This lesson checks the selection, so dw alone leaves it open.','very still pond',[0,0],{text:'still pond'},'v starts characterwise selection. 4l includes the space. Press d or x.','v',[
    {label:'Highlight very and its space',target:{mode:'Visual',point:[0,4],anchor:[0,0]}}]),
  select('indent','Nest a pair of notes','Indent the two items by two spaces each. Preserve the heading.','Survey\n- wind\n- rain',[1,0],{text:'Survey\n  - wind\n  - rain'},'V then j selects both items. > shifts them one indentation level. < shifts left.','v_>'),
  ex('numbers','Show addresses','Turn on line numbers for this trail note.',trail,[0,0],{numbered:true},'Type :set number and press Enter. The gutter shows buffer addresses.',"'number'"),
  ex('save','Save the correction','Turn pik into pike and save the practice copy. Keep it open.','pik',[0,2],{text:'pike',saved:'pike',dirty:false},'a, e, Escape finishes the word. Type :w and press Enter. Save affects this in-memory copy. ',':write'),
  ex('discard','Discard a draft','Add s to map, leave Insert, then close the unsaved copy while retaining the original saved word.','map',[0,2],{saved:'map',closed:true},'After the edit, :q refuses while dirty. :q! and Enter discard the open copy.',':quit',[
    {label:'Make the unsaved edit',target:{text:'maps',dirty:true}}]),
  ex('publish-note','Save and close','Append a period to the observation. Save and close the practice copy.','Rain stopped',[0,11],{text:'Rain stopped.',saved:'Rain stopped.',closed:true},'a, period, Escape, then :wq and Enter.',':wq'),
  ex('sub','Revise a ledger','Replace draft with final in every ledger line.',ledger,[0,0],{text:'final map\nfinal tide\nfinal sky'},'Type :%s/draft/final/ then Enter. % addresses all lines. A trailing g replaces every match per addressed line.',':substitute'),
  ex('range','Limit the revision','Keep draft map. Change the other two draft labels to final.',ledger,[1,0],{text:'draft map\nfinal tide\nfinal sky'},'Vj selects two lines. Type : to see the supplied range, then s/draft/final/ and Enter.',':range'),
  golf('golf-weather','Keep the compass points','Remove rain and wind. Finish in Normal mode with exactly north and south on separate lines.',weather,[1,1],{text:'north\nsouth'},'Try selecting both lines and deleting. Restart and compare a count followed by dd.','dd'),
  golf('golf-beacon','Find the beacon','Reach the b of beacon on line 4. Preserve the full field note.','dock\nmoor\ninlet\n  beacon lit',[0,0],{point:[3,2]},'Consider a line address, document motion or literal search.','G'),
  golf('golf-view','Frame the canopy','Show fir through yew with oak still under the cursor. Preserve every tree.',trees,[4,0],{top:3,point:[4,0],visible:['fir','oak','pine','reed','yew']},'Counted scrolling can keep a buffer position in view.','CTRL-E'),
  golf('golf-label','Repair a repeated label','Leave exactly Low tide on both lines. Keep the initial capitals.','Low low tide\nLow tide',[0,4],{text:'Low tide\nLow tide'},'Delete one word and its separator, or use a literal substitution.',':substitute')
]
export function matches(editor: Editor, a: Activity, target: Target) {
  if (editor.mode !== (target.mode ?? 'Normal') || editor.pending || editor.count || editor.closed !== !!target.closed) return false
  if (editor.text !== (target.text ?? a.fixture)) return false
  if (target.search !== undefined && editor.search !== target.search) return false
  if (target.direction !== undefined && editor.direction !== target.direction) return false
  if (target.anchor && target.point) {
    if (!editor.anchor) return false
    const endpoint = (p: Point) => target.mode === 'Visual line' ? p[0] : editor.offsetOf(p)
    const a = endpoint(editor.anchor), b = endpoint([editor.row, editor.col])
    const c = endpoint(target.anchor), d = endpoint(target.point)
    if (Math.min(a,b) !== Math.min(c,d) || Math.max(a,b) !== Math.max(c,d)) return false
  } else if (target.point && (editor.row !== target.point[0] || editor.col !== target.point[1])) return false
  if (target.top !== undefined && editor.top !== target.top) return false
  if (target.visible && target.visible.join('\n') !== editor.visible.join('\n')) return false
  if (target.saved !== undefined && editor.saved.join('\n') !== target.saved) return false
  if (target.dirty !== undefined && target.dirty !== editor.dirty) return false
  return target.numbered === undefined || target.numbered === editor.numbered
}

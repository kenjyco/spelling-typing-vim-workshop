export const routes: Record<string,string> = {
  east:'ll',return:'4h',depth:'jj',climb:'2k',cake:'ic<Esc>',append:'as<Esc>',
  recover:'ic<Esc>u<C-r>',margin:'0^',end:'j$',word:'2w',back:'bb',edge:'ee',jump:'G3G',
  extra:'x',label:'0wdw',replace:'cwpale<Esc>',inside:'ciwblue<Esc>',
  scroll:'<C-e><C-e>',reverse:'3<C-e><C-y>',window:'LMH',half:'<C-d>',
  query:'/dew<CR>',repeat:'/mist<CR>n',upsearch:'?mist<CR>nN',
  whole:'Vjd',phrase:'v4ld',indent:'Vj>',numbers:':set number<CR>',save:'ae<Esc>:w<CR>',
  discard:'as<Esc>:q!<CR>','publish-note':'a.<Esc>:wq<CR>',sub:':%s/draft/final/<CR>',range:'Vj:s/draft/final/<CR>',
  'golf-weather':'Vjd','golf-beacon':'G','golf-view':'3<C-e>','golf-label':'dw'
}
export function decode(sequence: string) {
  return (sequence.match(/<C-.>|<Esc>|<CR>|<BS>|./g) ?? []).map(k => k === '<Esc>' ? 'Escape' : k === '<CR>' ? 'Enter'
    : k === '<BS>' ? 'Backspace' : k.startsWith('<C-') ? 'Ctrl-' + k[3] : k)
}

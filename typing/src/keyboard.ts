// US ANSI main typing block. Each finger's column begins with its home key.
const columns = [
  ['left little', 'a', '1qaz`'],
  ['left ring', 's', '2wsx'],
  ['left middle', 'd', '3edc'],
  ['left index', 'f', '45rtfgvb'],
  ['right index', 'j', '67yuhjnm'],
  ['right middle', 'k', '8ik,'],
  ['right ring', 'l', '9ol.'],
  ['right little', ';', "0-p;/'=[]\\"]
] as const

export const rows = ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./']
const unshifted = "`1234567890-=[]\\;',./"
const shifted = '~!@#$%^&*()_+{}|:"<>?'

export function baseKey(char: string) {
  const i = shifted.indexOf(char)
  return char.length === 1 && i >= 0 ? unshifted[i] : char.toLowerCase()
}

export function keyName(key: string) {
  return key === ' ' ? 'Space' : key.length === 1 ? key.toUpperCase() : key
}

export function guidance(char: string) {
  const base = baseKey(char)
  if (base === ' ') return { base, finger: 'either thumb', home: 'Space', shift: '', cue: 'Tap Space with a comfortable thumb. Release it and keep your fingers over home.' }
  const control = ['Enter', 'Backspace', 'ShiftLeft', 'ShiftRight'].includes(char)
  const column = control ? columns[char === 'ShiftLeft' ? 0 : 7] : columns.find(c => c[2].includes(base) && base.length === 1)
  if (!column) throw new Error('Unknown US typing key: ' + char)
  const [finger, home] = column
  const shift = !control && base !== char ? (finger.startsWith('left') ? 'ShiftRight' : 'ShiftLeft') : ''
  const hold = shift ? 'Hold ' + (shift === 'ShiftLeft' ? 'left' : 'right') + ' Shift with your little finger. ' : ''
  const name = control ? char.replace('ShiftLeft', 'left Shift').replace('ShiftRight', 'right Shift') : keyName(base)
  const reach = base === home ? 'Tap ' + name + ' with your ' + finger + ' finger at home.' :
    'From ' + keyName(home) + ', reach to ' + name + ' with your ' + finger + ' finger. Release and return to ' + keyName(home) + '.'
  return { base: control ? char : base, finger, home, shift, cue: hold + reach + (shift ? ' Release Shift too.' : '') }
}

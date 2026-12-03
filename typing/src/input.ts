import type { Exclusion } from './attempt.ts'

type Key = Pick<KeyboardEvent, 'key' | 'repeat' | 'metaKey' | 'altKey' | 'ctrlKey' | 'isComposing' | 'keyCode'>
type Action = { type: 'native' | 'submit' | 'backspace' } | { type: 'insert', char: string } | { type: 'exclude', reason: Exclusion }

export function interpret(event: Key, selected: boolean): Action {
  if (event.key === 'Tab' || event.metaKey || event.ctrlKey || event.altKey) return { type: 'native' }
  if (event.isComposing || event.keyCode === 229 || ['Dead', 'Process', 'Compose'].includes(event.key)) return { type: 'exclude', reason: 'composition' }
  const control = ['Enter', 'Backspace'].includes(event.key)
  const printable = /^[ -~]$/.test(event.key)
  if (!control && !printable) return event.key.length === 1 ? { type: 'exclude', reason: 'unsupported input' } : { type: 'native' }
  if (event.repeat) return { type: 'exclude', reason: 'repeat' }
  if (selected && event.key !== 'Enter') return { type: 'exclude', reason: 'replacement' }
  if (event.key === 'Enter') return { type: 'submit' }
  if (event.key === 'Backspace') return { type: 'backspace' }
  return { type: 'insert', char: event.key }
}

// UI-only note: preserve useful line breaks, discard controls/empty lines and bound UTF-16 length without splitting emoji.
export function normalizeCheckoutNotes(value?: string): string {
  if (typeof value !== 'string') return ''
  const text = Array.from(value.replace(/\r\n?/g, '\n').replace(/\t/g, ' ')).filter(character => {
    const code = character.codePointAt(0)!
    return character === '\n' || (code >= 32 && (code < 127 || code > 159) && (code < 0xd800 || code > 0xdfff))
  }).join('').split('\n').map(line => line.trim()).filter(Boolean).join('\n')
  let note = ''
  for (const character of text) {
    if (note.length + character.length > 300) break
    note += character
  }
  return note.trim()
}

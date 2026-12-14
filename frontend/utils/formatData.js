/* Number to string with spaces */
export function toWithSpaces (val) {
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

export function priceFormat (val) {
  return `${toWithSpaces(val)}\xa0$`
}

export function kebabToPascalCase (str = '') {
  return (str.match(/[a-zA-Z0-9]+/g) || [])
    .map(w => `${w.charAt(0).toUpperCase()}${w.slice(1)}`)
    .join('')
}

export function stringToKey (str = '') {
  return str.toString().trim().toLowerCase().replace(/\s+/g, '_')
}

/**
 * Текст не длиннее max символов: обрезается по границе слова, в конце — многоточие.
 * Если пробел далеко от границы (одно длинное слово), режется по символам.
 */
export function truncateText (text = '', max = 160) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (value.length <= max) return value

  const cut = value.slice(0, max - 1)
  const space = cut.lastIndexOf(' ')
  const head = space > max / 2 ? cut.slice(0, space) : cut
  return `${head.replace(/[\s,.;:!?/|—–-]+$/, '')}…`
}

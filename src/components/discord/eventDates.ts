// Event times use Brasília (UTC−3), regardless of the administrator's browser zone.
const offsetHours = 3

export function brasiliaInput(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  date.setUTCHours(date.getUTCHours() - offsetHours)
  return date.toISOString().slice(0, 16)
}

export function toUTC(value: string): string {
  const date = new Date(value + 'Z')
  date.setUTCHours(date.getUTCHours() + offsetHours)
  return date.toISOString()
}

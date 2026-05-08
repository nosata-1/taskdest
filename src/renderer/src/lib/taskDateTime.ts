/** Split HTML datetime-local "YYYY-MM-DDTHH:mm" into stored date + HH:mm */
export function fromDateTimeLocal(value: string): { date: string | null; time: string | null } {
  if (!value || !value.trim()) return { date: null, time: null }
  const [d, rest] = value.trim().split('T')
  if (!d || d.length < 10) return { date: null, time: null }
  const date = d.slice(0, 10)
  if (!rest || rest.length < 4) return { date, time: null }
  const time = rest.slice(0, 5)
  return { date, time: /^\d{2}:\d{2}$/.test(time) ? time : null }
}

/** Build datetime-local value from stored date + optional HH:mm (time-only tasks use 00:00 in picker) */
export function toDateTimeLocal(date: string | null, time: string | null): string {
  if (!date) return ''
  const t = time && /^\d{2}:\d{2}$/.test(time) ? time : '00:00'
  return `${date}T${t}`
}

export function formatDateTimeLine(date: string | null, time: string | null): string | null {
  if (!date) return null
  if (time && /^\d{2}:\d{2}$/.test(time)) return `${date} ${time}`
  return date
}

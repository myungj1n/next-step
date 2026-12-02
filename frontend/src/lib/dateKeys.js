// Local calendar days as "2026-11-19" strings, the shape Postgres stores dates in.

const DAY_MS = 86_400_000

// A local calendar day as "2026-11-19", the same shape Postgres stores deadlines in.
export function toDateKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// "2026-11-19" → a local-midnight Date (new Date("2026-11-19") would be UTC midnight).
export function fromDateKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

// Whole days from today to a deadline: 0 = today, 1 = tomorrow, -2 = two days ago.
export function daysUntil(deadline, now = new Date()) {
  const today = fromDateKey(toDateKey(now))
  return Math.round((fromDateKey(deadline) - today) / DAY_MS)
}

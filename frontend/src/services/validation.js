// Application layer: input rules shared by the application, key date, and link services.
// Each parser returns { value } or { error } with a message the UI can show as is.

// Optional calendar days ("2026-12-01"). Blank means none, unless required.
export function parseDateKey(raw, { required = false, label = 'date' } = {}) {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) {
    return required ? { error: `Choose a ${label}.` } : { value: null }
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed)
  if (match) {
    const [year, month, day] = match.slice(1).map(Number)
    const date = new Date(year, month - 1, day)
    if (date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day) {
      return { value: trimmed }
    }
  }
  return {
    error: required
      ? `Enter the ${label} as a valid date.`
      : `Enter the ${label} as a valid date, or leave it blank.`,
  }
}

// Optional times of day from <input type="time">: "14:30" (seconds are dropped).
export function parseTimeOfDay(raw) {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return { value: null }
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(trimmed)
  return match ? { value: `${match[1]}:${match[2]}` } : { error: 'Enter the time like 2:30 PM, or leave it blank.' }
}

// Links are often pasted without "https://", so accept any web-address-looking text;
// toSafeUrl() in lib/url.js adds the scheme when opening.
export function parseLink(raw, { required = false, label = 'link' } = {}) {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) {
    return required ? { error: `Enter the ${label}.` } : { value: null }
  }
  if (/\s/.test(trimmed) || !/[a-z0-9-]\.[a-z]{2,}/i.test(trimmed)) {
    return {
      error: `Enter the ${label} as a web address, like careers.google.com/jobs/123${required ? '' : ', or leave it blank'}.`,
    }
  }
  return { value: trimmed }
}

// Optional free text: trimmed, blank becomes null, capped at `max` characters.
export function parseText(raw, { max, label, required = false }) {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) {
    return required ? { error: `Enter ${label}.` } : { value: null }
  }
  if (trimmed.length > max) {
    return { error: `Keep ${label} under ${max} characters.` }
  }
  return { value: trimmed }
}

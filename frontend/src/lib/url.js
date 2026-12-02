// Helpers for links students paste in: job postings, portals, assessments, call links.

// Business rule: only open http(s) links. Pasted links may lack a scheme
// ("linkedin.com/jobs/..."), and forcing one stops a "javascript:" link from running code.
export function toSafeUrl(raw) {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return null
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

// "https://www.stripe.com/jobs/123" -> "stripe.com", for labels. null when there's no link.
export function hostOf(raw) {
  const link = toSafeUrl(raw)
  if (!link) return null
  try {
    return new URL(link).host.replace(/^www\./, '')
  } catch {
    return raw.trim()
  }
}

// Application layer: the student's name and time zone, and how they're shown.
// Depends only on the ProfileRepository abstraction, passed in by services/index.js.
import { parseText } from './validation.js'

export const MAX_NAME_LENGTH = 80

// The browser's time zone ("America/Chicago"), or null if it won't say.
export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null
  } catch {
    return null
  }
}

export function isTimeZone(value) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value })
    return true
  } catch {
    return false
  }
}

// "Joseph Park" -> "JP", "Madonna" -> "M"; no name -> the email's first letter.
export function initialsFor(name, email) {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[words.length - 1][0]).toUpperCase()
  if (words.length === 1) return words[0][0].toUpperCase()
  return (email ?? '?').trim().charAt(0).toUpperCase() || '?'
}

// What the sidebar shows: the name, or the part of the email before the "@".
export function displayNameFor(name, email) {
  return name?.trim() || (email ?? '').split('@')[0] || 'Your account'
}

export class ProfileService {
  #repository

  constructor(repository) {
    this.#repository = repository
  }

  // Resolves to { name, timeZone } (blank when there's no profile yet); rejects with an Error.
  async getMyProfile() {
    return (await this.#repository.findMine()) ?? { name: null, timeZone: null }
  }

  // Resolves to { success, profile, error }.
  async updateMyProfile({ name, timeZone }) {
    const parsedName = parseText(name, { max: MAX_NAME_LENGTH, label: 'your name', required: true })
    if (parsedName.error) return { success: false, profile: null, error: parsedName.error }
    const zone = (timeZone ?? '').trim() || null
    if (zone && !isTimeZone(zone)) return { success: false, profile: null, error: 'Choose a time zone from the list.' }
    try {
      const profile = await this.#repository.saveMine({ name: parsedName.value, timeZone: zone })
      return { success: true, profile, error: null }
    } catch (error) {
      return { success: false, profile: null, error: `Your profile could not be saved. ${error.message}` }
    }
  }
}

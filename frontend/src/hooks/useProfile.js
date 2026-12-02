import { useEffect, useState } from 'react'
import { profileService } from '../services/index.js'

// Loads the logged-in student's profile once. profile is { name, timeZone }, with blanks
// while loading or if it can't be loaded (the sidebar then falls back to the email).
// setProfile lets the Settings page show a saved name right away.
export function useProfile() {
  const [profile, setProfile] = useState({ name: null, timeZone: null })

  useEffect(() => {
    let ignore = false
    profileService
      .getMyProfile()
      .then((loaded) => {
        if (!ignore) setProfile(loaded)
      })
      .catch(() => {
        // Missing table or offline: keep the blank profile.
      })
    return () => {
      ignore = true
    }
  }, [])

  return [profile, setProfile]
}

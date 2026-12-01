import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { browserTimeZone, initialsFor, MAX_NAME_LENGTH } from '../services/profileService.js'
import '../components/FormFields.css'
import './Settings.css'

// Every IANA time zone the browser knows, or just the current one in older browsers.
function timeZoneOptions(current) {
  let zones = []
  try {
    zones = Intl.supportedValuesOf('timeZone')
  } catch {
    zones = []
  }
  return [...new Set([current, ...zones].filter(Boolean))].sort()
}

// "America/New_York" -> "New York, GMT-5": the city and its current offset.
function zoneLabel(zone) {
  const parts = zone.split('/')
  const city = parts[parts.length - 1].replace(/_/g, ' ')
  let offset = ''
  try {
    offset = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'shortOffset' })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value
  } catch {
    offset = ''
  }
  return offset ? `${city}, ${offset}` : city
}

// UI layer: account settings. The route passes the email, the current profile
// ({ name, timeZone }), onSaveProfile (resolves to { success, error }), and onBack.
function Settings({ email, profile, onSaveProfile, onBack }) {
  const detected = browserTimeZone()
  const [name, setName] = useState(profile.name ?? '')
  const [timeZone, setTimeZone] = useState(profile.timeZone ?? detected ?? '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null) // { text, ok }
  const zones = useMemo(() => timeZoneOptions(timeZone), [timeZone])

  // The profile arrives after the page can open; fill the form once it does.
  const [seenProfile, setSeenProfile] = useState(profile)
  if (profile !== seenProfile) {
    setSeenProfile(profile)
    setName(profile.name ?? '')
    setTimeZone(profile.timeZone ?? detected ?? '')
  }

  const changed = name.trim() !== (profile.name ?? '') || timeZone !== (profile.timeZone ?? detected ?? '')

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    const result = await onSaveProfile({ name, timeZone })
    setSaving(false)
    setMessage(result.success ? { text: 'Saved.', ok: true } : { text: result.error, ok: false })
  }

  return (
    <section className="st">
      <button type="button" className="st-back" onClick={onBack}>
        <Icon name="arrow_back" size={18} />
        Back
      </button>

      <header className="st-header">
        <h1 className="st-title">Settings</h1>
        <p className="st-subtitle">Your account and how reminders reach you.</p>
      </header>

      <form onSubmit={save}>
        <h2 className="st-section-title">Profile</h2>
        <div className="st-card">
          {/* Who you are, as the sidebar shows it. Updates as you type. */}
          <div className="st-identity">
            <span className="st-avatar" aria-hidden="true">
              {initialsFor(name, email)}
            </span>
            <div className="st-identity-text">
              <p className="st-identity-name">{name.trim() || 'No name yet'}</p>
              <p className="st-identity-email">{email}</p>
            </div>
          </div>

          <div className="st-row">
            <div className="st-row-text">
              <label htmlFor="settings-name" className="st-row-label">
                Name
              </label>
              <p className="st-row-hint">Shown in the sidebar and on your account menu.</p>
            </div>
            <div className="field st-control">
              <input
                id="settings-name"
                type="text"
                autoComplete="name"
                value={name}
                maxLength={MAX_NAME_LENGTH}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                required
              />
            </div>
          </div>

          <div className="st-row">
            <div className="st-row-text">
              <label htmlFor="settings-email" className="st-row-label">
                Email
              </label>
              <p className="st-row-hint">The email you log in with. It can't be changed yet.</p>
            </div>
            <div className="field st-control">
              <input id="settings-email" type="email" value={email} readOnly />
            </div>
          </div>
        </div>

        <h2 className="st-section-title">Reminders</h2>
        <div className="st-card">
          <div className="st-row">
            <div className="st-row-text">
              <label htmlFor="settings-zone" className="st-row-label">
                Time zone
              </label>
              <p className="st-row-hint">Reminders go off at the right local time.</p>
            </div>
            <div className="field st-control">
              <select id="settings-zone" value={timeZone} onChange={(event) => setTimeZone(event.target.value)}>
                {zones.map((zone) => (
                  <option key={zone} value={zone}>
                    {zoneLabel(zone)}
                    {zone === detected ? ' (this device)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="st-row st-row-channel">
            <span className="st-channel-icon" aria-hidden="true">
              <Icon name="notifications" size={20} />
            </span>
            <div className="st-row-text">
              <p className="st-row-label">In the app</p>
              <p className="st-row-hint">The Reminders bell in the sidebar, with a count of new ones.</p>
            </div>
            <span className="st-pill is-on">On</span>
          </div>

          <div className="st-row st-row-channel">
            <span className="st-channel-icon" aria-hidden="true">
              <Icon name="mail" size={20} />
            </span>
            <div className="st-row-text">
              <p className="st-row-label">Email</p>
              <p className="st-row-hint">A heads-up in your inbox before deadlines and interviews.</p>
            </div>
            <span className="st-pill">Coming soon</span>
          </div>
        </div>

        <footer className="st-footer">
          {message && (
            <p className={`st-message${message.ok ? ' is-ok' : ''}`} role={message.ok ? 'status' : 'alert'}>
              {message.text}
            </p>
          )}
          <button type="submit" className="st-save" disabled={saving || !changed}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </footer>
      </form>
    </section>
  )
}

export default Settings

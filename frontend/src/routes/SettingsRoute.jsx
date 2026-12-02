import { useNavigate, useOutletContext } from 'react-router-dom'
import Settings from '../pages/Settings.jsx'
import { profileService } from '../services/index.js'

// UI layer: hands the Settings page the account and how to save it. A saved profile goes
// straight back to the layout so the sidebar shows the new name.
function SettingsRoute() {
  const { user, profile, setProfile } = useOutletContext()
  const navigate = useNavigate()

  // Back to wherever Settings was opened from; straight to Overview if it was opened
  // directly (a fresh tab or a bookmark), so Back never leaves the app.
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/overview'))

  const saveProfile = async (changes) => {
    const result = await profileService.updateMyProfile(changes)
    if (result.success) setProfile(result.profile)
    return result
  }

  return <Settings email={user.email} profile={profile} onSaveProfile={saveProfile} onBack={goBack} />
}

export default SettingsRoute

import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useMyApplications } from '../hooks/useMyApplications.js'
import AddApplication from '../pages/AddApplication.jsx'
import { applicationItemService, applicationLinkService, applicationService } from '../services/index.js'
import { resumeVersionsFrom } from '../services/applicationQuery.js'

// Loads the student's applications only to offer their earlier resume versions.
// The form works while they load (or if loading fails): the dropdown just starts empty.
// Key dates and links added on the page are checked as they're added, and saved with
// the application. ?company= and ?position= prefill the form (used by the AI Advisor).
function AddApplicationRoute() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { applications } = useMyApplications()
  const resumeVersions = useMemo(() => resumeVersionsFrom(applications), [applications])
  const goBack = () => navigate('/applications')

  const handleSubmit = async (details) => {
    const result = await applicationService.addApplication(details)
    // Back to the list, which confirms the new application and highlights its row.
    if (result.success) {
      navigate('/applications', {
        state: {
          added: { id: result.application.id, company: result.application.company, warning: result.warning },
        },
      })
    }
    return result
  }

  return (
    <AddApplication
      resumeVersions={resumeVersions}
      resumeVersionsLoading={applications === null}
      initialCompany={params.get('company') ?? ''}
      initialPosition={params.get('position') ?? ''}
      onSubmit={handleSubmit}
      onValidateKeyDate={(input) => applicationItemService.validateItem(input)}
      onValidateLink={(input) => applicationLinkService.validateLink(input)}
      onCancel={goBack}
    />
  )
}

export default AddApplicationRoute

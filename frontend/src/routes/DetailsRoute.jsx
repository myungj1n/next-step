import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useApplicationRecords } from '../hooks/useApplicationRecords.js'
import { useMyApplications } from '../hooks/useMyApplications.js'
import ApplicationDetails from '../pages/ApplicationDetails.jsx'
import { applicationItemService, applicationLinkService, applicationService } from '../services/index.js'
import { DetailsOutcome } from '../services/applicationService.js'
import { resumeVersionsFrom } from '../services/applicationQuery.js'

// Stable loaders for useApplicationRecords.
const loadItems = (applicationId) => applicationItemService.listItems(applicationId)
const loadLinks = (applicationId) => applicationLinkService.listLinks(applicationId)

// UI layer: asks ApplicationService for one application, picks the screen for the
// outcome, and handles details → back navigation. No business or database logic here.
function DetailsRoute() {
  const { id } = useParams()
  const navigate = useNavigate()
  // The result remembers its id, so a result for a previous id counts as still loading.
  const [result, setResult] = useState(null)
  const location = useLocation()
  // Only for the editor's resume dropdown; the page doesn't wait on it.
  const { applications } = useMyApplications()
  const resumeVersions = useMemo(() => resumeVersionsFrom(applications), [applications])
  // Key dates and links load next to the application; their cards show their own loading state.
  const items = useApplicationRecords(id, loadItems)
  const links = useApplicationRecords(id, loadLinks)
  const goBack = () => navigate(`/applications${location.state?.listSearch ?? ''}`)

  useEffect(() => {
    let ignore = false
    applicationService.getApplicationDetails(id).then((details) => {
      if (!ignore) setResult({ id, ...details })
    })
    return () => {
      ignore = true
    }
  }, [id])

  const backButton = (
    <button type="button" className="details-back" onClick={goBack}>
      <span aria-hidden="true">←</span> All applications
    </button>
  )

  if (result?.id !== id) {
    return <p className="page-state">Loading application…</p>
  }

  if (result.outcome === DetailsOutcome.ERROR) {
    return (
      <section>
        {backButton}
        <p className="page-state page-state-error" role="alert">
          Couldn't load this application. {result.message}
        </p>
      </section>
    )
  }

  if (result.outcome === DetailsOutcome.NOT_FOUND) {
    return (
      <section>
        {backButton}
        <h1 className="details-title">Application not found</h1>
      </section>
    )
  }

  // Swaps in the saved application, unless the user has already moved to another one.
  const applyUpdate = (update) => {
    if (update.success) {
      setResult((current) => (current?.id === id ? { ...current, application: update.application } : current))
    }
    return update
  }

  const saveNotes = async (notes) => applyUpdate(await applicationService.updateApplicationNotes(id, notes))

  const updateStatus = async (status) => applyUpdate(await applicationService.updateApplicationStatus(id, status))

  const updateDetails = async (details) =>
    applyUpdate(await applicationService.updateApplicationDetails(id, details))

  const keyDates = {
    items: items.records,
    error: items.error,
    onAdd: async (input) => items.apply(await applicationItemService.addItem(id, input)),
    onUpdate: async (itemId, input) => items.apply(await applicationItemService.updateItem(itemId, input)),
    onSetDone: async (itemId, done) => items.apply(await applicationItemService.setItemDone(itemId, done)),
    onDelete: async (itemId) => {
      const outcome = await applicationItemService.deleteItem(itemId)
      if (outcome.success) items.removeLocal(itemId)
      return outcome
    },
  }

  const linkHandlers = {
    items: links.records,
    error: links.error,
    onAdd: async (input) => links.apply(await applicationLinkService.addLink(id, input)),
    onUpdate: async (linkId, input) => links.apply(await applicationLinkService.updateLink(linkId, input)),
    onDelete: async (linkId) => {
      const outcome = await applicationLinkService.deleteLink(linkId)
      if (outcome.success) links.removeLocal(linkId)
      return outcome
    },
  }

  // Back to the list (keeping its search/filter/sort), which confirms the delete.
  const deleteApplication = async () => {
    const company = result.application.company
    const outcome = await applicationService.deleteApplication(id)
    if (outcome.success) {
      navigate(`/applications${location.state?.listSearch ?? ''}`, { state: { deleted: { company } } })
    }
    return outcome
  }

  return (
    <ApplicationDetails
      key={result.application.id}
      application={result.application}
      resumeVersions={resumeVersions}
      resumeVersionsLoading={applications === null}
      onBack={goBack}
      onSaveNotes={saveNotes}
      onUpdateStatus={updateStatus}
      onUpdateDetails={updateDetails}
      onDelete={deleteApplication}
      keyDates={keyDates}
      links={linkHandlers}
    />
  )
}

export default DetailsRoute

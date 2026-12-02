import { useNavigate } from 'react-router-dom'
import { useMyApplications } from '../hooks/useMyApplications.js'
import { useMyKeyDates } from '../hooks/useMyKeyDates.js'
import Overview from '../pages/Overview.jsx'

// Loads the logged-in student's applications and key dates for the Overview dashboard.
// If only the key dates fail to load, the page still shows and the calendar says so.
function OverviewRoute() {
  const navigate = useNavigate()
  const { applications, error } = useMyApplications()
  const { items, error: itemsError } = useMyKeyDates()

  if (error) {
    return (
      <p className="page-state page-state-error" role="alert">
        Couldn't load your overview. {error.message}
      </p>
    )
  }

  if (!applications || (!items && !itemsError)) {
    return <p className="page-state">Loading overview…</p>
  }

  return (
    <Overview
      applications={applications}
      keyDates={items ?? []}
      keyDatesError={itemsError?.message ?? null}
      onOpen={(id) => navigate(`/applications/${id}`)}
    />
  )
}

export default OverviewRoute

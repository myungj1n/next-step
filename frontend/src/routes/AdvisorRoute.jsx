import { useMyApplications } from '../hooks/useMyApplications.js'
import AIAdvisor from '../pages/AIAdvisor.jsx'

function AdvisorRoute() {
  const { applications, error } = useMyApplications()

  if (error) {
    return (
      <p className="page-state page-state-error" role="alert">
        Couldn't load the advisor context. {error.message}
      </p>
    )
  }

  if (!applications) {
    return <p className="page-state">Preparing your advisor…</p>
  }

  return <AIAdvisor applications={applications} />
}

export default AdvisorRoute

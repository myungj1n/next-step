import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './AIAdvisor.css'

const providers = [
  { name: 'LinkedIn', host: 'linkedin.com/jobs', color: '#2563eb' },
  { name: 'Indeed', host: 'indeed.com', color: '#7c3aed' },
  { name: 'Handshake', host: 'joinhandshake.com', color: '#059669' },
]

function AIAdvisor({ applications }) {
  const navigate = useNavigate()
  const [role, setRole] = useState('Software Engineering Intern')
  const [location, setLocation] = useState('Remote')
  const [major, setMajor] = useState('')
  const [prompt, setPrompt] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: applications.length
        ? `I found ${applications.length} tracked application${applications.length === 1 ? '' : 's'}. I can help you find focused roles, prepare applications, or decide where to follow up.`
        : 'Add your target role and location, then I’ll build a focused internship search plan.',
    },
  ])

  const stats = useMemo(() => {
    const waiting = applications.filter((app) => app.status === 'Applied').length
    const interviews = applications.filter((app) =>
      ['Phone call', 'Interview', 'Final interview'].includes(app.status),
    ).length
    return { waiting, interviews }
  }, [applications])

  const searchQuery = `${role}${major ? ` ${major}` : ''} internship ${location}`
  const searches = providers.map((provider) => ({
    ...provider,
    url:
      provider.name === 'LinkedIn'
        ? `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(searchQuery)}`
        : provider.name === 'Indeed'
          ? `https://www.indeed.com/jobs?q=${encodeURIComponent(searchQuery)}`
          : `https://app.joinhandshake.com/jobs?query=${encodeURIComponent(searchQuery)}`,
  }))

  const answerPrompt = (text) => {
    const lower = text.toLowerCase()
    let answer

    if (lower.includes('follow') || lower.includes('waiting')) {
      answer =
        stats.waiting > 0
          ? `You have ${stats.waiting} application${stats.waiting === 1 ? '' : 's'} marked Applied. Send a short follow-up 7–14 days after applying: mention the role, confirm interest, and ask about next steps.`
          : 'None of your tracked applications are currently marked Applied. Update each application as you apply so I can identify follow-up timing.'
    } else if (lower.includes('resume') || lower.includes('cv')) {
      answer =
        `Tailor your resume for "${role}" by leading with relevant projects, measurable results, and the tools named in each posting. For the strongest match, keep the internship title and 3–5 target skills visible near the top.`
    } else if (lower.includes('interview')) {
      answer =
        stats.interviews > 0
          ? `You have ${stats.interviews} interview-stage application${stats.interviews === 1 ? '' : 's'}. Prepare two project stories, practice technical fundamentals, and send a thank-you note within 24 hours.`
          : 'Start an interview bank with one story for teamwork, one for debugging, and one for a project you improved. Practice explaining the problem, action, and measurable result.'
    } else if (lower.includes('application') || lower.includes('apply')) {
      answer =
        'A strong application has four parts: a role-matched resume, a concise specific cover letter, a complete application form, and accurate tracking in Next Step. Open a result, apply on the employer’s site, then save it with “Track this application.”'
    } else {
      answer =
        `For "${role}" in ${location}, search at least three sources and prioritize roles posted in the last 7–14 days. Apply to roles where you meet 60–70% of the listed requirements, and use the same project keywords as the posting.`
    }

    return answer
  }

  const handleSend = (event) => {
    event.preventDefault()
    const trimmed = prompt.trim()
    if (!trimmed) return
    setMessages((current) => [
      ...current,
      { role: 'user', text: trimmed },
      { role: 'assistant', text: answerPrompt(trimmed) },
    ])
    setPrompt('')
  }

  const trackSearch = (providerName) => {
    navigate(
      `/applications/add?company=&position=${encodeURIComponent(role)}&source=${encodeURIComponent(providerName)}`,
    )
  }

  return (
    <section className="advisor">
      <header className="advisor-header">
        <div>
          <p className="advisor-eyebrow"><SparkIcon /> AI Advisor</p>
          <h1>Find and prepare your next internship</h1>
        </div>
        <span className="advisor-status"><span /> Ready</span>
      </header>

      <div className="advisor-grid">
        <aside className="advisor-search">
          <h2>Search profile</h2>
          <label>
            Target role
            <input value={role} onChange={(event) => setRole(event.target.value)} />
          </label>
          <label>
            Major or field <span>(optional)</span>
            <input
              value={major}
              onChange={(event) => setMajor(event.target.value)}
              placeholder="Computer science"
            />
          </label>
          <label>
            Location
            <input value={location} onChange={(event) => setLocation(event.target.value)} />
          </label>

          <h3>Search internships</h3>
          <div className="advisor-provider-list">
            {searches.map((search) => (
              <article className="advisor-provider" key={search.name}>
                <span className="advisor-provider-dot" style={{ background: search.color }} />
                <div>
                  <strong>{search.name}</strong>
                  <small>{search.host}</small>
                </div>
                <a href={search.url} target="_blank" rel="noreferrer" aria-label={`Search on ${search.name}`}>
                  Open
                </a>
              </article>
            ))}
          </div>

          <button type="button" className="advisor-track" onClick={() => trackSearch('Advisor')}>
            + Track an application
          </button>
        </aside>

        <div className="advisor-chat">
          <div className="advisor-messages" aria-live="polite">
            {messages.map((message, index) => (
              <div className={`advisor-message advisor-message-${message.role}`} key={`${message.role}-${index}`}>
                {message.role === 'assistant' && <span className="advisor-avatar"><SparkIcon /></span>}
                <p>{message.text}</p>
              </div>
            ))}
          </div>

          <form className="advisor-compose" onSubmit={handleSend}>
            <label className="visually-hidden" htmlFor="advisor-prompt">Ask the AI advisor</label>
            <input
              id="advisor-prompt"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Ask about resumes, applications, or interviews..."
            />
            <button type="submit" disabled={!prompt.trim()} aria-label="Send message">
              <SendIcon />
            </button>
          </form>
        </div>
      </div>
    </section>
  )
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22 2L11 13M22 2l-7 20-4-9-9-4z" />
    </svg>
  )
}

export default AIAdvisor

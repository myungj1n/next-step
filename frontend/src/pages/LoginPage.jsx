import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import SymbolIcon from '../components/Icon.jsx'
import LogoMark from '../components/LogoMark.jsx'
import { getSession, signIn, signUp } from '../services/authService.js'
import './LoginPage.css'

// The shared Material Symbols icon at the login page's sizes (see .auth-icon).
function Icon({ name, className = 'auth-icon' }) {
  return <SymbolIcon name={name} className={className} />
}

const benefits = [
  'Every application in one dashboard',
  'Track status, key dates, and notes',
  'Save the job link and resume you used',
]

// LoginPage from the class diagram: one form that switches between log in and sign up.
function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from ?? '/overview'

  // The landing page's "Sign up" buttons open this page in signup mode.
  const [mode, setMode] = useState(location.state?.mode ?? 'login') // 'login' | 'signup'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isLogin = mode === 'login'

  // Already logged in: skip the form.
  useEffect(() => {
    getSession().then(({ data }) => {
      if (data.session) navigate('/overview', { replace: true })
    })
  }, [navigate])

  const handleLogin = async () => {
    const { error } = await signIn(email, password)
    if (error) {
      setError(error.message)
      return
    }
    navigate(redirectTo, { replace: true })
  }

  const handleSignup = async () => {
    const { data, error } = await signUp(email, password, name)
    if (error) {
      setError(error.message)
      return
    }
    // With "Confirm email" off, Supabase logs the new user in right away.
    if (data.session) {
      navigate('/overview', { replace: true })
    } else {
      setMessage('Account created. Check your email to confirm it, then log in.')
      setMode('login')
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
    await (isLogin ? handleLogin() : handleSignup())
    setSubmitting(false)
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
    setMessage('')
  }

  return (
    <div className="auth">
      <aside className="auth-panel" aria-hidden="true">
        <div className="auth-panel-inner">
          <span className="auth-logo auth-logo-light">
            <span className="auth-logo-mark" aria-hidden="true">
              <LogoMark />
            </span>
            Next Step
          </span>

          <div>
            <h2 className="auth-panel-title">Your internship search, finally organized.</h2>
            <ul className="auth-benefits">
              {benefits.map((benefit) => (
                <li key={benefit}>
                  <span className="auth-benefit-check">
                    <Icon name="check" />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          <div className="auth-preview">
            <div className="auth-preview-row">
              <span className="auth-preview-logo">G</span>
              <span className="auth-preview-text">
                <strong>Google</strong>
                <small>SWE Intern</small>
              </span>
              <span className="auth-preview-status auth-preview-interviewing">Interview</span>
            </div>
            <div className="auth-preview-row">
              <span className="auth-preview-logo">C</span>
              <span className="auth-preview-text">
                <strong>Capital One</strong>
                <small>Technology Intern</small>
              </span>
              <span className="auth-preview-status auth-preview-offer">Offer</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-topbar">
          <Link to="/" className="auth-logo auth-logo-mobile">
            <span className="auth-logo-mark" aria-hidden="true">
              <LogoMark />
            </span>
            Next Step
          </Link>
          <Link to="/" className="auth-home">
            <Icon name="arrow_back" />
            Back to home
          </Link>
        </div>

        <div className="auth-form-wrap">
          <h1 className="auth-title">{isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p className="auth-subtitle">
            {isLogin
              ? 'Log in to see your internship applications.'
              : 'Start tracking your internship applications in minutes.'}
          </p>

          <div className="auth-tabs" role="group" aria-label="Choose log in or sign up">
            <button
              type="button"
              className={`auth-tab${isLogin ? ' auth-tab-active' : ''}`}
              aria-pressed={isLogin}
              onClick={() => switchMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              className={`auth-tab${!isLogin ? ' auth-tab-active' : ''}`}
              aria-pressed={!isLogin}
              onClick={() => switchMode('signup')}
            >
              Sign up
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {!isLogin && (
              <label className="auth-field">
                <span className="auth-label">Name</span>
                <span className="auth-input-wrap">
                  <Icon name="person" />
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Peter Parker"
                    required
                    maxLength={80}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                </span>
              </label>
            )}

            <label className="auth-field">
              <span className="auth-label">Email</span>
              <span className="auth-input-wrap">
                <Icon name="mail" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="peterparker@gmail.com"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </span>
            </label>

            <label className="auth-field">
              <span className="auth-label">Password</span>
              <span className="auth-input-wrap">
                <Icon name="lock" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder={isLogin ? 'Your password' : 'At least 6 characters'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="auth-reveal"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <Icon name={showPassword ? 'visibility_off' : 'visibility'} />
                </button>
              </span>
            </label>

            {error && (
              <p className="auth-alert auth-alert-error" role="alert">
                {error}
              </p>
            )}
            {message && (
              <p className="auth-alert auth-alert-success" role="status">
                {message}
              </p>
            )}

            <button type="submit" className="auth-submit" disabled={submitting}>
              {submitting && <span className="auth-spinner" aria-hidden="true" />}
              {submitting ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
            <button type="button" onClick={() => switchMode(isLogin ? 'signup' : 'login')}>
              {isLogin ? 'Sign up' : 'Log in'}
            </button>
          </p>
        </div>
      </main>
    </div>
  )
}

export default LoginPage

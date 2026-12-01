import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom'
import { useProfile } from '../hooks/useProfile.js'
import { useReminders } from '../hooks/useReminders.js'
import { signOut } from '../services/authService.js'
import { displayNameFor, initialsFor } from '../services/profileService.js'
import AccountMenu from './AccountMenu.jsx'
import Icon from './Icon.jsx'
import RemindersPanel from './RemindersPanel.jsx'

// Sidebar items. Overview, Applications, and Progress are built; AI Advisor is a mock
// placeholder (set `to` once its route exists). Reminders live in the bell at the bottom.
// Adding an application lives on the Applications page, not in the sidebar.
const navItems = [
  { label: 'Overview', to: '/overview', icon: 'space_dashboard' },
  { label: 'Applications', to: '/applications', icon: 'work' },
  { label: 'Progress', to: '/progress', icon: 'monitoring' },
  { label: 'AI Advisor', icon: 'wand_stars' },
]

const COLLAPSED_KEY = 'nextstep.sidebarCollapsed'
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const SHORTCUT = IS_MAC ? '⌘B' : 'Ctrl+B'

// Remembers the collapsed sidebar per browser. Storage can be unavailable (private mode),
// so failures just fall back to expanded.
function useCollapsed() {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })
  const toggle = useCallback(
    () =>
      setCollapsed((value) => {
        try {
          localStorage.setItem(COLLAPSED_KEY, value ? '0' : '1')
        } catch {
          // Not saved; it still toggles for this visit.
        }
        return !value
      }),
    [],
  )
  return [collapsed, toggle]
}

// ⌘B / Ctrl+B collapses and expands the sidebar from anywhere.
function useToggleShortcut(toggle) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [toggle])
}

// Same logo mark as the landing page header.
function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      N
    </span>
  )
}

// Shared sidebar navigation and page container for every screen.
// Logging out needs no redirect here: RequireAuth sees the session end and sends the user to /login.
// Pages get { user, profile, setProfile } from the outlet context.
function Layout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user } = useOutletContext()
  const [profile, setProfile] = useProfile()
  const [collapsed, toggleCollapsed] = useCollapsed()
  useToggleShortcut(toggleCollapsed)
  const reminders = useReminders()
  const [panelOpen, setPanelOpen] = useState(false)
  const bellRef = useRef(null)

  // Applications stays active on its details and add pages.
  const isActive = (item) => pathname === item.to || pathname.startsWith(`${item.to}/`)
  const displayName = displayNameFor(profile.name, user.email)
  const initials = initialsFor(profile.name, user.email)
  const unread = reminders.unreadCount

  const openPanel = () => {
    reminders.refresh()
    setPanelOpen(true)
  }

  // Whatever was new when the panel was open counts as seen once it closes.
  const { inbox, markRead } = reminders
  const closePanel = useCallback(() => {
    setPanelOpen(false)
    const seen = inbox.filter((reminder) => reminder.unread).map((reminder) => reminder.key)
    if (seen.length) markRead(seen)
    bellRef.current?.focus()
  }, [inbox, markRead])

  return (
    <div className={`layout${collapsed ? ' is-collapsed' : ''}`}>
      <aside id="sidebar" className="sidebar">
        <div className="sidebar-header">
          <Link to="/overview" className="brand" aria-label="Next Step, go to Overview" tabIndex={collapsed ? -1 : undefined}>
            <BrandMark />
            <span className="brand-name sidebar-label">Next Step</span>
          </Link>
          <button
            type="button"
            className="sidebar-toggle"
            onClick={toggleCollapsed}
            aria-label="Collapse sidebar"
            aria-controls="sidebar"
            aria-expanded={!collapsed}
            title={`Collapse sidebar (${SHORTCUT})`}
            tabIndex={collapsed ? -1 : undefined}
          >
            <Icon name="left_panel_close" size={20} />
          </button>
          {collapsed && (
            <button
              type="button"
              className="sidebar-expand"
              onClick={toggleCollapsed}
              aria-label="Expand sidebar"
              aria-controls="sidebar"
              aria-expanded="false"
              title={`Expand sidebar (${SHORTCUT})`}
            >
              <Icon name="left_panel_open" size={20} />
            </button>
          )}
        </div>

        <nav aria-label="Main">
          <ul className="nav-list">
            {navItems.map((item) => (
              <li key={item.label}>
                {item.to ? (
                  <Link
                    to={item.to}
                    className={`nav-item${isActive(item) ? ' nav-item-active' : ''}`}
                    aria-current={isActive(item) ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    {/* The selected page gets the solid version of its icon. */}
                    <Icon name={item.icon} size={22} filled={isActive(item)} className="nav-icon" />
                    <span className="nav-label sidebar-label">{item.label}</span>
                  </Link>
                ) : (
                  <span
                    className="nav-item nav-item-disabled"
                    aria-disabled="true"
                    title={collapsed ? `${item.label} (coming soon)` : undefined}
                  >
                    <Icon name={item.icon} size={22} className="nav-icon" />
                    <span className="nav-label sidebar-label">
                      {item.label}
                      <span className="nav-soon">Soon</span>
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* Same two rows in both states, so collapsing never rearranges them. */}
        <div className="sidebar-footer">
          <button
            ref={bellRef}
            type="button"
            className={`nav-item${panelOpen ? ' is-open' : ''}`}
            aria-label={unread ? `Reminders, ${unread} new` : 'Reminders'}
            aria-haspopup="dialog"
            aria-expanded={panelOpen}
            title={collapsed ? 'Reminders' : undefined}
            onClick={() => (panelOpen ? closePanel() : openPanel())}
          >
            <span className="nav-icon-wrap">
              <Icon name="notifications" size={22} filled={panelOpen} className="nav-icon" />
              {unread > 0 && (
                <span className="badge num" aria-hidden="true">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </span>
            <span className="nav-label sidebar-label">Reminders</span>
          </button>
          <AccountMenu
            name={profile.name}
            email={user.email}
            initials={initials}
            displayName={displayName}
            collapsed={collapsed}
            onSignOut={signOut}
          />
        </div>
      </aside>

      <main className="page">
        <Outlet context={{ user, profile, setProfile }} />
      </main>

      <RemindersPanel
        open={panelOpen}
        onClose={closePanel}
        reminders={reminders}
        onOpenApplication={(id) => {
          closePanel()
          navigate(`/applications/${id}`)
        }}
      />
    </div>
  )
}

export default Layout

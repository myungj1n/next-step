import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import './AccountMenu.css'

// UI layer: the avatar-and-name button at the bottom of the sidebar, and the menu it opens
// (Settings, Log out). Opens upward, or to the right when the sidebar is collapsed.
// name may be null for accounts made before names existed: the menu then asks for one.
function AccountMenu({ name, email, initials, displayName, collapsed, onSignOut }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const menuRef = useRef(null)
  const menuId = useId()

  const close = (returnFocus = false) => {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  // Close on a click outside; focus the first item when opening.
  useEffect(() => {
    if (!open) return undefined
    menuRef.current?.querySelector('[role="menuitem"]')?.focus()
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  // Arrow keys move between items; Escape and Tab close.
  const onMenuKeyDown = (event) => {
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')]
    const index = items.indexOf(document.activeElement)
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      items[(index + step + items.length) % items.length]?.focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    } else if (event.key === 'Tab') {
      close()
    }
  }

  return (
    <div ref={rootRef} className={`account${collapsed ? ' is-collapsed' : ''}`}>
      <button
        ref={buttonRef}
        type="button"
        className={`account-button${open ? ' is-open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={collapsed ? `Account: ${displayName}` : undefined}
        title={collapsed ? displayName : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="avatar" aria-hidden="true">
          {initials}
        </span>
        {/* Clipped and faded when the sidebar collapses, like the nav labels. */}
        <span className="account-label sidebar-label">
          <span className="account-name">{displayName}</span>
          <Icon name="keyboard_arrow_up" size={20} className="account-chevron" />
        </span>
      </button>

      {open && (
        <div id={menuId} ref={menuRef} className="account-menu" role="menu" aria-label="Account" onKeyDown={onMenuKeyDown}>
          <div className="account-menu-head" role="none">
            <span className="avatar avatar-large" aria-hidden="true">
              {initials}
            </span>
            <span className="account-menu-who">
              <span className="account-menu-name">{name || 'No name yet'}</span>
              <span className="account-menu-email">{email}</span>
            </span>
          </div>
          {!name && (
            <Link to="/settings" role="menuitem" className="account-menu-item is-prompt" onClick={() => close()}>
              <Icon name="person" size={20} />
              Add your name
            </Link>
          )}
          <Link to="/settings" role="menuitem" className="account-menu-item" onClick={() => close()}>
            <Icon name="settings" size={20} />
            Settings
          </Link>
          <div className="account-menu-divider" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="account-menu-item is-danger"
            onClick={() => {
              close()
              onSignOut()
            }}
          >
            <Icon name="logout" size={20} />
            Log out
          </button>
        </div>
      )}
    </div>
  )
}

export default AccountMenu

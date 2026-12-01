import { useState } from 'react'
import { DEFAULT_LINK_LABEL } from '../models/ApplicationLink.js'
import { MAX_LINK_LABEL_LENGTH } from '../services/applicationLinkService.js'
import Icon from './Icon.jsx'
import './FormFields.css'
import './LinksPanel.css'

// Add or edit one link. onSubmit(form) resolves to { success, error }; onDelete only when
// editing. `embedded` renders a <div> instead of a <form>, for use inside another form:
// Enter still saves this link, and the URL isn't marked required so it never blocks the outer form.
function LinkForm({ idPrefix, initial, onSubmit, onCancel, onDelete, embedded = false, submitLabel = 'Save' }) {
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const id = (name) => `${idPrefix}-${name}`

  const submit = async (event) => {
    event?.preventDefault()
    setSaving(true)
    setError('')
    const result = await onSubmit(form)
    if (!result.success) {
      setSaving(false)
      setError(result.error)
    }
  }

  const remove = async () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    setSaving(true)
    setError('')
    const result = await onDelete()
    if (!result.success) {
      setSaving(false)
      setConfirmingDelete(false)
      setError(result.error)
    }
  }

  const Root = embedded ? 'div' : 'form'
  const rootProps = embedded ? { role: 'group', 'aria-label': 'Link' } : { onSubmit: submit }
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && !saving) {
      event.stopPropagation()
      onCancel()
    }
    if (embedded && event.key === 'Enter' && event.target.tagName === 'INPUT') {
      event.preventDefault()
      if (!saving) submit()
    }
  }

  return (
    <Root className="ln-form" onKeyDown={onKeyDown} {...rootProps}>
      <div className="field">
        <label htmlFor={id('url')}>Link</label>
        <div className="input-icon">
          <Icon name="link" size={18} />
          <input
            id={id('url')}
            type="text"
            inputMode="url"
            spellCheck={false}
            value={form.url}
            onChange={set('url')}
            placeholder="company.myworkdayjobs.com/…"
            autoFocus
            required={!embedded}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor={id('label')}>
          Name <span className="field-optional">Optional</span>
        </label>
        <input
          id={id('label')}
          type="text"
          value={form.label}
          maxLength={MAX_LINK_LABEL_LENGTH}
          onChange={set('label')}
          placeholder={DEFAULT_LINK_LABEL}
        />
      </div>

      {error && (
        <p className="details-message" role="alert">
          {error}
        </p>
      )}

      <div className="ln-form-actions">
        <button type="button" className="details-cancel" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button
          type={embedded ? 'button' : 'submit'}
          className="details-save"
          disabled={saving}
          onClick={embedded ? () => submit() : undefined}
        >
          {saving ? 'Saving…' : submitLabel}
        </button>
        {onDelete && (
          <button type="button" className="kd-delete ln-delete" onClick={remove} disabled={saving}>
            {confirmingDelete ? 'Click again to delete' : 'Delete link'}
          </button>
        )}
      </div>
    </Root>
  )
}

export default LinkForm

import { useState } from 'react'
import { CUSTOM_ITEM_TYPE, ITEM_TYPES, ItemKind, itemTypeLabel } from '../models/ApplicationItem.js'
import { MAX_ITEM_NOTES_LENGTH, MAX_ITEM_TITLE_LENGTH } from '../services/applicationItemService.js'
import { quickDates } from '../services/keyDates.js'
import Icon from './Icon.jsx'
import './FormFields.css'
import './KeyDatesPanel.css'

const EVENT_TYPES = ITEM_TYPES.filter((type) => type.kind === ItemKind.EVENT)
const TASK_TYPES = ITEM_TYPES.filter((type) => type.kind === ItemKind.TASK)

// Add or edit one key date. onSubmit(form) resolves to { success, error }; onDelete is only
// passed when editing. `embedded` renders a <div> instead of a <form>, for use inside
// another form (the add application page): Enter still saves this key date, and the fields
// aren't marked required so they never block the outer form.
function KeyDateForm({ idPrefix, initial, now, onSubmit, onCancel, onDelete, embedded = false, submitLabel }) {
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const isEvent = ITEM_TYPES.find((type) => type.value === form.type)?.kind === ItemKind.EVENT
  const id = (name) => `${idPrefix}-${name}`

  const submit = async (event) => {
    event?.preventDefault()
    setSaving(true)
    setError('')
    const result = await onSubmit(form)
    // On success the panel closes this form, so only a failure needs handling.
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
  const rootProps = embedded ? { role: 'group', 'aria-label': 'Key date' } : { onSubmit: submit }
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && !saving) {
      // Don't let Escape reach anything outside this form.
      event.stopPropagation()
      onCancel()
    }
    const tag = event.target.tagName
    if (embedded && event.key === 'Enter' && tag !== 'TEXTAREA' && tag !== 'BUTTON') {
      event.preventDefault()
      if (!saving) submit()
    }
  }

  return (
    <Root className="kd-form" onKeyDown={onKeyDown} {...rootProps}>
      <div className="field-grid">
        <div className="field">
          <label htmlFor={id('type')}>What is it?</label>
          <select id={id('type')} value={form.type} onChange={set('type')} autoFocus>
            <optgroup label="Due by a date">
              {TASK_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Happens at a time">
              {EVENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div className="field">
          <label htmlFor={id('title')}>
            Name{' '}
            {form.type !== CUSTOM_ITEM_TYPE && <span className="field-optional">Optional</span>}
          </label>
          <input
            id={id('title')}
            type="text"
            value={form.title}
            maxLength={MAX_ITEM_TITLE_LENGTH}
            onChange={set('title')}
            placeholder={form.type === CUSTOM_ITEM_TYPE ? 'Send transcript, sign NDA…' : itemTypeLabel(form.type)}
            required={!embedded && form.type === CUSTOM_ITEM_TYPE}
          />
        </div>
        <div className="field">
          <label htmlFor={id('date')}>{isEvent ? 'Date' : 'Due date'}</label>
          <input
            id={id('date')}
            type="date"
            value={form.dueDate}
            className={form.dueDate ? undefined : 'is-empty'}
            onChange={set('dueDate')}
            required={!embedded}
          />
          <div className="kd-quick" role="group" aria-label="Quick dates">
            {quickDates(now).map((option) => (
              <button
                key={option.label}
                type="button"
                className={`kd-chip${form.dueDate === option.value ? ' is-selected' : ''}`}
                aria-pressed={form.dueDate === option.value}
                onClick={() => setForm((current) => ({ ...current, dueDate: option.value }))}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor={id('time')}>
            {isEvent ? 'Time' : 'Due by'} <span className="field-optional">Optional</span>
          </label>
          <input
            id={id('time')}
            type="time"
            value={form.dueTime}
            className={form.dueTime ? undefined : 'is-empty'}
            onChange={set('dueTime')}
          />
          <p className="field-hint">{isEvent ? 'Your local time.' : 'Blank means end of day.'}</p>
        </div>
        <div className="field field-wide">
          <label htmlFor={id('link')}>
            {isEvent ? 'Call or location link' : 'Link'} <span className="field-optional">Optional</span>
          </label>
          <div className="input-icon">
            <Icon name="link" size={18} />
            <input
              id={id('link')}
              type="text"
              inputMode="url"
              spellCheck={false}
              value={form.link}
              onChange={set('link')}
              placeholder={isEvent ? 'zoom.us/j/123…' : 'hackerrank.com/test/…'}
            />
          </div>
        </div>
        <div className="field field-wide">
          <label htmlFor={id('notes')}>
            Notes <span className="field-optional">Optional</span>
          </label>
          <textarea
            id={id('notes')}
            value={form.notes}
            maxLength={MAX_ITEM_NOTES_LENGTH}
            rows={2}
            onChange={set('notes')}
            placeholder={isEvent ? 'Who you are meeting, what to prepare…' : '90 minutes, 3 questions, Python allowed…'}
          />
        </div>
      </div>

      {error && (
        <p className="details-message" role="alert">
          {error}
        </p>
      )}

      <div className="kd-form-actions">
        {onDelete && (
          <button type="button" className="kd-delete" onClick={remove} disabled={saving}>
            {confirmingDelete ? 'Click again to delete' : 'Delete'}
          </button>
        )}
        <button type="button" className="details-cancel" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button
          type={embedded ? 'button' : 'submit'}
          className="details-save"
          disabled={saving}
          onClick={embedded ? () => submit() : undefined}
        >
          {saving ? 'Saving…' : (submitLabel ?? (onDelete ? 'Save changes' : 'Add date'))}
        </button>
      </div>
    </Root>
  )
}

export default KeyDateForm

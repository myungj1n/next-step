import { useEffect, useRef, useState } from 'react'
import { fromDateKey } from '../lib/dateKeys.js'
import { countdown, emptyKeyDateForm, groupItems, keyDateFormFrom, whenText } from '../services/keyDates.js'
import Icon from './Icon.jsx'
import KeyDateForm from './KeyDateForm.jsx'
import './KeyDatesPanel.css'

// Calendar-page style date ("DEC / 4"), also used by the add application page.
export function DateBlock({ dueDate }) {
  const date = fromDateKey(dueDate)
  return (
    <span className="kd-dateblock" aria-hidden="true">
      <span className="kd-dateblock-month">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
      <span className="kd-dateblock-day num">{date.getDate()}</span>
    </span>
  )
}

function KeyDateRow({ item, now, busy, onToggle, onEdit }) {
  const badge = countdown(item, now)
  const date = fromDateKey(item.dueDate)
  const longDate = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  const link = item.getSafeLink()

  return (
    <li className={`kd-item is-${badge.tone}`}>
      <input
        type="checkbox"
        className="kd-check"
        checked={item.done}
        disabled={busy}
        onChange={() => onToggle(item)}
        aria-label={item.done ? `Mark ${item.displayTitle} as not done` : `Mark ${item.displayTitle} as done`}
      />
      <DateBlock dueDate={item.dueDate} />
      <div className="kd-body">
        {/* The countdown sits beside the name; the name opens the key date's link when it has one. */}
        <div className="kd-title-row">
          {link ? (
            <a className="kd-title kd-title-link" href={link} target="_blank" rel="noopener noreferrer">
              {item.displayTitle}
              <Icon name="open_in_new" size={14} className="kd-title-link-icon" />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          ) : (
            <p className="kd-title">{item.displayTitle}</p>
          )}
          <span className={`kd-badge is-${badge.tone}`}>{badge.text}</span>
        </div>
        <p className="kd-meta">
          {item.title && <span>{item.typeLabel}</span>}
          <span>{longDate}</span>
          <span>{whenText(item)}</span>
        </p>
        {item.notes && <p className="kd-notes">{item.notes}</p>}
      </div>
      <div className="kd-actions kd-row-actions">
        <button type="button" className="kd-icon-button" onClick={() => onEdit(item)} title="Edit">
          <Icon name="edit" size={16} />
          <span className="visually-hidden">Edit {item.displayTitle}</span>
        </button>
      </div>
    </li>
  )
}

// UI layer: the "Key dates" card on the details page. items is null while loading.
// onAdd(input) / onUpdate(id, input) / onSetDone(id, done) resolve to { success, error };
// onDelete(id) to { success, error }. addRequest ({ type }) opens the add form from outside,
// e.g. after the student moves the application to Interview.
function KeyDatesPanel({ items, error, now, addRequest, onAdd, onUpdate, onSetDone, onDelete }) {
  // null, { mode: 'add', initial }, or { mode: 'edit', item }
  const [editor, setEditor] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [rowError, setRowError] = useState('')
  const [showDone, setShowDone] = useState(false)
  const panelRef = useRef(null)

  // Opens the add form when the page asks for it (a new request object each time).
  const [seenRequest, setSeenRequest] = useState(addRequest)
  if (addRequest !== seenRequest) {
    setSeenRequest(addRequest)
    if (addRequest) setEditor({ mode: 'add', initial: emptyKeyDateForm(addRequest.type) })
  }
  useEffect(() => {
    if (addRequest) panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [addRequest])

  const toggle = async (item) => {
    setBusyId(item.id)
    setRowError('')
    const result = await onSetDone(item.id, !item.done)
    setBusyId(null)
    if (!result.success) setRowError(result.error)
  }

  const submit = async (input) => {
    const result = editor.mode === 'add' ? await onAdd(input) : await onUpdate(editor.item.id, input)
    if (result.success) setEditor(null)
    return result
  }

  const remove = async () => {
    const result = await onDelete(editor.item.id)
    if (result.success) setEditor(null)
    return result
  }

  const { open, done } = groupItems(items ?? [])
  const formFor = (key, initial) => (
    <KeyDateForm
      key={key}
      idPrefix={`kd-${key}`}
      initial={initial}
      now={now}
      onSubmit={submit}
      onCancel={() => setEditor(null)}
      onDelete={editor?.mode === 'edit' ? remove : undefined}
    />
  )
  const renderRow = (item) =>
    editor?.mode === 'edit' && editor.item.id === item.id ? (
      <li key={item.id} className="kd-item-editing">
        {formFor(item.id, keyDateFormFrom(item))}
      </li>
    ) : (
      <KeyDateRow
        key={item.id}
        item={item}
        now={now}
        busy={busyId === item.id}
        onToggle={toggle}
        onEdit={(target) => setEditor({ mode: 'edit', item: target })}
      />
    )

  return (
    <section ref={panelRef} id="key-dates" className="dt-panel kd" aria-labelledby="key-dates-title">
      <header className="kd-header">
        <div>
          <h2 id="key-dates-title" className="dt-panel-title">
            Key dates
          </h2>
          <p className="kd-subtitle">Assessments, interviews, and deadlines for this application.</p>
        </div>
        {items && items.length > 0 && editor?.mode !== 'add' && (
          <button
            type="button"
            className="dt-button dt-button-small"
            onClick={() => setEditor({ mode: 'add', initial: emptyKeyDateForm() })}
          >
            <Icon name="add" size={18} />
            Add date
          </button>
        )}
      </header>

      {items === null ? (
        <p className="kd-state">Loading dates…</p>
      ) : error ? (
        <p className="details-message" role="alert">
          Couldn't load key dates. {error}
        </p>
      ) : (
        <>
          {editor?.mode === 'add' && <div className="kd-adding">{formFor('new', editor.initial)}</div>}

          {open.length > 0 && <ul className="kd-list">{open.map(renderRow)}</ul>}

          {items.length === 0 && editor?.mode !== 'add' && (
            <button
              type="button"
              className="notes-empty"
              onClick={() => setEditor({ mode: 'add', initial: emptyKeyDateForm() })}
            >
              <span className="notes-empty-plus" aria-hidden="true">
                <Icon name="calendar_month" size={20} />
              </span>
              <span>
                <span className="notes-empty-title">Add a key date</span>
                <span className="notes-empty-sub">
                  Coding assessments, recorded interviews, phone screens, and deadlines, all in one place.
                </span>
              </span>
            </button>
          )}

          {items.length > 0 && open.length === 0 && editor?.mode !== 'add' && (
            <p className="kd-state">Nothing coming up. Everything here is done.</p>
          )}

          {done.length > 0 && (
            <div className="kd-done">
              <button
                type="button"
                className="kd-done-toggle"
                aria-expanded={showDone}
                onClick={() => setShowDone((value) => !value)}
              >
                {showDone ? 'Hide' : 'Show'} completed ({done.length})
              </button>
              {showDone && <ul className="kd-list">{done.map(renderRow)}</ul>}
            </div>
          )}

          {rowError && (
            <p className="details-message" role="alert">
              {rowError}
            </p>
          )}
        </>
      )}
    </section>
  )
}

export default KeyDatesPanel

import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import KeyDatesPanel from '../components/KeyDatesPanel.jsx'
import LinksPanel from '../components/LinksPanel.jsx'
import ResumeVersionField from '../components/ResumeVersionField.jsx'
import { daysAgo, formatShortDate } from '../lib/formatDate.js'
import { ApplicationStatus, STATUS_STAGES, statusSlug } from '../models/Application.js'
import { MAX_NOTES_LENGTH } from '../services/applicationService.js'
import { countdown, datePromptFor, nextItem } from '../services/keyDates.js'
import { nextStage, nextStepFor } from '../services/nextStep.js'
import '../components/FormFields.css'
import '../components/StepTrack.css'
import './ApplicationDetails.css'

// Shows a confirmation for a moment, then clears it.
function useFadingMessage() {
  const [message, setMessage] = useState(null) // { text, ok }
  useEffect(() => {
    if (!message?.ok) return undefined
    const timer = setTimeout(() => setMessage(null), 2500)
    return () => clearTimeout(timer)
  }, [message])
  return [message, setMessage]
}

function Message({ message, className }) {
  if (!message) return null
  return (
    <p
      className={`${className}${message.ok ? ` ${className}-success` : ''}`}
      role={message.ok ? 'status' : 'alert'}
    >
      {message.text}
    </p>
  )
}

// UI layer: the route passes in an Application model, what happens on back, and how to
// save notes, status, and details (onSaveNotes, onUpdateStatus, onUpdateDetails resolve to
// { success, application, error }). resumeVersions feed the resume dropdown in the editor.
// onDelete resolves to { success, error }; on success the route navigates away.
// keyDates and links each carry their list (null while loading), a load error, and
// handlers that resolve to { success, error }: see KeyDatesPanel and LinksPanel.
function ApplicationDetails({
  application,
  resumeVersions = [],
  resumeVersionsLoading = false,
  onBack,
  onSaveNotes,
  onUpdateStatus,
  onUpdateDetails,
  onDelete,
  keyDates,
  links,
}) {
  const { company, position, status, notes, jobLink, resumeVersion, createdAt } = application
  const [now] = useState(() => new Date())

  // Progress: saved as soon as a stage is clicked.
  const [statusSaving, setStatusSaving] = useState(false)
  const [statusMessage, setStatusMessage] = useFadingMessage()

  const changeStatus = async (next) => {
    if (statusSaving || next === status) return
    setStatusSaving(true)
    setStatusMessage(null)
    const result = await onUpdateStatus(next)
    setStatusSaving(false)
    setStatusMessage(
      result.success ? { text: `Moved to ${next}.`, ok: true } : { text: result.error, ok: false },
    )
    if (result.success) {
      // Moving to Interview asks "When is the interview?", unless one is already on the list.
      const prompt = datePromptFor(next)
      const alreadyListed = keyDates.items?.some((item) => !item.done && item.type === prompt?.type)
      setDatePrompt(prompt && !alreadyListed ? prompt : null)
    }
  }

  // "When is the interview?" after a stage change, and the request that opens the add form.
  const [datePrompt, setDatePrompt] = useState(null)
  const [addDateRequest, setAddDateRequest] = useState(null)
  const answerDatePrompt = () => {
    setAddDateRequest({ type: datePrompt.type })
    setDatePrompt(null)
  }

  // Details editor: shown above the page's columns while open.
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(null)
  const [detailsSaving, setDetailsSaving] = useState(false)
  const [detailsMessage, setDetailsMessage] = useFadingMessage()

  const startEditingDetails = () => {
    setForm({
      company,
      position,
      jobLink: jobLink ?? '',
      resumeVersion: resumeVersion ?? '',
    })
    setDetailsMessage(null)
    setEditing(true)
  }

  // From the Links card: the job posting is edited with the other details at the top.
  const editJobLink = () => {
    if (!editing) startEditingDetails()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const setField = (key) => (value) => setForm((current) => ({ ...current, [key]: value }))

  const saveDetails = async (event) => {
    event.preventDefault()
    setDetailsSaving(true)
    setDetailsMessage(null)
    const result = await onUpdateDetails(form)
    setDetailsSaving(false)
    if (!result.success) {
      setDetailsMessage({ text: result.error, ok: false })
      return
    }
    setEditing(false)
    setDetailsMessage({ text: 'Changes saved.', ok: true })
  }

  // Notes.
  const [editingNotes, setEditingNotes] = useState(false)
  const [draft, setDraft] = useState(notes ?? '')
  const [notesSaving, setNotesSaving] = useState(false)
  const [notesMessage, setNotesMessage] = useFadingMessage()

  const startEditingNotes = () => {
    setDraft(notes ?? '')
    setNotesMessage(null)
    setEditingNotes(true)
  }

  const cancelEditingNotes = () => {
    setEditingNotes(false)
    setNotesMessage(null)
  }

  const saveNotes = async (event) => {
    event.preventDefault()
    if (notesSaving || draft.trim() === (notes ?? '')) return
    setNotesSaving(true)
    setNotesMessage(null)
    const result = await onSaveNotes(draft)
    setNotesSaving(false)
    if (!result.success) {
      setNotesMessage({ text: result.error, ok: false })
      return
    }
    setEditingNotes(false)
    setNotesMessage({ text: 'Notes saved.', ok: true })
  }

  // Delete: asks to confirm in place before anything is removed.
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const deleteApplication = async () => {
    setDeleting(true)
    setDeleteError('')
    const result = await onDelete()
    // On success the route leaves this page; only a failure needs handling here.
    if (!result.success) {
      setDeleting(false)
      setDeleteError(result.error)
    }
  }

  const stageIndex = STATUS_STAGES.indexOf(status)
  const closed = stageIndex < 0
  const upcoming = nextStage(status)
  const advice = nextStepFor(application, now)
  const upNext = keyDates.items ? nextItem(keyDates.items, now) : null
  const upNextBadge = upNext ? countdown(upNext, now) : null

  return (
    <section className="dt">
      <button type="button" className="details-back" onClick={onBack}>
        <span aria-hidden="true">←</span> All applications
      </button>

      <header className="dt-header">
        <span className="dt-monogram" aria-hidden="true">
          {company.trim().charAt(0).toUpperCase() || '?'}
        </span>
        <div className="dt-heading">
          {/* The "Up next" pill sits beside the name so it doesn't add height to the header. */}
          <div className="dt-title-row">
            <h1 className="dt-title">{company}</h1>
            {upNext && (
              <a className={`dt-upnext is-${upNextBadge.tone}`} href="#key-dates">
                <Icon name="calendar_month" size={16} />
                <span>
                  Up next: <strong>{upNext.displayTitle}</strong>
                </span>
                <span className="dt-upnext-when">{upNextBadge.text}</span>
              </a>
            )}
          </div>
          <p className="dt-position">{position}</p>
        </div>
        {!editing && (
          <button type="button" className="dt-button" onClick={startEditingDetails}>
            <Icon name="edit" size={16} />
            Edit details
          </button>
        )}
      </header>

      {editing && (
        <form className="dt-panel details-editor" onSubmit={saveDetails}>
          <h2 className="dt-panel-title">Edit details</h2>
          <div className="field-grid">
            <div className="field">
              <label htmlFor="edit-company">Company</label>
              <input
                id="edit-company"
                type="text"
                value={form.company}
                onChange={(event) => setField('company')(event.target.value)}
                autoComplete="organization"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="edit-position">Position</label>
              <input
                id="edit-position"
                type="text"
                value={form.position}
                onChange={(event) => setField('position')(event.target.value)}
                required
              />
            </div>
            <ResumeVersionField
              id="edit-resume"
              versions={resumeVersions}
              loading={resumeVersionsLoading}
              value={form.resumeVersion}
              onChange={setField('resumeVersion')}
            />
            <div className="field field-wide">
              <label htmlFor="edit-job-link">
                Job posting link <span className="field-optional">Optional</span>
              </label>
              <div className="input-icon">
                <Icon name="link" size={18} />
                <input
                  id="edit-job-link"
                  type="text"
                  inputMode="url"
                  spellCheck={false}
                  value={form.jobLink}
                  onChange={(event) => setField('jobLink')(event.target.value)}
                  placeholder="careers.google.com/jobs/123"
                />
              </div>
            </div>
          </div>
          <Message message={detailsMessage} className="details-message" />
          <div className="details-editor-actions">
            <button type="button" className="details-cancel" onClick={() => setEditing(false)} disabled={detailsSaving}>
              Cancel
            </button>
            <button type="submit" className="details-save" disabled={detailsSaving}>
              {detailsSaving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      )}
      {!editing && <Message message={detailsMessage} className="details-message dt-saved" />}

      <div className="dt-columns">
        <div className="dt-main">
          {/* Progress: the current stage, a one-click move forward, and the full path. */}
          <section className={`dt-panel dt-progress tone-${statusSlug(status)}`} aria-labelledby="progress-stage">
            <div className="dt-progress-head">
              <div>
                <p className="dt-progress-step">
                  {closed ? 'Closed' : `Step ${stageIndex + 1} of ${STATUS_STAGES.length}`}
                </p>
                <p id="progress-stage" className="dt-progress-stage">
                  {status}
                </p>
              </div>
              {upcoming && (
                <button type="button" className="dt-advance" onClick={() => changeStatus(upcoming)} disabled={statusSaving}>
                  {statusSaving ? 'Saving…' : `Move to ${upcoming}`}
                </button>
              )}
              {closed && (
                <button
                  type="button"
                  className="dt-button"
                  onClick={() => changeStatus(ApplicationStatus.APPLIED)}
                  disabled={statusSaving}
                >
                  Reopen at Applied
                </button>
              )}
            </div>

            <fieldset className="dt-segments" disabled={statusSaving}>
              <legend className="visually-hidden">Stage</legend>
              {STATUS_STAGES.map((stage, index) => {
                const reached = !closed && index <= stageIndex
                return (
                  <label
                    key={stage}
                    className={`dt-segment${reached ? ' is-reached' : ''}${stage === status ? ' is-current' : ''}`}
                  >
                    <input
                      type="radio"
                      name="details-stage"
                      value={stage}
                      checked={stage === status}
                      onChange={() => changeStatus(stage)}
                    />
                    <span className="dt-segment-bar" aria-hidden="true" />
                    <span className="dt-segment-name">{stage}</span>
                  </label>
                )
              })}
            </fieldset>

            <div className="dt-progress-foot">
              <span>Click any stage to set it.</span>
              {!closed && <span>Didn't work out?</span>}
              {[ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN]
                .filter((option) => option !== status)
                .map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`dt-close dt-close-${statusSlug(option)}`}
                    onClick={() => changeStatus(option)}
                    disabled={statusSaving}
                  >
                    Mark as {option.toLowerCase()}
                  </button>
                ))}
              <Message message={statusMessage} className="details-message" />
            </div>

            {datePrompt && (
              <div className="dt-date-prompt" role="status">
                <Icon name="calendar_month" size={18} />
                <span className="dt-date-prompt-text">{datePrompt.question}</span>
                <button type="button" className="dt-date-prompt-add" onClick={answerDatePrompt}>
                  Add the date
                </button>
                <button
                  type="button"
                  className="kd-icon-button dt-date-prompt-dismiss"
                  onClick={() => setDatePrompt(null)}
                  title="Not now"
                >
                  <Icon name="close" size={16} />
                  <span className="visually-hidden">Not now</span>
                </button>
              </div>
            )}
          </section>

          <section className="dt-next" aria-labelledby="next-step-title">
            <p className="dt-next-label">Your next step</p>
            <h2 id="next-step-title" className="dt-next-title">
              {advice.title}
            </h2>
            <ul className="dt-next-list">
              {advice.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>

          <KeyDatesPanel
            items={keyDates.items}
            error={keyDates.error}
            now={now}
            addRequest={addDateRequest}
            onAdd={keyDates.onAdd}
            onUpdate={keyDates.onUpdate}
            onSetDone={keyDates.onSetDone}
            onDelete={keyDates.onDelete}
          />

          <section className="dt-panel notes-card" aria-labelledby="notes-title">
            <header className="notes-card-header">
              <h2 id="notes-title" className="dt-panel-title">
                Notes
              </h2>
              {!editingNotes && notes && (
                <button type="button" className="dt-button dt-button-small" onClick={startEditingNotes}>
                  <Icon name="edit" size={16} />
                  Edit
                </button>
              )}
            </header>

            {editingNotes ? (
              <form className="notes-form" onSubmit={saveNotes}>
                <label htmlFor="application-notes" className="visually-hidden">
                  Notes
                </label>
                <textarea
                  id="application-notes"
                  value={draft}
                  maxLength={MAX_NOTES_LENGTH}
                  rows={5}
                  placeholder="Interview dates, recruiter contacts, follow-ups, things to prep…"
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') cancelEditingNotes()
                    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) saveNotes(event)
                  }}
                  autoFocus
                />
                <div className="notes-form-footer">
                  <span className="notes-hint">
                    {draft.length} of {MAX_NOTES_LENGTH} characters. <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd> saves.
                  </span>
                  <button type="button" className="notes-cancel" onClick={cancelEditingNotes} disabled={notesSaving}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="notes-save"
                    disabled={notesSaving || draft.trim() === (notes ?? '')}
                  >
                    {notesSaving ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </form>
            ) : notes ? (
              <p className="notes-body">{notes}</p>
            ) : (
              <button type="button" className="notes-empty" onClick={startEditingNotes}>
                <span className="notes-empty-plus" aria-hidden="true">+</span>
                <span>
                  <span className="notes-empty-title">Add a note</span>
                  <span className="notes-empty-sub">Recruiter names, interview times, what to prepare.</span>
                </span>
              </button>
            )}

            <Message message={notesMessage} className="notes-message" />
          </section>
        </div>

        <aside className="dt-side">
          <section className="dt-panel" aria-label="Details">
            <dl className="dt-facts">
              <div>
                <dt>Applied</dt>
                {createdAt ? (
                  <>
                    <dd className="dt-fact num">{formatShortDate(createdAt)}</dd>
                    <dd className="dt-fact-sub">{daysAgo(createdAt)}</dd>
                  </>
                ) : (
                  <dd className="dt-fact is-empty">Not recorded</dd>
                )}
              </div>
              <div>
                <dt>Resume version</dt>
                <dd className={`dt-fact${resumeVersion ? '' : ' is-empty'}`}>{resumeVersion || 'Not recorded'}</dd>
              </div>
            </dl>
          </section>

          <LinksPanel
            jobLink={jobLink}
            links={links.items}
            error={links.error}
            onAdd={links.onAdd}
            onUpdate={links.onUpdate}
            onDelete={links.onDelete}
            onEditJobLink={editJobLink}
          />

          <section className="dt-danger" aria-label="Delete application">
            {confirmingDelete ? (
              <div
                className="details-delete-confirm"
                role="alertdialog"
                aria-labelledby="delete-title"
                aria-describedby="delete-text"
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && !deleting) setConfirmingDelete(false)
                }}
              >
                <div>
                  <p id="delete-title" className="details-delete-title">
                    Delete {company}?
                  </p>
                  <p id="delete-text" className="details-delete-text">
                    Its status, details, and notes are removed for good. This can't be undone.
                  </p>
                </div>
                <div className="details-delete-actions">
                  <button
                    type="button"
                    className="details-cancel"
                    onClick={() => setConfirmingDelete(false)}
                    disabled={deleting}
                    autoFocus
                  >
                    Keep it
                  </button>
                  <button type="button" className="details-delete-confirm-button" onClick={deleteApplication} disabled={deleting}>
                    {deleting ? 'Deleting…' : 'Delete'}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="details-delete"
                onClick={() => {
                  setDeleteError('')
                  setConfirmingDelete(true)
                }}
              >
                <Icon name="delete" size={18} />
                Delete application
              </button>
            )}
            {deleteError && (
              <p className="details-message" role="alert">
                {deleteError}
              </p>
            )}
          </section>
        </aside>
      </div>
    </section>
  )
}

export default ApplicationDetails

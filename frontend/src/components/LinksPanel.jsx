import { useEffect, useState } from 'react'
import { hostOf, toSafeUrl } from '../lib/url.js'
import Icon from './Icon.jsx'
import LinkForm from './LinkForm.jsx'
import './LinksPanel.css'

// Copies a link and shows a check for a moment.
function CopyButton({ url, name }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return undefined
    const timer = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // Clipboard blocked (e.g. insecure context): the link itself is still clickable.
    }
  }

  return (
    <button type="button" className="kd-icon-button" onClick={copy} title={copied ? 'Copied' : 'Copy link'}>
      {copied ? <Icon name="check" size={18} /> : <Icon name="content_copy" size={18} />}
      <span className="visually-hidden" aria-live="polite">
        {copied ? `Copied ${name}` : `Copy ${name}`}
      </span>
    </button>
  )
}

function LinkRow({ label, url, onEdit, editLabel }) {
  const safe = toSafeUrl(url)
  return (
    <li className="ln-item">
      <span className="ln-mark" aria-hidden="true">
        {label.charAt(0).toUpperCase()}
      </span>
      <div className="ln-body">
        <a className="ln-label" href={safe} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
        <span className="ln-host">{hostOf(url)}</span>
      </div>
      <div className="ln-actions">
        <CopyButton url={safe} name={label} />
        <button type="button" className="kd-icon-button" onClick={onEdit} title={editLabel}>
          <Icon name="edit" size={16} />
          <span className="visually-hidden">
            {editLabel}: {label}
          </span>
        </button>
      </div>
    </li>
  )
}

// UI layer: the "Links" card in the details sidebar. The job posting (stored on the
// application, edited through Edit details) comes first, then the saved links.
// links is null while loading. onAdd(input) / onUpdate(id, input) / onDelete(id) resolve to
// { success, error }. onEditJobLink opens the details editor.
function LinksPanel({ jobLink, links, error, onAdd, onUpdate, onDelete, onEditJobLink }) {
  // null, { mode: 'add' }, or { mode: 'edit', link }
  const [editor, setEditor] = useState(null)

  const submit = async (input) => {
    const result = editor.mode === 'add' ? await onAdd(input) : await onUpdate(editor.link.id, input)
    if (result.success) setEditor(null)
    return result
  }

  const remove = async () => {
    const result = await onDelete(editor.link.id)
    if (result.success) setEditor(null)
    return result
  }

  const nothingSaved = !jobLink && links?.length === 0

  return (
    <section className="dt-panel ln" aria-labelledby="links-title">
      <header className="ln-header">
        <h2 id="links-title" className="dt-panel-title">
          Links
        </h2>
        {links && !error && editor?.mode !== 'add' && (
          <button type="button" className="dt-button dt-button-small" onClick={() => setEditor({ mode: 'add' })}>
            <Icon name="add" size={18} />
            Add
          </button>
        )}
      </header>

      <ul className="ln-list">
        {jobLink && (
          <LinkRow label="Job posting" url={jobLink} onEdit={onEditJobLink} editLabel="Edit in details" />
        )}
        {(links ?? []).map((link) =>
          editor?.mode === 'edit' && editor.link.id === link.id ? (
            <li key={link.id} className="ln-item-editing">
              <LinkForm
                idPrefix={`ln-${link.id}`}
                initial={{ url: link.url, label: link.label ?? '' }}
                onSubmit={submit}
                onCancel={() => setEditor(null)}
                onDelete={remove}
              />
            </li>
          ) : (
            <LinkRow
              key={link.id}
              label={link.displayLabel}
              url={link.url}
              onEdit={() => setEditor({ mode: 'edit', link })}
              editLabel="Edit link"
            />
          ),
        )}
      </ul>

      {links === null && <p className="kd-state">Loading links…</p>}
      {error && (
        <p className="details-message" role="alert">
          Couldn't load links. {error}
        </p>
      )}

      {editor?.mode === 'add' && (
        <LinkForm
          idPrefix="ln-new"
          initial={{ url: '', label: '' }}
          onSubmit={submit}
          onCancel={() => setEditor(null)}
        />
      )}

      {nothingSaved && !error && editor?.mode !== 'add' && (
        <p className="kd-state ln-empty">
          Save the candidate portal, assessment links, and anything else you'll need to find again.
        </p>
      )}
    </section>
  )
}

export default LinksPanel

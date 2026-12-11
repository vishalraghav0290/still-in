import React, { useState } from 'react'
import { Check, Clock3, X } from 'lucide-react'
import { saveReply } from './api.js'

const options = [
  { choice: 'in', label: 'I’m in', Icon: Check },
  { choice: 'if', label: 'I’m in if…', Icon: Clock3 },
  { choice: 'out', label: 'I’m out', Icon: X }
]

export default function ReplyForm({ access, guest, guests, onSave, refresh }) {
  const [draft, setDraft] = useState(null)
  const { choice, dependsOn = '' } = draft || guest.reply || {}
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const others = guests.filter(other => other.id !== guest.id)

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const reply = choice === 'if' ? { choice, dependsOn } : { choice }
      const { plan } = await saveReply(access, guest.id, reply)
      onSave(plan)
      setDraft(null)
      setSaved(true)
    } catch (error) {
      setError(error.message)
      if (error.status === 409) refresh()
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card reply" onSubmit={submit} onChange={() => { setSaved(false); setError('') }}>
      <h2>{guest.name}, are you still in?</h2>
      <p>Use your private link to change your reply anytime.</p>
      <fieldset disabled={saving} aria-label="Your reply">
        {options.map(({ choice: value, label, Icon }) => (
          <label key={value} className={'choice ' + value}>
            <input type="radio" name="choice" value={value} checked={choice === value}
              onChange={() => setDraft({ choice: value, dependsOn })} disabled={value === 'if' && !others.length} />
            <Icon size={19} /> {label}
          </label>
        ))}
      </fieldset>
      {!others.length && <p>Conditional replies need another guest on the list.</p>}
      {choice === 'if' && (
        <label className="condition">
          I’m in if
          <select required disabled={saving} value={dependsOn} onChange={event => setDraft({ choice, dependsOn: event.target.value })}>
            <option value="">Choose a guest</option>
            {others.map(other => <option key={other.id} value={other.id}>{other.name}</option>)}
          </select>
          is in.
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="reply-actions">
        <button className="button primary" disabled={saving || !choice}>
          {saving ? 'Saving…' : 'Save reply'}
        </button>
        {saved && <span role="status"><Check size={18} /> Reply saved</span>}
      </div>
    </form>
  )
}

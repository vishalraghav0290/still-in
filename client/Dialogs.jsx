import React, { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronRight, Plus, RotateCcw, X } from 'lucide-react'

export function Dialog({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('input')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} onCancel={close} aria-labelledby="dialog-title"
      onClick={event => { if (event.target === ref.current) close() }}>
      <div className="dialog-body">
        <div className="section-title">
          <h2 id="dialog-title">{title}</h2>
          <button className="close" onClick={close} aria-label="Close"><X size={21} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function DetailsForm({ newPlan, onSubmit }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await onSubmit(Object.fromEntries(new FormData(event.currentTarget)))
    } catch (error) {
      setError(error.message)
      setBusy(false)
    }
  }

  return (
    <form className="details-form" onSubmit={submit}>
      {newPlan ? (
        <>
          <label>Plan name<input required name="title" maxLength="60" placeholder="Friday dinner" /></label>
          <div className="when">
            <label>Date <small>Optional</small><input type="date" name="date" /></label>
            <label>Time <small>Optional</small><input type="time" name="time" /></label>
          </div>
          <label>Location <small>Optional</small><input name="place" maxLength="80" placeholder="Where are you meeting?" /></label>
        </>
      ) : (
        <>
          <label>Guest name<input required name="name" maxLength="32" placeholder="Enter a name" /></label>
          <p>We’ll make a private reply link for this guest.</p>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>
        <Plus size={18} />{newPlan ? 'Create plan' : 'Add guest'}
      </button>
    </form>
  )
}

export function MyPlans({ plans, close, startDemo }) {
  return (
    <div className="my-plans">
      <p>Host links saved in this browser. Keep them private.</p>
      {plans.map(({ title, hash }) => (
        <a href={hash} key={hash} onClick={close}>{title}<ChevronRight size={19} /></a>
      ))}
      <button onClick={startDemo}><RotateCcw size={17} /> Start a fresh dinner demo</button>
    </div>
  )
}

export function ManualCopy({ link }) {
  return (
    <div className="manual-copy">
      <p>Copy this link manually. Anyone with it can change this guest’s reply.</p>
      <input readOnly aria-label="Private reply link" value={link} onFocus={event => event.target.select()} />
      <a href={link} target="_blank" rel="noreferrer">Open reply <ArrowUpRight size={17} /></a>
    </div>
  )
}

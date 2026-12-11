import React, { useState } from 'react'
import {
  ArrowUpRight, CalendarDays, Check, Clock3, CornerDownRight, Link2, MapPin,
  Plus, RotateCcw, X
} from 'lucide-react'
import Avatar from './Avatar.jsx'
import { replyLink } from './api.js'

const statuses = {
  confirmed: { label: 'Confirmed', Icon: Check },
  waiting: { label: 'Waiting', Icon: Clock3 },
  declined: { label: 'Declined', Icon: X }
}

function dayLabel(date) {
  return new Date(date + 'T12:00').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric'
  })
}

function timeLabel(time) {
  return new Date('2000-01-01T' + time).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit'
  })
}

export function Banner({ plan, host, startDemo }) {
  return (
    <section className="banner">
      <div className="eyebrow">
        {host && plan.demo ? (
          <>
            <span>Demo plan</span>
            <button onClick={startDemo}><RotateCcw size={14} /> Restart demo</button>
          </>
        ) : <span>{host ? 'Your plan' : 'You’re invited'}</span>}
      </div>
      <h1>{plan.title}</h1>
      <div className="details">
        {plan.date && <span><CalendarDays /> {dayLabel(plan.date)}</span>}
        {plan.time && <span><Clock3 /> {timeLabel(plan.time)}</span>}
        {plan.place && <span><MapPin /> {plan.place}</span>}
      </div>
    </section>
  )
}

function Status({ status }) {
  const { label, Icon } = statuses[status]
  return <span className={'status ' + status}><Icon strokeWidth={2.6} /> {label}</span>
}

export function Headcount({ plan }) {
  const total = plan.guests.length
  const labels = Object.keys(statuses)
  const gap = labels.some(key => plan.counts[key] === total) ? 0 : 0.85
  let offset = 0
  return (
    <section className="card headcount" aria-live="polite" aria-atomic="true">
      <div className="section-title">
        <h2>Headcount</h2>
        <span className="live">Live</span>
      </div>
      <div className="stats">
        <div className="chart">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            {!total && <circle cx="60" cy="60" r="49" stroke="#eeeae1" />}
            {labels.map(key => {
              const count = plan.counts[key]
              if (!count) return null
              const percent = count / total * 100
              const start = offset
              offset += percent
              return <circle key={key} className={key} cx="60" cy="60" r="49" pathLength="100"
                strokeDasharray={`${percent - gap} 100`} strokeDashoffset={-start - gap / 2} />
            })}
          </svg>
          <strong>{total}</strong>
          <span>{total === 1 ? 'Guest' : 'Guests'}</span>
        </div>
        <dl>
          {labels.map(key => (
            <div key={key} className={key}>
              <dt>{statuses[key].label}</dt>
              <dd>{plan.counts[key]}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function GuestLinks({ access, guest, onError, onManualCopy }) {
  const [copied, setCopied] = useState(false)

  async function share(open) {
    const tab = open && window.open('about:blank', '_blank')
    if (tab) tab.opener = null
    let link
    try {
      link = await replyLink(access, guest.id)
    } catch (error) {
      if (tab) tab.close()
      onError(error.message)
      return
    }
    if (tab) return tab.location.replace(link)
    if (open) return onManualCopy(link)
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      onManualCopy(link)
    }
  }

  return (
    <div className="links">
      <button className="copy" aria-label={'Copy link for ' + guest.name} onClick={() => share(false)}>
        {copied ? <Check /> : <Link2 />} <span>{copied ? 'Copied!' : 'Copy link'}</span>
      </button>
      <button className="open" title={'Open ' + guest.name + '’s reply in a new tab'}
        aria-label={'Open reply for ' + guest.name} onClick={() => share(true)}>
        <ArrowUpRight />
      </button>
    </div>
  )
}

export function GuestList({ plan, access, onAdd, onError, onManualCopy }) {
  return (
    <section className="card guest-list">
      <div className="section-title">
        <h2>Guest list</h2>
        {access && <button className="button small" onClick={onAdd}><Plus size={17} /> Add guest</button>}
      </div>
      {!plan.guests.length && (
        <div className="empty">
          <h3>Who’s coming?</h3>
          <p>Add your first guest to get a private reply link.</p>
        </div>
      )}
      <ul>
        {plan.guests.map((guest, index) => (
          <li key={guest.id}>
            <Avatar index={index} name={guest.name} demo={plan.demo} />
            <div className="identity">
              <strong>{guest.name}</strong>
              {guest.reason && (
                <span>{guest.reply && <CornerDownRight size={14} />} {guest.reason}</span>
              )}
            </div>
            <Status status={guest.status} />
            {access && <GuestLinks access={access} guest={guest} onError={onError} onManualCopy={onManualCopy} />}
          </li>
        ))}
      </ul>
    </section>
  )
}

import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUpRight, ChevronDown, CircleHelp, LockKeyhole, Plus } from 'lucide-react'
import { createDemo, createPlan, addGuest } from './api.js'
import { openPlan, savedPlans, usePlan } from './usePlan.js'
import { Banner, GuestList, Headcount } from './Plan.jsx'
import { Dialog, DetailsForm, ManualCopy, MyPlans } from './Dialogs.jsx'
import ReplyForm from './ReplyForm.jsx'
import mark from './mark.svg'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/dm-sans'
import './style.css'

function Header({ host, showGuest, setDialog }) {
  return (
    <header className="topbar">
      <div className="wrap">
        <div className="brand"><img src={mark} alt="" />Still In?</div>
        {host && (
          <nav>
            <button className="plans-button" onClick={() => setDialog('My plans')}>
              My plans <ChevronDown size={16} />
            </button>
            <button className="button primary" onClick={() => setDialog('New plan')}>
              <Plus size={19} /> New plan
            </button>
          </nav>
        )}
        {showGuest && <span className="private"><LockKeyhole size={16} /> Private reply</span>}
      </div>
    </header>
  )
}

function App({ hash }) {
  const { plan, guestId, access, host, error, setError, refresh, onSave } = usePlan(hash)
  const [dialog, setDialog] = useState('')
  const [link, setLink] = useState('')
  const close = () => setDialog('')

  async function startDemo() {
    try {
      openPlan(await createDemo(true))
    } catch (error) {
      close()
      setError(error.message)
    }
  }

  async function submitGuest({ name }) {
    try {
      const result = await addGuest(access, name)
      onSave(result.plan)
      close()
    } catch (error) {
      if (error.status === 409) refresh()
      throw error
    }
  }

  return (
    <>
      <Header host={host} showGuest={!host && hash} setDialog={setDialog} />
      <main className="wrap">
        {error && (
          <div className="error" role="alert">
            {error} <button onClick={refresh}>Try again</button>
            {!plan && <button onClick={startDemo}>Open a new demo</button>}
          </div>
        )}
        {!plan && !error && <p role="status">Opening your plan…</p>}
        {plan && (
          <>
            <Banner plan={plan} host={host} startDemo={startDemo} />
            <div className="layout">
              <div className="content">
                {!host && (
                  <ReplyForm guest={plan.guests.find(g => g.id === guestId)} guests={plan.guests}
                    access={access} onSave={onSave} refresh={refresh} />
                )}
                <GuestList plan={plan} access={host ? access : null} onAdd={() => setDialog('Add guest')}
                  onError={setError} onManualCopy={url => { setLink(url); setDialog('Private reply link') }} />
              </div>
              <Headcount plan={plan} />
            </div>
            {host && (
              <footer>
                <span><LockKeyhole size={15} /> Each guest has a private reply link.</span>
                <button onClick={() => setDialog('How it works')}><CircleHelp size={16} /> How it works</button>
              </footer>
            )}
          </>
        )}
      </main>

      {dialog && (
        <Dialog title={dialog} close={close}>
          {dialog === 'New plan' && <DetailsForm newPlan onSubmit={async details => openPlan(await createPlan(details))} />}
          {dialog === 'Add guest' && <DetailsForm onSubmit={submitGuest} />}
          {dialog === 'My plans' && <MyPlans plans={savedPlans()} close={close} startDemo={startDemo} />}
          {dialog === 'Private reply link' && <ManualCopy link={link} />}
          {dialog === 'How it works' && (
            <div className="help">
              <p><b>Share one link per guest.</b> Add names, then copy each private link and send it to its guest. Keep your own address private.</p>
              <p><b>Follow the replies.</b> A conditional yes counts when the other guest is confirmed. A missing reply or a broken chain stays waiting.</p>
              <p><b>Try the dinner demo.</b> Restart with all four confirmed. Use <ArrowUpRight size={16} /> to open Alex’s reply, save “I’m out” and return here. Then change Maya’s reply to “I’m in”.</p>
              <button className="button primary" onClick={startDemo}>Start dinner demo</button>
            </div>
          )}
        </Dialog>
      )}
    </>
  )
}

const root = createRoot(document.getElementById('root'))
function render() {
  root.render(<App key={location.hash} hash={location.hash} />)
  window.scrollTo(0, 0)
}
window.addEventListener('hashchange', render)
render()

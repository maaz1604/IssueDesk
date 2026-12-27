import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Ticket, Tickets, UserRoundCheck, ChevronDown, LogOut } from 'lucide-react'
import '@fontsource-variable/inter'
import { api } from './api'
import Login from './Login'
import Signup from './Signup'
import TicketList from './TicketList'
import { Avatar } from './shared'
import './style.css'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mine, setMine] = useState(false)
  const [error, setError] = useState('')

  function signedIn(account) {
    if (window.location.pathname === '/signup') {
      window.history.replaceState(null, '', '/')
    }
    setUser(account)
  }

  useEffect(() => {
    api('/me').then(signedIn).catch(() => setUser(null)).finally(() => setLoading(false))
  }, [])

  async function logout() {
    try {
      await api('/logout', 'POST')
      setUser(null)
      setMine(false)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  if (loading) return <p className="notice">Loading IssueDesk…</p>
  if (!user && window.location.pathname === '/signup') return <Signup onLogin={signedIn} />
  if (!user) return <Login onLogin={signedIn} />

  return <>
    <header>
      <div className="wrap topbar">
        <div className="brand"><Ticket /> IssueDesk</div>
        <nav>
          <button className={!mine ? 'active' : ''} onClick={() => setMine(false)}>
            <Tickets /> Tickets
          </button>
          {user.role === 'agent' && <button className={mine ? 'active' : ''} onClick={() => setMine(true)}>
            <UserRoundCheck /> Assigned to me
          </button>}
        </nav>
        <details className="profile" onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false
        }}>
          <summary>
            <Avatar name={user.name} />
            <span>{user.name}<small>{user.role === 'agent' ? 'Support agent' : 'Employee'}</small></span>
            <ChevronDown />
          </summary>
          <button onClick={logout}><LogOut /> Sign out</button>
        </details>
      </div>
    </header>
    {error && <p className="error">{error}</p>}
    <TicketList key={mine} user={user} mine={mine} />
  </>
}

createRoot(document.getElementById('root')).render(<App />)

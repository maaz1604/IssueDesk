import React, { useEffect, useState } from 'react'
import {
  Plus, Search, ChevronLeft, ChevronRight, RefreshCw, Inbox, Tickets,
  CircleDashed, CircleCheck, Clock3, UserRound
} from 'lucide-react'
import { api } from './api'
import { Avatar, Priority, Status, priorities, statuses, dateTime } from './shared'
import NewTicket from './NewTicket'
import TicketDetails from './TicketDetails'

const pageSize = 8
const categories = ['All tickets', ...statuses]
const icons = [Tickets, CircleDashed, Clock3, CircleCheck]

export default function TicketList({ user, mine }) {
  const [tickets, setTickets] = useState([])
  const [agents, setAgents] = useState([])
  const [status, setStatus] = useState('All tickets')
  const [priority, setPriority] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setTickets(await api('/tickets'))
      setAgents(await api('/agents'))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  function resetFilters() {
    setStatus('All tickets')
    setSearch('')
    setPriority('')
    setPage(1)
  }

  async function created(id) {
    setCreating(false)
    resetFilters()
    await load()
    setSelected(id)
  }

  const current = tickets.find(ticket => ticket.id === selected)
  const queue = mine ? tickets.filter(t => t.assigneeId === user.id) : tickets
  const filtered = queue.filter(ticket => {
    const text = '#' + ticket.id + ' ' + ticket.title + ' ' + ticket.requester + ' ' + ticket.assignee
    return (status === 'All tickets' || ticket.status === status)
      && (!priority || ticket.priority === priority)
      && text.toLowerCase().includes(search.trim().toLowerCase())
  })
  const lastPage = Math.max(1, Math.ceil(filtered.length / pageSize))
  const activePage = Math.min(page, lastPage)
  const start = (activePage - 1) * pageSize

  return <main className="wrap workspace">
    <div className="heading">
      <h1>{mine ? 'Assigned to me' : 'Support tickets'}</h1>
      {!mine && <button className="primary" onClick={() => setCreating(true)}><Plus /> New ticket</button>}
    </div>
    <div className="stats">
      {categories.map((label, index) => {
        const Icon = icons[index]
        const count = index === 0 ? queue.length : queue.filter(t => t.status === label).length
        return <button key={label} className={'stat stat' + index} aria-pressed={status === label}
          onClick={() => { setStatus(label); setPage(1) }}>
          <span><Icon /></span>
          <div>{label}<strong>{loading ? '…' : count}</strong></div>
        </button>
      })}
    </div>
    <section className="panel">
      <div className="toolbar">
        <span className="field"><Search />
          <input type="search" aria-label="Search tickets" placeholder="Search tickets..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </span>
        <select aria-label="Filter by priority" value={priority} onChange={e => { setPriority(e.target.value); setPage(1) }}>
          <option value="">All priorities</option>
          {priorities.map(p => <option key={p}>{p}</option>)}
        </select>
        <button className="icon" title="Refresh tickets" onClick={load} disabled={loading}><RefreshCw /></button>
      </div>
      {error && <div className="error" role="alert">{error}</div>}
      <table>
        <thead><tr>
          <th>Ticket ID</th><th>Subject</th><th>Priority</th><th>Status</th>
          <th>Assigned to</th><th>Created</th><th></th>
        </tr></thead>
        <tbody>
          {filtered.slice(start, start + pageSize).map(t =>
            <tr key={t.id} onClick={() => setSelected(t.id)}>
              <td className="number">#{t.id}</td>
              <td><button className="subject">{t.title}</button><small>{t.requester}</small></td>
              <td><Priority value={t.priority} /></td>
              <td><Status value={t.status} /></td>
              <td>{t.assignee
                ? <span className="person"><Avatar name={t.assignee} />{t.assignee}</span>
                : <span className="person unassigned"><UserRound />Unassigned</span>}
              </td>
              <td><time>{dateTime(t.createdAt)}</time></td>
              <td><ChevronRight /></td>
            </tr>
          )}
        </tbody>
      </table>
      {!filtered.length && !error && <div className="notice">
        <Inbox /> {loading ? 'Loading tickets…' : 'No tickets found'}
        {(priority || search || status !== 'All tickets') && <button onClick={resetFilters}>Clear filters</button>}
      </div>}
      <footer>
        <span>{filtered.length ? start+1 : 0}–{Math.min(start + pageSize, filtered.length)} of {filtered.length} tickets</span>
        <div>
          <button className="icon" aria-label="Previous page" disabled={activePage === 1} onClick={() => setPage(activePage - 1)}><ChevronLeft /></button>
          <span>{activePage} / {lastPage}</span>
          <button className="icon" aria-label="Next page" disabled={activePage === lastPage} onClick={() => setPage(activePage + 1)}><ChevronRight /></button>
        </div>
      </footer>
    </section>
    {creating && <NewTicket close={() => setCreating(false)} created={created} />}
    {current && <TicketDetails ticket={current} agents={agents} user={user} reload={load} close={() => setSelected(null)} />}
  </main>
}

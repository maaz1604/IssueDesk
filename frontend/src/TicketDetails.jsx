import React, { useEffect, useState } from 'react'
import { Paperclip, Download, Send, Clock3 } from 'lucide-react'
import { api } from './api'
import { Modal, Avatar, Status, Priority, dateTime, statuses, priorities } from './shared'

function resolutionTime(ticket) {
  const seconds = Math.floor((new Date(ticket.resolvedAt) - new Date(ticket.createdAt)) / 1000)
  if (seconds < 60) return seconds + 's'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return minutes + 'm'
  return Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm'
}

function EditTicket({ ticket, agents, reload }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(event) {
    event.preventDefault()
    const form = new FormData(event.target)
    setBusy(true)
    try {
      await api('/tickets/' + ticket.id, 'PATCH', {
        priority: form.get('priority'),
        status: form.get('status'),
        assigneeId: Number(form.get('agent')) || null
      })
      await reload()
      setMessage('Changes saved')
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  return <form className="edit" onSubmit={save} onChange={() => setMessage('')}>
    <label>Assigned to<select name="agent" defaultValue={ticket.assigneeId || ''}>
      <option value="">Unassigned</option>
      {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
    </select></label>
    <label>Priority<select name="priority" defaultValue={ticket.priority}>
      {priorities.map(p => <option key={p}>{p}</option>)}
    </select></label>
    <label>Status<select name="status" defaultValue={ticket.status}>
      {statuses.map(s => <option key={s}>{s}</option>)}
    </select></label>
    <div className="actions"><span role="status">{message}</span>
      <button disabled={busy} className="primary">Save changes</button>
    </div>
  </form>
}

export default function TicketDetails({ ticket, user, agents, reload, close }) {
  const [files, setFiles] = useState([])
  const [comments, setComments] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const path = '/tickets/' + ticket.id

  useEffect(() => {
    api(path + '/files').then(setFiles).catch(err => setError(err.message))
    api(path + '/comments').then(setComments).catch(err => setError(err.message))
  }, [path])

  async function upload(event) {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''
    const form = new FormData()
    form.append('file', file)
    setError('')
    setBusy(true)
    try {
      await api(path + '/files', 'POST', form)
      setFiles(await api(path + '/files'))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function comment(event) {
    event.preventDefault()
    const form = event.target
    const message = new FormData(form).get('message')
    setError('')
    setBusy(true)
    try {
      await api(path + '/comments', 'POST', { message })
      form.reset()
      setComments(await api(path + '/comments'))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return <Modal title={'Ticket #' + ticket.id} close={close}>
    <h3>{ticket.title}</h3>
    <small>{ticket.requester} · {dateTime(ticket.createdAt)}</small>
    <p className="description">{ticket.description}</p>

    {user.role === 'agent'
      ? <EditTicket ticket={ticket} agents={agents} reload={reload} />
      : <div className="summary"><Status value={ticket.status} /><Priority value={ticket.priority} />
          {ticket.assignee || 'Unassigned'}
        </div>}
    {ticket.resolvedAt && <p className="resolution">
      <Clock3 /> Resolved in {resolutionTime(ticket)} · {dateTime(ticket.resolvedAt)}
    </p>}

    <div className="attachments">
      <label className="upload"><Paperclip /> Attach file
        <input type="file" onChange={upload} disabled={busy} />
      </label>
      <small>Up to 5 MB each</small>
    </div>
    {files.map(file => <a key={file.id} href={`/api${path}/files/${file.id}`} download>
      <Download /> {file.name}
    </a>)}
    {error && <div className="error" role="alert">{error}</div>}

    <h4>Comments ({comments.length})</h4>
    {comments.map((item, index) => <div className="comment" key={index}>
      <Avatar name={item.author} />
      <div><b>{item.author}</b> <time>{dateTime(item.createdAt)}</time>
        <p>{item.message}</p>
      </div>
    </div>)}
    <form onSubmit={comment} className="reply">
      <input name="message" aria-label="Comment" placeholder="Add a comment..." required maxLength="2000" />
      <button className="primary" disabled={busy}><Send /> Post</button>
    </form>
  </Modal>
}

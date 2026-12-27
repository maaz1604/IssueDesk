import React, { useState } from 'react'
import { api } from './api'
import { Modal, priorities } from './shared'

export default function NewTicket({ close, created }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    const form = new FormData(event.target)
    try {
      const result = await api('/tickets', 'POST', Object.fromEntries(form))
      created(result.id)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return <Modal title="New ticket" close={close}>
    <form onSubmit={submit}>
      <label>Subject<input name="title" maxLength="120" placeholder="Briefly describe the issue" required /></label>
      <label>Description<textarea name="description" rows="5" maxLength="3000" placeholder="What happened? Include any error messages." required /></label>
      <label>Priority<select name="priority" defaultValue="Medium">
        {priorities.map(p => <option key={p}>{p}</option>)}
      </select></label>
      <small>You can attach files after creating the ticket.</small>
      {error && <div className="error" role="alert">{error}</div>}
      <div className="actions">
        <button type="button" onClick={close}>Cancel</button>
        <button className="primary" disabled={busy}>Create ticket</button>
      </div>
    </form>
  </Modal>
}

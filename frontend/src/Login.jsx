import React, { useEffect, useState } from 'react'
import { Headset, UserRound, ArrowRight, Mail, LockKeyhole } from 'lucide-react'
import { api } from './api'
import AuthLayout from './AuthLayout'

export default function Login({ onLogin }) {
  const [demo, setDemo] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api('/config')
      .then(data => setDemo(data.demo))
      .catch(err => setError(err.message || 'Cannot reach the server.'))
  }, [])

  async function signIn(email, password) {
    setBusy(true)
    try {
      const user = await api('/login', 'POST', { email, password })
      onLogin(user)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.target)
    signIn(form.get('email'), form.get('password'))
  }

  return <AuthLayout>
    <h2>Welcome back</h2>
    <p>Sign in to your IssueDesk account.</p>
    <form onSubmit={submit}>
      <label>Email address
        <span className="field"><Mail /><input name="email" type="email" autoComplete="email" placeholder="you@company.com" required /></span>
      </label>
      <label>Password
        <span className="field"><LockKeyhole /><input name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required /></span>
      </label>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="primary" disabled={busy}>Sign in <ArrowRight /></button>
    </form>
    <p className="auth-link">New to IssueDesk? <a href="/signup">Sign up</a></p>
    {demo && <>
      <div className="divider">Try a demo account</div>
      <div className="demo">
        <button disabled={busy} onClick={() => signIn('employee@issuedesk.test', 'demo1234')}><UserRound /> Employee</button>
        <button disabled={busy} onClick={() => signIn('agent@issuedesk.test', 'demo1234')}><Headset /> Agent</button>
      </div>
    </>}
  </AuthLayout>
}

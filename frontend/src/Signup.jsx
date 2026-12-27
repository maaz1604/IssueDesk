import React, { useState } from 'react'
import { ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { api } from './api'
import AuthLayout from './AuthLayout'

export default function Signup({ onLogin }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.target)
    const name = form.get('name').trim()
    const email = form.get('email').trim()
    const password = form.get('password')

    if (!name) return setError('Enter your name')
    if (password !== form.get('confirmPassword')) {
      return setError('Passwords do not match')
    }

    setError('')
    setBusy(true)
    try {
      const user = await api('/signup', 'POST', { name, email, password })
      onLogin(user)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return <AuthLayout>
    <h2>Create your account</h2>
    <p>Sign up as an employee to request IT support.</p>
    <form onSubmit={submit}>
      <label>Full name
        <span className="field"><UserRound />
          <input name="name" autoComplete="name" placeholder="Your full name" maxLength="80" required />
        </span>
      </label>
      <label>Email address
        <span className="field"><Mail />
          <input name="email" type="email" autoComplete="email" placeholder="you@company.com" maxLength="254" required />
        </span>
      </label>
      <label>Password
        <span className="field"><LockKeyhole />
          <input name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength="8" required />
        </span>
      </label>
      <label>Confirm password
        <span className="field"><LockKeyhole />
          <input name="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat your password" required />
        </span>
      </label>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="primary" disabled={busy}>
        {busy ? 'Creating account…' : 'Create account'} <ArrowRight />
      </button>
    </form>
    <p className="auth-link">Already have an account? <a href="/">Sign in</a></p>
  </AuthLayout>
}

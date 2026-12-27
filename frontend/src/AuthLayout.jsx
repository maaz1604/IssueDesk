import React from 'react'
import { Ticket } from 'lucide-react'
import artwork from './tickets.svg'

export default function AuthLayout({ children }) {
  return <main className="login">
    <div className="login-card">
      <section className="intro">
        <div className="brand"><Ticket /> IssueDesk</div>
        <img src={artwork} alt="" />
        <h1>IT support,<br />all in one place.</h1>
        <p>Track every request from the first message to the final fix.</p>
      </section>
      <section className="signin">{children}</section>
    </div>
  </main>
}

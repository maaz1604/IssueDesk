import React, { useEffect, useRef } from 'react'
import { X, ChevronsUp, Equal, ChevronsDown } from 'lucide-react'

export const priorities = ['High', 'Medium', 'Low']
export const statuses = ['Open', 'In progress', 'Resolved']

export function Avatar({ name }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()
  return <span className={'avatar color' + (name.charCodeAt(0) % 5)}>{initials}</span>
}

export function Status({ value }) {
  return <span className={'badge status' + statuses.indexOf(value)}>{value}</span>
}

export function Priority({ value }) {
  const Icon = { High: ChevronsUp, Medium: Equal, Low: ChevronsDown }[value]
  return <span className={'priority ' + value}><Icon />{value}</span>
}

export function Modal({ title, close, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  return <dialog ref={dialog} onCancel={close} aria-label={title}>
    <div className="heading">
      <h2>{title}</h2>
      <button className="icon" aria-label="Close" onClick={close}><X /></button>
    </div>
    {children}
  </dialog>
}

export function dateTime(value) {
  return new Date(value).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'
  })
}

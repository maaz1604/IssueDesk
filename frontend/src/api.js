// The browser sends the session cookie with every same-origin request.
export async function api(path, method = 'GET', data) {
  const options = { method }
  if (data instanceof FormData) {
    options.body = data
  } else if (data) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(data)
  }

  const response = await fetch('/api' + path, options)
  if (response.status === 401 && path !== '/login' && path !== '/me') {
    window.location.reload()
  }
  const text = await response.text()
  if (text && !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error(`Unexpected API response (HTTP ${response.status}). Check the backend and /api routing.`)
  }
  const result = text ? JSON.parse(text) : null
  if (!response.ok) throw new Error(result?.error || 'Request failed')
  return result
}

async function csrfToken() {
  const response = await fetch('/api/admin/auth/csrf', {
    credentials: 'same-origin',
  })

  if (!response.ok) {
    throw new Error('Unable to start a secure contact request')
  }

  const result = await response.json()
  return result.token
}

export async function submitContactInquiry(inquiry) {
  const token = await csrfToken()
  const response = await fetch('/api/contact-inquiries', {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-XSRF-TOKEN': token,
    },
    body: JSON.stringify(inquiry),
  })

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message || `Request failed (${response.status})`)
  }

  return result
}

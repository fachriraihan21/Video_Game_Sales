async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : { detail: await response.text() }

  if (!response.ok) {
    throw new Error(payload?.detail || `Permintaan gagal (${response.status})`)
  }
  return payload
}

export function fetchConfig() {
  return apiRequest('/api/config')
}

export function connectNeo4j(credentials) {
  return apiRequest('/api/connect', {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

export function disconnectNeo4j() {
  return apiRequest('/api/disconnect', {
    method: 'POST',
  })
}

export function fetchOverview() {
  return apiRequest('/api/overview')
}

export function runSemanticSearch({ question, topK, nodeSizeBy, useLlm = true }) {
  return apiRequest('/api/semantic-search', {
    method: 'POST',
    body: JSON.stringify({ question, topK, nodeSizeBy, useLlm }),
  })
}

export function searchGames({ term, limit, nodeSizeBy }) {
  return apiRequest('/api/games/search', {
    method: 'POST',
    body: JSON.stringify({ term, limit, nodeSizeBy }),
  })
}

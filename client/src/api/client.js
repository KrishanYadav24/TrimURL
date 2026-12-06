const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export function shortenUrl({ longUrl, customAlias, expiresInHours }) {
  const body = { longUrl };
  if (customAlias && customAlias.trim()) {
    body.customAlias = customAlias.trim();
  }
  if (expiresInHours !== '' && expiresInHours !== null && expiresInHours !== undefined) {
    body.expiresInHours = Number(expiresInHours);
  }
  return request('/api/shorten', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getUrlStats(code) {
  return request(`/api/stats/${encodeURIComponent(code.trim())}`);
}

export function getHealth() {
  return request('/api/health');
}

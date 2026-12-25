export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    headers: { 'X-TaskFlow-Request': '1', ...(body && { 'Content-Type': 'application/json' }) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error('Could not connect. Check your connection and try again.');
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.message || 'Something went wrong. Please try again.'), {
      status: response.status,
    });
  }
  return data;
}

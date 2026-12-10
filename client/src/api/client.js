const STUB_USER_STORAGE_KEY = 'stub_user_id';
const DEFAULT_STUB_USER_ID = '2';

export function getStubUserId() {
  return localStorage.getItem(STUB_USER_STORAGE_KEY) || DEFAULT_STUB_USER_ID;
}

export function setStubUserId(userId) {
  localStorage.setItem(STUB_USER_STORAGE_KEY, String(userId));
}

export async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': getStubUserId(),
    ...(options.headers || {}),
  };

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

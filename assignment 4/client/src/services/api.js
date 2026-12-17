/**
 * Thin fetch wrapper around the Daymark REST API.
 *
 * Every failure becomes an ApiError with a message that is safe to show to
 * the user. A network failure (server stopped, proxy cannot connect) is
 * translated into one clear sentence instead of "Failed to fetch".
 */
export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export const CONNECTION_MESSAGE =
  'Could not reach the server. Make sure the API is running on port 3000, then try again.';

async function request(path, { method = 'GET', body } = {}) {
  const options = {
    method,
    headers: { Accept: 'application/json' },
  };

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, options);
  } catch {
    // fetch only rejects when no HTTP response arrives at all.
    throw new ApiError(CONNECTION_MESSAGE, 0);
  }

  // DELETE answers 204 No Content: there is no JSON body to parse.
  if (response.status === 204) return null;

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (payload && typeof payload.error === 'string') {
      throw new ApiError(payload.error, response.status);
    }
    // During development Vite answers with a bare 500 when the API is down.
    if (response.status >= 500) {
      throw new ApiError(CONNECTION_MESSAGE, response.status);
    }
    throw new ApiError(`The request failed with status ${response.status}.`, response.status);
  }

  return payload;
}

export const fetchTasks = () => request('/tasks');

export const createTask = (title) => request('/tasks', { method: 'POST', body: { title } });

export const updateTask = (id, changes) =>
  request(`/tasks/${id}`, { method: 'PATCH', body: changes });

export const deleteTask = (id) => request(`/tasks/${id}`, { method: 'DELETE' });

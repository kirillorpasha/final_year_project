/**
 * Centralised HTTP helper.
 *
 * - All requests go to /api (proxied to the Node.js backend by Vite).
 * - Automatically attaches the JWT token from localStorage.
 * - Unwraps the standard { success, data } envelope.
 * - Throws an Error (with the backend's message) on failure.
 */

const BASE = "/api";
const TOKEN_KEY = "fin_advisor_token";

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function handleResponse<T>(res: Response): Promise<T> {
  // Try to parse JSON — some 204 responses have no body
  let json: {
    success: boolean;
    data?: T;
    message?: string;
    errors?: unknown;
  } | null = null;
  try {
    json = await res.json();
  } catch {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return undefined as T;
  }

  if (!res.ok || !json?.success) {
    throw new Error(json?.message || `HTTP ${res.status}`);
  }

  return json.data as T;
}

export const http = {
  get<T>(path: string): Promise<T> {
    return fetch(`${BASE}${path}`, { headers: getHeaders() }).then((r) =>
      handleResponse<T>(r),
    );
  },

  post<T>(path: string, body?: unknown): Promise<T> {
    return fetch(`${BASE}${path}`, {
      method: "POST",
      headers: getHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }).then((r) => handleResponse<T>(r));
  },

  del<T>(path: string): Promise<T> {
    return fetch(`${BASE}${path}`, {
      method: "DELETE",
      headers: getHeaders(),
    }).then((r) => handleResponse<T>(r));
  },
};

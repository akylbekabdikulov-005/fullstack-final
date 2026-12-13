import { AdminStats, AuthResponse, FeedbackRequest, User } from '@/types';

// Always same-origin: the Next server proxies /api/v1 to the backend at runtime
// (src/app/api/v1/[...path]/route.ts). Nothing environment-specific is baked into the build.
const API_BASE_URL = '/api/v1';
export const TOKEN_KEY = 'hf_admin_token';

function getAuthHeader(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...getAuthHeader(), ...options.headers },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    const text = await response.text().catch(() => '');
    try {
      const json = JSON.parse(text);
      message = json.message || json.error || message;
    } catch {
      if (text && text.length < 300) message = text;
    }
    throw new ApiError(message, response.status);
  }
  return response.json() as Promise<T>;
}

/** Same-origin link the browser follows; the backend records the click and redirects to the file. */
export const downloadUrl = (buildId: string) => `${API_BASE_URL}/download/${encodeURIComponent(buildId)}`;

export const api = {
  auth: {
    adminLogin: (email: string, password: string) =>
      request<AuthResponse>('/auth/admin', { method: 'POST', body: JSON.stringify({ email, password }) }),
    me: () => request<User>('/auth/me'),
  },
  feedback: {
    submit: (data: FeedbackRequest) =>
      request<{ ok: boolean }>('/feedback', { method: 'POST', body: JSON.stringify(data) }),
  },
  admin: {
    stats: () => request<AdminStats>('/admin/stats'),
  },
};

const TOKEN_KEY = "campushire_bearer_token";

function resolveApiBase() {
  const raw = String(import.meta.env.VITE_API_URL || "").trim();
  if (!raw) return "";

  // Guard against stray copied suffixes (e.g. "https://... copy url") or invalid values
  const firstToken = raw.split(/\s+/)[0].replace(/\/+$/, "");
  if (!/^https?:\/\/[^/\s]+/i.test(firstToken)) {
    return "";
  }
  return firstToken;
}

export const API_BASE = resolveApiBase();

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

/**
 * Shared HTTP client that includes HTTP-only cookies and Bearer token fallback
 * for cross-origin Vercel -> Render deployments.
 */
export async function apiRequest(path, { method = "GET", body, headers = {} } = {}) {
  const requestHeaders = { ...headers };
  const token = getStoredToken();
  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const options = {
    method,
    credentials: "include",
    headers: requestHeaders,
  };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${API_BASE}${normalizedPath}`, options);
  const data = await response.json().catch(() => ({}));

  if (path === "/api/auth/logout" && response.ok) {
    setStoredToken("");
  } else if (data?.token && response.ok) {
    setStoredToken(data.token);
  } else if (response.status === 401 && path === "/api/auth/me") {
    setStoredToken("");
  }

  if (!response.ok) {
    const error = new Error(data.message || "Request failed. Please try again.");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

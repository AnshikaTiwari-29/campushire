const API_BASE = import.meta.env.VITE_API_URL || "";

/**
 * Shared HTTP client that includes HTTP-only authentication cookies on every request.
 */
export async function apiRequest(path, { method = "GET", body, headers = {} } = {}) {
  const options = {
    method,
    credentials: "include",
    headers: {
      ...headers,
    },
  };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, options);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || "Request failed. Please try again.");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

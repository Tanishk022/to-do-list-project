const TOKEN_KEY = "access_token";

function getBaseUrl() {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new Error("NEXT_PUBLIC_API_URL is not set.");
  }
  return url.replace(/\/+$/, "");
}

export function getToken() {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(TOKEN_KEY, token);
  }
}

export function clearToken() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

function redirectToSignin() {
  if (typeof window !== "undefined" && window.location.pathname !== "/signin") {
    window.location.href = "/signin";
  }
}

function formatError(data, status) {
  if (!data) {
    return `Request failed (${status}).`;
  }
  if (typeof data === "string") {
    return data;
  }
  if (typeof data.detail === "string") {
    return data.detail;
  }
  if (typeof data === "object") {
    const messages = [];
    for (const [field, value] of Object.entries(data)) {
      const text = Array.isArray(value) ? value.join(" ") : String(value);
      messages.push(`${field}: ${text}`);
    }
    if (messages.length > 0) {
      return messages.join(" ");
    }
  }
  return `Request failed (${status}).`;
}

async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getToken();
    if (!token) {
      redirectToSignin();
      throw new Error("Please sign in to continue.");
    }
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${getBaseUrl()}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && auth) {
    clearToken();
    redirectToSignin();
    throw new Error("Your session expired. Please sign in again.");
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(formatError(data, response.status));
  }

  return data;
}

export function signup(username, password) {
  return request("/api/auth/signup/", {
    method: "POST",
    body: { username, password },
    auth: false,
  });
}

export async function signin(username, password) {
  const data = await request("/api/auth/signin/", {
    method: "POST",
    body: { username, password },
    auth: false,
  });
  setToken(data.access);
  return data;
}

export function signout() {
  clearToken();
}

export function getTasks() {
  return request("/api/tasks/");
}

export function createTask(task) {
  return request("/api/tasks/", {
    method: "POST",
    body: task,
  });
}

export function updateTask(id, updates) {
  return request(`/api/tasks/${id}/`, {
    method: "PATCH",
    body: updates,
  });
}

export function deleteTask(id) {
  return request(`/api/tasks/${id}/`, {
    method: "DELETE",
  });
}

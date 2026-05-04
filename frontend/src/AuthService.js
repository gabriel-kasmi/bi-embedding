const API_URL = import.meta.env.VITE_API_URL || "";

let currentUser = null;

const login = async (email, password) => {
  const url = `${API_URL}/auth/jwt/login`;
  const body = new URLSearchParams({ username: email, password });

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    credentials: "include",
    body,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Login failed" }));
    throw new Error(error.detail || "Login failed");
  }

  await fetchCurrentUser();
};

const register = async (email, password) => {
  const response = await fetch(`${API_URL}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password, is_active: true }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Registration failed" }));
    throw new Error(error.detail || "Registration failed");
  }

  return await response.json();
};

const logout = async () => {
  try {
    await fetch(`${API_URL}/auth/jwt/logout`, {
      method: "POST",
      credentials: "include",
    });
  } finally {
    currentUser = null;
    window.location.href = "/login";
  }
};

const fetchCurrentUser = async () => {
  try {
    const response = await fetch(`${API_URL}/auth/me`, {
      credentials: "include",
    });
    if (response.ok) {
      currentUser = await response.json();
      return currentUser;
    }
  } catch (e) {
    console.error("Failed to fetch current user:", e);
  }
  return null;
};

const AuthService = {
  login,
  register,
  logout,
  getCurrentUser: () => currentUser,
  fetchCurrentUser,
  getApiUrl: () => API_URL,
};

export default AuthService;

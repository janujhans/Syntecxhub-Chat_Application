const apiOriginFromHost = () => {
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    return `http://${host}:5000`;
  }
  return "https://chat-app-1-ioju.onrender.com";
};

const API_BASE_URL = `${import.meta.env.VITE_API_ORIGIN || apiOriginFromHost()}/api`;

const fetchWithRefresh = async (url, options = {}) => {
  try {
    let token = localStorage.getItem("chat-token");
    if (!token) {
      const cachedUser = localStorage.getItem("chat-user");
      if (cachedUser) {
        try {
          const parsedUser = JSON.parse(cachedUser);
          if (parsedUser?.token) {
            token = parsedUser.token;
            localStorage.setItem("chat-token", token);
          }
        } catch {
          // ignore invalid local cache
        }
      }
    }

    if (!token) {
      const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
        credentials: "include",
      });

      if (!refreshResponse.ok) {
        throw new Error("Session expired. Please login again.");
      }
      const refreshData = await refreshResponse.json();
      token = refreshData.accessToken;
      if (token) {
        localStorage.setItem("chat-token", token);
      }
    }

    // Add Authorization header with the new token
    const authOptions = {
      ...options,
      headers: {
        ...options.headers,
        "Content-Type": options.headers?.["Content-Type"] || "application/json",
        authorization: `Bearer ${token}`,
      },
      credentials: "include",
    };

    const response = await fetch(`${API_BASE_URL}${url}`, authOptions);

    if (response.status === 401) {
      const refreshResponse = await fetch(`${API_BASE_URL}/auth/refresh`, {
        credentials: "include",
      });

      if (!refreshResponse.ok) {
        throw new Error("Session expired. Please login again.");
      }

      const refreshData = await refreshResponse.json();
      const refreshedToken = refreshData.accessToken;
      if (!refreshedToken) {
        throw new Error("Session expired. Please login again.");
      }
      localStorage.setItem("chat-token", refreshedToken);

      const retryResponse = await fetch(`${API_BASE_URL}${url}`, {
        ...authOptions,
        headers: {
          ...authOptions.headers,
          authorization: `Bearer ${refreshedToken}`,
        },
      });

      return retryResponse;
    }

    return response;
  } catch (error) {
    const isNetworkError =
      error?.name === "TypeError" &&
      typeof error?.message === "string" &&
      error.message.toLowerCase().includes("fetch");
    const finalError = isNetworkError
      ? new Error(`Network error: cannot reach ${API_BASE_URL}. Check backend/CORS.`)
      : error;
    console.error(`Error fetching resource from ${url}:`, finalError.message);
    throw finalError;
  }
};

export default fetchWithRefresh;

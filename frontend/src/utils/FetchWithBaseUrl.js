const baseUrlFromHost = () => {
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") {
    return `http://${host}:5000`;
  }
  return "https://chat-app-1-ioju.onrender.com";
};

const BASE_URL = import.meta.env.VITE_API_ORIGIN || baseUrlFromHost();

const fetchWithBaseUrl = async (endpoint, options = {}) => {
  const url = `${BASE_URL}${endpoint}`;
  const defaultOptions = {
    credentials: "include",
    ...options,
  };

  try {
    const response = await fetch(url, defaultOptions);
    return response;
  } catch (error) {
    const isNetworkError =
      error?.name === "TypeError" &&
      typeof error?.message === "string" &&
      error.message.toLowerCase().includes("fetch");
    if (isNetworkError) {
      throw new Error(`Network error: cannot reach ${BASE_URL}. Check backend/CORS.`);
    }
    throw error;
  }
};

export default fetchWithBaseUrl;

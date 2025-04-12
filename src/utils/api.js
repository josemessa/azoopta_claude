export const authFetch = async (url, options = {}) => 
    {
    const token = localStorage.getItem("token");
  
    const defaultHeaders = {
      "Content-Type": "application/json",
      "Authorization": token ? `Bearer ${token}` : "",
    };
  
    const config = {
      ...options,
      headers: {
        ...defaultHeaders,
        ...(options.headers || {}),
      },
    };
  
    const response = await fetch(url, config);
    const data = await response.json();
  
    if (!response.ok) {
      throw new Error(data.message || "Error en la petición");
    }
  
    return data;
  };
  
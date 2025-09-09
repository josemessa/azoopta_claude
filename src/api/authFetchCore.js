let handling401 = false;
let unauthorizedHandler = null;

export const registerUnauthorizedHandler = (fn) => {
  unauthorizedHandler = fn;
};

export const clearUnauthorizedHandler = () => {
  unauthorizedHandler = null;
  handling401 = false;
};

export const authFetchJSON = async (url, options = {}) => {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token") || ""}`,
      ...(options.headers || {}),
    },
  });

  if (res.status === 401) {
    if (!handling401 && typeof unauthorizedHandler === "function") {
      handling401 = true;
      unauthorizedHandler();
    }
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const msg = (await res.text()) || `HTTP ${res.status}`;
    throw new Error(msg);
  }

  const ct = res.headers.get("content-type") || "";
  return ct.includes("application/json") ? res.json() : null;
};

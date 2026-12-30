const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(
  path,
  { token, method = "GET", body, signal, timeoutMs = 10000 } = {},
) {
  const headers = { Accept: "application/json" };
  const isFormData = body instanceof FormData;

  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener("abort", forwardAbort, { once: true });

  let response;
  try {
    if (signal?.aborted) controller.abort();
    response = await fetch(`${apiBaseUrl}/api${path}`, {
      method,
      headers,
      body:
    body === undefined
      ? undefined
      : isFormData
        ? body
        : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    if (controller.signal.aborted) {
      throw new Error("The request timed out. Check that the backend is running and try again.");
    }
    throw new Error("Could not connect to the music service. Check that the backend is running.");
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", forwardAbort);
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || !payload.success) {
    const validationMessage = payload.errors
      ?.map((item) => item.message)
      .filter(Boolean)
      .join(" ");
    throw new ApiError(
      validationMessage || payload.message || "The request could not be completed.",
      response.status,
    );
  }

  return payload.data;
}

export const register = (details) =>
  request("/auth/register", { method: "POST", body: details });

export const login = (credentials) =>
  request("/auth/login", { method: "POST", body: credentials });

export const getCurrentUser = (token) => request("/auth/me", { token });

export async function searchSongs(
  filters = {},
  token,
  { signal, limit = 51, offset = 0 } = {},
) {
  const params = new URLSearchParams();
  for (const [field, value] of Object.entries(filters)) {
    if (value.trim()) params.set(field, value.trim());
  }

  params.set("limit", String(limit));
  params.set("offset", String(offset));
  return request(`/songs?${params}`, { token, signal });
}

export const getPlaylists = (token) => request("/playlists", { token });

export const createPlaylist = (name, token) =>
  request("/playlists", { token, method: "POST", body: { name } });

export const getPlaylist = (playlistId, token) =>
  request(`/playlists/${playlistId}`, { token });

export const addSongToPlaylist = (playlistId, songId, token) =>
  request(`/playlists/${playlistId}/songs/${songId}`, {
    token,
    method: "POST",
  });

export const removeSongFromPlaylist = (playlistId, songId, token) =>
  request(`/playlists/${playlistId}/songs/${songId}`, {
    token,
    method: "DELETE",
  });

export const addCatalogSong = (song, token) =>
  request("/songs", { token, method: "POST", body: song });

export const uploadSongAudio = (songId, file, token) => {
  const formData = new FormData();
  formData.append("audio", file);

  return request(`/songs/${songId}/audio`, {
    token,
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};
export const getSongAudioUrl = (songId, token) =>
  request(`/songs/${songId}/audio`, { token });
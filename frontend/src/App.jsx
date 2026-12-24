import { useEffect, useMemo, useRef, useState } from "react";
import {
  addCatalogSong,
  addSongToPlaylist,
  createPlaylist,
  getCurrentUser,
  getPlaylists,
  login,
  register,
  removeSongFromPlaylist,
  searchSongs,
} from "./services/api.js";

const TOKEN_KEY = "spotify-clone-access-token";
const SONG_PAGE_SIZE = 50;
const emptyFilters = { title: "", artist: "", album: "" };
const emptySong = { title: "", artist: "", album: "", duration: "", genre: "" };

function readSession() {
  const token = window.localStorage.getItem(TOKEN_KEY);
  return { token, user: null, isChecking: Boolean(token) };
}

function formatDuration(seconds) {
  if (!Number.isInteger(seconds) || seconds < 0) return "—";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function AuthScreen({ onAuthenticated, authError }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ displayName: "", email: "", password: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const isRegistering = mode === "register";

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const result = isRegistering
        ? await register(form)
        : await login({ email: form.email, password: form.password });
      onAuthenticated(result);
    } catch (requestError) {
      setError(requestError.message || "Unable to authenticate.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
  }

  return (
    <main className="auth-page">
      <a className="brand brand--auth" href="/" aria-label="Soundwave home">
        <span className="brand__mark" aria-hidden="true">♫</span>
        <span>soundwave</span>
      </a>
      <section className="auth-card" aria-labelledby="auth-heading">
        <p className="eyebrow">YOUR MUSIC, YOUR SPACE</p>
        <h1 id="auth-heading">{isRegistering ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-card__intro">
          {isRegistering
            ? "Sign up to build playlists from the shared music catalog."
            : "Sign in to find your playlists and favorite tracks."}
        </p>
        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegistering && (
            <label>
              Display name
              <input
                autoComplete="name"
                maxLength={80}
                name="displayName"
                onChange={handleChange}
                required
                value={form.displayName}
              />
            </label>
          )}
          <label>
            Email
            <input
              autoComplete="email"
              maxLength={254}
              name="email"
              onChange={handleChange}
              required
              type="email"
              value={form.email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={isRegistering ? "new-password" : "current-password"}
              minLength={isRegistering ? 12 : 1}
              name="password"
              onChange={handleChange}
              required
              type="password"
              value={form.password}
            />
            {isRegistering && <span className="field-hint">Use at least 12 characters.</span>}
          </label>
          {(error || authError) && (
            <p className="form-error" role="alert">{error || authError}</p>
          )}
          <button className="button button--primary button--wide" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Please wait…" : isRegistering ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          {isRegistering ? "Already have an account?" : "New to Soundwave?"}{" "}
          <button
            className="text-button"
            onClick={() => changeMode(isRegistering ? "login" : "register")}
            type="button"
          >
            {isRegistering ? "Sign in" : "Create account"}
          </button>
        </p>
      </section>
      <p className="auth-footnote">A shared catalog. Playlists that belong only to you.</p>
    </main>
  );
}

function SongRow({ song, onAdd, disabled, busy }) {
  return (
    <li className="song-row">
      <div className="song-row__icon" aria-hidden="true">♫</div>
      <div className="song-row__info">
        <strong>{song.title}</strong>
        <span>{song.artist}{song.album ? ` · ${song.album}` : ""}</span>
      </div>
      <span className="song-row__genre">{song.genre || "—"}</span>
      <span className="song-row__duration">{formatDuration(song.duration)}</span>
      <button
        aria-label={`Add ${song.title} to selected playlist`}
        className="button button--small button--outline"
        disabled={disabled || busy}
        onClick={() => onAdd(song)}
        type="button"
      >
        {busy ? "Adding…" : "＋ Add"}
      </button>
    </li>
  );
}

export default function App() {
  const [session, setSession] = useState(readSession);
  const [authError, setAuthError] = useState("");
  const [playlists, setPlaylists] = useState([]);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);
  const [catalogSongs, setCatalogSongs] = useState([]);
  const [searchOffset, setSearchOffset] = useState(0);
  const [hasMoreSongs, setHasMoreSongs] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreatingPlaylist, setIsCreatingPlaylist] = useState(false);
  const [playlistName, setPlaylistName] = useState("");
  const [pendingSongId, setPendingSongId] = useState(null);
  const [songDraft, setSongDraft] = useState(emptySong);
  const [isAddingCatalogSong, setIsAddingCatalogSong] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const searchController = useRef(null);
  const user = session.user;
  const displayName = user?.displayName || user?.email || "Listener";
  const selectedPlaylist = useMemo(
    () => playlists.find((playlist) => playlist.id === selectedPlaylistId) ?? null,
    [playlists, selectedPlaylistId],
  );

  useEffect(() => {
    if (!session.token || session.user) return undefined;
    let active = true;
    getCurrentUser(session.token)
      .then((currentUser) => {
        if (active) setSession({ token: session.token, user: currentUser, isChecking: false });
      })
      .catch((requestError) => {
        if (!active) return;
        window.localStorage.removeItem(TOKEN_KEY);
        setSession({ token: null, user: null, isChecking: false });
        if (requestError.status !== 401) setAuthError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [session.token, session.user]);

  useEffect(() => {
    if (!session.token || !user) return undefined;
    let active = true;
    setIsLoadingWorkspace(true);
    setError("");
    getPlaylists(session.token)
      .then((ownPlaylists) => {
        if (!active) return;
        setPlaylists(ownPlaylists);
        setSelectedPlaylistId((current) =>
          ownPlaylists.some((playlist) => playlist.id === current)
            ? current
            : ownPlaylists[0]?.id ?? null,
        );
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load your music.");
      })
      .finally(() => {
        if (active) setIsLoadingWorkspace(false);
      });
    return () => {
      active = false;
    };
  }, [session.token, user?.id]);

  useEffect(() => () => searchController.current?.abort(), []);

  function handleAuthenticated(result) {
    window.localStorage.setItem(TOKEN_KEY, result.token);
    setAuthError("");
    setSession({ token: result.token, user: result.user, isChecking: false });
  }

  function handleLogout() {
    searchController.current?.abort();
    window.localStorage.removeItem(TOKEN_KEY);
    setSession({ token: null, user: null, isChecking: false });
    setPlaylists([]);
    setCatalogSongs([]);
    setSelectedPlaylistId(null);
    setSearchOffset(0);
    setHasMoreSongs(false);
    setFilters(emptyFilters);
    setHasSearched(false);
    setError("");
    setMessage("");
  }

  function updateFilters(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function loadSongPage(offset) {
    searchController.current?.abort();
    const controller = new AbortController();
    searchController.current = controller;
    setIsSearching(true);
    setError("");
    try {
      const songs = await searchSongs(filters, session.token, {
        signal: controller.signal,
        limit: SONG_PAGE_SIZE + 1,
        offset,
      });
      setCatalogSongs(songs.slice(0, SONG_PAGE_SIZE));
      setSearchOffset(offset);
      setHasMoreSongs(songs.length > SONG_PAGE_SIZE);
    } catch (requestError) {
      if (!controller.signal.aborted) setError(requestError.message || "Unable to search songs.");
    } finally {
      if (searchController.current === controller) {
        searchController.current = null;
        setIsSearching(false);
      }
    }
  }

  async function handleSearch(event) {
    event.preventDefault();
    if (!Object.values(filters).some((value) => value.trim())) {
      setError("Enter a title, artist, or album before searching.");
      return;
    }

    setCatalogSongs([]);
    setSearchOffset(0);
    setHasMoreSongs(false);
    setHasSearched(true);
    await loadSongPage(0);
  }

  async function handleCreatePlaylist(event) {
    event.preventDefault();
    setIsCreatingPlaylist(true);
    setError("");
    setMessage("");
    try {
      const playlist = await createPlaylist(playlistName, session.token);
      setPlaylists((current) => [...current, playlist]);
      setSelectedPlaylistId(playlist.id);
      setPlaylistName("");
      setMessage(`“${playlist.name}” is ready for songs.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to create playlist.");
    } finally {
      setIsCreatingPlaylist(false);
    }
  }

  async function handleAddSong(song) {
    if (!selectedPlaylist) return;
    setPendingSongId(song.id);
    setError("");
    setMessage("");
    try {
      const updatedPlaylist = await addSongToPlaylist(
        selectedPlaylist.id,
        song.id,
        session.token,
      );
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.id === updatedPlaylist.id ? updatedPlaylist : playlist,
        ),
      );
      setMessage(`Added “${song.title}” to ${selectedPlaylist.name}.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to add this song.");
    } finally {
      setPendingSongId(null);
    }
  }

  async function handleRemoveSong(song) {
    setError("");
    setMessage("");
    try {
      const updatedPlaylist = await removeSongFromPlaylist(
        selectedPlaylist.id,
        song.id,
        session.token,
      );
      setPlaylists((current) =>
        current.map((playlist) =>
          playlist.id === updatedPlaylist.id ? updatedPlaylist : playlist,
        ),
      );
      setMessage(`Removed “${song.title}” from ${selectedPlaylist.name}.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to remove this song.");
    }
  }

  function updateSongDraft(event) {
    setSongDraft((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleAddCatalogSong(event) {
    event.preventDefault();
    setIsAddingCatalogSong(true);
    setError("");
    setMessage("");
    const newSong = {
      title: songDraft.title,
      artist: songDraft.artist,
      album: songDraft.album || null,
      duration: songDraft.duration ? Number(songDraft.duration) : null,
      genre: songDraft.genre || null,
    };
    try {
      const createdSong = await addCatalogSong(newSong, session.token);
      setCatalogSongs((current) => [...current, createdSong]);
      setSongDraft(emptySong);
      setMessage(`“${createdSong.title}” was added to the catalog.`);
    } catch (requestError) {
      setError(requestError.message || "Unable to add this catalog song.");
    } finally {
      setIsAddingCatalogSong(false);
    }
  }

  if (session.isChecking) {
    return <main className="loading-screen" aria-live="polite">Checking your account…</main>;
  }
  if (!user) return <AuthScreen onAuthenticated={handleAuthenticated} authError={authError} />;

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Soundwave home">
          <span className="brand__mark" aria-hidden="true">♫</span>
          <span>soundwave</span>
        </a>
        <div className="topbar__account">
          <div className="account-badge" aria-hidden="true">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
          <div className="account-info">
            <strong>{displayName}</strong>
            <span>{user.role === "admin" ? "Catalog admin" : user.email || "Account"}</span>
          </div>
          <button className="button button--ghost" onClick={handleLogout} type="button">
            Sign out
          </button>
        </div>
      </header>

      <div className="welcome">
        <div>
          <p className="eyebrow">YOUR LISTENING SPACE</p>
          <h1>Good music, good company.</h1>
          <p>Explore the catalog and collect the songs you love in your own playlists.</p>
        </div>
        <div className="welcome__note" aria-hidden="true">♫</div>
      </div>

      {(error || message) && (
        <div className={`feedback ${error ? "feedback--error" : "feedback--success"}`} role={error ? "alert" : "status"}>
          <span>{error || message}</span>
          <button aria-label="Dismiss message" onClick={() => { setError(""); setMessage(""); }} type="button">×</button>
        </div>
      )}

      <div className="workspace">
        <aside className="sidebar">
          <section className="sidebar-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">YOUR COLLECTION</p>
                <h2>Playlists</h2>
              </div>
              <span className="count-pill">{playlists.length}</span>
            </div>
            <form className="create-playlist" onSubmit={handleCreatePlaylist}>
              <label className="visually-hidden" htmlFor="playlist-name">Playlist name</label>
              <input
                id="playlist-name"
                maxLength={100}
                onChange={(event) => setPlaylistName(event.target.value)}
                placeholder="Name a new playlist"
                required
                value={playlistName}
              />
              <button
                aria-label="Create playlist"
                className="button button--icon"
                disabled={isCreatingPlaylist}
                type="submit"
              >
                {isCreatingPlaylist ? "…" : "+"}
              </button>
            </form>
            {isLoadingWorkspace ? (
              <p className="sidebar-empty">Loading your playlists…</p>
            ) : playlists.length === 0 ? (
              <p className="sidebar-empty">Your playlists will live here. Create one to get started.</p>
            ) : (
              <ul className="playlist-nav">
                {playlists.map((playlist) => (
                  <li key={playlist.id}>
                    <button
                      aria-current={playlist.id === selectedPlaylistId ? "page" : undefined}
                      className={`playlist-link ${playlist.id === selectedPlaylistId ? "playlist-link--active" : ""}`}
                      onClick={() => setSelectedPlaylistId(playlist.id)}
                      type="button"
                    >
                      <span className="playlist-link__cover" aria-hidden="true">♫</span>
                      <span className="playlist-link__text">
                        <strong>{playlist.name}</strong>
                        <small>{playlist.songs.length} {playlist.songs.length === 1 ? "song" : "songs"}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <p className="privacy-note"><span aria-hidden="true">◈</span> Your playlists are private to your account.</p>
        </aside>

        <section className="content-column">
          {selectedPlaylist && (
            <section className="playlist-detail" aria-labelledby="playlist-heading">
              <div className="playlist-art" aria-hidden="true">♫</div>
              <div className="playlist-detail__copy">
                <p className="eyebrow">YOUR PLAYLIST</p>
                <h2 id="playlist-heading">{selectedPlaylist.name}</h2>
                <p>{selectedPlaylist.songs.length} {selectedPlaylist.songs.length === 1 ? "song" : "songs"} · Only you can see this playlist</p>
              </div>
            </section>
          )}

          <section className="catalog" aria-labelledby="catalog-heading">
            <div className="section-heading catalog-heading">
              <div>
                <p className="eyebrow">THE LIBRARY</p>
                <h2 id="catalog-heading">Explore songs</h2>
              </div>
              <span className="catalog-total">
                {catalogSongs.length
                  ? `Showing ${catalogSongs.length}${hasMoreSongs ? "+" : ""} tracks`
                  : "Search the catalog"}
              </span>
            </div>
            <form className="search-form" onSubmit={handleSearch}>
              <label>
                <span className="visually-hidden">Search by song title</span>
                <input name="title" onChange={updateFilters} placeholder="Song title" value={filters.title} />
              </label>
              <label>
                <span className="visually-hidden">Search by artist</span>
                <input name="artist" onChange={updateFilters} placeholder="Artist" value={filters.artist} />
              </label>
              <label>
                <span className="visually-hidden">Search by album</span>
                <input name="album" onChange={updateFilters} placeholder="Album" value={filters.album} />
              </label>
              <button className="button button--primary" disabled={isSearching} type="submit">
                {isSearching ? "Searching…" : "Search"}
              </button>
            </form>
            <div className="song-table">
              <div className="song-table__header">
                <span>Track</span><span>Genre</span><span>Time</span><span className="visually-hidden">Actions</span>
              </div>
              {isSearching ? (
                <p className="empty-state">Searching the catalog…</p>
              ) : catalogSongs.length ? (
                <ul className="song-list">
                  {catalogSongs.map((song) => (
                    <SongRow
                      busy={pendingSongId === song.id}
                      disabled={!selectedPlaylist}
                      key={song.id}
                      onAdd={handleAddSong}
                      song={song}
                    />
                  ))}
                </ul>
              ) : (
                <p className="empty-state">
                  {hasSearched
                    ? "No songs found. Try another search."
                    : "Search by title, artist, or album to explore the catalog."}
                </p>
              )}
              {!selectedPlaylist && catalogSongs.length > 0 && (
                <p className="selection-hint">Create or choose a playlist before adding songs.</p>
              )}
              {!isSearching && catalogSongs.length > 0 && (
                <nav className="search-pagination" aria-label="Song result pages">
                  <span>
                    Showing {searchOffset + 1}–{searchOffset + catalogSongs.length}
                    {hasMoreSongs ? "+" : ""}
                  </span>
                  <div>
                    <button
                      className="button button--outline"
                      disabled={isSearching || searchOffset === 0}
                      onClick={() => void loadSongPage(Math.max(0, searchOffset - SONG_PAGE_SIZE))}
                      type="button"
                    >
                      Previous
                    </button>
                    <button
                      className="button button--outline"
                      disabled={isSearching || !hasMoreSongs}
                      onClick={() => void loadSongPage(searchOffset + SONG_PAGE_SIZE)}
                      type="button"
                    >
                      Next
                    </button>
                  </div>
                </nav>
              )}
            </div>
          </section>

          {selectedPlaylist && (
            <section className="playlist-songs" aria-labelledby="playlist-songs-heading">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">MADE BY YOU</p>
                  <h2 id="playlist-songs-heading">In this playlist</h2>
                </div>
              </div>
              {selectedPlaylist.songs.length ? (
                <ul className="playlist-song-list">
                  {selectedPlaylist.songs.map((song, index) => (
                    <li className="playlist-song" key={song.id}>
                      <span className="playlist-song__number">{String(index + 1).padStart(2, "0")}</span>
                      <span className="playlist-song__title">
                        <strong>{song.title}</strong>
                        <small>{song.artist}</small>
                      </span>
                      <span className="song-row__duration">{formatDuration(song.duration)}</span>
                      <button
                        aria-label={`Remove ${song.title} from ${selectedPlaylist.name}`}
                        className="text-button text-button--muted"
                        onClick={() => handleRemoveSong(song)}
                        type="button"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state">This playlist is empty. Add tracks from the catalog above.</p>
              )}
            </section>
          )}

          {user.role === "admin" && (
            <details className="admin-panel">
              <summary>
                <span><span className="eyebrow">CATALOG ADMIN</span><strong>Add a song to the shared catalog</strong></span>
                <span className="admin-panel__toggle" aria-hidden="true">＋</span>
              </summary>
              <form className="admin-form" onSubmit={handleAddCatalogSong}>
                <label>Song title<input maxLength={200} name="title" onChange={updateSongDraft} required value={songDraft.title} /></label>
                <label>Artist<input maxLength={150} name="artist" onChange={updateSongDraft} required value={songDraft.artist} /></label>
                <label>Album<input maxLength={200} name="album" onChange={updateSongDraft} value={songDraft.album} /></label>
                <label>Genre<input maxLength={100} name="genre" onChange={updateSongDraft} value={songDraft.genre} /></label>
                <label>Duration (seconds)<input max="86400" min="1" name="duration" onChange={updateSongDraft} type="number" value={songDraft.duration} /></label>
                <button className="button button--primary" disabled={isAddingCatalogSong} type="submit">
                  {isAddingCatalogSong ? "Adding…" : "Add song"}
                </button>
              </form>
            </details>
          )}
        </section>
      </div>
      <footer className="footer">Soundwave <span>·</span> Listen, collect, repeat.</footer>
    </main>
  );
}

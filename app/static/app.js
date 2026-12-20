/* Gridline frontend for the FastAPI routes supplied with this project. */
 
const API_BASE = ""; // Same origin as FastAPI. Change this only if the frontend is hosted elsewhere.
const TOKEN_KEY = "gridline_token";
const USERNAME_KEY = "gridline_username";
 
const $ = (id) => document.getElementById(id);
 
const elements = {
  authView: $("auth-view"),
  appView: $("app-view"),
  authForm: $("auth-form"),
  authTitle: $("auth-title"),
  authSubtitle: $("auth-subtitle"),
  authUsername: $("auth-username"),
  authPassword: $("auth-password"),
  authSubmit: $("auth-submit"),
  authMessage: $("auth-message"),
  loginTab: $("login-tab"),
  registerTab: $("register-tab"),
  accountChip: $("account-chip"),
  accountName: $("account-name"),
  accountAvatar: $("account-avatar"),
  lobbyControls: $("lobby-controls"),
  gameArea: $("game-area"),
  gameStatusPill: $("game-status-pill"),
  lobbyMessage: $("lobby-message"),
  gameMessage: $("game-message"),
  roomCode: $("room-code"),
  turnIndicator: $("turn-indicator"),
  turnMessage: $("turn-message"),
  playerXName: $("player-x-name"),
  playerOName: $("player-o-name"),
  playerX: $("player-x"),
  playerO: $("player-o"),
  rematchButton: $("rematch-button"),
  toast: $("toast"),
};
 
let authMode = "login";
let currentUsername = sessionStorage.getItem(USERNAME_KEY) || "";
let currentGame = null;
let currentGameCode = "";
let pollTimer = null;
let isRefreshingGame = false;
let toastTimer = null;
let lastStatsKey = "";
 
class ApiError extends Error {
  constructor(status, message, payload = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}
 
function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}
 
function setMessage(element, message = "", type = "") {
  element.textContent = message;
  element.classList.toggle("error", type === "error");
  element.classList.toggle("success", type === "success");
}
 
function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove("show"), 2600);
}
 
function errorMessage(error) {
  if (error instanceof ApiError) return error.message || `Request failed (${error.status})`;
  if (error instanceof TypeError) return "Could not reach the server. Check that FastAPI is running.";
  return error?.message || "Something went wrong. Please try again.";
}
 
async function api(path, options = {}) {
  const { method = "GET", body, auth = true } = options;
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
 
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;
 
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
 
  // A 204 response has no body. Read as text first so empty responses are safe.
  const rawBody = await response.text();
  let data = null;
  if (rawBody) {
    try {
      data = JSON.parse(rawBody);
    } catch {
      data = rawBody;
    }
  }
 
  if (!response.ok) {
    let detail = data && typeof data === "object" ? data.detail : null;
    // FastAPI validation errors return detail as a list of objects.
    if (Array.isArray(detail)) detail = detail.map((d) => d.msg).join(", ");
    throw new ApiError(response.status, detail || response.statusText || "Request failed", data);
  }
 
  return { response, data };
}
 
function showAuth(mode) {
  authMode = mode;
  const isLogin = mode === "login";
  elements.loginTab.classList.toggle("active", isLogin);
  elements.registerTab.classList.toggle("active", !isLogin);
  elements.loginTab.setAttribute("aria-selected", String(isLogin));
  elements.registerTab.setAttribute("aria-selected", String(!isLogin));
  elements.authTitle.textContent = isLogin ? "Good to see you." : "Join the game.";
  elements.authSubtitle.textContent = isLogin ? "Sign in to get back in the game." : "Create an account and claim your username.";
  elements.authSubmit.innerHTML = isLogin ? 'Log in <span>→</span>' : 'Create account <span>→</span>';
  elements.authPassword.autocomplete = isLogin ? "current-password" : "new-password";
  setMessage(elements.authMessage);
}
 
function showLoggedIn(username) {
  currentUsername = username || currentUsername || "Player";
  elements.accountName.textContent = currentUsername;
  elements.accountAvatar.textContent = currentUsername.slice(0, 1).toUpperCase();
  elements.accountChip.classList.remove("hidden");
  elements.authView.classList.add("hidden");
  elements.appView.classList.remove("hidden");
  refreshStats();
  refreshLeaderboard();
}
 
function showLoggedOut() {
  stopPolling();
  currentGame = null;
  currentGameCode = "";
  lastStatsKey = "";
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USERNAME_KEY);
  currentUsername = "";
  elements.accountChip.classList.add("hidden");
  elements.appView.classList.add("hidden");
  elements.authView.classList.remove("hidden");
  elements.lobbyControls.classList.remove("hidden");
  elements.gameArea.classList.add("hidden");
  showAuth("login");
}
 
function getGameCode(game) {
  if (!game || typeof game !== "object") return "";
  return String(game.code ?? game.game_code ?? game.room_code ?? game.invite_code ?? "").trim().toUpperCase();
}
 
function normalizeMark(value) {
  if (typeof value !== "string") return "";
  const mark = value.trim().toUpperCase();
  return ["X", "O"].includes(mark) ? mark : "";
}
 
function readBoard(game) {
  const candidate = game?.board ?? game?.cells ?? game?.game_board ?? game?.squares;
  if (Array.isArray(candidate)) return Array.from({ length: 9 }, (_, index) => candidate[index] ?? null);
  if (typeof candidate === "string") return candidate.split("").slice(0, 9).concat(Array(9).fill(null)).slice(0, 9).map((cell) => cell === " " || cell === "-" ? null : cell || null);
  return Array(9).fill(null);
}
 
function readStatus(game) {
  return String(game?.status ?? game?.state ?? "playing").toLowerCase();
}
 
function readTurn(game) {
  return normalizeMark(
    game?.current_player ?? game?.current_turn ?? game?.turn ?? game?.next_player ?? game?.next_turn
  );
}
 
function readPlayerName(game, mark) {
  const lower = mark.toLowerCase();
  const candidates = mark === "X"
    ? [game?.x_username, game?.x_name, game?.player_x, game?.players?.X?.username, game?.players?.x?.username, game?.players?.X?.name]
    : [game?.o_username, game?.o_name, game?.player_o, game?.players?.O?.username, game?.players?.o?.username, game?.players?.O?.name];
  const value = candidates.find((item) => typeof item === "string" && item.trim());
  if (value) return value;
  const player = game?.players?.[mark] ?? game?.players?.[lower];
  if (player && typeof player === "object") return player.username || player.name || `Player ${mark}`;
  if (game?.[`${lower}_id`] != null) return `Player ${mark}`;
  return mark === "X" ? "Player X" : "Waiting…";
}
 
function readWinner(game) {
  const explicit = normalizeMark(game?.winner ?? game?.winning_player ?? game?.winner_mark ?? game?.result);
  if (explicit) return explicit;
  // Some backends store the winning user ID instead of the X/O mark.
  if (game?.winner_id != null && game?.x_id != null && String(game.winner_id) === String(game.x_id)) return "X";
  if (game?.winner_id != null && game?.o_id != null && String(game.winner_id) === String(game.o_id)) return "O";
  return "";
}
 
function readWinningCells(game) {
  const cells = game?.winning_cells ?? game?.winningCells ?? game?.winning_line;
  return Array.isArray(cells) ? cells.map(Number) : [];
}
 
function renderGame(game) {
  // Ignore malformed responses so a bad payload can't blank the board.
  if (!game || typeof game !== "object" || !("board" in game || "cells" in game || "game_board" in game || "squares" in game)) return;
 
  currentGame = game;
  const code = getGameCode(game) || currentGameCode;
  if (code) currentGameCode = code;
  elements.roomCode.textContent = currentGameCode || "—";
 
  const board = readBoard(game);
  const status = readStatus(game);
  const turn = readTurn(game);
  const winner = readWinner(game);
  const winningCells = readWinningCells(game);
  const xName = readPlayerName(game, "X");
  const oName = readPlayerName(game, "O");
  const isWaiting = ["waiting", "pending", "open", "created"].includes(status) || (!game?.o_id && !game?.o_username && !game?.o_name && !game?.players?.O && !game?.players?.o);
  const boardFull = board.every((cell) => cell !== null && cell !== "");
  const isFinished = ["finished", "complete", "completed", "draw", "won", "over"].includes(status) || Boolean(winner);
  const isDraw = status === "draw" || status === "tie" || String(game?.winner ?? "").toLowerCase() === "draw" || (isFinished && !winner && boardFull);
  const knownMyMark = ["X", "O"].find((mark) => readPlayerName(game, mark).toLowerCase() === currentUsername.toLowerCase()) || "";
 
  elements.playerXName.textContent = xName;
  elements.playerOName.textContent = oName;
  elements.playerX.classList.toggle("active-player", turn === "X" && !isFinished);
  elements.playerO.classList.toggle("active-player", turn === "O" && !isFinished);
 
  elements.gameStatusPill.textContent = isFinished ? "Match complete" : isWaiting ? "Waiting for player" : "In progress";
  elements.gameStatusPill.classList.toggle("active", !isFinished && !isWaiting);
  elements.gameStatusPill.classList.toggle("finished", isFinished);
 
  if (winner) {
    elements.turnIndicator.textContent = winner === "X" ? "×" : "○";
    elements.turnIndicator.style.color = winner === "X" ? "var(--mint)" : "var(--lavender)";
    elements.turnMessage.textContent = `${winner === "X" ? xName : oName} wins!`;
    setMessage(elements.gameMessage, "Victory! The board is yours.", "success");
  } else if (isDraw) {
    elements.turnIndicator.textContent = "=";
    elements.turnIndicator.style.color = "var(--muted)";
    elements.turnMessage.textContent = "It's a draw.";
    setMessage(elements.gameMessage, "Good game. Nobody takes this one.", "success");
  } else if (isWaiting) {
    elements.turnIndicator.textContent = "…";
    elements.turnIndicator.style.color = "var(--muted)";
    elements.turnMessage.textContent = "Waiting for another player to join…";
    setMessage(elements.gameMessage, "Share the room code with your opponent.");
  } else {
    elements.turnIndicator.textContent = turn === "O" ? "○" : "×";
    elements.turnIndicator.style.color = turn === "O" ? "var(--lavender)" : "var(--mint)";
    elements.turnMessage.textContent = turn ? `${turn === "X" ? xName : oName}'s turn` : "Game in progress";
    setMessage(elements.gameMessage, "Select an empty square to make your move.");
  }
 
  const cells = elements.gameArea.querySelectorAll(".cell");
  cells.forEach((button, index) => {
    const mark = normalizeMark(board[index]);
    button.textContent = mark === "X" ? "×" : mark === "O" ? "○" : "";
    button.classList.toggle("mark-x", mark === "X");
    button.classList.toggle("mark-o", mark === "O");
    button.classList.toggle("winning-cell", winningCells.includes(index));
    const notMyTurn = Boolean(knownMyMark && turn && turn !== knownMyMark);
    button.disabled = Boolean(mark) || isFinished || isWaiting || notMyTurn;
    button.setAttribute("aria-label", `Cell ${index + 1}${mark ? `, ${mark}` : ", empty"}`);
  });
 
  elements.rematchButton.classList.toggle("hidden", !isFinished);
 
  // Keep polling even after the game finishes. The opponent needs to see a
  // rematch started by the other player, so polling must never stop here.
  startPolling();
 
  // Refresh stats/leaderboard once when a game finishes (for both players).
  if (isFinished) {
    const key = `${currentGameCode}:${status}:${winner}:${board.join("")}`;
    if (key !== lastStatsKey) {
      lastStatsKey = key;
      refreshStats();
      refreshLeaderboard();
    }
  }
}
 
async function loadGame(code) {
  const normalizedCode = String(code || "").trim().toUpperCase();
  if (!normalizedCode) throw new Error("Enter a room code first.");
  const { data } = await api(`/games/${encodeURIComponent(normalizedCode)}`);
  currentGameCode = getGameCode(data) || normalizedCode;
  elements.lobbyControls.classList.add("hidden");
  elements.gameArea.classList.remove("hidden");
  renderGame(data);
}
 
async function refreshGame() {
  if (!currentGameCode || isRefreshingGame || !getToken()) return;
  isRefreshingGame = true;
  try {
    const { data } = await api(`/games/${encodeURIComponent(currentGameCode)}`);
    renderGame(data);
  } catch (error) {
    // Don't spam the screen on every poll; show the error once and stop polling for auth failures.
    if (error.status === 401 || error.status === 403 || error.status === 404) {
      stopPolling();
      setMessage(elements.gameMessage, errorMessage(error), "error");
    }
  } finally {
    isRefreshingGame = false;
  }
}
 
function startPolling() {
  if (pollTimer) return;
  pollTimer = window.setInterval(refreshGame, 1800);
}
 
function stopPolling() {
  if (pollTimer) window.clearInterval(pollTimer);
  pollTimer = null;
}
 
async function refreshStats() {
  try {
    const { data } = await api("/me/stats");
    $("stat-wins").textContent = data?.wins ?? 0;
    $("stat-draws").textContent = data?.draws ?? 0;
    $("stat-losses").textContent = data?.losses ?? 0;
    $("stats-message").textContent = "Based on completed matches.";
  } catch (error) {
    $("stats-message").textContent = errorMessage(error);
  }
}
 
async function refreshLeaderboard() {
  const list = $("leaderboard-list");
  try {
    const { data } = await api("/leaderboard");
    list.replaceChildren();
    if (!Array.isArray(data) || data.length === 0) {
      const empty = document.createElement("p");
      empty.className = "leader-empty";
      empty.textContent = "No wins recorded yet. Be the first.";
      list.append(empty);
      return;
    }
    data.forEach((entry, index) => {
      const row = document.createElement("div");
      row.className = "leader-row";
      const rank = document.createElement("span");
      rank.className = "leader-rank";
      rank.textContent = String(index + 1).padStart(2, "0");
      const name = document.createElement("span");
      name.className = "leader-name";
      name.textContent = entry.username ?? "Unknown player";
      const wins = document.createElement("strong");
      wins.className = "leader-wins";
      wins.textContent = `${entry.wins ?? 0} W`;
      row.append(rank, name, wins);
      list.append(row);
    });
  } catch (error) {
    list.replaceChildren();
    const message = document.createElement("p");
    message.className = "leader-empty";
    message.textContent = errorMessage(error);
    list.append(message);
  }
}
 
// Authentication
elements.loginTab.addEventListener("click", () => showAuth("login"));
elements.registerTab.addEventListener("click", () => showAuth("register"));
elements.authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = elements.authUsername.value.trim();
  const password = elements.authPassword.value;
  if (!username || !password) return;
  elements.authSubmit.disabled = true;
  setMessage(elements.authMessage, authMode === "login" ? "Signing in…" : "Creating your account…");
 
  try {
    if (authMode === "register") {
      await api("/auth/register", { method: "POST", auth: false, body: { username, password } });
      showAuth("login");
      elements.authUsername.value = username;
      elements.authPassword.value = "";
      setMessage(elements.authMessage, "Account created. Log in to start playing.", "success");
      return;
    }
 
    const { data } = await api("/auth/login", { method: "POST", auth: false, body: { username, password } });
    if (!data?.token) throw new Error("Login succeeded but the server did not return a token.");
    sessionStorage.setItem(TOKEN_KEY, data.token);
    sessionStorage.setItem(USERNAME_KEY, data.username || username);
    showLoggedIn(data.username || username);
    elements.authPassword.value = "";
  } catch (error) {
    setMessage(elements.authMessage, errorMessage(error), "error");
  } finally {
    elements.authSubmit.disabled = false;
  }
});
 
// Lobby actions
$("create-game-button").addEventListener("click", async () => {
  const button = $("create-game-button");
  button.disabled = true;
  setMessage(elements.lobbyMessage, "Creating your room…");
  try {
    const { data } = await api("/games", { method: "POST" });
    const code = getGameCode(data);
    if (!code) {
      console.warn("Create-game response did not contain a recognized room-code field:", data);
      throw new Error("The game was created, but its room code was not found. Check the response from POST /games (expected code or game_code).");
    }
    await loadGame(code);
    setMessage(elements.gameMessage, "Room created. Share the code with your opponent.", "success");
  } catch (error) {
    setMessage(elements.lobbyMessage, errorMessage(error), "error");
  } finally {
    button.disabled = false;
  }
});
 
$("join-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const code = $("join-code").value.trim().toUpperCase();
  if (!code) return;
  const button = event.currentTarget.querySelector("button[type='submit']");
  button.disabled = true;
  setMessage(elements.lobbyMessage, "Joining room…");
  try {
    await api(`/games/${encodeURIComponent(code)}/join`, { method: "POST" });
    await loadGame(code);
    $("join-code").value = "";
    showToast("Joined the room. Good luck!");
  } catch (error) {
    setMessage(elements.lobbyMessage, errorMessage(error), "error");
  } finally {
    button.disabled = false;
  }
});
 
// Board actions
$("board").addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-cell]");
  if (!button || button.disabled || !currentGameCode) return;
  const cell = Number(button.dataset.cell);
  button.disabled = true;
  try {
    const { data } = await api(`/games/${encodeURIComponent(currentGameCode)}/moves`, {
      method: "POST",
      body: { cell },
    });
    renderGame(data);
    // Re-sync from the server so the board is always the authoritative state,
    // including on the final move of a draw.
    await refreshGame();
    refreshStats();
    refreshLeaderboard();
  } catch (error) {
    button.disabled = false;
    setMessage(elements.gameMessage, errorMessage(error), "error");
    await refreshGame();
  }
});
 
$("rematch-button").addEventListener("click", async () => {
  const button = $("rematch-button");
  button.disabled = true;
  try {
    const { data } = await api(`/games/${encodeURIComponent(currentGameCode)}/rematch`, { method: "POST" });
    renderGame(data);
    showToast("New round started.");
  } catch (error) {
    setMessage(elements.gameMessage, errorMessage(error), "error");
    // The other player may have already started the rematch; pull the latest state.
    await refreshGame();
  } finally {
    button.disabled = false;
  }
});
 
$("copy-code-button").addEventListener("click", async () => {
  if (!currentGameCode) return;
  try {
    await navigator.clipboard.writeText(currentGameCode);
    showToast("Room code copied.");
  } catch {
    showToast(`Room code: ${currentGameCode}`);
  }
});
 
$("leave-room-button").addEventListener("click", () => {
  stopPolling();
  currentGame = null;
  currentGameCode = "";
  lastStatsKey = "";
  elements.gameArea.classList.add("hidden");
  elements.lobbyControls.classList.remove("hidden");
  elements.gameStatusPill.textContent = "No active game";
  elements.gameStatusPill.classList.remove("active", "finished");
  setMessage(elements.lobbyMessage);
});
 
$("logout-button").addEventListener("click", async () => {
  const token = getToken();
  try {
    if (token) await api("/auth/logout", { method: "POST" });
  } catch (error) {
    // Clear the browser session even if the token has already expired on the server.
    console.warn("Logout request failed:", errorMessage(error));
  }
  showLoggedOut();
});
 
$("refresh-stats-button").addEventListener("click", refreshStats);
$("refresh-leaderboard-button").addEventListener("click", refreshLeaderboard);
 
// Restore a login for this tab after refresh. The token is kept in sessionStorage,
// rather than localStorage, so it is removed when the browser tab's session ends.
async function initialize() {
  if (!getToken()) return;
  try {
    const { data } = await api("/auth/me");
    showLoggedIn(data?.username || currentUsername);
  } catch (error) {
    console.warn("Could not restore session:", errorMessage(error));
    showLoggedOut();
  }
}
 
initialize();
 
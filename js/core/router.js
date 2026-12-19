export const APP_ROUTE_MANIFEST = Object.freeze([
  "/", "/en", "/ja", "/login", "/register", "/forgot-password", "/terms", "/privacy", "/security-privacy",
  "/trial", "/en/trial", "/ja/trial", "/changelog", "/download", "/en/download", "/ja/download", "/status",
  "/select", "/language", "/language/english", "/language/japanese", "/curriculum", "/tools", "/tools/:tool_id", "/tools/workflows",
  "/finance", "/account", "/developer", "/recharge", "/admin", "/share/text/:id", "/share/file/:id",
  "/share/clipboard/:code", "/share/qr/:id", "/share/room/:id", "/transfer", "/clipboard", "/knowledge", "/profile", "/u/:handle", "/u/:handle/blog", "/u/:handle/blog/:slug",
]);

export function createRouter({ onRouteChange = () => {}, getScrollPosition = null } = {}) {
  function pushRoute(path, replace = false, state = {}) {
    const target = String(path || "/");
    if (location.pathname === target) return;
    if (!replace && typeof globalThis.history?.replaceState === "function" && typeof globalThis.window?.scrollY === "number") {
      try {
        const prevState = (globalThis.history.state && typeof globalThis.history.state === "object") ? globalThis.history.state : {};
        const pos = typeof getScrollPosition === "function" ? getScrollPosition() : null;
        const scrollX = Number.isFinite(pos?.scrollX) ? pos.scrollX : (globalThis.window.scrollX || 0);
        const scrollY = Number.isFinite(pos?.scrollY) ? pos.scrollY : (globalThis.window.scrollY || 0);
        const aerisViewState = pos?.aerisViewState && typeof pos.aerisViewState === "object"
          ? pos.aerisViewState
          : prevState.aerisViewState;
        globalThis.history.replaceState({ ...prevState, scrollX, scrollY, aerisViewState }, "", globalThis.location.href);
      } catch (_) {}
    }
    history[replace ? "replaceState" : "pushState"](state, "", target);
    onRouteChange(target);
  }

  return Object.freeze({ pushRoute });
}

export function nativeAppRoute(value, origin) {
  if (typeof value !== "string" || value.length > 2048 || !value.startsWith("/") || value.startsWith("//")) return null;
  const url = new URL(value, origin);
  if (url.origin !== origin || url.username || url.password) return null;
  const known = APP_ROUTE_MANIFEST.some((route) => {
    const pattern = route.replace(/:[a-z_]+/g, "[A-Za-z0-9_-]+");
    return new RegExp(`^${pattern}$`).test(url.pathname);
  });
  return known ? url.pathname + url.search + url.hash : null;
}

// One document and one route renderer. Rapid native taps coalesce to the
// latest destination: the URL and the route surface are applied immediately,
// while data hydration for every visited tab continues in the background and
// the router generation guard drops any older render that finishes late.
export function createNativeNavigation({ origin, pushRoute, renderRoute, beforeNavigate = () => {}, onError = () => {} }) {
  let pending = null;
  let running = false;
  let current = Promise.resolve(true);

  function drain() {
    try {
      while (pending !== null) {
        const target = pending;
        pending = null;
        beforeNavigate();
        // The URL and the route surface switch synchronously here; data
        // hydration continues in the background so the next tap is never
        // blocked by a slow page.
        pushRoute(target);
        Promise.resolve()
          .then(() => renderRoute())
          .catch((error) => onError(error));
      }
      return true;
    } finally {
      running = false;
      // A tap that arrived while the last iteration was finishing must not be
      // dropped: re-check the queue once more before going idle.
      if (pending !== null) {
        running = true;
        current = Promise.resolve().then(drain);
      }
    }
  }

  function navigate(value) {
    const route = nativeAppRoute(value, origin);
    if (!route) return Promise.resolve(false);
    pending = route;
    if (!running) {
      running = true;
      current = Promise.resolve().then(drain);
    }
    return current;
  }
  return Object.freeze({ navigate });
}

const WORKSPACE_ROUTES = {
  study: /^\/(?:language(?:\/(?:english|japanese))?|curriculum|knowledge)$/,
  tools: /^\/(?:tools(?:\/[a-zA-Z0-9_-]{1,100})?|finance|transfer|clipboard)$/,
};

export function workspaceForPath(path) {
  if (typeof path !== "string") return "";
  if (WORKSPACE_ROUTES.study.test(path)) return "study";
  if (WORKSPACE_ROUTES.tools.test(path)) return "tools";
  return "";
}

export function navigationKey(path) {
  if (path === "/" || path === "/select") return "home";
  if (path === "/developer") return "account";
  if (path === "/tools/workflows") return "workflows";
  return path.split("/")[1];
}

// Only navigation metadata crosses a reload. Never copy a raw query, share
// capability, account screen, search string or editor value into this store.
function workspaceVisit(value, space) {
  if (!space || typeof value?.path !== "string" || workspaceForPath(value.path) !== space) return null;
  const { path, scrollY, aerisFinanceTab, aerisTransferTab } = value;
  const visit = { path, scrollY: Number.isFinite(scrollY) ? Math.max(0, scrollY) : 0 };
  if (path === "/finance" && ["overview", "ledger", "analytics", "settings"].includes(aerisFinanceTab)) {
    visit.aerisFinanceTab = aerisFinanceTab;
  }
  if (path === "/transfer" && ["send", "shares", "unfinished"].includes(aerisTransferTab)) {
    visit.aerisTransferTab = aerisTransferTab;
  }
  if (path === "/curriculum") {
    for (const key of ["course", "lesson"]) {
      if (typeof value[key] === "string" && /^[a-zA-Z0-9_.-]{1,128}$/.test(value[key])) visit[key] = value[key];
    }
  }
  return visit;
}

export function workspaceHref(visit) {
  const params = new URLSearchParams();
  if (visit.course) params.set("course", visit.course);
  if (visit.lesson) params.set("lesson", visit.lesson);
  const search = params.toString();
  return visit.path + (search ? "?" + search : "");
}

const SESSION_KEY = "aerisWorkspaceVisits:v1";
const DEFAULT_KEY = "aerisWorkspaceDefault:v1:";

export function createWorkspaceNavigation(local, session) {
  let owner = "";
  let visits = {};
  let epoch = "";
  function reset() {
    owner = "";
    visits = {};
    epoch = "";
    session.removeItem(SESSION_KEY);
  }
  function account(id) {
    if (owner && owner === id) return;
    if (!id || owner) reset();
    if (!id) return;
    owner = id;
    let saved;
    try { saved = JSON.parse(session.getItem(SESSION_KEY)); }
    catch { session.removeItem(SESSION_KEY); }
    if (saved?.owner === owner && typeof saved.epoch === "string" && saved.epoch) {
      epoch = saved.epoch;
      for (const space of Object.keys(WORKSPACE_ROUTES)) visits[space] = workspaceVisit(saved[space], space);
    } else {
      epoch = String(Date.now());
      session.setItem(SESSION_KEY, JSON.stringify({ owner, epoch }));
    }
  }
  function remember(url, scrollY, state) {
    if (!owner) return;
    const path = url.pathname.replace(/\/+$/, "");
    const space = workspaceForPath(path);
    if (!space) return;
    const params = new URLSearchParams(url.search);
    if ((path === "/transfer" && url.search) || (path === "/curriculum" && params.get("view") === "admin")) return;
    visits[space] = workspaceVisit({ ...state, path, scrollY, course: params.get("course"), lesson: params.get("lesson") }, space);
    session.setItem(SESSION_KEY, JSON.stringify({ owner, epoch, ...visits }));
  }
  function destination(space, toolsAccess) {
    if (space === "study") return visits.study || { path: "/language", scrollY: 0 };
    if (space === "tools") return visits.tools || { path: toolsAccess ? "/tools" : "/transfer", scrollY: 0 };
    return { path: "/", scrollY: 0 };
  }
  function preference() {
    const value = owner && local.getItem(DEFAULT_KEY + owner);
    return Object.hasOwn(WORKSPACE_ROUTES, value) ? value : "ask";
  }
  function setPreference(value) {
    if (!owner) return;
    if (value === "ask") local.removeItem(DEFAULT_KEY + owner);
    else if (Object.hasOwn(WORKSPACE_ROUTES, value)) local.setItem(DEFAULT_KEY + owner, value);
  }
  return { account, reset, remember, destination, preference, setPreference,
    recent: space => visits[space], get epoch() { return epoch; } };
}

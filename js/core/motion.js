import { setMessageText, t } from './i18n.js?release=20261219-aeris-commerce-integration';
/**
 * Aeris V6.3 I07 Shared Motion & Interaction Engine.
 * Presentation only. Business locks, routing and durable state remain in their owners.
 * Consolidated inside CORE_SHELL (/js/core/motion.js) to preserve RC5/P5 89-asset offline publication integrity.
 */

// ============================================================================
// 1. Motion Tokens, Reduced-Motion Guard & Lifecycle Scope
// ============================================================================
export const MOTION = Object.freeze({
  physics: Object.freeze({ stiffness: 625, damping: 42, mass: 1, restSpeed: 3, restDistance: 0.15,
    resistance: 56, friction: 18, coast: 0.025, maxSpeed: 2400 }),
  gesture: Object.freeze({ distance: 6, fling: 650, sampleMs: 70, edge: 18 }),
  drop: 240,
  reorder: 300,
  visibleLimit: 40,
  sampleMs: 10,
  pressed: 80,
  fast: 140,
  skeleton: 140,
  expand: 200,
  page: 220,
  sheet: 280,
  container: 420,
  toastIn: 220,
  toastOut: 180,
  pressedScale: 0.985,
  pressedOpacity: 0.92,
  distance: 8,
  easing: "cubic-bezier(0.2, 0, 0, 1)",
  easingEmphasized: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  spring: "cubic-bezier(0.22, 1, 0.36, 1)",
  decelerate: "cubic-bezier(0.16, 1, 0.3, 1)",
});

export function pressedReleaseDelay(started, now, minimum = MOTION.pressed) {
  return Math.max(0, minimum - Math.max(0, now - started));
}

export function prefersReducedMotion(view = globalThis.window) {
  return view?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true
    || view?.document?.documentElement?.dataset?.androidReducedMotion === "true";
}

export function motionDuration(kind, view = globalThis.window) {
  return prefersReducedMotion(view) ? 0 : (MOTION[kind] ?? MOTION.fast);
}

/**
 * Tracks animations, timers, observers, and event listeners for deterministic teardown.
 */
export function createMotionScope(view = globalThis.window) {
  const disposers = [];
  const animations = new Set();
  const timers = new Set();
  let disposed = false;

  return Object.freeze({
    get disposed() { return disposed; },
    add(cleanup) {
      if (typeof cleanup !== "function") return cleanup;
      if (disposed) { try { cleanup(); } catch (_) {} return cleanup; }
      disposers.push(cleanup);
      return cleanup;
    },
    listen(target, type, handler, options) {
      if (!target?.addEventListener) return () => {};
      target.addEventListener(type, handler, options);
      const off = () => target.removeEventListener?.(type, handler, options);
      return this.add(off);
    },
    timeout(fn, ms) {
      if (disposed || !view?.setTimeout) return 0;
      const id = view.setTimeout(() => {
        timers.delete(id);
        if (!disposed) fn();
      }, ms);
      timers.add(id);
      return id;
    },
    clearTimeout(id) {
      if (!id) return;
      timers.delete(id);
      view?.clearTimeout?.(id);
    },
    trackAnimation(animation) {
      if (!animation) return animation;
      if (disposed) { try { animation.cancel?.(); } catch (_) {} return animation; }
      animations.add(animation);
      animation.finished?.then?.(
        () => animations.delete(animation),
        () => animations.delete(animation),
      );
      return animation;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const id of timers) view?.clearTimeout?.(id);
      timers.clear();
      for (const anim of animations) {
        try { anim.cancel?.(); } catch (_) {}
      }
      animations.clear();
      while (disposers.length) {
        const fn = disposers.pop();
        try { fn(); } catch (_) {}
      }
    },
  });
}

// ============================================================================
// 2. Bidirectional FLIP & Pointer/Keyboard Drag Sort
// ============================================================================
// Seconds, CSS pixels and px/s. Evaluate absolute time so a delayed frame
// never feeds a large (or negative) integration step into the next frame.
export function springAt(seconds, position, velocity = 0, target = 0, profile = MOTION.physics) {
  const { stiffness, damping, mass, restSpeed, restDistance } = profile;
  const t = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const decay = damping / (2 * mass);
  const k = stiffness / mass;
  const d = k - decay * decay;
  const x = position - target;
  const b = velocity + decay * x;
  let c, s;
  if (Math.abs(d) < 1e-6) {
    c = Math.exp(-decay * t);
    s = t * c;
  } else if (d > 0) {
    const w = Math.sqrt(d);
    const envelope = Math.exp(-decay * t);
    c = envelope * Math.cos(w * t);
    s = envelope * Math.sin(w * t) / w;
  } else {
    const w = Math.sqrt(-d);
    const slow = Math.exp((-decay + w) * t);
    const fast = Math.exp((-decay - w) * t);
    c = (slow + fast) / 2;
    s = (slow - fast) / (2 * w);
  }
  const offset = x * c + b * s;
  const speed = velocity * c - (decay * velocity + k * x) * s;
  const done = Math.abs(offset) <= restDistance && Math.abs(speed) <= restSpeed;
  return done ? { position: target, velocity: 0, done } : { position: target + offset, velocity: speed, done };
}

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function resistBounds(value, min, max, radius = MOTION.physics.resistance) {
  const edge = clamp(value, min, max);
  const excess = value - edge;
  return edge + excess / (1 + Math.abs(excess) / radius);
}

// Inertial travel, then hand off to the spring at the exact boundary
// crossing (or at the end of the short coast), carrying the derivative.
export function createMotionTrack(position, velocity, {
  min = -Infinity, max = Infinity, snaps = [], profile = MOTION.physics,
} = {}) {
  const { friction, coast, maxSpeed } = profile;
  const v = clamp(velocity, -maxSpeed, maxSpeed);
  const projected = position + v / friction;
  const nearest = snaps.reduce((a, b) => Math.abs(b - projected) < Math.abs(a - projected) ? b : a, snaps[0]);
  const target = clamp(nearest ?? projected, min, max);
  const edge = v > 0 ? max : min;
  const crossing = v ? (edge - position) / v * friction : Infinity;
  const duration = !v || position < min || position > max ? 0 :
    crossing >= 0 && crossing < 1 ? Math.min(coast, -Math.log1p(-crossing) / friction) : coast;
  return seconds => {
    const t = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const speed = v * Math.exp(-friction * Math.min(duration, t));
    const x = position + (v - speed) / friction;
    return t < duration ? { position:x, velocity:speed, done:false }
      : springAt(t - duration, x, speed, target, profile);
  };
}

export function createVelocitySampler() {
  const points = [];
  return (value, time) => {
    const last = points.at(-1);
    if (last && (time < last.time || time - last.time > MOTION.gesture.sampleMs)) points.length = 0;
    if (points.length && time === last.time) points.pop();
    if (points.length > 1 && (value - last.value) * (last.value - points.at(-2).value) < 0) {
      points.splice(0, points.length - 1);
    }
    points.push({value, time});
    while (points.length > 1 && (points.length > 12 || time - points[0].time > MOTION.gesture.sampleMs)) points.shift();
    const dt = time - points[0].time;
    return dt > 0 ? clamp(1000 * (value - points[0].value) / dt, -MOTION.physics.maxSpeed, MOTION.physics.maxSpeed) : 0;
  };
}

// P07 gates enhanced presentation only. It is independent of OS/WebView preferences.
function skipSpatialMotion(view) {
  return prefersReducedMotion(view) || view?.document?.documentElement?.dataset?.p07Ui === "disabled";
}

function lightMotion(view) {
  const hardware = view?.navigator;
  return hardware?.deviceMemory <= 2 || hardware?.hardwareConcurrency <= 2 || hardware?.connection?.saveData === true;
}

const activeFlips = new WeakMap();
const gestureOwners = new WeakMap();

const pullMessages = Object.freeze({
  drag: "pull.drag", armed: "pull.armed", pending: "pull.pending",
  success: "pull.success", error: "pull.error", offline: "pull.offline",
});

// Opt in a mounted, read-only page. Only a confirmed downward touch may
// cancel native scrolling. The page owns the read and reports its real result.
export function attachPullRefresh(page, button, refresh) {
  const doc = page.ownerDocument;
  const view = doc.defaultView;
  const scope = createMotionScope(view);
  const status = doc.createElement("div");
  status.className = "pull-refresh-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  status.innerHTML = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10a8 8 0 1 0-1 7M20 4v6h-6"/></svg><span></span>`;
  const icon = status.firstElementChild;
  const label = status.lastElementChild;
  const buttonMessage = button.dataset.msg;
  page.classList.add("pull-refresh");
  page.append(status);

  const threshold = 88;
  let drag = null, request = null, frame = 0, timer = 0;
  let position = 0, speed = 0;

  function describe(phase) {
    scope.clearTimeout(timer);
    if (phase) status.dataset.phase = phase;
    else delete status.dataset.phase;
    setMessageText(label, pullMessages[phase]);
    const busy = phase === "pending";
    setControlFeedbackState(button, busy ? "pending" : "idle");
    // A keyboard user can refresh from below the fold.
    const belowFold = phase && !["drag", "armed"].includes(phase) && view.scrollY > 0;
    if (belowFold || button.dataset.liveMsg) setMessageText(button, belowFold ? pullMessages[phase] : buttonMessage);
  }

  function paint(offset) {
    position = offset;
    page.style.translate = offset ? `0 ${offset}px` : "";
  }

  function settle(target = 0) {
    view.cancelAnimationFrame(frame);
    icon.style.transform = "";
    const from = position, velocity = speed, start = view.performance.now();
    function tick(now) {
      const sample = springAt((now - start) / 1000, from, velocity, target);
      const reduce = skipSpatialMotion(view);
      const done = sample.done || reduce;
      speed = done ? 0 : sample.velocity;
      paint(reduce ? 0 : Math.max(0, sample.position));
      if (!done) frame = view.requestAnimationFrame(tick);
      else if (!target && !request && !drag?.moving) describe();
    }
    tick(start);
  }

  async function run(source) {
    if (request || scope.disposed) return;
    release();
    const controller = request = new AbortController();
    if (source !== "initial") describe("pending");
    if (source === "touch") settle(16);
    let success = false;
    try {
      success = await refresh(controller.signal);
    } catch (error) {
      // Lazy module loading can fail before the page has its own error UI.
      if (!controller.signal.aborted) console.warn("Refresh unavailable", error.name);
    }
    if (request !== controller) return;
    request = null;
    if (source === "initial" && success) return;
    describe(success ? "success" : view.navigator.onLine === false ? "offline" : "error");
    timer = scope.timeout(() => settle(), success ? 800 : 2200);
  }

  function release() {
    if (gestureOwners.get(doc) === status) gestureOwners.delete(doc);
    drag = null;
  }

  function cancel() {
    const moving = drag?.moving;
    release();
    if (moving) settle();
  }

  function reset(animate = false) {
    release();
    request?.abort();
    request = null;
    if (animate) return settle();
    view.cancelAnimationFrame(frame);
    speed = 0;
    paint(0);
    icon.style.transform = "";
    describe();
  }

  const atTop = () => view.scrollY <= 0 && !doc.body.classList.contains("modal-open") &&
    !page.classList.contains("hidden") && !doc.hidden;

  function start(event) {
    if (event.defaultPrevented || event.touches.length !== 1 || !atTop() || gestureOwners.has(doc)) return;
    const touch = event.touches[0];
    if (touch.clientX < MOTION.gesture.edge || touch.clientX > view.innerWidth - MOTION.gesture.edge) return;
    if (event.target.closest("a,button,input,select,textarea,summary,[contenteditable],[role=button],[draggable=true]")) return;
    // Yield the entire gesture to nested scrollports, even at their boundary.
    for (let node = event.target; node && node !== page; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(view.getComputedStyle(node).overflowY)) return;
    }
    drag = { x: touch.clientX, y: touch.clientY, sample: createVelocitySampler(),
      blocked: Boolean(request) || status.dataset.phase === "success" };
    drag.sample(0, event.timeStamp);
  }

  function move(event) {
    if (!drag) return;
    if (event.touches.length !== 1 || !atTop() || !event.cancelable || event.defaultPrevented) return cancel();
    const touch = event.touches[0];
    const dx = Math.abs(touch.clientX - drag.x);
    const dy = touch.clientY - drag.y;
    if (gestureOwners.get(doc) !== status) {
      if (Math.max(dx, Math.abs(dy)) < MOTION.gesture.distance) return;
      if (dy <= dx || gestureOwners.has(doc)) return cancel();
      gestureOwners.set(doc, status);
    }
    event.preventDefault();
    if (drag.blocked) return;
    drag.moving = true;
    view.cancelAnimationFrame(frame);
    const offset = resistBounds(Math.max(0, dy), 0, 48);
    speed = drag.sample(offset, event.timeStamp);
    drag.armed = dy >= threshold;
    const phase = drag.armed ? "armed" : "drag";
    if (status.dataset.phase !== phase) describe(phase);
    const reduce = skipSpatialMotion(view);
    paint(reduce ? 0 : offset);
    icon.style.transform = reduce ? "" : `rotate(${Math.min(1, dy / threshold) * 270}deg)`;
  }

  scope.listen(page, "touchstart", start, { passive: true });
  scope.listen(page, "touchmove", move, { passive: false });
  scope.listen(page, "touchend", event => {
    if (!drag) return;
    if (!drag.armed || event.touches.length || !atTop() || event.defaultPrevented) return cancel();
    speed = drag.sample(position, event.timeStamp);
    void run("touch");
  });
  scope.listen(page, "touchcancel", cancel);
  scope.listen(doc, "touchstart", e => { if (e.touches.length > 1) cancel(); }, { capture: true, passive: true });
  scope.listen(button, "click", () => { if (!drag?.moving) void run("button"); });
  scope.listen(doc, "keydown", e => {
    if (e.key === "Escape" && (drag || status.dataset.phase)) reset(true);
  });
  scope.listen(view, "blur", cancel);
  scope.listen(view, "resize", cancel);
  scope.listen(view, "pagehide", () => reset());
  scope.listen(doc, "visibilitychange", () => { if (doc.hidden && (drag || status.dataset.phase)) reset(); });
  return {
    load: () => run("initial"),
    dispose() {
      reset();
      scope.dispose();
      page.classList.remove("pull-refresh");
      status.remove();
    },
  };
}

// A swipe can only expose a button. Business actions require a separate click.
// Leave the keyed row's own translate/scale channels to the list layout engine.
export function attachSwipeActions(container, selector, actionFor) {
  const doc = container.ownerDocument;
  const view = doc.defaultView;
  const scope = createMotionScope(view);
  const { distance, edge, fling } = MOTION.gesture;
  let session = null, drag = null, row = null, button = null;
  let offset = 0, width = 0, frame = 0, open = false, blockTap = false;

  function release() {
    if (!drag) return;
    const id = drag.id;
    drag = null;
    if (gestureOwners.get(doc) === container) gestureOwners.delete(doc);
    if (container.hasPointerCapture?.(id)) container.releasePointerCapture(id);
  }

  function reset() {
    if (!row) return;
    release();
    session.dispose();
    if (frame) view.cancelAnimationFrame(frame);
    frame = offset = width = 0;
    open = false;
    const restore = button && doc.activeElement === button ? actionFor(row)?.control : null;
    button?.remove();
    row.removeAttribute("data-swiping");
    row.style.removeProperty("--swipe-x");
    row.style.removeProperty("--swipe-lead");
    row.style.removeProperty("--swipe-inset");
    row.style.removeProperty("--swipe-header-height");
    row = button = session = null;
    restore?.focus({ preventScroll: true });
  }

  function paint(value) {
    offset = value;
    row.style.setProperty("--swipe-x", -value + "px");
    button.style.opacity = String(clamp(value / width, 0, 1));
  }

  function settle(expand, speed = 0) {
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    open = expand;
    button.disabled = true;
    const target = open ? width : 0;
    const finish = () => {
      if (!open) return reset();
      paint(target);
      button.disabled = false;
    };
    if (skipSpatialMotion(view) || lightMotion(view) || offset === target) return finish();
    const track = createMotionTrack(offset, speed, { min: 0, max: width, snaps: [target] });
    const start = view.performance.now();
    function tick(now) {
      frame = 0;
      const sample = track((now - start) / 1000);
      if (sample.done || now - start >= MOTION.reorder) return finish();
      paint(clamp(sample.position, 0, width + 12));
      frame = view.requestAnimationFrame(tick);
    }
    frame = view.requestAnimationFrame(tick);
  }

  function reveal() {
    const action = actionFor(row);
    if (!action) return false;
    button = doc.createElement("button");
    button.type = "button";
    button.className = "swipe-action primary";
    button.textContent = action.label;
    button.disabled = true;
    row.dataset.swiping = "";
    row.append(button);
    width = button.offsetWidth;
    // Measure once, including localized leading badges. Keep the start of the
    // identifying text in view while the rest of the foreground keeps moving.
    const lead = action.text.getBoundingClientRect().left - row.getBoundingClientRect().left - 14;
    if (action.header) row.style.setProperty("--swipe-header-height", action.header.offsetHeight + "px");
    row.style.setProperty("--swipe-lead", lead + "px");
    row.style.setProperty("--swipe-inset", Math.max(0, width - lead) + "px");
    return width > 0;
  }

  function move(event) {
    if (drag?.id !== event.pointerId) return;
    const dx = drag.x - event.clientX;
    const dy = Math.abs(event.clientY - drag.y);
    drag.sample(dx, event.timeStamp);
    if (!drag.active) {
      if (Math.max(Math.abs(dx), dy) < distance) return;
      if (Math.abs(dx) <= dy * 1.35 || (!button && dx < 0)) return reset();
      if (!button && !reveal()) return reset();
      if (frame) view.cancelAnimationFrame(frame);
      frame = 0;
      drag.start = offset;
      drag.active = blockTap = true;
      button.disabled = true;
      container.setPointerCapture(event.pointerId);
    }
    drag.next = resistBounds(drag.start + dx, 0, width, 24);
    if (!frame) {
      frame = view.requestAnimationFrame(() => {
        frame = 0;
        paint(drag.next);
      });
    }
  }

  function end(event) {
    if (drag?.id !== event.pointerId) return;
    const current = drag;
    release();
    if (!current.active) {
      if (!button) return reset();
      blockTap = true;
      return settle(false);
    }
    const dx = current.x - event.clientX;
    const velocity = current.sample(dx, event.timeStamp);
    paint(resistBounds(current.start + dx, 0, width, 24));
    const flick = Math.abs(velocity) >= fling && Math.abs(dx) >= 16;
    settle(flick ? velocity > 0 : offset >= width / 2, velocity);
  }

  function begin(event) {
    blockTap = false;
    if (event.target.closest(".swipe-action")) return;
    const item = event.target.closest(selector);
    if (event.target.closest("button:not([data-swipe-hit]),a,input,select,textarea,[contenteditable]")) {
      blockTap = Boolean(button && item === row);
      return reset();
    }
    if (!item || event.defaultPrevented || event.isPrimary === false || event.button !== 0 ||
        !["touch", "pen"].includes(event.pointerType) || gestureOwners.has(doc) ||
        // The mobile workspace drawer also reserves the first 28 CSS pixels.
        event.clientX <= Math.max(28, edge) || event.clientX >= view.innerWidth - edge) return;
    if (!row) {
      row = item;
      session = createMotionScope(view);
      session.listen(doc, "pointerdown", e => {
        if (drag || !row.contains(e.target)) reset();
      }, true);
      session.listen(doc, "focusin", e => { if (!row.contains(e.target)) reset(); }, true);
      session.listen(doc, "keydown", e => {
        if (e.key === "Escape" && button) {
          e.preventDefault();
          e.stopPropagation();
          reset();
        }
      }, true);
      session.listen(doc, "scroll", e => { if (e.target.contains(row)) reset(); }, true);
      session.listen(doc, "visibilitychange", reset);
      for (const type of ["blur", "resize", "pagehide", "popstate"]) session.listen(view, type, reset);
      session.listen(doc, "pointermove", move, { passive: true });
      // Keep a claimed horizontal flick out of native fling handling. A browser
      // can otherwise consume the following tap to stop a scroll that never ran.
      session.listen(container, "touchmove", e => {
        if (drag?.active && e.cancelable && e.touches.length === 1) e.preventDefault();
      }, { passive: false });
      session.listen(doc, "pointerup", end);
      session.listen(doc, "pointercancel", e => { if (drag?.id === e.pointerId) reset(); });
      session.listen(container, "lostpointercapture", e => {
        if (e.target === container && drag?.id === e.pointerId) reset();
      });
    }
    gestureOwners.set(doc, container);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, sample: createVelocitySampler() };
    drag.sample(0, event.timeStamp);
  }

  scope.listen(container, "pointerdown", begin);
  scope.listen(container, "click", async event => {
    if (blockTap && event.detail) {
      blockTap = false;
    } else if (button && event.target === button && open && !button.disabled) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const action = actionFor(row);
      const trigger = button;
      if (!action) return reset();
      if (action.run) {
        // Keep the pending button over the original row so a second tap
        // cannot hit a different control underneath it.
        action.control.focus({ preventScroll: true });
        try { await action.run(trigger); }
        finally { if (button === trigger) reset(); }
      } else {
        reset();
        action.control.focus({ preventScroll: true });
        action.control.click();
      }
      return;
    } else if (button && row.contains(event.target) && event.detail) {
      reset();
    } else {
      if (button) reset();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  scope.add(reset);
  return {
    reset,
    // Preserve an unchanged keyed row through background reconciliation.
    reconcile() { if (row && (!container.contains(row) || !actionFor(row))) reset(); },
    dispose: () => scope.dispose(),
  };
}

function resolveView(container, explicitView) {
  return explicitView || container?.ownerDocument?.defaultView || globalThis.window;
}

function defaultKey(element, index) {
  return element?.dataset?.flipKey || element?.dataset?.workspaceKey || element?.id || `__idx_${index}`;
}

function readRects(container, selector, getKey, list, scrollport, win) {
  const result = new Map();
  const elements = container?.querySelectorAll?.(selector) || [];
  let start = 0;
  let top = -Infinity, bottom = Infinity;
  let origin;
  if (list && elements.length) {
    // Opt-in, single-column lists only. Intersect the list's own scrollport
    // with the window, then seek past the prefix instead of measuring every row.
    origin = container.getBoundingClientRect();
    const bounds = scrollport ? scrollport.getBoundingClientRect() : origin;
    top = Math.max(0, bounds.top);
    bottom = Math.min(win.innerHeight, bounds.bottom);
    if (top >= bottom) return result;
    let end = elements.length;
    while (end - start > MOTION.visibleLimit) {
      const mid = (start + end) >>> 1;
      if (elements[mid].getBoundingClientRect().bottom <= top) start = mid + 1;
      else end = mid;
    }
  }
  for (let index = start; index < elements.length; index++) {
    const element = elements[index];
    if (element.hidden || element.classList?.contains?.("hidden")) continue;
    const rect = element.getBoundingClientRect?.();
    if (!rect || !(rect.width || rect.height) || rect.bottom <= top) continue;
    if (list && (rect.top >= bottom || result.size >= MOTION.visibleLimit)) break;
    const key = getKey(element, index);
    // Scroll and sibling controls can move the entire list between passes.
    // Only interpolate the displacement inside the list.
    if (key != null) result.set(key, { element, index, rect: list ? {
      left:rect.left-origin.left, top:rect.top-origin.top, width:rect.width, height:rect.height,
    } : rect });
  }
  return result;
}

export function cancelFlip(element) {
  activeFlips.get(element)?.cancel();
}

export function cancelFlips(container, selector = ":scope > *") {
  for (const el of container?.querySelectorAll?.(selector) || []) cancelFlip(el);
}

export function captureFlipSnapshot(container, { selector = ":scope > *", getKey = defaultKey, list = false, scrollport, view } = {}) {
  const win = resolveView(container, view);
  const snapshot = list && (skipSpatialMotion(win) || win?.document?.hidden)
    ? new Map() : readRects(container, selector, getKey, list, scrollport, win);
  for (const entry of snapshot.values()) {
    const state = activeFlips.get(entry.element);
    if (state) Object.assign(entry, state.sample());
  }
  // Never interleave a cancellation/style write with First measurements.
  cancelFlips(container, list ? ":scope > [data-flip-moving]" : selector);
  return snapshot;
}

function flipTrack(offset, velocity, duration, coast) {
  // Normalize the physical clock to the inherited interaction duration.
  const rate = MOTION.container / duration;
  const track = coast ? createMotionTrack(offset, velocity / rate, { snaps: [0] })
    : t => springAt(t, offset, velocity / rate);
  return ms => {
    const state = track(ms * rate / 1000);
    return { position: state.position, velocity: state.velocity * rate };
  };
}

export function playFlipSnapshot(container, before, {
  selector = ":scope > *", getKey = defaultKey, duration = MOTION.container,
  scale = true, animateEnter = true, doubleRaf = false, view = null, easing,
  list = false, scrollport, exit,
} = {}) {
  const win = resolveView(container, view);
  const running = new Set();
  const scope = createMotionScope(win);
  let resolve;
  const finished = new Promise(done => { resolve = done; });
  function finish() {
    if (running.size) return;
    scope.dispose();
    resolve();
  }
  function cancel() {
    for (const state of running) state.cancel();
    finish();
  }
  const control = { animatedCount:0, cancel, finished };
  if (skipSpatialMotion(win) || win?.document?.hidden || duration <= 0) {
    cancel();
    return control;
  }
  const light = lightMotion(win) || (list && container.childElementCount >= MOTION.visibleLimit * 2);
  const lastRects = readRects(container, selector, getKey, list, scrollport, win);
  const sharedRows = list && before?.size && [...lastRects.keys()].some(key => before.has(key));
  const plans = [];
  for (const [key, {element, rect:last}] of lastRects) {
    if (typeof element.animate !== "function") continue;
    const prior = before?.get(key);
    if (!prior && !animateEnter) continue;
    const first = prior?.rect;
    const resize = first && scale && !light && last.width && last.height;
    const dw = resize ? first.width - last.width : 0;
    const dh = resize ? first.height - last.height : 0;
    const dx = first ? first.left - last.left + dw / 2 : 0;
    const dy = first ? first.top - last.top + dh / 2 : MOTION.distance;
    const opacity = prior?.opacity ?? (first ? 1 : list && !sharedRows ? 0.68 : 0);
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dw), Math.abs(dh)) < 0.5 && opacity === 1 &&
        !prior?.vx && !prior?.vy) continue;
    // Leave rows outside both viewports in their authoritative layout.
    if (lastRects.size > MOTION.visibleLimit && (last.top > win.innerHeight && (!first || first.top > win.innerHeight) ||
        last.bottom < 0 && (!first || first.bottom < 0))) continue;
    // Let neighbours open a gap before exposing text or amounts in new rows.
    const delay = sharedRows && !first ? MOTION.pressed : 0;
    const ms = Math.max(1, (light ? MOTION.fast : first ? duration : Math.min(duration, MOTION.drop)) - delay);
    // An interrupted neighbour must not coast away from its new target.
    const velocity = (delta, speed = 0) => prior?.release || delta * speed < 0 ? speed : 0;
    const x = flipTrack(dx, velocity(dx, prior?.vx), ms, prior?.release);
    const y = flipTrack(dy, velocity(dy, prior?.vy), ms, prior?.release);
    const progress = flipTrack(1000, 0, ms, false);
    const steps = light || easing ? 1 : Math.ceil(ms / MOTION.sampleMs);
    const frames = [];
    const independent = element.style && "translate" in element.style;
    for (let i = 0; i <= steps; i++) {
      const time = ms * i / steps;
      const factor = i === steps ? 0 : progress(time).position / 1000;
      const tx = (i === steps ? 0 : x(time).position).toFixed(2);
      const ty = (i === steps ? 0 : y(time).position).toFixed(2);
      const frame = independent ? { translate: tx + "px " + ty + "px" }
        : { transform: `translate3d(${tx}px, ${ty}px, 0)` };
      if (dw || dh) frame.scale = `${1 + factor * dw / last.width} ${1 + factor * dh / last.height}`;
      if (opacity !== 1) frame.opacity = clamp(1 - (1 - opacity) * factor, 0, 1);
      frames.push(frame);
    }
    plans.push({element, frames, ms, x, y, opacity, delay});
  }
  // Exit only detached rows explicitly approved by the business owner. No
  // clone, no hit target, no delay to reconciliation or to the next update.
  if (list && exit && before?.size) {
    for (const [key, {element, rect}] of before) {
      if (element.isConnected || lastRects.has(key) || typeof element.animate !== "function" ||
          !("inert" in element) || !exit(key, element)) continue;
      plans.push({element, ms:MOTION.fast, exiting:true,
        left:rect.left + container.scrollLeft - container.clientLeft,
        top:rect.top + container.scrollTop - container.clientTop, rect,
        frames:[{opacity:1}, {opacity:0,offset:0.5}, {opacity:0}]});
    }
  }
  // WAAPI owns only visual deltas. Never clear/restore the layout transform.
  for (const {element, frames, ms, x, y, opacity, delay = 0, exiting, left, top, rect} of plans) {
    cancelFlip(element);
    if (exiting) {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
      element.removeAttribute("data-workspace-key");
      element.dataset.flipExit = "";
      Object.assign(element.style, { position:"absolute", pointerEvents:"none", left:left+"px", top:top+"px",
        width:rect.width+"px", height:rect.height+"px", overflow:"hidden" });
      container.prepend(element);
    }
    const animation = element.animate(frames, {
      duration: ms, delay, easing: easing || (light ? MOTION.easing : "linear"), fill:"backwards", composite: exiting || "translate" in frames[0] ? "replace" : "add",
    });
    let raf = null;
    const state = {
      sample() {
        if (exiting) return {};
        const time = Math.max(0, (animation.currentTime || 0) - delay);
        return { vx:x(time).velocity, vy:y(time).velocity,
          opacity: opacity === 1 ? 1 : Number(win.getComputedStyle(element).opacity) };
      },
      cancel() {
        if (!running.delete(state)) return;
        if (raf !== null) win.cancelAnimationFrame(raf);
        animation.cancel();
        activeFlips.delete(element);
        element.removeAttribute?.("data-flip-moving");
        if (exiting) element.remove();
        finish();
      },
    };
    running.add(state);
    activeFlips.set(element, state);
    element.setAttribute?.("data-flip-moving", "true");
    animation.finished.then(state.cancel, state.cancel);
    if (doubleRaf && win?.requestAnimationFrame && animation.pause) {
      animation.pause();
      raf = win.requestAnimationFrame(() => {
        raf = win.requestAnimationFrame(() => { raf = null; animation.play(); });
      });
    }
  }
  control.animatedCount = running.size;
  if (running.size) {
    scope.listen(win, "pagehide", cancel);
    scope.listen(win?.document, "visibilitychange", () => { if (win.document.hidden) cancel(); });
    scope.listen(win?.matchMedia?.("(prefers-reduced-motion: reduce)"), "change", cancel);
  } else finish();
  return control;
}

/**
 * Convenience wrapper: First -> mutateFn() -> Last -> Invert -> Play.
 */
export function flipLayout(container, mutateFn, options = {}) {
  const before = captureFlipSnapshot(container, options);
  mutateFn?.();
  return playFlipSnapshot(container, before, options);
}

// Only surface paint and a public label travel. The live destination owns
// layout, focus, hit testing, and all application data from the first frame.
export function createSharedTransition(view = globalThis.window) {
  let active;
  function cancel() {
    active?.scope.dispose();
    active = null;
  }

  function measure(surface, label) {
    if (!surface?.isConnected || !surface.animate || skipSpatialMotion(view) ||
        view.document.hidden || lightMotion(view) || !("scale" in surface.style)) return null;
    const rect = surface.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.right <= 0 || rect.bottom <= 0 ||
        rect.left >= view.innerWidth || rect.top >= view.innerHeight) return null;
    const {visibility, backgroundColor, borderColor, boxShadow, borderTopLeftRadius} = view.getComputedStyle(surface);
    if (visibility !== "visible") return null;
    const radius = Math.min(parseFloat(borderTopLeftRadius) || 0, rect.width / 2, rect.height / 2);
    const paint = {backgroundColor, borderColor, boxShadow,
      borderRadius: 100 * radius / rect.width + "% / " + 100 * radius / rect.height + "%"};
    const result = {rect, paint};
    if (label?.textContent) {
      const range = view.document.createRange();
      range.selectNodeContents(label);
      const lines = range.getClientRects();
      if (lines.length === 1 && lines[0].width && lines[0].height && lines[0].width <= rect.width) {
        const {color, font, letterSpacing} = view.getComputedStyle(label);
        result.title = {text:label.textContent, rect:lines[0], color, font, letterSpacing};
      }
    }
    return result;
  }

  function capture(key, surface, label) {
    const first = measure(surface, label);
    if (first && active?.key === key) {
      // Reversal starts at the presented bounds, before cancelling the old FLIP.
      const {layer, box, title} = active;
      const {backgroundColor, borderColor, borderRadius, boxShadow, opacity} = view.getComputedStyle(box);
      const snapshot = captureFlipSnapshot(layer);
      first.rect = snapshot.get("box").rect;
      first.paint = {backgroundColor, borderColor, borderRadius, boxShadow};
      first.opacity = Number(opacity);
      if (first.title && title) first.title.rect = snapshot.get("title").rect;
    }
    cancel();
    return first && {...first, key};
  }

  function play(first, surface, label, returning = false) {
    cancel();
    if (!first) return;
    const last = measure(surface, label);
    if (!last) return;
    const doc = view.document;
    const scope = createMotionScope(view);
    const duration = returning ? MOTION.page : MOTION.reorder;
    const easing = MOTION.easing;
    const layer = doc.createElement("div");
    layer.dataset.sharedTransition = "";
    layer.inert = true;
    layer.setAttribute("aria-hidden", "true");
    Object.assign(layer.style, {position:"fixed", inset:"0", pointerEvents:"none", overflow:"hidden", zIndex:"4"});
    const before = new Map();
    function part(key, start, end, styles) {
      const node = doc.createElement("div");
      node.dataset.flipKey = key;
      Object.assign(node.style, {position:"absolute", left:end.left+"px", top:end.top+"px",
        width:end.width+"px", height:end.height+"px", ...styles});
      layer.append(node);
      before.set(key, {rect:start});
      return node;
    }
    const box = part("box", first.rect, last.rect, {boxSizing:"border-box", border:"1px solid", ...last.paint});
    let title;
    if (first.title && first.title.text === last.title?.text) {
      const {font, letterSpacing, color, text} = last.title;
      title = part("title", first.title.rect, last.title.rect, {font, letterSpacing, color,
        display:"grid", placeContent:"center", whiteSpace:"nowrap"});
      title.textContent = text;
    }
    doc.body.append(layer);
    active = {key:first.key, scope, layer, box, title};
    scope.add(() => layer.remove());
    const finish = () => { if (active?.scope === scope) cancel(); };
    const animate = (node, frames) => scope.trackAnimation(node.animate(frames, {duration, easing}));
    try {
      const flip = playFlipSnapshot(layer, before, {duration, easing});
      scope.add(flip.cancel);
      animate(box, [{...first.paint, opacity:first.opacity ?? (returning ? 0.32 : 1)},
        {...last.paint, opacity:0.52, offset:0.68}, {...last.paint, opacity:0}]);
      if (title) {
        // Keep glyph metrics fixed. Interpolating font weight relayouts every frame.
        animate(title, [{color:first.title.color, opacity:1}, {opacity:1, offset:0.94}, {opacity:0}]);
        animate(label, [{opacity:0}, {opacity:0, offset:0.94}, {opacity:1}]);
      }
      const reveal = animate(surface, [{opacity:returning ? 0.72 : 0.42}, {opacity:1}]);
      reveal.finished.then(finish, finish);
    } catch {
      // Partial WAAPI implementations can reject individual properties.
      finish();
      return;
    }
    const {scrollX, scrollY} = view;
    scope.listen(view, "scroll", () => {
      if (scrollX !== view.scrollX || scrollY !== view.scrollY) finish();
    }, {passive:true});
    scope.listen(view, "resize", finish);
    scope.listen(view, "pagehide", finish);
    scope.listen(doc, "visibilitychange", finish);
    scope.listen(doc, "aeris-language-change", finish);
    scope.listen(view.matchMedia?.("(prefers-reduced-motion: reduce)"), "change", finish);
    if (view.ResizeObserver) {
      const observer = new view.ResizeObserver(() => {
        const rect = surface.getBoundingClientRect();
        if (!surface.isConnected || Math.abs(rect.width - last.rect.width) > 1 ||
            Math.abs(rect.height - last.rect.height) > 1) finish();
      });
      observer.observe(surface);
      scope.add(() => observer.disconnect());
    }
    scope.timeout(finish, duration + MOTION.fast);
  }

  return {capture, play, cancel};
}

/**
 * Pointer-based drag-and-drop sorting controller with live FLIP sibling displacement,
 * pointercancel/Escape revert, and zero layout-thrashing during move.
 */
export function createDragSortController(container, {
  itemSelector = "[data-flip-key]",
  handleSelector = "[data-drag-handle]",
  getKey = defaultKey,
  onOrderChange = null,
  onDragStateChange = null,
  axis = "auto",
  threshold = MOTION.gesture.distance,
  view = null,
} = {}) {
  if (!container?.addEventListener) return { dispose() {}, cancel() {} };
  const hostView = resolveView(container, view);
  const doc = container.ownerDocument || globalThis.document;
  let drag = null;
  let rafId = null;
  const scope = createMotionScope(hostView);
  const options = {selector:itemSelector, getKey, scale:false, animateEnter:false, view:hostView};
  const getItems = () => [...container.querySelectorAll(itemSelector)];
  const isEditable = target => Boolean(target?.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));

  function release(current) {
    drag = null;
    gestureOwners.delete(doc);
    if (rafId !== null) hostView.cancelAnimationFrame(rafId);
    rafId = null;
    if (container.hasPointerCapture?.(current.pointerId)) container.releasePointerCapture(current.pointerId);
    if (!current.moved) return;
    current.item.style.translate = current.translate;
    current.item.style.width = current.widthStyle;
    current.item.removeAttribute("data-dragging");
    container.removeAttribute("data-drag-active");
  }

  function cancelDrag(animate = true) {
    if (!animate) cancelFlips(container, itemSelector);
    if (!drag) return;
    const current = drag;
    const before = animate && current.moved ? captureFlipSnapshot(container, options) : null;
    release(current);
    if (!current.moved) return;
    // Only the dragged node ever moved. Keep hidden and unrelated siblings in place.
    if (current.item.parentNode === container && current.item.nextElementSibling !== current.anchor) {
      container.insertBefore(current.item, current.anchor?.parentNode === container ? current.anchor : null);
    }
    if (before) playFlipSnapshot(container, before, {...options, duration:MOTION.sheet});
    if (animate && current.focused && current.handle.isConnected) current.handle.focus({preventScroll:true});
    onDragStateChange?.({ dragging:false, cancelled:true, key:current.key });
  }

  function scrollParent() {
    for (let node = container.parentElement; node; node = node.parentElement) {
      if (node.scrollHeight > node.clientHeight && /auto|scroll/.test(hostView.getComputedStyle(node).overflowY)) return node;
    }
    return doc.scrollingElement;
  }

  // Hit slots are layout positions, never the moving faces of the cards.
  // Keep them relative to the grid so a scroll cannot replay a previous hit.
  function measureSlots() {
    const grid = container.getBoundingClientRect();
    const before = captureFlipSnapshot(container, options);
    before.delete(drag.key);
    const slots = readRects(container, itemSelector, getKey);
    drag.slots = [...slots.values()].map(({rect}) => ({
      x:rect.left-grid.left, y:rect.top-grid.top, width:rect.width, height:rect.height,
    }));
    drag.index = getItems().indexOf(drag.item);
    drag.port = scrollParent();
    playFlipSnapshot(container, before, {...options, duration:MOTION.sheet});
  }

  function autoScroll(y, time) {
    const port = drag.port;
    if (!port || axis === "x") return;
    const bounds = port === doc.scrollingElement ? {top:0,bottom:hostView.innerHeight} : port.getBoundingClientRect();
    const edge = 56;
    const strength = clamp((y - Math.min(hostView.innerHeight,bounds.bottom) + edge) / edge, 0, 1)
      - clamp((Math.max(0,bounds.top) + edge - y) / edge, 0, 1);
    const dt = clamp(time - (drag.lastFrame ?? time - 16), 1, 32);
    drag.lastFrame = time;
    if (!strength) return;
    const prior = port.scrollTop;
    port.scrollBy({top: Math.sign(strength) * Math.max(1, dt * .72 * strength ** 2), behavior:"instant"});
    if (prior !== port.scrollTop) rafId = hostView.requestAnimationFrame(updateDragFrame);
  }

  function updateDragFrame(time) {
    rafId = null;
    if (!drag?.moved) return;
    if (!drag.slots) measureSlots();
    const {item, latestX:x, latestY:y} = drag;
    if (time !== undefined) autoScroll(y, time);
    const grid = container.getBoundingClientRect();
    const inside = (p, start, size) => {
      const inset = Math.min(18, size * .12);
      return p >= start + inset && p <= start + size - inset;
    };
    const index = drag.slots.findIndex(s =>
      (axis === "y" || inside(x-grid.left,s.x,s.width)) &&
      (axis === "x" || inside(y-grid.top,s.y,s.height)));
    if (index >= 0 && index !== drag.index) {
      const items = getItems();
      const target = items[index];
      if (!target || items[drag.index] !== item) return cancelDrag(false);
      const anchor = index < drag.index ? target : target.nextElementSibling;
      const before = captureFlipSnapshot(container, options);
      before.delete(drag.key);
      if (container.moveBefore) container.moveBefore(item, anchor);
      else container.insertBefore(item, anchor);
      drag.index = index;
      playFlipSnapshot(container, before, {...options, duration:MOTION.sheet});
    }
    const rect = item.getBoundingClientRect();
    const bound = skipSpatialMotion(hostView) ? clamp : resistBounds;
    // Bound the grip, not the opposite edge of a variable-width card.
    drag.tx = axis === "y" ? 0 : drag.tx + bound(x,grid.left,grid.right) - drag.grabX - rect.left;
    drag.ty = axis === "x" ? 0 : drag.ty + bound(y,grid.top,grid.bottom) - drag.grabY - rect.top;
    item.style.translate = drag.tx + "px " + drag.ty + "px";
  }

  function invalidateSlots(event) {
    if (!drag) return;
    if (event.type === "resize") drag.slots = null;
    if (drag.moved && rafId === null && hostView.requestAnimationFrame) {
      rafId = hostView.requestAnimationFrame(updateDragFrame);
    }
  }

  function onPointerDown(event) {
    if (gestureOwners.has(doc) || event.defaultPrevented || event.button !== 0 || event.isPrimary === false) return;
    const handle = event.target?.closest?.(handleSelector || itemSelector);
    const item = handle?.closest(itemSelector);
    if (!item || item.parentNode !== container || isEditable(event.target)) return;
    if (!handleSelector && event.target?.closest?.("button, a")) return;
    if (event.pointerType === "touch" && (event.clientX < MOTION.gesture.edge ||
        event.clientX > hostView.innerWidth - MOTION.gesture.edge)) return;
    const rect = item.getBoundingClientRect();
    gestureOwners.set(doc, container);
    const initialOrder = getItems();
    const sampleX = createVelocitySampler(), sampleY = createVelocitySampler();
    sampleX(event.clientX, event.timeStamp);
    sampleY(event.clientY, event.timeStamp);
    drag = {
      item, handle, initialOrder, anchor:item.nextElementSibling, key:getKey(item, initialOrder.indexOf(item)),
      pointerId:event.pointerId, startX:event.clientX, startY:event.clientY,
      grabX:event.clientX-rect.left, grabY:event.clientY-rect.top,
      tx:0, ty:0, widthStyle:item.style.width, width:rect.width, translate:item.style.translate, sampleX, sampleY,
    };
    if (handleSelector && event.pointerType !== "touch") event.preventDefault();
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    drag.latestX = event.clientX;
    drag.latestY = event.clientY;
    const vx = drag.sampleX(event.clientX, event.timeStamp);
    const vy = drag.sampleY(event.clientY, event.timeStamp);
    if (!drag.moved) {
      const distance = Math.hypot(dx,dy);
      if (distance < threshold && (distance < threshold/2 || Math.hypot(vx,vy) < MOTION.gesture.fling)) return;
      const direction = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if ((axis === "x" || axis === "y") && direction !== axis) return cancelDrag();
      // Capture on the stable container, never on a node that may be reparented.
      try { container.setPointerCapture?.(event.pointerId); }
      catch (error) {
        if (error.name !== "NotFoundError") throw error;
        return cancelDrag();
      }
      drag.focused = doc.activeElement === drag.handle;
      drag.moved = true;
      drag.item.style.width = drag.width + "px";
      drag.item.setAttribute("data-dragging","true");
      container.setAttribute("data-drag-active","true");
      onDragStateChange?.({dragging:true, key:drag.key, direction});
    }
    if (!hostView.requestAnimationFrame) updateDragFrame();
    else if (rafId === null) rafId = hostView.requestAnimationFrame(updateDragFrame);
  }

  function onPointerEnd(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (event.type !== "pointerup") {
      if (event.type !== "lostpointercapture" || event.target === container) cancelDrag();
      return;
    }
    if (!drag.moved) return release(drag);
    if (rafId !== null || drag.latestX !== event.clientX || drag.latestY !== event.clientY) {
      if (rafId !== null) hostView.cancelAnimationFrame(rafId);
      drag.latestX = event.clientX;
      drag.latestY = event.clientY;
      updateDragFrame();
    }
    if (!drag) return;
    const current = drag;
    const before = captureFlipSnapshot(container, options);
    const entry = before.get(current.key);
    if (entry && !lightMotion(hostView)) {
      entry.release = true;
      entry.vx = axis === "y" ? 0 : current.sampleX(event.clientX,event.timeStamp);
      entry.vy = axis === "x" ? 0 : current.sampleY(event.clientY,event.timeStamp);
    }
    release(current);
    const items = getItems();
    const changed = items.some((node,i) => current.initialOrder[i] !== node);
    if (changed) onOrderChange?.(items.map((node,i)=>getKey(node,i)), {trigger:"pointer", key:current.key});
    playFlipSnapshot(container, before, {...options, scale:true, duration:MOTION.drop});
    if (current.focused && current.handle.isConnected) current.handle.focus({preventScroll:true});
    onDragStateChange?.({dragging:false, cancelled:false, committed:changed, key:current.key});
  }

  function resolveKeyboardDelta(key, items) {
    const normalizedAxis = String(axis || container.dataset?.sortAxis || "auto").toLowerCase();
    const hasHorizontalLayout = () => {
      if (normalizedAxis === "x" || normalizedAxis === "both") return true;
      if (normalizedAxis === "y" || items.length < 2) return false;
      const firstRect = items[0]?.getBoundingClientRect?.();
      if (!firstRect || (!firstRect.width && !firstRect.height)) return false;
      const rowTol = Math.max(8, (firstRect.height || 16) * 0.5);
      return items.slice(1).some((sibling) => {
        const rect = sibling.getBoundingClientRect?.();
        return rect && Math.abs(rect.top - firstRect.top) < rowTol && Math.abs(rect.left - firstRect.left) > 4;
      });
    };

    if (key === "ArrowUp") return normalizedAxis === "x" ? 0 : -1;
    if (key === "ArrowDown") return normalizedAxis === "x" ? 0 : 1;
    if (key === "ArrowLeft") return hasHorizontalLayout() ? -1 : 0;
    if (key === "ArrowRight") return hasHorizontalLayout() ? 1 : 0;
    return 0;
  }

  function onContainerKeyDown(event) {
    if (gestureOwners.has(doc) || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (isEditable(event.target)) return;
    const handle = handleSelector
      ? event.target?.closest?.(handleSelector)
      : event.target?.closest?.(itemSelector);
    if (!handle || !container.contains(handle)) return;
    const item = handle.closest?.(itemSelector);
    if (!item || !container.contains(item) || item.parentNode !== container) return;
    if (!handleSelector && event.target !== item && event.target?.closest?.("button, a")) return;

    const items = getItems();
    const delta = resolveKeyboardDelta(event.key, items);
    if (!delta) return;

    const currentIndex = items.indexOf(item);
    const nextIndex = currentIndex + delta;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= items.length) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    const focusTarget = handle.matches?.("button, [tabindex], a") || event.target === handle ? event.target : item;
    flipLayout(container, () => {
      const targetSibling = items[nextIndex];
      if (!targetSibling || targetSibling === item) return;
      container.insertBefore(item, delta < 0 ? targetSibling : targetSibling.nextElementSibling);
    }, {
      selector: itemSelector,
      getKey,
      duration: MOTION.drop,
      scale: false,
      animateEnter: false,
      view: hostView,
    });
    if (doc?.activeElement !== focusTarget) {
      focusTarget?.focus?.({ preventScroll: true });
    }
    const orderedKeys = getItems().map((node, index) => getKey(node, index));
    const movedKey = getKey(item, nextIndex);
    onOrderChange?.(orderedKeys, { trigger: "keyboard", key: event.key, movedKey, index: nextIndex });
  }

  function onKeyDown(event) {
    if (event.key === "Escape" && drag) {
      event.preventDefault();
      cancelDrag(true);
    }
  }

  scope.listen(hostView, "scroll", invalidateSlots, true);
  scope.listen(hostView, "resize", invalidateSlots);
  scope.listen(hostView, "blur", () => cancelDrag());
  scope.listen(hostView, "pagehide", () => cancelDrag(false));
  scope.listen(doc, "visibilitychange", () => { if (doc.hidden) cancelDrag(false); });
  scope.listen(container, "pointerdown", onPointerDown);
  scope.listen(container, "keydown", onContainerKeyDown);
  scope.listen(container, "lostpointercapture", onPointerEnd);
  scope.listen(doc, "pointermove", onPointerMove);
  scope.listen(doc, "pointerup", onPointerEnd);
  scope.listen(doc, "pointercancel", onPointerEnd);
  scope.listen(doc, "keydown", onKeyDown);
  return {
    cancel: () => cancelDrag(true),
    reset: () => cancelDrag(false),
    dispose() {
      cancelDrag(false);
      scope.dispose();
    },
  };
}

// ============================================================================
// 3. Bounded Toast Queue Manager
// ============================================================================
const DEFAULT_DURATIONS = Object.freeze({
  pending: 4800,
  info: 3200,
  success: 3200,
  warning: 4800,
  error: 6500,
});

const TONE_LABELS = Object.freeze({
  get pending() { return t('feedbackUI.pending'); },
  get info() { return t('feedbackUI.info'); },
  get success() { return t('feedbackUI.done'); },
  get warning() { return t('feedbackUI.warning'); },
  get error() { return t('feedbackUI.error'); },
});

const VALID_TONES = new Set(Object.keys(TONE_LABELS));
const toneIcons = {info:"ⓘ", success:"✓", warning:"⚠︎", error:"⊗", pending:"◷"};
const sharedManagers = new WeakMap();

export function createToastManager({
  doc = globalThis.document,
  view = doc?.defaultView || globalThis.window,
  containerParent = null,
  maxVisible = 2,
  maxQueue = 12,
  durations = DEFAULT_DURATIONS,
} = {}) {
  if (!doc?.createElement) {
    return {
      show: () => null,
      dismiss: () => {},
      dismissByKey: () => {},
      clear: () => {},
      invalidateContext: () => 0,
      getContextToken: () => 0,
      setContextToken: () => 0,
      dispose: () => {},
      snapshot: () => ({ visible: [], queued: [], contextToken: 0 }),
    };
  }

  let seq = 0;
  let contextToken = 0;
  let disposed = false;
  const visible = [];
  const queue = [];
  const timers = new Map();
  let region = null;
  let listNode = null;
  let politeLive = null;
  let assertiveLive = null;

  function ensureRegion() {
    if (region && region.isConnected) return region;
    const parent = containerParent || doc.body || doc.documentElement;
    if (!parent) return null;
    region = doc.createElement("aside");
    region.className = "ds-toast-region";
    region.setAttribute("role", "region");
    region.setAttribute("aria-label", t('feedbackUI.region'));

    listNode = doc.createElement("div");
    listNode.className = "ds-toast-stack";

    politeLive = doc.createElement("div");
    politeLive.className = "ds-sr-only";
    politeLive.setAttribute("role", "status");
    politeLive.setAttribute("aria-live", "polite");
    politeLive.setAttribute("aria-atomic", "true");

    assertiveLive = doc.createElement("div");
    assertiveLive.className = "ds-sr-only";
    assertiveLive.setAttribute("role", "alert");
    assertiveLive.setAttribute("aria-live", "assertive");
    assertiveLive.setAttribute("aria-atomic", "true");

    region.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const focusedToast = event.target?.closest?.("[data-toast-id]");
      const id = focusedToast?.dataset?.toastId;
      if (!id) return;
      event.preventDefault();
      event.stopPropagation?.();
      dismiss(id, { restoreSiblingFocus: true });
    });

    region.append(listNode, politeLive, assertiveLive);
    parent.append(region);
    return region;
  }

  function announce(tone, message) {
    const target = tone === "error" ? assertiveLive : politeLive;
    if (!target) return;
    target.textContent = "";
    const text = `${TONE_LABELS[tone] || t('feedbackUI.info')}：${message}`;
    if (typeof view?.queueMicrotask === "function") {
      view.queueMicrotask(() => { if (!disposed && target) target.textContent = text; });
    } else {
      target.textContent = text;
    }
  }

  function clearTimer(id) {
    const entry = timers.get(id);
    if (!entry) return;
    if (entry.timerId) view?.clearTimeout?.(entry.timerId);
    timers.delete(id);
  }

  function startTimer(entry) {
    clearTimer(entry.id);
    if (entry.sticky || !Number.isFinite(entry.remainingMs) || entry.remainingMs <= 0) return;
    const startedAt = view?.performance?.now ? view.performance.now() : Date.now();
    const timerId = view?.setTimeout?.(() => {
      timers.delete(entry.id);
      dismiss(entry.id);
    }, entry.remainingMs);
    timers.set(entry.id, { timerId, startedAt });
  }

  function pauseTimer(entry) {
    const active = timers.get(entry.id);
    if (!active) return;
    const now = view?.performance?.now ? view.performance.now() : Date.now();
    const elapsed = Math.max(0, now - active.startedAt);
    entry.remainingMs = Math.max(400, entry.remainingMs - elapsed);
    clearTimer(entry.id);
  }

  function renderToastNode(entry) {
    const item = doc.createElement("article");
    item.className = "ds-toast";
    item.dataset.toastId = entry.id;
    item.dataset.tone = entry.tone;
    item.setAttribute("role", "group");
    item.setAttribute("aria-label", TONE_LABELS[entry.tone] || t('feedbackUI.info'));

    const badge = doc.createElement("span");
    badge.className = "ds-toast-tone";
    const icon = doc.createElement("span");
    icon.setAttribute("aria-hidden","true");
    icon.textContent = toneIcons[entry.tone];
    badge.textContent = TONE_LABELS[entry.tone];
    badge.append(icon);

    const body = doc.createElement("div");
    body.className = "ds-toast-body";
    const text = doc.createElement("p");
    text.className = "ds-toast-message";
    text.textContent = entry.message;
    body.append(text);

    const countBadge = doc.createElement("span");
    countBadge.className = "ds-toast-repeat";
    countBadge.hidden = entry.count <= 1;
    countBadge.textContent = `×${entry.count}`;
    body.append(countBadge);

    if (entry.actionLabel && typeof entry.onAction === "function") {
      const actionBtn = doc.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "ds-toast-action button-ghost";
      actionBtn.textContent = entry.actionLabel;
      actionBtn.addEventListener("click", () => {
        try { entry.onAction(); } finally { dismiss(entry.id, { restoreSiblingFocus: true }); }
      });
      body.append(actionBtn);
    }

    const closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ds-toast-close";
    closeBtn.setAttribute("aria-label", t('feedbackUI.dismiss',{a:TONE_LABELS[entry.tone] || '',b:entry.message}).slice(0, 80));
    closeBtn.textContent = t('feedbackUI.close');
    closeBtn.addEventListener("click", () => dismiss(entry.id, { restoreSiblingFocus: true }));

    item.addEventListener("pointerenter", () => pauseTimer(entry));
    item.addEventListener("pointerleave", () => {
      if (visible.includes(entry) && !entry.leaving) startTimer(entry);
    });
    item.addEventListener("focusin", () => pauseTimer(entry));
    item.addEventListener("focusout", (event) => {
      if (!item.contains(event.relatedTarget) && visible.includes(entry) && !entry.leaving) {
        startTimer(entry);
      }
    });

    item.append(badge, body, closeBtn);
    entry.node = item;
    entry.textNode = text;
    entry.countNode = countBadge;
    return item;
  }

  function mountEntry(entry) {
    ensureRegion();
    if (!listNode) return;
    const node = renderToastNode(entry);
    visible.push(entry);
    listNode.append(node);
    announce(entry.tone, entry.message);
    if (!prefersReducedMotion(view) && typeof node.animate === "function") {
      entry.enterAnim = node.animate(
        [
          { opacity: 0, transform: "translate3d(0, -10px, 0)" },
          { opacity: 1, transform: "translate3d(0, 0, 0)" },
        ],
        { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" },
      );
      entry.enterAnim?.finished?.catch?.(() => {});
    }
    startTimer(entry);
  }

  function flushQueue() {
    while (!disposed && visible.length < maxVisible && queue.length > 0) {
      const errIdx = queue.findIndex((item) => item.tone === "error");
      const next = queue.splice(errIdx >= 0 ? errIdx : 0, 1)[0];
      mountEntry(next);
    }
  }

  function insertQueued(entry, front = false) {
    if (front) queue.unshift(entry);
    else queue.push(entry);
    return entry.id;
  }

  function enqueueItem(entry, { front = false } = {}) {
    if (maxQueue <= 0) return null;
    if (queue.length >= maxQueue) {
      // Never drop queued errors if low-priority non-errors can be evicted.
      const dropIndex = queue.findIndex((item) => item.tone !== "error");
      if (dropIndex >= 0) {
        queue.splice(dropIndex, 1);
        return insertQueued(entry, front);
      }
      if (entry.tone !== "error") return null;

      // Queue is saturated with error toasts: coalesce overflow errors cleanly so none are silently discarded.
      const overflowKey = "__error_overflow__";
      const existingOverflow = queue.find((item) => item.dedupeKey === overflowKey);
      if (existingOverflow) {
        existingOverflow.count += 1;
        existingOverflow.sticky = true;
        existingOverflow.remainingMs = Infinity;
        existingOverflow.message = t('feedbackUI.overflow',{a:existingOverflow.count,b:entry.message});
        return existingOverflow.id;
      }
      const displaced = queue.pop();
      const summaryCount = 1 + (displaced?.count || 0);
      const summaryEntry = {
        id: displaced?.id || entry.id,
        tone: "error",
        message: t('feedbackUI.overflow',{a:summaryCount,b:entry.message}),
        dedupeKey: overflowKey,
        sticky: true,
        remainingMs: Infinity,
        count: summaryCount,
        actionLabel: entry.actionLabel || displaced?.actionLabel || "",
        onAction: entry.onAction || displaced?.onAction || null,
        leaving: false,
        node: null,
        countNode: null,
        enterAnim: null,
        exitAnim: null,
      };
      queue.push(summaryEntry);
      return summaryEntry.id;
    }
    return insertQueued(entry, front);
  }

  function show(input, maybeOptions = {}) {
    if (disposed) return null;
    const opts = typeof input === "string" ? { message: input, ...maybeOptions } : { ...(input || {}), ...(maybeOptions || {}) };
    const message = String(opts.message || "").trim();
    if (!message) return null;
    const requested = typeof maybeOptions === "string" ? maybeOptions : opts.tone;
    const tone = requested === "warn" ? "warning" : VALID_TONES.has(requested) ? requested : "info";
    if (opts.contextToken !== undefined && opts.contextToken !== contextToken && tone !== "error") {
      return null;
    }
    const dedupeKey = String(opts.dedupeKey || `${tone}:${message}`);
    const sticky = opts.sticky === true || opts.duration === Infinity;
    const duration = sticky
      ? Infinity
      : Math.max(800, Number(opts.duration) || durations[tone] || DEFAULT_DURATIONS.info);

    // Deduplicate identical active or queued toast.
    const existing = visible.find((item) => !item.leaving && item.dedupeKey === dedupeKey)
      || queue.find((item) => item.dedupeKey === dedupeKey);
    if (existing && existing.tone !== tone) {
      dismiss(existing.id, { immediate:true });
    } else if (existing) {
      existing.count += 1;
      existing.remainingMs = duration;
      existing.sticky = sticky;
      if (opts.message && existing.message !== message) {
        existing.message = message;
        if (existing.textNode) existing.textNode.textContent = message;
      }
      if (opts.actionLabel && typeof opts.onAction === "function") {
        existing.actionLabel = String(opts.actionLabel);
        existing.onAction = opts.onAction;
      }
      if (existing.countNode) {
        existing.countNode.textContent = `×${existing.count}`;
        existing.countNode.hidden = false;
      }
      if (visible.includes(existing)) startTimer(existing);
      return existing.id;
    }

    const entry = {
      id: `toast-${++seq}`,
      tone,
      message,
      dedupeKey,
      sticky,
      scoped: Boolean(opts.scoped || opts.contextToken !== undefined),
      contextToken: opts.contextToken ?? contextToken,
      remainingMs: duration,
      count: 1,
      actionLabel: opts.actionLabel ? String(opts.actionLabel) : "",
      onAction: typeof opts.onAction === "function" ? opts.onAction : null,
      leaving: false,
      node: null,
      textNode: null,
      countNode: null,
      enterAnim: null,
      exitAnim: null,
    };

    if (visible.length < maxVisible) {
      mountEntry(entry);
      return entry.id;
    }

    // Critical errors preempt non-error visible toasts so urgent failures never starve behind info/success.
    // Never displace a toast currently focused by keyboard or prefer evicting non-actionable toasts first.
    if (entry.tone === "error") {
      const activeEl = doc.activeElement;
      const isFocused = (item) => Boolean(activeEl && item.node?.contains?.(activeEl));
      let victimIndex = visible.findIndex((item) => !item.leaving && item.tone !== "error" && !isFocused(item) && !item.onAction);
      if (victimIndex < 0) {
        victimIndex = visible.findIndex((item) => !item.leaving && item.tone !== "error" && !isFocused(item));
      }
      if (victimIndex < 0) {
        victimIndex = visible.findIndex((item) => !item.leaving && item.tone !== "error");
      }
      if (victimIndex >= 0) {
        const [victim] = visible.splice(victimIndex, 1);
        pauseTimer(victim);
        try { victim.enterAnim?.cancel(); } catch (_) {}
        try { victim.exitAnim?.cancel(); } catch (_) {}
        victim.node?.remove?.();
        victim.node = null;
        victim.textNode = null;
        victim.countNode = null;
        enqueueItem(victim, { front: true });
        mountEntry(entry);
        return entry.id;
      }
    }

    // Never allow a quick non-error toast to overwrite or evict an active error toast.
    enqueueItem(entry);
    return entry.id;
  }

  function finalizeRemoval(entry, { restoreSiblingFocus = false } = {}) {
    clearTimer(entry.id);
    const activeEl = doc.activeElement;
    const hadFocus = Boolean(restoreSiblingFocus && activeEl && entry.node?.contains?.(activeEl));
    const idx = visible.indexOf(entry);
    if (idx >= 0) visible.splice(idx, 1);
    try { entry.enterAnim?.cancel(); } catch (_) {}
    try { entry.exitAnim?.cancel(); } catch (_) {}
    entry.node?.remove?.();
    entry.node = null;
    entry.textNode = null;
    flushQueue();
    if (hadFocus && visible.length > 0) {
      const targetBtn = visible[0]?.node?.querySelector?.(".ds-toast-action, .ds-toast-close");
      targetBtn?.focus?.({ preventScroll: true });
    }
  }

  function dismiss(id, options = {}) {
    const qIdx = queue.findIndex((item) => item.id === id);
    if (qIdx >= 0) {
      queue.splice(qIdx, 1);
      return;
    }
    const entry = visible.find((item) => item.id === id);
    if (!entry || entry.leaving) return;
    entry.leaving = true;
    clearTimer(entry.id);
    entry.node?.setAttribute("data-leaving", "true");
    if (options.immediate || prefersReducedMotion(view) || typeof entry.node?.animate !== "function") {
      finalizeRemoval(entry, options);
      return;
    }
    entry.exitAnim = entry.node.animate(
      [
        { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
        { opacity: 0, transform: "translate3d(0, -8px, 0) scale(0.97)" },
      ],
      { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" },
    );
    entry.exitAnim.finished.then(() => finalizeRemoval(entry, options), () => finalizeRemoval(entry, options));
  }

  function dismissByKey(dedupeKey) {
    if (!dedupeKey) return;
    const key = String(dedupeKey);
    for (let i = queue.length - 1; i >= 0; i -= 1) {
      if (queue[i].dedupeKey === key) queue.splice(i, 1);
    }
    for (const entry of [...visible]) {
      if (entry.dedupeKey === key) dismiss(entry.id);
    }
  }

  function clear({ includeErrors = true } = {}) {
    for (let i = queue.length - 1; i >= 0; i -= 1) {
      if (includeErrors || queue[i].tone !== "error") queue.splice(i, 1);
    }
    for (const entry of [...visible]) {
      if (includeErrors || entry.tone !== "error") finalizeRemoval(entry);
    }
  }

  function invalidateContext({ includeErrors = false } = {}) {
    contextToken += 1;
    for (let i = queue.length - 1; i >= 0; i -= 1) {
      const item = queue[i];
      if (item.scoped && (includeErrors || (item.tone !== "error" && !item.sticky))) {
        queue.splice(i, 1);
      }
    }
    for (const entry of [...visible]) {
      if (entry.scoped && (includeErrors || (entry.tone !== "error" && !entry.sticky))) {
        finalizeRemoval(entry);
      }
    }
    return contextToken;
  }

  function onUnload(event) {
    if (event?.type === "pagehide" && event?.persisted) {
      for (const id of [...timers.keys()]) clearTimer(id);
      return;
    }
    dispose();
  }

  view?.addEventListener?.("beforeunload", onUnload);
  view?.addEventListener?.("pagehide", onUnload);

  function dispose() {
    if (disposed) return;
    disposed = true;
    view?.removeEventListener?.("beforeunload", onUnload);
    view?.removeEventListener?.("pagehide", onUnload);
    for (const id of [...timers.keys()]) clearTimer(id);
    for (const entry of [...visible]) {
      try { entry.enterAnim?.cancel(); } catch (_) {}
      try { entry.exitAnim?.cancel(); } catch (_) {}
      entry.node?.remove?.();
    }
    visible.length = 0;
    queue.length = 0;
    region?.remove?.();
    region = null;
    listNode = null;
    politeLive = null;
    assertiveLive = null;
    if (doc && sharedManagers.get(doc) === api) {
      sharedManagers.delete(doc);
    }
  }

  function snapshot() {
    return {
      visible: visible.map((item) => ({ id: item.id, tone: item.tone, message: item.message, count: item.count })),
      queued: queue.map((item) => ({ id: item.id, tone: item.tone, message: item.message, count: item.count })),
      maxVisible,
      contextToken,
      disposed,
    };
  }

  const api = Object.freeze({
    get disposed() {
      return disposed;
    },
    show,
    info: (message, opts) => show({ ...opts, message, tone: "info" }),
    success: (message, opts) => show({ ...opts, message, tone: "success" }),
    warning: (message, opts) => show({ ...opts, message, tone: "warning" }),
    error: (message, opts) => show({ ...opts, message, tone: "error" }),
    dismiss,
    dismissByKey,
    clear,
    invalidateContext,
    getContextToken: () => contextToken,
    setContextToken: (next) => { contextToken = Number(next) || 0; return contextToken; },
    dispose,
    snapshot,
  });
  return api;
}

export function getSharedToastManager(doc = globalThis.document) {
  if (!doc) return createToastManager({ doc: null });
  let manager = sharedManagers.get(doc);
  if (!manager || manager.disposed) {
    manager = createToastManager({ doc });
    sharedManagers.set(doc, manager);
  }
  return manager;
}

export function showToast(input, options = {}, doc = globalThis.document) {
  return getSharedToastManager(doc).show(input, options);
}

export function dismissToast(id, doc = globalThis.document) {
  getSharedToastManager(doc).dismiss(id);
}

export function dismissToastByKey(dedupeKey, doc = globalThis.document) {
  getSharedToastManager(doc).dismissByKey(dedupeKey);
}

export function invalidateToastContext(options = {}, doc = globalThis.document) {
  return getSharedToastManager(doc).invalidateContext(options);
}

// ============================================================================
// 4. Platform-Adaptive Modal & Mobile Gesture Drawer Adapter
// ============================================================================
const MOBILE_BREAKPOINT = 760;
const adapters = new WeakMap();
const scrollLocks = new WeakMap();

export function isMobileSheetViewport(view = globalThis.window) {
  if (!view) return false;
  return (Number(view.innerWidth) || 0) <= MOBILE_BREAKPOINT;
}

export function syncModalScrollLock(doc = globalThis.document) {
  if (!doc?.body) return false;
  const openLayers = [...(doc.querySelectorAll?.(".modal-layer:not(.hidden)") || [])]
    .filter((layer) => layer.dataset?.sheetWorkspace !== "true" && layer.getAttribute?.("aria-hidden") !== "true");
  const active = openLayers.length > 0;
  doc.body.classList?.toggle("modal-open", active);
  scrollLocks.set(doc, openLayers.length);
  return active;
}

export function getScrollLockCount(doc = globalThis.document) {
  return scrollLocks.get(doc) || 0;
}

export function attachSheetAdapter(modalLayer, {
  panel = null,
  onRequestClose = null,
  dismissible = true,
  mobileDrawer = true,
  swipeDismiss = true,
  resizable = false,
  doc = modalLayer?.ownerDocument || globalThis.document,
  view = doc?.defaultView || globalThis.window,
} = {}) {
  const panelEl = panel || modalLayer?.querySelector?.(".modal-panel") || modalLayer?.firstElementChild;
  if (!panelEl) return { dispose() {}, syncMode() {}, reset() {} };
  if (adapters.has(modalLayer)) return adapters.get(modalLayer);

  function allowed() {
    return mobileDrawer && dismissible && isMobileSheetViewport(view)
      && !modalLayer.matches("[data-confirm-only], [role=alertdialog]")
      && !panelEl.matches("[role=alertdialog]");
  }

  const actions = panelEl.querySelector("[data-sheet-actions]");
  const scroll = panelEl.querySelector("[data-sheet-scroll]");
  const handle = doc.createElement(resizable ? "button" : "div");
  handle.className = resizable ? "ds-sheet-handle button-ghost" : "ds-sheet-handle";
  if (resizable) {
    handle.type = "button";
    handle.setAttribute("aria-keyshortcuts", "Alt+ArrowUp Alt+ArrowDown");
  } else {
    handle.setAttribute("aria-hidden", "true");
  }
  const pill = doc.createElement("span");
  pill.className = "ds-sheet-handle-pill";
  handle.append(pill);
  let scope, drag;
  let frame = 0;
  let full = 0, half = 0, y = 0;
  let expanded = false, moving = false, suppressClick = false;

  function active() {
    return scope && allowed() && !modalLayer.inert && modalLayer.isConnected
      && !modalLayer.matches(".hidden, .is-closing, [aria-hidden=true]");
  }

  function stop() {
    if (frame) view.cancelAnimationFrame(frame);
    frame = 0;
    if (drag) {
      const { id } = drag;
      drag = null;
      if (gestureOwners.get(doc) === panelEl) gestureOwners.delete(doc);
      if (handle.hasPointerCapture?.(id)) handle.releasePointerCapture(id);
    }
  }

  function label() {
    if (!resizable) return;
    handle.setAttribute("aria-label", t(expanded ? "sheet.collapse" : "sheet.expand"));
  }

  // Use full geometry during a gesture. Only resize the scroll port once
  // at rest, so its last item and the real action row remain reachable.
  function rest() {
    stop();
    if (moving) {
      delete panelEl.dataset.sheetDragging;
      panelEl.style.removeProperty("translate");
      actions?.style.removeProperty("translate");
      scroll?.style.removeProperty("padding-bottom");
      moving = false;
    }
    y = expanded ? 0 : half;
    if (y) panelEl.style.setProperty("--ds-sheet-rest", (full - y) + "px");
    else panelEl.style.removeProperty("--ds-sheet-rest");
    if (resizable && handle.isConnected) {
      panelEl.dataset.sheetStop = y ? "half" : "full";
      label();
    }
  }

  function syncMode() {
    stop();
    const wasFocused = doc.activeElement === handle;
    const drawer = allowed();
    modalLayer.dataset.sheetMode = drawer ? "drawer" : "modal";
    panelEl.classList.toggle("gesture-sheet", drawer);
    panelEl.style.removeProperty("--ds-sheet-rest");
    delete panelEl.dataset.sheetStop;
    full = half = 0;
    if (drawer && swipeDismiss && scope) {
      if (!handle.isConnected) panelEl.prepend(handle);
      if (resizable) {
        panelEl.dataset.sheetStop = "full";
        full = panelEl.offsetHeight;
        const compact = Math.max(388, Math.round((view.visualViewport?.height || view.innerHeight) * .56));
        if (full - compact >= 80) half = full - compact;
        // In a short visual viewport the keyboard already occupies the lower stop.
        handle.hidden = !half;
      }
    } else {
      handle.remove();
    }
    rest();
    if (wasFocused && (!drawer || handle.hidden)) {
      panelEl.querySelector("[data-dialog-initial-focus], .modal-close")?.focus({ preventScroll: true });
    }
    return drawer;
  }

  function paint(position) {
    if (!moving) {
      // Temporarily retain scroll range near the last result as the viewport
      // grows, so a cancelled pull cannot reset the reader's place.
      if (y && scroll?.scrollTop) {
        const padding = parseFloat(view.getComputedStyle(scroll).paddingBottom);
        scroll.style.paddingBottom = (y + padding) + "px";
      }
      panelEl.dataset.sheetDragging = "true";
      panelEl.style.removeProperty("--ds-sheet-rest");
      moving = true;
    }
    y = position;
    panelEl.style.translate = "0 " + y.toFixed(2) + "px";
    if (actions) actions.style.translate = "0 " + (-Math.min(y, half)).toFixed(2) + "px";
  }

  function settle(target, velocity = 0, close = false) {
    stop();
    const from = y;
    function finish() {
      if (!close) expanded = target === 0 && half > 0;
      rest();
      if (close && active()) onRequestClose?.("swipe", { currentDy: from });
    }
    if (skipSpatialMotion(view) || !view.requestAnimationFrame || Math.abs(from - target) < .5) {
      finish();
      return;
    }
    const sample = velocity
      ? createMotionTrack(from, velocity, { min: 0, max: full, snaps: [target] })
      : seconds => springAt(seconds, from, 0, target);
    const start = view.performance.now();
    function tick(now) {
      frame = 0;
      if (!active()) return rest();
      const state = sample((now - start) / 1000);
      if (state.done || (close && state.position >= full - 1)) return finish();
      paint(state.position);
      frame = view.requestAnimationFrame(tick);
    }
    frame = view.requestAnimationFrame(tick);
  }

  function cancel() {
    if (!drag && !moving && !frame) return;
    suppressClick = true;
    rest();
  }

  function onPointerDown(event) {
    if (drag && event.pointerId !== drag.id) return cancel();
    suppressClick = false;
    if (!handle.contains(event.target) || event.defaultPrevented || gestureOwners.has(doc)
        || event.button !== 0 || !event.isPrimary || !active()) return;
    const edge = MOTION.gesture.edge;
    if (event.pointerType === "touch" && (event.clientX < edge || event.clientX > view.innerWidth - edge)) return;
    stop();
    if (!resizable) full = panelEl.offsetHeight;
    const sample = createVelocitySampler();
    sample(event.clientY, event.timeStamp);
    drag = { id: event.pointerId, x: event.clientX, start: event.clientY, origin: y, sample, moved: false };
    gestureOwners.set(doc, panelEl);
    handle.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function update(event) {
    const dy = event.clientY - drag.start;
    if (!drag.moved) {
      const dx = Math.abs(event.clientX - drag.x);
      if (Math.max(dx, Math.abs(dy)) < MOTION.gesture.distance) return;
      if (dx >= Math.abs(dy)) return cancel();
      drag.moved = suppressClick = true;
    }
    drag.velocity = drag.sample(event.clientY, event.timeStamp);
    const raw = drag.origin + dy;
    drag.next = skipSpatialMotion(view) ? clamp(raw, 0, full) : resistBounds(raw, 0, full);
  }

  function onPointerMove(event) {
    if (event.pointerId !== drag?.id) return;
    update(event);
    if (drag?.moved && !frame) {
      frame = view.requestAnimationFrame(() => {
        frame = 0;
        paint(drag.next);
      });
    }
  }

  function onPointerEnd(event) {
    if (event.pointerId !== drag?.id) return;
    if (event.type !== "pointerup" || !active()) return cancel();
    update(event);
    if (!drag) return;
    if (!drag.moved) {
      stop();
      if (moving) settle(expanded ? 0 : half);
      return;
    }
    const { next, origin, velocity } = drag;
    stop();
    paint(next);
    // Dismiss only beyond the lower stop,
    // with deliberate downward travel and no recent upward reversal.
    const threshold = clamp((full - half) * .30, 80, 150);
    const fling = MOTION.gesture.fling;
    if (next - origin > 48 && velocity >= 0 &&
        (next > half + threshold || (next > half + 56 && velocity >= fling))) {
      settle(full, velocity, true);
      return;
    }
    const lower = velocity >= fling || (velocity > -fling && next + velocity / MOTION.physics.friction >= half / 2);
    settle(lower ? half : 0, velocity);
  }

  function onKey(event) {
    if (!active() || event.isComposing || event.defaultPrevented) return;
    if (event.key === "Escape" && drag) {
      event.preventDefault();
      cancel();
    } else if (half && (event.target === handle || event.altKey)
        && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      event.stopPropagation();
      settle(event.key === "ArrowUp" ? 0 : half);
    }
  }

  function onClosed() {
    scope?.dispose();
    scope = null;
    half = full = 0;
    rest();
    handle.remove();
    delete panelEl.dataset.sheetStop;
    syncModalScrollLock(doc);
  }

  function onOpened() {
    scope?.dispose();
    scope = createMotionScope(view);
    suppressClick = false;
    // Before WebView 139 the software keyboard can cover the results without
    // changing either viewport. Give an autofocus field space above it.
    const webView = view.navigator?.userAgent?.match(/\bwv\b.*Chrome\/(\d+)/);
    expanded = Boolean(resizable && webView && Number(webView[1]) < 139
      && panelEl.querySelector("input[data-dialog-initial-focus]"));
    syncMode();
    syncModalScrollLock(doc);
    // The design system updates --ds-overlay-height on the next frame.
    let resizeFrame = 0;
    function resize() {
      cancel();
      if (!resizeFrame) resizeFrame = view.requestAnimationFrame(() => {
        resizeFrame = 0;
        syncMode();
      });
    }
    scope.add(() => { if (resizeFrame) view.cancelAnimationFrame(resizeFrame); });
    scope.listen(view, "resize", resize, { passive: true });
    if (!swipeDismiss) return;
    scope.listen(view.visualViewport, "resize", resize, { passive: true });
    scope.listen(view.visualViewport, "scroll", cancel, { passive: true });
    scope.listen(view, "blur", cancel);
    scope.listen(doc, "visibilitychange", cancel);
    scope.listen(doc, "aeris-language-change", syncMode);
    scope.listen(doc, "focusin", cancel);
    scope.listen(doc, "pointerdown", onPointerDown);
    scope.listen(handle, "pointermove", onPointerMove);
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      scope.listen(handle, type, onPointerEnd);
    }
    scope.listen(modalLayer, "keydown", onKey, true);
    // Releasing capture on Escape or blur can retarget the synthetic click
    // to the backdrop. Consume the drag's click before any dismissal handler.
    scope.listen(modalLayer, "click", event => {
      if (suppressClick && event.detail) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    scope.listen(handle, "click", () => {
      if (half && active()) settle(expanded ? half : 0);
    });
  }

  const controller = Object.freeze({
    syncMode, onOpened, onClosed, reset: rest, snapBack: cancel,
    dispose() {
      onClosed();
      adapters.delete(modalLayer);
    },
  });
  adapters.set(modalLayer, controller);
  return controller;
}

// ============================================================================
// 5. Scroll-Driven 3D Progress & Locked-Frame Bento Parallax
// ============================================================================
export function clamp01(value) {
  return Math.max(0, Math.min(1, Number(value) || 0));
}

export function lerp(start, end, progress) {
  const t = clamp01(progress);
  return start + (end - start) * t;
}

/**
 * Compute normalized [0, 1] scroll progress as an element enters from startEdge to endEdge
 * of the viewport height. Reversible when scrolling up or down.
 */
export function computeScrollProgress(rect, viewportHeight, { startEdge = 0.95, endEdge = 0.32 } = {}) {
  if (!rect || !viewportHeight) return 1;
  const startY = viewportHeight * startEdge;
  const endY = viewportHeight * endEdge;
  const span = Math.max(1, startY - endY);
  return clamp01((startY - rect.top) / span);
}

/**
 * Compute continuous multi-stage 3D scroll choreography:
 * Stage 1 (enter): tilted approach flattens to crisp level focal pose.
 * Stage 2 (level): brief sweet-spot plateau so content stays 100% readable & interactive.
 * Stage 3 (exit): continued scroll pitches into gentle receding depth until settled.
 * Fully reversible on upward scroll and configurable via dataset/options.
 */
export function computeMultiStageScroll3d(rect, viewportHeight, {
  startEdge = 0.96,
  midEdge = 0.36,
  exitStartEdge = Math.max(-0.2, midEdge - 0.14),
  exitEndEdge = -0.52,
  maxRx = 12,
  midRx = 0,
  exitRx = -10,
  entryRy = 0,
  midRy = 0,
  exitRy = 0,
  minScale = 0.94,
  midScale = 1,
  exitScale = 0.95,
  maxTy = 24,
  midTy = 0,
  exitTy = -18,
  entryTz = 0,
  midTz = 0,
  exitTz = -24,
  exitEnabled = true,
} = {}) {
  if (!rect || !viewportHeight) {
    return {
      stage: "level",
      enterProgress: 1,
      exitProgress: 0,
      overallProgress: 1,
      rx: midRx,
      ry: midRy,
      scale: midScale,
      ty: midTy,
      tz: midTz,
    };
  }

  const startY = viewportHeight * startEdge;
  const midY = viewportHeight * midEdge;
  const exitStartY = viewportHeight * exitStartEdge;
  const exitEndY = Math.min(viewportHeight * exitEndEdge, -Math.max(180, (rect.height || 280) * 0.48));
  const enterSpan = Math.max(1, startY - midY);
  const enterProgress = clamp01((startY - rect.top) / enterSpan);
  const smooth = (t) => t * t * (3 - 2 * t);

  if (rect.top > midY) {
    const e = smooth(enterProgress);
    return {
      stage: enterProgress <= 0 ? "before" : "enter",
      enterProgress,
      exitProgress: 0,
      overallProgress: exitEnabled ? enterProgress * 0.5 : enterProgress,
      rx: lerp(maxRx, midRx, e),
      ry: lerp(entryRy, midRy, e),
      scale: lerp(minScale, midScale, e),
      ty: lerp(maxTy, midTy, e),
      tz: lerp(entryTz, midTz, e),
    };
  }

  if (!exitEnabled || rect.top >= exitStartY) {
    return {
      stage: "level",
      enterProgress: 1,
      exitProgress: 0,
      overallProgress: exitEnabled ? 0.5 : 1,
      rx: midRx,
      ry: midRy,
      scale: midScale,
      ty: midTy,
      tz: midTz,
    };
  }

  const exitSpan = Math.max(1, exitStartY - exitEndY);
  const exitProgress = clamp01((exitStartY - rect.top) / exitSpan);
  const e = smooth(exitProgress);
  return {
    stage: exitProgress >= 1 ? "settled" : "exit",
    enterProgress: 1,
    exitProgress,
    overallProgress: 0.5 + exitProgress * 0.5,
    rx: lerp(midRx, exitRx, e),
    ry: lerp(midRy, exitRy, e),
    scale: lerp(midScale, exitScale, e),
    ty: lerp(midTy, exitTy, e),
    tz: lerp(midTz, exitTz, e),
  };
}

/**
 * Compute centered [-1, 1] travel factor for subtle internal Bento parallax.
 */
export function computeCenteredParallax(rect, viewportHeight) {
  if (!rect || !viewportHeight) return 0;
  const total = Math.max(1, viewportHeight + (rect.height || 0));
  const raw = (viewportHeight - rect.top) / total;
  return Math.max(-1, Math.min(1, raw * 2 - 1));
}

export function createScrollProgressController({
  root = globalThis.document,
  doc = root?.ownerDocument || globalThis.document,
  view = doc?.defaultView || globalThis.window,
  onSample = null,
} = {}) {
  if (!root || !view) {
    return { refresh() {}, updateNow() {}, dispose() {} };
  }

  let disposed = false;
  let rafId = 0;
  const visibleElements = new Set();
  const observedElements = new Set();

  const readTargets = () => {
    const raw3d = [...(root.querySelectorAll?.("[data-scroll-3d], .scroll-preview-wrap") || [])];
    const rawBento = [...(root.querySelectorAll?.("[data-bento-wall], .apple-bento-wall") || [])];
    const scroll3d = raw3d.filter((el) => !el.matches || el.matches("[data-scroll-3d], .scroll-preview-wrap"));
    const bentoWalls = rawBento.filter((el) => !el.matches || el.matches("[data-bento-wall], .apple-bento-wall"));
    return { scroll3d, bentoWalls };
  };

  function resetNode(el, isBento = false) {
    if (!el?.style?.setProperty) return;
    if (isBento) {
      el.querySelectorAll?.(".tile-inner")?.forEach?.((inner) => {
        inner.style?.setProperty?.("--ds-parallax-y", "0px");
      });
      return;
    }
    el.style.setProperty("--ds-scroll-progress", "1");
    el.style.setProperty("--ds-scroll-rx", "0deg");
    el.style.setProperty("--ds-scroll-ry", "0deg");
    el.style.setProperty("--ds-scroll-scale", "1");
    el.style.setProperty("--ds-scroll-ty", "0px");
    el.style.setProperty("--ds-scroll-tz", "0px");
    if (el.dataset) el.dataset.scrollStage = "reduced";
  }

  function applyScroll3dSample(el, rect, vh) {
    if (!el?.style?.setProperty) return null;
    const startEdge = Number(el.dataset?.scrollStart ?? 0.96);
    const midEdge = Number(el.dataset?.scrollEnd ?? 0.34);
    const exitStartEdge = el.dataset?.scrollExitStart != null
      ? Number(el.dataset.scrollExitStart)
      : Math.max(-0.18, midEdge - 0.14);
    const exitEndEdge = Number(el.dataset?.scrollExitEnd ?? -0.52);
    const maxRx = Number(el.dataset?.scrollMaxRx ?? 12);
    const exitRx = Number(el.dataset?.scrollExitRx ?? -10);
    const entryRy = Number(el.dataset?.scrollEntryRy ?? 0);
    const exitRy = Number(el.dataset?.scrollExitRy ?? 0);
    const minScale = Number(el.dataset?.scrollMinScale ?? 0.94);
    const exitScale = Number(el.dataset?.scrollExitScale ?? 0.95);
    const maxTy = Number(el.dataset?.scrollMaxTy ?? 24);
    const exitTy = Number(el.dataset?.scrollExitTy ?? -18);
    const entryTz = Number(el.dataset?.scrollEntryTz ?? 0);
    const exitTz = Number(el.dataset?.scrollExitTz ?? -24);
    const exitEnabled = el.dataset?.scrollExit !== "false";

    const sample = computeMultiStageScroll3d(rect, vh, {
      startEdge,
      midEdge,
      exitStartEdge,
      exitEndEdge,
      maxRx,
      exitRx,
      entryRy,
      exitRy,
      minScale,
      exitScale,
      maxTy,
      exitTy,
      entryTz,
      exitTz,
      exitEnabled,
    });

    el.style.setProperty("--ds-scroll-progress", sample.overallProgress.toFixed(4));
    el.style.setProperty("--ds-scroll-rx", `${sample.rx.toFixed(2)}deg`);
    el.style.setProperty("--ds-scroll-ry", `${sample.ry.toFixed(2)}deg`);
    el.style.setProperty("--ds-scroll-scale", sample.scale.toFixed(4));
    el.style.setProperty("--ds-scroll-ty", `${sample.ty.toFixed(2)}px`);
    el.style.setProperty("--ds-scroll-tz", `${sample.tz.toFixed(2)}px`);
    if (el.dataset) el.dataset.scrollStage = sample.stage;
    return { el, progress: sample.overallProgress, ...sample };
  }

  function updateNow() {
    rafId = 0;
    if (disposed) return;
    const reduced = prefersReducedMotion(view);
    const { scroll3d, bentoWalls } = readTargets();
    const vh = view.innerHeight || doc?.documentElement?.clientHeight || 900;

    if (reduced) {
      for (const el of scroll3d) resetNode(el, false);
      for (const wall of bentoWalls) resetNode(wall, true);
      onSample?.({ reduced: true, scroll3d: [], bento: [] });
      return;
    }

    // Batch-read all active rects first (avoid read-write interleaving).
    const active3d = scroll3d
      .filter((el) => !observedElements.size || visibleElements.has(el))
      .map((el) => ({ el, rect: el.getBoundingClientRect() }));
    const activeWalls = bentoWalls
      .filter((wall) => !observedElements.size || visibleElements.has(wall))
      .map((wall) => ({
        wall,
        rect: wall.getBoundingClientRect(),
        inners: [...(wall.querySelectorAll?.(".tile-inner") || [])],
      }));

    // Batch-write GPU CSS custom properties.
    const sampled3d = [];
    for (const { el, rect } of active3d) {
      const entry = applyScroll3dSample(el, rect, vh);
      if (entry) sampled3d.push(entry);
    }

    const sampledBento = [];
    for (const { wall, rect, inners } of activeWalls) {
      const centered = computeCenteredParallax(rect, vh);
      const maxShift = Number(wall.dataset?.parallaxMax ?? 14);
      for (const inner of inners) {
        const speed = Number(inner.dataset?.parallaxSpeed ?? 0.55);
        const shift = Math.max(-maxShift, Math.min(maxShift, centered * speed * maxShift));
        inner.style.setProperty("--ds-parallax-y", `${shift.toFixed(2)}px`);
        sampledBento.push({ inner, shift });
      }
    }

    onSample?.({ reduced: false, scroll3d: sampled3d, bento: sampledBento });
  }

  function schedule() {
    if (disposed || rafId) return;
    if (typeof view.requestAnimationFrame === "function") {
      rafId = view.requestAnimationFrame(updateNow);
    } else {
      updateNow();
    }
  }

  const intersectionObserver = typeof view.IntersectionObserver === "function"
    ? new view.IntersectionObserver((entries) => {
      const reduced = prefersReducedMotion(view);
      const vh = view.innerHeight || doc?.documentElement?.clientHeight || 900;
      for (const entry of entries) {
        if (entry.isIntersecting) {
          visibleElements.add(entry.target);
        } else {
          visibleElements.delete(entry.target);
          // Compute one final boundary sample when leaving margin so fast scrolls never freeze mid-stage.
          if (!reduced && (entry.target.matches?.("[data-scroll-3d], .scroll-preview-wrap"))) {
            applyScroll3dSample(entry.target, entry.boundingClientRect || entry.target.getBoundingClientRect(), vh);
          }
        }
      }
      schedule();
    }, { rootMargin: "360px 0px" })
    : null;

  function refresh() {
    if (disposed) return;
    const { scroll3d, bentoWalls } = readTargets();
    const allTargets = new Set([...scroll3d, ...bentoWalls]);
    for (const el of [...observedElements]) {
      if (!allTargets.has(el)) {
        intersectionObserver?.unobserve(el);
        observedElements.delete(el);
        visibleElements.delete(el);
      }
    }
    for (const el of allTargets) {
      if (!observedElements.has(el)) {
        observedElements.add(el);
        visibleElements.add(el);
        intersectionObserver?.observe(el);
      }
    }
    updateNow();
  }

  const onReducedChange = () => schedule();
  const media = view.matchMedia?.("(prefers-reduced-motion: reduce)");

  view.addEventListener?.("scroll", schedule, { passive: true });
  view.addEventListener?.("resize", schedule, { passive: true });
  doc?.addEventListener?.("thewyj:reduced-motion", onReducedChange);
  media?.addEventListener?.("change", onReducedChange);

  refresh();

  return Object.freeze({
    refresh,
    updateNow,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId) view.cancelAnimationFrame?.(rafId);
      rafId = 0;
      intersectionObserver?.disconnect();
      const { scroll3d, bentoWalls } = readTargets();
      for (const el of scroll3d) resetNode(el, false);
      for (const wall of bentoWalls) resetNode(wall, true);
      visibleElements.clear();
      observedElements.clear();
      view.removeEventListener?.("scroll", schedule);
      view.removeEventListener?.("resize", schedule);
      doc?.removeEventListener?.("thewyj:reduced-motion", onReducedChange);
      media?.removeEventListener?.("change", onReducedChange);
    },
  });
}

// ============================================================================
// 6. Delegated Controls, Tab Indicator & Skeleton Switcher Orchestrator
// ============================================================================
const INTERACTIVE_SELECTOR = [
  "button",
  "a[href]",
  "summary",
  "[role='button']",
  "[role='tab']",
  "[role='menuitem']",
  "[role='switch']",
  "input[type='checkbox']",
  "input[type='radio']",
  "input[type='submit']",
  "input[type='button']",
  "input[type='file']",
].join(",");

/**
 * Set semantic interaction state on a control without pretending success on disabled/failed states.
 */
export function setControlFeedbackState(element, state = "idle", { message = "" } = {}) {
  if (!element?.setAttribute) return false;
  const disabled = Boolean(element.disabled) || element.getAttribute("aria-disabled") === "true";
  if (state === "success" && disabled) return false;

  if (!state || state === "idle") {
    element.removeAttribute("data-feedback-state");
    element.removeAttribute("aria-busy");
    return true;
  }
  element.setAttribute("data-feedback-state", String(state));
  if (state === "pending") {
    element.setAttribute("aria-busy", "true");
  } else {
    element.removeAttribute("aria-busy");
  }
  if (message && element.dataset) {
    element.dataset.feedbackMessage = String(message);
  }
  return true;
}

/**
 * Interruptible preview tab skeleton switcher (120-150ms) with latest-only generation guard.
 */
export function createTabSkeletonSwitcher({
  duration = MOTION.skeleton,
  view = globalThis.window,
} = {}) {
  let generation = 0;
  let timerId = 0;
  let activePanel = null;
  let activeAbort = null;
  let pendingResolve = null;
  let lockedMinHeight = "";

  function restorePanelHeight(panel = activePanel) {
    if (panel?.style && lockedMinHeight !== "") {
      panel.style.minHeight = lockedMinHeight;
      lockedMinHeight = "";
    }
  }

  function clearPending() {
    if (timerId && view?.clearTimeout) {
      view.clearTimeout(timerId);
    }
    timerId = 0;
    if (activeAbort) {
      try { activeAbort.abort(); } catch (_) {}
      activeAbort = null;
    }
    if (pendingResolve) {
      const done = pendingResolve;
      pendingResolve = null;
      done(false);
    }
    restorePanelHeight();
    if (activePanel) {
      activePanel.removeAttribute?.("data-skeleton-loading");
      activePanel.removeAttribute?.("aria-busy");
    }
  }

  function animateEntrance(panel) {
    const doc = panel?.ownerDocument || view?.document;
    const focused = doc?.activeElement;
    const preserveInputFocus = Boolean(
      focused && panel?.contains?.(focused) && focused.matches?.("input, textarea, select, [contenteditable]"),
    );
    if (!preserveInputFocus && !prefersReducedMotion(view) && typeof panel?.animate === "function") {
      panel.animate(
        [{ opacity: 0.72, transform: "translate3d(0, 4px, 0)" }, { opacity: 1, transform: "translate3d(0, 0, 0)" }],
        { duration: 140, easing: MOTION.easing, fill: "none" },
      )?.finished?.catch?.(() => {});
    }
  }

  async function finalizeRender(panel, renderContent, token, abortCtrl) {
    try {
      await renderContent(panel, { signal: abortCtrl?.signal, generation: token });
    } catch (error) {
      if (token !== generation || abortCtrl?.signal?.aborted) {
        return false;
      }
      panel.removeAttribute?.("data-skeleton-loading");
      panel.removeAttribute?.("aria-busy");
      throw error;
    }
    if (token !== generation || abortCtrl?.signal?.aborted) {
      restorePanelHeight(panel);
      return false;
    }
    panel.removeAttribute?.("data-skeleton-loading");
    panel.removeAttribute?.("aria-busy");
    restorePanelHeight(panel);
    animateEntrance(panel);
    return true;
  }

  function switchTab(panel, renderContent, { immediate = false } = {}) {
    const token = ++generation;
    clearPending();
    activePanel = panel || null;
    if (!panel || typeof renderContent !== "function") return Promise.resolve(false);

    const abortCtrl = typeof AbortController === "function"
      ? new AbortController()
      : { signal: { aborted: false }, abort() { this.signal.aborted = true; } };
    activeAbort = abortCtrl;

    const ms = immediate || prefersReducedMotion(view) ? 0 : Math.max(120, Math.min(150, Number(duration) || MOTION.skeleton));
    if (!ms || !view?.setTimeout) {
      return finalizeRender(panel, renderContent, token, abortCtrl);
    }

    const prevHeight = panel.getBoundingClientRect?.().height || 0;
    if (panel.style && prevHeight > 0) {
      lockedMinHeight = panel.style.minHeight || "";
      panel.style.minHeight = `${Math.ceil(prevHeight)}px`;
    }
    panel.setAttribute?.("data-skeleton-loading", "true");
    panel.setAttribute?.("aria-busy", "true");

    return new Promise((resolve, reject) => {
      pendingResolve = resolve;
      timerId = view.setTimeout(() => {
        timerId = 0;
        pendingResolve = null;
        if (token !== generation || abortCtrl.signal.aborted) {
          resolve(false);
          return;
        }
        finalizeRender(panel, renderContent, token, abortCtrl).then(resolve, reject);
      }, ms);
    });
  }

  return Object.freeze({
    switchTab,
    cancel() {
      generation += 1;
      clearPending();
    },
  });
}

/**
 * Shared drag-and-drop file zone feedback helper (active, invalid, idle).
 */
export function attachFileDropFeedback(zone, {
  validate = null,
  onFiles = null,
  onDropEvent = null,
  doc = zone?.ownerDocument || globalThis.document,
} = {}) {
  if (!zone?.addEventListener) return () => {};
  let depth = 0;
  const setState = (state) => {
    if (!state || state === "idle") zone.removeAttribute("data-drop-state");
    else zone.setAttribute("data-drop-state", state);
  };
  const onDragEnter = (event) => {
    event.preventDefault();
    depth += 1;
    setState("active");
  };
  const onDragOver = (event) => {
    event.preventDefault();
    setState("active");
  };
  const onDragLeave = () => {
    depth = Math.max(0, depth - 1);
    if (depth === 0) setState("idle");
  };
  const onDrop = (event) => {
    event.preventDefault();
    depth = 0;
    const files = [...(event.dataTransfer?.files || [])];
    if (typeof onDropEvent === "function") {
      if (files.length && typeof validate === "function") {
        const check = validate(files);
        if (check && check.ok === false) {
          setState("error");
          showToast({ tone: "error", message: check.message || t('feedbackUI.verify') }, {}, doc);
          return;
        }
      }
      setState("idle");
      onDropEvent(event, files);
      return;
    }
    if (!files.length) {
      setState("idle");
      return;
    }
    if (typeof validate === "function") {
      const check = validate(files);
      if (check && check.ok === false) {
        setState("error");
        showToast({ tone: "error", message: check.message || t('feedbackUI.verify') }, {}, doc);
        return;
      }
    }
    setState("idle");
    onFiles?.(files);
  };

  zone.addEventListener("dragenter", onDragEnter);
  zone.addEventListener("dragover", onDragOver);
  zone.addEventListener("dragleave", onDragLeave);
  zone.addEventListener("drop", onDrop);
  return () => {
    setState("idle");
    zone.removeEventListener("dragenter", onDragEnter);
    zone.removeEventListener("dragover", onDragOver);
    zone.removeEventListener("dragleave", onDragLeave);
    zone.removeEventListener("drop", onDrop);
  };
}

/**
 * Publish safe core motion helpers on `window.WYJMotion` for classic scripts
 * (tools.js / workflows.js) without breaking module graph boundaries.
 */
export function installMotionGlobal(target = typeof window === "undefined" ? globalThis : window) {
  if (!target) return null;
  const api = Object.freeze({
    MOTION,
    prefersReducedMotion,
    motionDuration,
    createMotionScope,
    springAt, createMotionTrack, createVelocitySampler, resistBounds, cancelFlips,
    setControlFeedbackState,
    createTabSkeletonSwitcher,
    attachFileDropFeedback,
    captureFlipSnapshot,
    playFlipSnapshot,
    flipLayout,
    createDragSortController,
    createToastManager,
    getSharedToastManager,
    showToast,
    dismissToast,
    isMobileSheetViewport,
    syncModalScrollLock,
    attachSheetAdapter,
    computeScrollProgress,
    computeMultiStageScroll3d,
    createScrollProgressController,
  });
  try {
    target.WYJMotion = api;
  } catch (_) {}
  return api;
}

// The layout transform always describes the committed selection. Only the
// decorative marker gets a transient translation and scale, never its hit area.
const selections = new WeakMap();

function stopSelection(marker) {
  selections.get(marker)?.animation?.cancel();
  selections.delete(marker);
}

export function placeSelectionIndicator(marker, selected, box) {
  if (!box) {
    stopSelection(marker);
    marker.style.opacity = "0";
    return;
  }
  const { x, y, width, height } = box;
  const previous = selections.get(marker);
  const view = marker.ownerDocument?.defaultView;
  const immediate = !view || view.document.hidden || skipSpatialMotion(view)
    || typeof marker.animate !== "function" || !("translate" in marker.style && "scale" in marker.style);
  if (previous?.selected === selected && previous.x === x && previous.y === y
      && previous.width === width && previous.height === height && !immediate) return;

  const move = previous && previous.selected !== selected && !immediate;
  const from = previous ? [previous.x, previous.y, previous.width, previous.height] : [];
  let velocity = [];
  if (move && previous.animation) {
    // Sample the interpolated pixels, including the first pending frame. Keep
    // the analytical spring velocity for the handoff, even through reversal.
    const style = view.getComputedStyle(marker);
    const [tx, ty] = style.translate.split(" ").map(parseFloat);
    const [sx, sy = sx] = style.scale.split(" ").map(Number);
    from[0] += tx || 0;
    from[1] += ty || 0;
    from[2] *= sx || 1;
    from[3] *= sy || 1;
    velocity = previous.tracks.map(track => track(previous.animation.currentTime || 0).velocity);
  }
  previous?.animation?.cancel();
  const state = { ...box, selected };
  selections.set(marker, state);
  const style = marker.style;
  style.opacity = "1";
  if (width) style.width = width + "px";
  if (height) style.height = height + "px";
  // The individual scale precedes transform. Pivot at the translated top
  // left so scaling cannot also multiply the marker's destination offset.
  style.transformOrigin = x + "px " + y + "px";
  style.transform = y ? `translate3d(${x}px, ${y}px, 0)` : `translateX(${x}px)`;
  if (!move) return;

  const light = lightMotion(view);
  const duration = light ? MOTION.fast : MOTION.drop;
  const steps = light ? 1 : Math.ceil(duration / MOTION.sampleMs);
  const tracks = [x, y, width, height].map((end, i) =>
    flipTrack(from[i] - end, light ? 0 : velocity[i] || 0, duration, false));
  const frames = [];
  for (let i = 0; i <= steps; i++) {
    const [dx, dy, dw, dh] = tracks.map(track => i === steps ? 0 : track(duration * i / steps).position);
    frames.push({
      translate: `${dx}px ${dy}px`,
      scale: `${width ? Math.max(1, width + dw) / width : 1} ${height ? Math.max(1, height + dh) / height : 1}`,
    });
  }
  const animation = marker.animate(frames, { duration, easing: light ? MOTION.easing : "linear", fill: "backwards" });
  state.animation = animation;
  state.tracks = tracks;
  const release = () => { state.animation = state.tracks = null; };
  animation.finished.then(release, release);
}

function installSelectionIndicators(doc) {
  const view = doc.defaultView;
  const scope = createMotionScope(view);
  const rail = doc.getElementById?.("v3SidebarIndicator");
  const groups = new Map();
  const pending = new Set();
  let frame = null;

  function update(group) {
    if (!group.isConnected || !groups.has(group)) return;
    const selected = group.querySelector("[role='tab'][aria-selected='true']")
      || group.querySelector("[role='tab'].active:not([aria-selected])");
    let marker = groups.get(group);
    if (!selected || !selected.offsetWidth || !group.getBoundingClientRect().width) {
      if (marker) placeSelectionIndicator(marker, null, null);
      return;
    }
    const pill = group.classList.contains?.("ds-segmented") || group.dataset?.indicatorStyle === "pill";
    if (!marker || marker.isConnected === false) {
      if (marker) stopSelection(marker);
      marker = doc.createElement("span");
      marker.className = pill ? "ds-tab-indicator seg-indicator" : "ds-tab-indicator";
      marker.setAttribute("aria-hidden", "true");
      group.classList.add("ds-motion-tabs");
      group.append(marker);
      groups.set(group, marker);
    }
    let x = selected.offsetLeft;
    let y = selected.offsetTop || 0;
    let width = selected.offsetWidth;
    let height = selected.offsetHeight;
    for (let parent = selected.offsetParent; parent && parent !== group; parent = parent.offsetParent) {
      x += parent.offsetLeft;
      y += parent.offsetTop;
    }
    // Resolve fractional inline sizes in the list's own scroll coordinates.
    // Press transforms belong to the tab, not to the selection marker.
    const style = view.getComputedStyle?.(selected);
    if (style && style.transform === "none" && ["none", "1"].includes(style.scale) && style.translate === "none") {
      const outer = group.getBoundingClientRect();
      const rect = selected.getBoundingClientRect();
      const sx = group.offsetWidth / outer.width;
      const sy = group.offsetHeight / outer.height;
      x = (rect.left - outer.left) * sx - group.clientLeft + group.scrollLeft;
      y = (rect.top - outer.top) * sy - group.clientTop + group.scrollTop;
      width = rect.width * sx;
      height = rect.height * sy;
    }
    // Ordinary lines stay at the bottom of their row on wrapped/vertical lists.
    if (!pill) {
      y = group.clientHeight >= 2 * height ? y + height - group.clientHeight : 0;
      height = 0;
    }
    placeSelectionIndicator(marker, selected, { x, y, width, height });
  }

  function schedule(group) {
    if (!groups.has(group) || doc.hidden) return;
    pending.add(group);
    if (frame !== null) return;
    frame = view.requestAnimationFrame(() => {
      frame = null;
      for (const group of pending) update(group);
      pending.clear();
    });
  }

  const mutations = new view.MutationObserver(records => {
    for (const { target } of records) {
      const element = target.nodeType === 3 ? target.parentElement : target;
      const group = element?.closest?.("[role='tablist']");
      if (group) schedule(group);
    }
  });
  const options = { subtree: true, attributes: true, attributeFilter: ["aria-selected", "class", "hidden", "aria-orientation"],
    childList: true, characterData: true };
  const sizes = typeof view.ResizeObserver === "function" ? new view.ResizeObserver(entries => {
    for (const { target } of entries) {
      schedule(target);
    }
  }) : null;

  function register(group) {
    if (!group.isConnected || groups.has(group)) return;
    groups.set(group, null);
    mutations.observe(group, options);
    sizes?.observe(group);
    update(group);
  }

  function prune() {
    let changed = false;
    for (const [group, marker] of groups) {
      if (group.isConnected) continue;
      if (marker) {
        stopSelection(marker);
        marker.remove();
        group.classList.remove("ds-motion-tabs");
      }
      sizes?.unobserve(group);
      pending.delete(group);
      groups.delete(group);
      changed = true;
    }
    if (changed) {
      mutations.disconnect();
      for (const group of groups.keys()) mutations.observe(group, options);
    }
  }

  for (const group of doc.querySelectorAll("[role='tablist']")) register(group);

  function refresh() {
    for (const group of groups.keys()) schedule(group);
  }
  function reset() {
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
    pending.clear();
    if (rail) stopSelection(rail);
    for (const marker of groups.values()) if (marker) stopSelection(marker);
  }
  function policyChanged() {
    reset();
    if (!doc.hidden) refresh();
  }
  scope.listen(view, "pagehide", reset);
  scope.listen(doc, "visibilitychange", policyChanged);
  scope.listen(view.matchMedia?.("(prefers-reduced-motion: reduce)"), "change", policyChanged);
  scope.listen(view, "resize", refresh);
  scope.listen(view, "aeris:layoutchange", refresh);
  if (!sizes) scope.listen(doc, "click", refresh);
  doc.fonts?.ready?.then(refresh);
  if (doc.documentElement?.nodeType === 1) {
    const policy = new view.MutationObserver(policyChanged);
    policy.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-android-reduced-motion", "data-p07-ui"] });
    scope.add(() => policy.disconnect());
    const dynamic = new view.MutationObserver(records => {
      let removed = false;
      for (const record of records) {
        if (record.removedNodes?.length) removed = true;
        for (const node of record.addedNodes || []) {
          if (node.nodeType !== 1) continue;
          if (node.getAttribute("role") === "tablist") register(node);
          node.querySelectorAll("[role='tablist']").forEach(register);
        }
      }
      if (removed) prune();
    });
    dynamic.observe(doc.documentElement, { childList: true, subtree: true });
    scope.add(() => dynamic.disconnect());
  }
  return () => {
    scope.dispose();
    reset();
    mutations.disconnect();
    sizes?.disconnect();
    for (const [group, marker] of groups) {
      marker?.remove();
      group.classList.remove("ds-motion-tabs");
    }
    groups.clear();
  };
}

const installed = new WeakMap();
export function installMotionSystem(doc = globalThis.document) {
  if (!doc?.addEventListener) return () => {};
  if (installed.has(doc)) return installed.get(doc);
  const view = doc.defaultView;
  const pressed = new Map();
  const pointerTargets = new Map();
  const keyboardTargets = new Map();
  const disposers = [];
  const disclosures = new WeakMap();
  const clock = () => view.performance.now();

  const resolveInteractiveTarget = (node) => {
    if (!node?.closest) return null;
    const direct = node.closest(INTERACTIVE_SELECTOR);
    if (direct) return direct;
    const label = node.closest("label");
    if (label?.control && !label.control.disabled) return label.control;
    return null;
  };

  const usable = (node) => node && !node.disabled && node.getAttribute?.("aria-disabled") !== "true" && !node.closest?.("[inert]");

  function clear(node) {
    const item = pressed.get(node);
    if (item?.timer) view.clearTimeout(item.timer);
    pressed.delete(node);
    node?.removeAttribute?.("data-aeris-pressed");
  }

  function press(node) {
    if (!usable(node) || node.hasAttribute?.("data-drag-handle") || node.hasAttribute?.("data-workspace-drag-handle")) return;
    clear(node);
    pressed.set(node, { at: clock(), timer: null });
    node.setAttribute?.("data-aeris-pressed", "true");
  }

  function release(node, cancel = false) {
    const item = pressed.get(node);
    if (!item) return;
    const remaining = cancel || prefersReducedMotion(view) ? 0 : pressedReleaseDelay(item.at, clock());
    if (!remaining) clear(node);
    else item.timer = view.setTimeout(() => clear(node), remaining);
  }

  function reset() {
    for (const node of [...pressed.keys()]) clear(node);
    pointerTargets.clear();
    keyboardTargets.clear();
  }

  function listen(type, handler, options = { capture: true }) {
    doc.addEventListener(type, handler, options);
    disposers.push(() => doc.removeEventListener(type, handler, options));
  }

  listen("pointerdown", (event) => {
    if (event.button !== 0 || event.isPrimary === false) return;
    const node = resolveInteractiveTarget(event.target);
    if (!usable(node)) return;
    pointerTargets.set(event.pointerId, node);
    press(node);
  }, { capture: true, passive: true });

  listen("pointerup", (event) => {
    const node = pointerTargets.get(event.pointerId);
    if (node) release(node);
    pointerTargets.delete(event.pointerId);
  }, { capture: true, passive: true });

  listen("pointercancel", (event) => {
    const node = pointerTargets.get(event.pointerId);
    if (node) release(node, true);
    pointerTargets.delete(event.pointerId);
  }, { capture: true, passive: true });

  listen("keydown", (event) => {
    if (!event.repeat && (event.key === "Enter" || event.key === " ")) {
      const node = resolveInteractiveTarget(event.target);
      if (node && usable(node)) {
        keyboardTargets.set(event.code || event.key, node);
        press(node);
      }
    }
  });

  listen("keyup", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      const keyId = event.code || event.key;
      const node = keyboardTargets.get(keyId) || resolveInteractiveTarget(event.target);
      keyboardTargets.delete(keyId);
      if (node) release(node);
    }
  });

  listen("blur", (event) => {
    const node = resolveInteractiveTarget(event.target);
    if (node && pressed.has(node)) release(node, true);
  }, { capture: true, passive: true });

  listen("click", (event) => {
    const node = resolveInteractiveTarget(event.target);
    if (node?.tagName === "A" && pressed.has(node)) release(node);
  }, { capture: true, passive: true });

  // Semantic invalid/input feedback sync across native forms.
  listen("invalid", (event) => {
    const control = event.target;
    if (!control?.setAttribute) return;
    control.setAttribute("data-feedback-state", "error");
    if (!prefersReducedMotion(view) && typeof control.animate === "function") {
      control.animate(
        [
          { transform: "translate3d(-3px, 0, 0)" },
          { transform: "translate3d(3px, 0, 0)" },
          { transform: "translate3d(-2px, 0, 0)" },
          { transform: "translate3d(0, 0, 0)" },
        ],
        { duration: 180, easing: MOTION.easing },
      )?.finished?.catch?.(() => {});
    }
  }, { capture: true });

  listen("input", (event) => {
    if (event.target?.getAttribute?.("data-feedback-state") === "error") {
      event.target.removeAttribute("data-feedback-state");
    }
  }, { capture: true, passive: true });

  listen("change", (event) => {
    if (event.target?.getAttribute?.("data-feedback-state") === "error") {
      event.target.removeAttribute("data-feedback-state");
    }
  }, { capture: true, passive: true });

  listen("visibilitychange", () => { if (doc.hidden) reset(); });
  listen("thewyj:reduced-motion", reset);
  view.addEventListener("blur", reset);
  disposers.push(() => view.removeEventListener("blur", reset));

  // Native details semantics remain the authority, including programmatic opens.
  // Only a small disclosure is allowed to animate layout; large ledgers keep a
  // single layout change plus a short compositor effect.
  function setDisclosureOpen(details, state, value) {
    if (details.open !== value) { state.ownedWrites++; details.open = value; }
  }

  function animateDisclosure(details, summary) {
    let state = disclosures.get(details);
    if (!state) {
      state = {
        targetOpen: details.open,
        generation: 0,
        ownedWrites: 0,
        animation: null,
        height: details.style.height,
        overflow: details.style.overflow,
      };
      disclosures.set(details, state);
    }
    const start = details.getBoundingClientRect().height;
    state.targetOpen = !state.targetOpen;
    const generation = ++state.generation;
    state.animation?.cancel();
    details.style.height = state.height;
    details.style.overflow = state.overflow;
    if (state.targetOpen) setDisclosureOpen(details, state, true);
    summary.setAttribute("aria-expanded", String(state.targetOpen));
    const end = state.targetOpen ? details.getBoundingClientRect().height : summary.getBoundingClientRect().height;
    const finish = () => {
      if (generation !== state.generation) return;
      details.style.height = state.height;
      details.style.overflow = state.overflow;
      setDisclosureOpen(details, state, state.targetOpen);
      state.animation = null;
    };
    const duration = motionDuration("expand", view);
    if (!duration || typeof details.animate !== "function") { finish(); return; }
    if (Math.abs(start - end) <= 280) {
      details.style.overflow = "hidden";
      state.animation = details.animate([{ height: `${start}px` }, { height: `${end}px` }], { duration, easing: MOTION.easing });
    } else {
      setDisclosureOpen(details, state, state.targetOpen);
      state.animation = details.animate([{ opacity: 0.94 }, { opacity: 1 }], { duration: motionDuration("fast", view), easing: MOTION.easing });
    }
    state.animation.finished.then(finish, () => {});
  }

  listen("click", (event) => {
    const summary = event.target?.closest?.("summary");
    if (!summary || event.target?.closest?.("a,button,input") || event.defaultPrevented) return;
    const details = summary.parentElement;
    if (details?.tagName !== "DETAILS") return;
    // Anchored menus render an overlay popover outside summary flow.
    if (details.classList?.contains("account-menu") || summary.getAttribute?.("aria-haspopup") === "menu") return;
    event.preventDefault();
    animateDisclosure(details, summary);
  }, { capture: false });

  const disclosureObserver = new view.MutationObserver((records) => {
    for (const record of records) {
      const details = record.target;
      const state = disclosures.get(details);
      if (!state) continue;
      if (state.ownedWrites > 0) { state.ownedWrites--; continue; }
      // Data/viewport owners can open or close; either supersedes old completion.
      state.targetOpen = details.open;
      state.generation++;
      state.animation?.cancel();
      state.animation = null;
      details.style.height = state.height;
      details.style.overflow = state.overflow;
      details.querySelector("summary")?.setAttribute("aria-expanded", String(details.open));
    }
  });
  disclosureObserver.observe(doc.documentElement, { subtree: true, attributes: true, attributeFilter: ["open"] });
  disposers.push(() => disclosureObserver.disconnect());

  disposers.push(installSelectionIndicators(doc));

  // Scroll-progress & Bento internal parallax controller (auto-tracks [data-scroll-3d] & [data-bento-wall]).
  const scrollController = createScrollProgressController({ root: doc, doc, view });
  disposers.push(() => scrollController.dispose());

  // Install global bridge for classic scripts when running in a browser window.
  if (view && view === globalThis.window) installMotionGlobal(view);

  doc.documentElement.setAttribute?.("data-aeris-motion-ready", "true");
  const dispose = () => {
    reset();
    for (const cleanup of disposers) cleanup();
    doc.documentElement.removeAttribute?.("data-aeris-motion-ready");
    installed.delete(doc);
  };
  installed.set(doc, dispose);
  return dispose;
}

const activeRouteEntrances = new WeakMap();

/**
 * Play a transform-only route view entrance (keeps opacity: 1 for WCAG contrast)
 * while interrupting cleanly on rapid route switching and respecting reduced motion.
 */
export function animateRouteViewEntrance(element, {
  view = globalThis.window,
  distanceY = 14,
  duration = MOTION.page,
} = {}) {
  if (!element || typeof element.animate !== "function") return null;
  const prev = activeRouteEntrances.get(element);
  if (prev) {
    try { prev.cancel(); } catch (_) {}
  }
  const reduced = prefersReducedMotion(view);
  const keyframes = reduced
    ? [{ opacity: 0.72 }, { opacity: 1 }]
    : [
      { opacity: 0.12, transform: `translate3d(0, ${distanceY}px, 0)` },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ];
  const animation = element.animate(keyframes, {
    duration: reduced ? 90 : Math.max(180, Math.min(300, Number(duration) || 240)),
    easing: reduced ? MOTION.easing : MOTION.spring,
    fill: "none",
  });
  activeRouteEntrances.set(element, animation);
  animation.finished?.then?.(() => {
    if (activeRouteEntrances.get(element) === animation) activeRouteEntrances.delete(element);
  }, () => {
    if (activeRouteEntrances.get(element) === animation) activeRouteEntrances.delete(element);
  });
  return animation;
}

const RELEASE_SEARCH = (() => {
  try {
    return new URL(import.meta.url).search || "";
  } catch (_) {
    return "";
  }
})();

export const DEFAULT_PREFETCH_ROUTES = Object.freeze({
  tools: [`/tools.js${RELEASE_SEARCH}`],
  workflows: [`/workflows.js${RELEASE_SEARCH}`, `/tools.js${RELEASE_SEARCH}`],
  finance: [`/js/finance/app.js${RELEASE_SEARCH}`, `/js/finance/candidates.js${RELEASE_SEARCH}`],
  language: [`/learning-sync.js${RELEASE_SEARCH}`],
  changelog: [`/changelog.js${RELEASE_SEARCH}`],
  account: [`/js/account/security-center.js${RELEASE_SEARCH}`],
});

/**
 * Low-priority static module/asset prefetcher for likely next routes.
 * Respects offline status, Save-Data, slow 2G connections, and never touches private API data.
 */
export function createAssetPrefetcher({
  doc = globalThis.document,
  view = globalThis.window,
  routes = DEFAULT_PREFETCH_ROUTES,
} = {}) {
  const prefetched = new Set();
  function networkAllowsPrefetch() {
    const nav = view?.navigator || globalThis.navigator;
    if (nav?.onLine === false) return false;
    const conn = nav?.connection || nav?.mozConnection || nav?.webkitConnection;
    if (conn?.saveData === true) return false;
    const eff = String(conn?.effectiveType || "").toLowerCase();
    if (eff === "slow-2g" || eff === "2g") return false;
    return true;
  }
  function prefetchUrl(url) {
    if (!doc?.head || !url || prefetched.has(url) || !networkAllowsPrefetch()) return false;
    prefetched.add(url);
    const link = doc.createElement("link");
    link.rel = "prefetch";
    link.href = url;
    link.crossOrigin = "anonymous";
    doc.head.append(link);
    return true;
  }
  function prefetchRoute(routeKey) {
    const assets = routes?.[routeKey];
    if (!Array.isArray(assets) || !networkAllowsPrefetch()) return 0;
    let count = 0;
    for (const url of assets) {
      if (prefetchUrl(url)) count += 1;
    }
    return count;
  }
  function scheduleIdleWarmup(keys = ["tools", "changelog"]) {
    if (!networkAllowsPrefetch()) return;
    const run = () => {
      for (const key of keys) prefetchRoute(key);
    };
    if (typeof view?.requestIdleCallback === "function") {
      view.requestIdleCallback(run, { timeout: 2200 });
    } else if (typeof view?.setTimeout === "function") {
      view.setTimeout(run, 1400);
    }
  }
  return Object.freeze({
    prefetchRoute,
    prefetchUrl,
    scheduleIdleWarmup,
    count: () => prefetched.size,
  });
}

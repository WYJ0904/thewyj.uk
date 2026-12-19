import {
  MOTION, createMotionScope, createMotionTrack, createVelocitySampler, prefersReducedMotion, resistBounds, springAt,
} from "../core/motion.js?release=20261219-aeris-task58-workspaces-r3";
import { translate } from "../core/locale.js?release=20261219-aeris-task58-workspaces-r3";

const copy = {
  cards: ["用词卡学习", "Study cards", "カードで学ぶ"],
  list: ["返回词表", "Word list", "一覧に戻る"],
  prev: ["上一张", "Previous", "前のカード"],
  next: ["下一张", "Next", "次のカード"],
  flip: ["翻转", "Flip", "めくる"],
  front: ["正面", "Front", "表"],
  back: ["背面", "Back", "裏"],
  listen: ["朗读", "Listen", "発音"],
};
const label = key => translate(copy, key, {});

function spatialMotion() {
  return !prefersReducedMotion() && document.documentElement.dataset.p07Ui !== "disabled"
    && !(navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 || navigator.connection?.saveData);
}

// The logical target is committed immediately. WAAPI only presents the path to it.
// Sample the running track at its own clock on interruption, including velocity.
function motionAxis(element, transform, position) {
  let running;
  function paint(value) {
    element.style.transform = transform(value);
    position = value;
  }
  function hold() {
    if (!running) return {position, velocity: 0};
    const {player, sample} = running;
    const state = sample((player.currentTime || 0) / 1000);
    player.cancel();
    running = null;
    paint(state.position);
    return state;
  }
  function settle(target, sample) {
    hold();
    paint(target);
    if (!sample || !element.animate || !spatialMotion() || sample(0).done) return;
    const frames = [];
    for (let ms = 0; ms < 800; ms += MOTION.sampleMs) {
      const state = sample(ms / 1000);
      if (state.done) break;
      frames.push({transform: transform(state.position)});
    }
    frames.push({transform: transform(target)});
    const player = element.animate(frames, {duration: (frames.length - 1) * MOTION.sampleMs});
    running = {player, sample};
    player.onfinish = () => { if (running?.player === player) running = null; };
  }
  paint(position);
  return {hold, paint, settle};
}

// Only neighbouring entries of this already-visible vocabulary block are reachable.
export function cardStep(index, count, dx, speed, width) {
  const direction = -Math.sign(dx);
  const far = Math.abs(dx) >= Math.min(112, width * 0.25);
  const flick = Math.abs(dx) >= MOTION.gesture.distance * 3 && Math.abs(speed) >= MOTION.gesture.fling;
  if ((!far && !flick) || dx * speed < 0 && Math.abs(speed) >= MOTION.gesture.fling) return 0;
  return index + direction >= 0 && index + direction < count ? direction : 0;
}

const chevron = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';

function mountDeck(scope, list, items, state, play) {
  const block = list.parentElement;
  const heading = block.querySelector("h3");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "button-secondary cur-switch";
  const header = document.createElement("div");
  header.className = "cur-vocab-head";
  heading.replaceWith(header);
  header.append(heading, toggle);
  const deck = document.createElement("div");
  deck.className = "cur-deck";
  deck.innerHTML = `
    <div class="cur-deck-meta">
      <span class="cur-position tabular-nums"></span>
      <button type="button" class="button-ghost cur-listen">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5zM15 9a4 4 0 0 1 0 6M18 5a9 9 0 0 1 0 14"/></svg>
        <span></span>
      </button>
    </div>
    <button type="button" class="button-ghost cur-window" aria-live="polite" aria-atomic="true">
      <span class="cur-strip"></span>
    </button>
    <div class="cur-deck-nav">
      <button type="button" class="button-secondary cur-prev">${chevron}<span></span></button>
      <button type="button" class="primary cur-turn"></button>
      <button type="button" class="button-secondary cur-next"><span></span>${chevron}</button>
    </div>`;
  list.before(deck);
  const viewport = deck.querySelector(".cur-window");
  const strip = deck.querySelector(".cur-strip");
  const turn = deck.querySelector(".cur-turn");
  const prev = deck.querySelector(".cur-prev");
  const next = deck.querySelector(".cur-next");
  const audio = deck.querySelector(".cur-listen");
  const position = deck.querySelector(".cur-position");
  let drag, frame, suppressClick;
  const slides = [];
  const slide = motionAxis(strip, n => `translate3d(${-n * 100}%,0,0)`, state.index);

  function buildSlides() {
    for (const [index, item] of items.entries()) {
      const slot = document.createElement("span");
      slot.className = "cur-slot";
      slot.innerHTML = `<span class="cur-sheet">
        <span class="cur-face" lang="ja"></span>
        <span class="cur-face cur-reverse"><strong lang="ja"></strong><span></span></span>
      </span>`;
      const sheet = slot.firstElementChild;
      const [front, back] = sheet.children;
      front.textContent = item.term;
      back.firstElementChild.textContent = item.reading;
      back.lastElementChild.textContent = item.meaning;
      strip.append(slot);
      const axis = motionAxis(sheet, angle => {
        const lift = Math.sin(angle * Math.PI / 180);
        return `perspective(1200px) scale(${1 - lift * lift * 0.055}) rotateY(${angle}deg)`;
      }, state.backs.has(index) ? 180 : 0);
      slides.push({slot, front, back, axis});
    }
  }

  function localize() {
    audio.querySelector("span").textContent = label("listen");
    prev.querySelector("span").textContent = label("prev");
    next.querySelector("span").textContent = label("next");
    turn.textContent = label("flip");
    update();
  }

  function update() {
    const {index, open, backs} = state;
    const action = label(open ? "list" : "cards");
    if (toggle.textContent !== action) toggle.textContent = action;
    if (list.hidden !== open) list.hidden = open;
    if (deck.hidden === open) deck.hidden = !open;
    if (!open) return;
    if (!slides.length) buildSlides();
    const item = items[index];
    const side = backs.has(index) ? "back" : "front";
    position.textContent = `${index + 1} / ${items.length}　${label(side)}`;
    for (const [i, {slot, front, back}] of slides.entries()) {
      slot.setAttribute("aria-hidden", String(i !== index));
      front.setAttribute("aria-hidden", String(backs.has(i)));
      back.setAttribute("aria-hidden", String(!backs.has(i)));
    }
    viewport.setAttribute("aria-label", [position.textContent, side === "front" ? item.term
      : [item.reading, item.meaning].filter(Boolean).join(" "), label("flip")].join(", "));
    audio.hidden = !item.audio_text;
    // Keep focus on the control when reaching an end, including for keyboard users.
    prev.setAttribute("aria-disabled", String(index === 0));
    next.setAttribute("aria-disabled", String(index === items.length - 1));
  }

  function move(step, speed = 0, width = viewport.clientWidth) {
    const from = slide.hold();
    state.index += step;
    if (step) update();
    const target = state.index;
    const track = createMotionTrack((from.position - target) * width, speed || from.velocity * width,
      {snaps: [0], min: -width, max: width});
    slide.settle(target, t => {
      const v = track(t);
      return {...v, position: target + v.position / width, velocity: v.velocity / width};
    });
  }

  function flip(change, speed = 0) {
    const {index, backs} = state;
    const axis = slides[index].axis;
    const from = axis.hold();
    if (change) {
      if (backs.has(index)) backs.delete(index);
      else backs.add(index);
      update();
    }
    const target = backs.has(index) ? 180 : 0;
    const pace = 0.62;
    axis.settle(target, t => {
      const v = springAt(t * pace, from.position, (speed || from.velocity) / pace, target);
      return {...v, velocity: v.velocity * pace};
    });
  }

  function release() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    const old = drag;
    drag = null;
    if (old?.node.hasPointerCapture(old.id)) old.node.releasePointerCapture(old.id);
    delete deck.dataset.dragging;
    return old;
  }

  function reset() {
    release();
    slide.settle(state.index);
    slides.forEach(({axis}, i) => axis.settle(state.backs.has(i) ? 180 : 0));
  }

  function begin(event) {
    if (drag || !event.isPrimary || event.button !== 0) return;
    const {currentTarget: node, clientX: x, clientY: y, pointerId: id} = event;
    suppressClick = null;
    if (event.pointerType !== "mouse" && Math.min(x, innerWidth - x) < MOTION.gesture.edge) {
      suppressClick = node;
      return;
    }
    const turning = node === turn;
    const sample = createVelocitySampler();
    sample(x, event.timeStamp);
    const width = viewport.clientWidth;
    if (!width) return;
    node.setPointerCapture(id);
    const axis = turning ? slides[state.index].axis : slide;
    drag = {x, y, id, node, width, turning, axis, sample, origin: axis.hold().position,
      scale: (state.backs.has(state.index) ? -1 : 1) * 180 / Math.min(160, width * 0.55)};
  }

  function follow(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.speed = drag.sample(event.clientX, event.timeStamp);
    if (!drag.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < MOTION.gesture.distance) return;
      suppressClick = drag.node;
      if (Math.abs(dx) <= Math.abs(dy)) return reset();
      drag.active = true;
      drag.spatial = spatialMotion();
      drag.sign = Math.sign(dx);
      deck.dataset.dragging = "true";
    }
    drag.dx = dx;
    if (!drag.spatial || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const {axis, origin, turning, dx, width, sign, scale} = drag;
      const first = Math.max(state.index - 1, 0);
      const last = Math.min(state.index + 1, items.length - 1);
      axis.paint(turning ? resistBounds(origin + dx * sign * scale, 0, 180, 10)
        : resistBounds(origin - dx / width, first, last, MOTION.physics.resistance / width));
    });
  }

  function end(event) {
    if (event.pointerId !== drag?.id) return;
    follow(event);
    const gesture = release();
    if (!gesture) return;
    const {turning, active, speed, dx, sign, scale, width} = gesture;
    if (!active) {
      if (!turning) move(0, 0, width);
      return;
    }
    if (turning) {
      const change = dx * sign > 0 && Math.abs(dx * scale) >= 90;
      flip(change, Math.max(-850, Math.min(850, speed * sign * scale)));
    } else {
      move(cardStep(state.index, items.length, dx, speed, width), -speed, width);
    }
  }

  for (const node of [viewport, turn]) {
    scope.listen(node, "pointerdown", begin);
    scope.listen(node, "pointermove", follow);
    scope.listen(node, "pointerup", end);
    for (const type of ["pointercancel", "lostpointercapture"]) {
      scope.listen(node, type, e => { if (e.pointerId === drag?.id) reset(); });
    }
    scope.listen(node, "click", e => {
      if (e.detail && suppressClick === node) { suppressClick = null; return; }
      if (!drag) flip(true);
    });
  }
  scope.listen(toggle, "click", () => {
    reset();
    state.open = !state.open;
    update();
  });
  scope.listen(audio, "click", () => play(items[state.index].audio_text, audio));
  function step(by) {
    if (drag) reset();
    if (items[state.index + by]) move(by);
  }
  scope.listen(prev, "click", () => step(-1));
  scope.listen(next, "click", () => step(1));
  scope.listen(window, "keydown", e => { if (drag && e.key === "Escape") reset(); });
  scope.listen(deck, "keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "Escape") return reset();
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      if (!event.repeat) step(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  });
  scope.listen(document, "aeris-language-change", localize);
  scope.listen(window, "blur", reset);
  scope.listen(window, "resize", reset);
  scope.listen(document, "visibilitychange", reset);
  scope.listen(window.matchMedia("(prefers-reduced-motion: reduce)"), "change", reset);
  scope.add(reset);
  localize();
  return reset;
}

// Keep only presentation state across a same-lesson render (e.g. after submitting).
export function mountVocabulary(content, blocks, play, views) {
  const scope = createMotionScope();
  const resets = [];
  for (const list of content.querySelectorAll("[data-vocabulary]")) {
    const key = list.dataset.vocabulary;
    const items = blocks[key].items;
    if (!Array.isArray(items) || !items.length) continue;
    const state = views.get(key) || {index: 0, open: false, backs: new Set()};
    if (state.index >= items.length) state.index = 0;
    views.set(key, state);
    resets.push(mountDeck(scope, list, items, state, play));
  }
  const observer = new MutationObserver(() => resets.forEach(reset => reset()));
  observer.observe(document.getElementById("curriculumPage"), {attributes: true, attributeFilter: ["aria-hidden"]});
  observer.observe(document.documentElement, {attributes: true, attributeFilter: ["data-p07-ui", "data-android-reduced-motion"]});
  scope.add(() => observer.disconnect());
  return scope;
}

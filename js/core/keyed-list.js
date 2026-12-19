// Presentation only: preserve unaffected rows, focus and scroll position.
// Durable entities, ordering and lifecycle decisions remain with each caller.
import { rowRenderRoot } from "./parked-rows.js?release=20261219-aeris-commerce-integration";
import { MOTION, cancelFlip, captureFlipSnapshot, playFlipSnapshot } from "./motion.js?release=20261219-aeris-commerce-integration";

const lists = new WeakMap();
const focusable = 'button,input,select,textarea,a[href],[tabindex]';
const listMotion = {
  list: true, scale: false, duration: MOTION.reorder,
  selector: ":scope > [data-workspace-key]", getKey: node => node.dataset.workspaceKey,
};

export function reconcileKeyedRows(container, items, { key, signature, render, empty = '', flip = false, updateControls } = {}) {
  if (!container) return null;
  const target = rowRenderRoot(container);
  let cache = lists.get(container);
  if (!cache) { cache = new Map(); lists.set(container, cache); }
  const keys = items.map(item => String(key(item)));
  const wanted = new Set(keys);
  let flipOptions = flip === true ? {} : (flip && typeof flip === "object" ? flip : null);
  let stamps;
  if (flipOptions?.list) {
    // Sync/status renders often carry no row change. Let any current motion
    // finish uninterrupted and avoid a layout read for that common case.
    stamps = items.map(item => signature ? signature(item) : render(item));
    const changed = cache.size !== items.length || keys.some((id, i) => {
      const entry = cache.get(id);
      return !entry || entry.stamp !== stamps[i] || entry.node.parentNode !== target ||
        (i && entry.node.previousElementSibling !== cache.get(keys[i - 1]).node);
    });
    if (!changed && items.length) {
      updateControls?.();
      return null;
    }
    flipOptions = changed && target === container && container.isConnected
      ? { ...listMotion, ...flipOptions } : null;
  }
  const beforeFlip = flipOptions ? captureFlipSnapshot(target, flipOptions) : null;
  const visibleSlots = flipOptions?.list && beforeFlip.size
    ? new Set(Array.from(beforeFlip.values(), row => row.index)) : null;
  const measuring = [];
  // Include sibling controls that can push the list down in this write batch.
  updateControls?.();
  let restoreFocus;
  for (const [id, entry] of cache) {
    if (!wanted.has(id)) { cancelFlip(entry.node); entry.node.remove(); cache.delete(id); }
  }
  if (!items.length) {
    if (target === container) {
      if (container.innerHTML !== empty) container.innerHTML = empty;
    } else {
      const template = container.ownerDocument.createElement('template');
      template.innerHTML = empty;
      target.replaceChildren(template.content);
    }
    return flipOptions ? playFlipSnapshot(target, beforeFlip, flipOptions) : null;
  }
  for (const node of [...target.children]) {
    if (!node.dataset.workspaceKey || !wanted.has(node.dataset.workspaceKey)) node.remove();
  }
  let cursor = target.firstElementChild;
  for (const [i, item] of items.entries()) {
    const id = keys[i];
    const stamp = stamps ? stamps[i] : signature ? signature(item) : render(item);
    let entry = cache.get(id);
    if (!entry || entry.node.parentNode !== target || entry.stamp !== stamp) {
      const template = container.ownerDocument.createElement('template');
      template.innerHTML = (signature ? render(item) : stamp).trim();
      const node = template.content.firstElementChild;
      if (!node) throw new Error('A workspace row must have one root element');
      node.dataset.workspaceKey = id;
      // Newly inserted content-visibility:auto rows initially report their
      // intrinsic placeholder height. Lay out only replacements in view.
      if (visibleSlots?.has(i) && !node.style.contentVisibility) {
        node.style.contentVisibility = "visible";
        measuring.push(node);
      }
      if (entry?.node.parentNode === target) {
        const active = container.ownerDocument.activeElement;
        if (entry.node === active) restoreFocus = node;
        else if (active && entry.node.contains(active)) {
          const index = [...entry.node.querySelectorAll(focusable)].indexOf(active);
          const controls = node.querySelectorAll(focusable);
          restoreFocus = controls[index] || controls[0];
        }
        if (cursor === entry.node) cursor = node;
        cancelFlip(entry.node);
        entry.node.replaceWith(node);
      }
      entry = { node, stamp }; cache.set(id, entry);
    }
    if (entry.node !== cursor) {
      const active = container.ownerDocument.activeElement;
      if (active && entry.node.contains(active)) restoreFocus = active;
      target.insertBefore(entry.node, cursor);
    }
    cursor = entry.node.nextElementSibling;
  }
  restoreFocus?.focus({ preventScroll: true });
  const motion = flipOptions ? playFlipSnapshot(target, beforeFlip, flipOptions) : null;
  if (measuring.length) motion.finished.then(() => {
    for (const node of measuring) node.style.removeProperty("content-visibility");
  });
  return motion;
}

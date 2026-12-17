export function escapeJsonLd(data) {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

export function removeHiddenClass(el) {
  const cls = String(el.getAttribute("class") || "");
  const next = cls
    .split(/\s+/)
    .filter((token) => token && token !== "hidden")
    .join(" ");
  if (next) el.setAttribute("class", next);
  else el.removeAttribute("class");
  el.setAttribute("aria-hidden", "false");
}

export function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key.startsWith("on") && typeof value === "function") {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, String(value));
  }
  appendKids(node, kids);
  return node;
}

export function svg(tag, attrs = {}, ...kids) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    node.setAttribute(key, String(value));
  }
  appendKids(node, kids);
  return node;
}

function appendKids(node, kids) {
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
}

/** Tap adds the piece. A drag onto the till does the same. */
export function bindPiece(node, onPlace) {
  node.addEventListener("pointerdown", (event) => {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    let ghost = null;
    const move = (ev) => {
      if (!ghost && Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
        ghost = node.cloneNode(true);
        ghost.classList.add("ghost");
        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;
        document.body.append(ghost);
      }
      if (ghost) {
        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        document.querySelectorAll("[data-drop]").forEach((zone) => zone.classList.remove("hot"));
        under?.closest("[data-drop]")?.classList.add("hot");
      }
    };
    const up = (ev) => {
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      if (ghost) ghost.remove();
      document.querySelectorAll("[data-drop]").forEach((zone) => zone.classList.remove("hot"));
      if (!ghost) {
        onPlace();
        return;
      }
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      if (under?.closest("[data-drop='till']")) onPlace();
    };
    try {
      node.setPointerCapture(event.pointerId);
    } catch {
      /* older webkit */
    }
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
  });
}

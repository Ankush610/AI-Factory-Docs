// Zoom, pan and full screen for every Mermaid diagram.
// Material draws each diagram in a closed shadow root that replaces <pre class="mermaid">, so we can't reach the
// SVG: we wrap the <pre> in a "stage" and move/scale the stage instead.
// Icons: Material Design Icons (plus, minus, restore, fullscreen, fullscreen-exit), as shipped with Material.
const ICON = {
  in: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z",
  out: "M19 13H5v-2h14z",
  reset: "M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6a7 7 0 0 1 7-7 7 7 0 0 1 7 7 7 7 0 0 1-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.9 8.9 0 0 0 13 21a9 9 0 0 0 9-9 9 9 0 0 0-9-9",
  full: "M5 5h5v2H7v3H5zm9 0h5v5h-2V7h-3zm3 9h2v5h-5v-2h3zm-7 3v2H5v-5h2v3z",
  exit: "M14 14h5v2h-3v3h-2zm-9 0h5v5H8v-3H5zm3-9h2v5H5V8h3zm11 3v2h-5V5h2v3z",
};
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const btn = (act, label) =>
  `<button type="button" data-act="${act}" title="${label}" aria-label="${label}">${svg(ICON[act])}</button>`;

document.querySelectorAll("pre.mermaid").forEach((pre) => {
  const box = document.createElement("div");
  box.className = "diagram";
  box.innerHTML =
    '<div class="diagram-tools">' +
    btn("in", "Zoom in") + btn("out", "Zoom out") + btn("reset", "Reset view") + btn("full", "Full screen") +
    "</div>" +
    '<div class="diagram-view" title="Drag to move · Ctrl + scroll to zoom (just scroll in full screen)">' +
    '<div class="diagram-stage"></div></div>';
  pre.replaceWith(box);
  const view = box.querySelector(".diagram-view");
  const stage = box.querySelector(".diagram-stage");
  stage.append(pre);

  let s = 1, x = 0, y = 0;
  const apply = () => (stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`);
  const reset = () => { s = 1; x = 0; y = 0; apply(); };
  // zoom by factor f, keeping the point (cx, cy) of the view still
  const zoom = (f, cx = view.clientWidth / 2, cy = view.clientHeight / 2) => {
    f = Math.min(8, Math.max(0.25, s * f)) / s;
    x = cx - (cx - x) * f; y = cy - (cy - y) * f; s *= f; apply();
  };
  const isFull = () => document.fullscreenElement === box || box.classList.contains("diagram-max");
  // full screen button shows "maximize" or "minimize" to match the current state; the view starts fresh each time
  const fullBtn = box.querySelector('[data-act="full"]');
  const sync = () => {
    const on = isFull(), label = on ? "Exit full screen (Esc)" : "Full screen";
    fullBtn.innerHTML = svg(on ? ICON.exit : ICON.full);
    fullBtn.title = label; fullBtn.setAttribute("aria-label", label);
    reset();
  };

  box.querySelector(".diagram-tools").addEventListener("click", (e) => {
    const act = e.target.closest("button")?.dataset.act;
    if (act === "in") zoom(1.25);
    else if (act === "out") zoom(0.8);
    else if (act === "reset") reset();
    else if (act === "full") {
      const max = () => { box.classList.toggle("diagram-max"); sync(); };
      if (document.fullscreenElement) document.exitFullscreen();
      else if (box.classList.contains("diagram-max") || !box.requestFullscreen) max();
      else box.requestFullscreen().catch(max);   // refused (iframe, policy) or no API (iPhone): fill the window
    }
  });
  box.addEventListener("fullscreenchange", sync);
  box.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && box.classList.contains("diagram-max")) { box.classList.remove("diagram-max"); sync(); }
  });

  // Ctrl/Cmd + wheel zooms (plain wheel keeps scrolling the page); in full screen any wheel zooms
  view.addEventListener("wheel", (e) => {
    if (!(e.ctrlKey || e.metaKey || isFull())) return;
    e.preventDefault();
    const r = view.getBoundingClientRect();
    zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });

  // drag to pan
  let drag = null;
  view.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    drag = { px: e.clientX - x, py: e.clientY - y };
    view.setPointerCapture(e.pointerId);
    view.classList.add("dragging");
  });
  view.addEventListener("pointermove", (e) => {
    if (!drag) return;
    x = e.clientX - drag.px; y = e.clientY - drag.py; apply();
  });
  const stop = () => { drag = null; view.classList.remove("dragging"); };
  view.addEventListener("pointerup", stop);
  view.addEventListener("pointercancel", stop);
  view.addEventListener("dblclick", reset);
});

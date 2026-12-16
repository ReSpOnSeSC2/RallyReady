// Temporary courts for rehearsing service contact. Preserve each arrangement
// while the board is open, and always return to the unchanged guided lesson.
window.RR = window.RR || {};
RR.rotationsEditor = function (body, lesson, guide, helpers) {
  "use strict";
  const {ro, icon, btn, txt} = helpers;
  const h = RR.ui.h;
  const {t, name, zone, relative} = guide;
  const {validate, placement, scale} = RR.rotationsPractice;
  const state = {...lesson, phase:1, paths:false, practice:true};
  const drafts = new Map();
  let f, undoStack, active, drag;
  const board = RR.rotationsCourt(guide, select);
  const {el, court, pieces, coords} = board;
  el.setAttribute("aria-label", t("Drag or select a player, then tap a spot. Arrow keys move 5 cm.",
    "Trage un jucător sau selectează-l și atinge un loc. Săgețile mută cu 5 cm."));
  const area = h("div", {class:"re-area", "aria-hidden":"true"});
  const anchor = h("div", {class:"re-anchor", "aria-hidden":"true"}, [h("i"),h("i")]);
  court.append(area, anchor);
  const options = [1,2,3,4,5,6].map(r => btn("re-tab", "R" + r, () => setup({r})));
  const scenarios = [t("Receiving","Preluare"),t("Serving","Serviciu")].map((s,i) =>
    btn("rt-mode", s, () => setup({serving:!!i})));
  const feet = btn("re-feet", t("Show feet", "Urme"), () => {
    const visible = el.classList.toggle("show-feet");
    pressed(feet, visible);
  });
  feet.setAttribute("aria-pressed","false");
  const libero = btn("re-libero", "Libero", () => setup({libero:!state.libero}));
  const reset = btn("re-reset", [icon("rotate",17), t("Reset", "Refă")], () => {
    const original = RR.rotations.formation(state.r, state.serving, state.libero);
    save();
    f.players.forEach(p => { p.steps[1] = original.by(p.zone).steps[1]; });
    draw();
  });
  const undo = btn("re-undo", [icon("undo",17), t("Undo","Anulează")], () => {
    const last = undoStack.pop();
    if (!last) return;
    last.positions.forEach((xy, i) => { f.players[i].steps[1] = xy; });
    select(last.role);
  });
  const roster = RR.rotations.zones.map(z => btn("re-person", "", () => select(f.by(z).role)));
  const selected = txt("strong", "");
  const metrics = txt("span", "", "re-metrics");
  const cue = txt("p", "", "re-cue");
  const result = h("div", {class:"re-result", role:"status", "aria-atomic":"true"});
  const explain = txt("p", "", "re-explain");
  const help = t("Drag a player or select her and tap a spot.", "Trage un jucător sau selectează-l și atinge un loc.");
  const caption = el.querySelector(".rt-caption");
  body.classList.add("re-editor");
  body.append(
    h("div", {class:"re-main"}, [
      h("div", {class:"re-tabs", role:"group", "aria-label":t("Rotation","Rotație")}, options),
      el,
      h("div", {class:"re-tools"}, [undo, reset, feet])
    ]),
    h("div", {class:"re-side"}, [
      h("div", {class:"re-situation"}, [h("div", {class:"rt-scenarios"}, scenarios), libero]),
      h("div", {class:"re-roster", role:"group", "aria-label":t("Choose a player","Alege un jucător")}, roster),
      result,
      h("div", {class:"re-selection"}, [selected, cue, metrics, explain]),
      h("details", {class:"re-help"}, [
        txt("summary",t("How to use this court","Cum folosești terenul")),
        txt("p", help + " " + t("Use the arrow keys on a player to move 5 cm at a time. Hold Shift for 50 cm.",
          "Folosește săgețile pentru pași de 5 cm. Cu Shift, pasul este de 50 cm.")),
        txt("p", t("Select Show feet to check the white footprints at contact. The center of the dot is the center of an example stance, 80 cm across and 26 cm deep. Green shows where that center can go with the other five fixed.",
          "Apasă Urme pentru a vedea poziția picioarelor la serviciu. Centrul punctului reprezintă centrul unei poziții de 80 cm lățime și 26 cm adâncime. Zona verde arată unde se poate afla centrul poziției cu ceilalți cinci pe loc.")),
        txt("p", t("Numbers stay with the starting zones. Reset restores this example. Close to discard practice moves and return to your lesson.",
          "Cifrele arată zonele inițiale. Refă restabilește exemplul. Închide pentru a renunța la mutări și a reveni la lecție."))
      ])
    ])
  );
  const pressed = (b, on) => b.setAttribute("aria-pressed", String(on));
  const metre = n => n.toFixed(2).replace(".", ro ? "," : ".") + " m";
  const pct = n => n * 100 / 9 + "%";
  const snap = (x, max) => Math.min(max, Math.max(0, Math.round(x * scale) / scale));

  function setup(patch) {
    if (drag) return;
    Object.assign(state, patch);
    const {r, serving, libero} = state;
    const key = [r, serving, libero].join("/");
    if (!drafts.has(key)) drafts.set(key, {f:RR.rotations.formation(r, serving, libero), undoStack:[]});
    ({f, undoStack} = drafts.get(key));
    select(patch === null ? lesson.track : serving ? f.server : "S");
  }
  function select(role) {
    active = f.players.find(p => p.role === role);
    state.track = role;
    draw();
  }
  function save() {
    // Edits always replace the coordinate pair so snapshots and model tables stay immutable.
    undoStack.push({role:active.role, positions:f.players.map(p => p.steps[1])});
    if (undoStack.length > 100) undoStack.shift();
  }
  function draw() {
    board.update(f, state);
    options.forEach((button,i) => pressed(button, i + 1 === state.r));
    scenarios.forEach((button,i) => pressed(button, !!i === state.serving));
    pressed(libero, state.libero);
    for (const [i, p] of f.players.entries()) {
      roster[i].textContent = p.label;
      roster[i].dataset.position = pieces[p.role].dataset.position;
      roster[i].setAttribute("aria-label", name(p.label) + " · " + zone(p.zone));
      pressed(roster[i], active === p);
      pressed(pieces[p.role], active === p);
    }
    const {left, top, right, bottom} = placement(f, active, state.serving);
    area.hidden = left > right || top > bottom;
    Object.assign(area.style, {left:pct(left), top:pct(top), width:pct(right-left), height:pct(bottom-top)});
    selected.textContent = active.label + " · " + name(active.label) + " · " + zone(active.zone);
    cue.textContent = relative(active, f, state.serving);
    explain.textContent = area.hidden ?
      t("Move a neighbour first to make space.", "Mută întâi un vecin pentru a face loc.") :
      t("Green shows where " + active.label + " can stand at the serve.", "Verde arată unde poate sta " + active.label + " la serviciu.");
    feedback();
  }
  function feedback() {
    const [x,y] = active.steps[1];
    Object.assign(anchor.style, coords([x,y]));
    metrics.textContent = t("From left ", "De la stânga ") + metre(x) + t("  ·  From net ", "  ·  De la fileu ") + metre(y);
    const {ok, issues, count} = validate(f, state.serving, ro);
    const errors = issues.filter(i => !i.spacing);
    const invalid = new Set(errors.flatMap(i => i.roles));
    f.players.forEach((p, i) => {
      pieces[p.role].classList.toggle("re-invalid", invalid.has(p.role));
      roster[i].classList.toggle("re-invalid", invalid.has(p.role));
    });
    undo.disabled = reset.disabled = !undoStack.length;
    // Keep a live cue inside the court, even when the detailed checks sit
    // below the fold on a phone. Give the selected player's fault priority.
    const issue = errors.find(i => i.roles.includes(active.role)) || issues[0];
    caption.classList.toggle("has-error", !ok);
    caption.textContent = issue ? issue.text : undoStack.length ?
      "✓ " + active.label + "  ·  " + metre(x) + t(" from left  ·  ", " de la stânga  ·  ") + metre(y) + t(" from net", " de la fileu") : help;
    const headline = ok ? t("In order at contact", "Ordine corectă la serviciu") :
      t("Fix the positioning", "Corectează pozițiile");
    const detail = issues.length ? issues.map(i => i.text) : [
      t("All " + count + " checks pass. Try moving " + active.label + " outside the green area.",
        "Toate cele " + count + " verificări au trecut. Mută " + active.label + " în afara zonei verzi.")];
    const key = headline + detail.join("");
    if (result.dataset.key === key) return;
    result.dataset.key = key;
    result.classList.toggle("has-error", !ok);
    result.replaceChildren(h("strong", {}, [icon(ok ? "ok" : "alert",18),headline]), ...detail.map(s => txt("p",s)));
  }
  function move(x, y) {
    const xy = [snap(x,9), snap(y, state.serving && active.zone === 1 ? 10.5 : 9)];
    if (xy.every((v,i) => v === active.steps[1][i])) return;
    if (!drag || !drag.saved) save();
    if (drag) drag.saved = true;
    active.steps[1] = xy;
    Object.assign(pieces[active.role].style, coords(xy));
    feedback();
  }

  // Keep the point originally touched on the athlete under the finger.
  // Pointer capture lets a drag continue across other players and sidelines.
  for (const [role, piece] of Object.entries(pieces)) {
    piece.addEventListener("pointerdown", e => {
      if (drag || !e.isPrimary || e.button !== 0) return;
      select(role);
      drag = {pointer:e.pointerId, x:e.clientX, y:e.clientY, start:active.steps[1],
        ratio:9 / court.getBoundingClientRect().width, saved:false};
      piece.setPointerCapture(e.pointerId);
      piece.classList.add("is-dragging");
    });
    piece.addEventListener("pointermove", e => {
      if (!drag || e.pointerId !== drag.pointer) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.saved && Math.hypot(dx,dy) < 3) return;
      move(drag.start[0] + dx * drag.ratio, drag.start[1] + dy * drag.ratio);
    });
    piece.addEventListener("lostpointercapture", e => {
      if (drag && e.pointerId === drag.pointer) {
        piece.classList.remove("is-dragging");
        drag = null;
      }
    });
    piece.addEventListener("keydown", e => {
      const dir = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowRight:[1,0], ArrowLeft:[-1,0]}[e.key];
      if (!dir || drag) return;
      e.preventDefault();
      if (active.role !== role) select(role);
      const step = e.shiftKey ? .5 : 1 / scale;
      move(active.steps[1][0] + step * dir[0], active.steps[1][1] + step * dir[1]);
    });
  }
  el.addEventListener("click", e => {
    if (drag || e.target.closest(".rt-player")) return;
    const rect = court.getBoundingClientRect();
    const x = 9 * (e.clientX - rect.left) / rect.width, y = 9 * (e.clientY - rect.top) / rect.height;
    if (x >= 0 && x <= 9 && y >= 0 && y <= (state.serving ? 10.5 : 9)) move(x, y);
  });
  setup(null);
};

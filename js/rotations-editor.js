// Drafts keep individual undo histories. A single save commits the entire
// rotation set, including unfinished work reopened from this device.
window.RR = window.RR || {};
RR.rotationsEditor = function (body, lesson, guide, helpers) {
  "use strict";
  const {ro, icon, btn, txt, applySetup, setups, onEdit, guides, setGuide} = helpers;
  const h = RR.ui.h;
  const {t, name, zone, relative} = guide;
  const {validate, placement, scale} = RR.rotationsPractice;
  const state = {...lesson, phase:1, paths:false, practice:true};
  const {slot, situation} = RR.rotationsSetups;
  const originalChoices = setups.bundle(lesson).preferred;
  const choices = {...originalChoices};
  const drafts = new Map();
  let f, draft, undoStack, active, drag, ready, hasSet = setups.hasSet();
  const positions = formation => JSON.stringify(formation.players.map(p => p.steps[1]));
  const board = RR.rotationsCourt(guide, select);
  const {el, court, pieces, coords} = board;
  el.setAttribute("aria-label", t("Drag or select a player, then tap a spot. Arrow keys move 5 cm.",
    "Trage un jucător sau selectează-l și atinge un loc. Săgețile mută cu 5 cm."));
  const area = h("div", {class:"re-area", "aria-hidden":"true"});
  const anchor = h("div", {class:"re-anchor", "aria-hidden":"true"}, [h("i"),h("i")]);
  court.append(area, anchor);
  const options = [1,2,3,4,5,6].map(r => btn("re-tab", "R" + r, () => setup(situation(choices[r]))));
  const scenarios = [t("Receiving","Preluare"),t("Serving","Serviciu")].map((s,i) =>
    btn("rt-mode", s, () => setup({serving:!!i})));
  const feet = btn("re-feet", t("Show feet", "Urme"), () => {
    const visible = el.classList.toggle("show-feet");
    pressed(feet, visible);
  });
  feet.setAttribute("aria-pressed","false");
  const lines = btn("re-lines", [icon("lines", 17), t("Lines", "Limite")], () => {
    if (drag) return;
    state.guides = !state.guides;
    const role = state.guides && state.serving && active.zone === 1 ? f.by(3).role : active.role;
    setGuide(state.r, state.guides ? role : undefined);
    select(role);
    onEdit(selection());
  });
  const libero = btn("re-libero", "Libero", () => setup({libero:!state.libero}));
  const reset = btn("re-reset", [icon("rotate",17), t("Reset", "Refă")], () => {
    remember();
    f.players.forEach(p => { p.steps[1] = draft.original.by(p.zone).steps[1]; });
    retain();
    draw();
  });
  const undo = btn("re-undo", [icon("undo",17), t("Undo","Anulează")], () => {
    const last = undoStack.pop();
    if (!last) return;
    last.positions.forEach((xy, i) => { f.players[i].steps[1] = xy; });
    active = f.players.find(p => p.role === last.role);
    retain();
    select(last.role);
  });
  const roster = RR.rotations.zones.map(z => btn("re-person", "", () => select(f.by(z).role)));
  const selected = txt("strong", "");
  const metrics = txt("span", "", "re-metrics");
  const cue = txt("p", "", "re-cue");
  const result = h("div", {class:"re-result", role:"status", "aria-atomic":"true"});
  const message = h("p", {class:"re-message", role:"status", "aria-atomic":"true"});
  const discard = btn("re-discard", t("Discard draft", "Șterge ciorna"), () => {
    if (drag) return;
    if (!setups.clearDraft(state.r, state.serving, state.libero)) {
      message.classList.add("has-error");
      message.textContent = t("Couldn’t remove the draft. Check browser storage.", "Nu am putut șterge ciorna. Verifică stocarea în browser.");
      return;
    }
    remember();
    JSON.parse(draft.saved).forEach((xy, i) => { f.players[i].steps[1] = xy; });
    draft.kept = true;
    onEdit({r:state.r, serving:state.serving, libero:state.libero, track:active.role});
    draw();
  });
  const save = btn("re-save rt-button", t("Save R1–R6", "Salvează R1–R6"), () => persist(false));
  const share = btn("re-share rt-button", [icon("share",16), t("Share R1–R6","Trimite R1–R6")], helpers.share);
  const replay = btn("re-play rt-button rt-dark", [icon("play", 16), h("span")], () => persist(true));
  const explain = txt("p", "", "re-explain");
  const limits = txt("p", "", "re-limits");
  const steps = [
    ["ArrowLeft", "prev", t("Left", "Stânga")], ["ArrowUp", "down", t("Toward net", "Spre fileu")],
    ["ArrowDown", "down", t("Away from net", "Spre fundul terenului")], ["ArrowRight", "next", t("Right", "Dreapta")]
  ].map(([key, arrow, title]) => btn("re-step", icon(arrow, 17), () => nudge(key), title + " · 5 cm"));
  const help = t("Drag a player or select her and tap a spot.", "Trage un jucător sau selectează-l și atinge un loc.");
  const caption = el.querySelector(".rt-caption");
  body.classList.add("re-editor");
  body.append(
    h("div", {class:"re-main"}, [
      h("div", {class:"re-tabs", role:"group", "aria-label":t("Rotation","Rotație")}, options),
      el,
      h("div", {class:"re-tools"}, [undo, reset, feet, lines])
    ]),
    h("div", {class:"re-side"}, [
      h("div", {class:"re-situation"}, [h("div", {class:"rt-scenarios"}, scenarios), libero]),
      h("div", {class:"re-persist"}, [
        h("div", {class:"re-buttons"}, [save, share, replay]),
        h("div", {class:"re-progress"}, [message, discard])
      ]),
      h("div", {class:"re-roster", role:"group", "aria-label":t("Choose a player","Alege un jucător")}, roster),
      result,
      h("div", {class:"re-selection"}, [selected, cue, metrics,
        h("div", {class:"re-adjust"}, [txt("b", t("Adjust 5 cm", "Pas de 5 cm")), steps]), explain, limits]),
      h("details", {class:"re-help"}, [
        txt("summary",t("How to use this court","Cum folosești terenul")),
        txt("p", help + " " + t("Use the arrow keys on a player to move 5 cm at a time. Hold Shift for 50 cm.",
          "Folosește săgețile pentru pași de 5 cm. Cu Shift, pasul este de 50 cm.")),
        txt("p", t("Select Show feet to check the white footprints at contact. The center of the dot is the center of an example stance, 80 cm across and 26 cm deep. Green shows where that center can go with the other five fixed.",
          "Apasă Urme pentru a vedea poziția picioarelor la serviciu. Centrul punctului reprezintă centrul unei poziții de 80 cm lățime și 26 cm adâncime. Zona verde arată unde se poate afla centrul poziției cu ceilalți cinci pe loc.")),
        txt("p", t("Use the 5 cm buttons for tight spots. Green checks only the selected player’s feet and order. Watch for spacing tips and faults elsewhere. The board shows the first 1.5 m behind the end line. The service zone extends to the end of the free zone.",
          "Folosește butoanele de 5 cm pentru spații mici. Verdele verifică doar picioarele și ordinea jucătorului ales. Verifică distanțele și celelalte greșeli. Terenul arată primii 1,5 m din spatele liniei de fund. Zona de serviciu se întinde până la capătul zonei libere.")),
        txt("p", t("Turn Lines on for this rotation and tap a player. Each T marks a teammate she must stay in order with until the serve is hit.",
          "Activează Limite pentru această rotație și alege un jucător. Fiecare T marchează un coechipier față de care trebuie păstrată ordinea până la lovirea mingii.")),
        txt("p", t("Set up each tab, then save R1–R6 once. Each rotation opens with its own serving and libero choices. Share sends the whole set in one link.",
          "Pregătește fiecare rotație, apoi salvează R1–R6 o singură dată. Fiecare rotație păstrează opțiunile de serviciu și libero. Trimite tot setul printr-un singur link.")),
        txt("p", t("Resume a draft on this device after closing. Save to use it in playback and shared links. Discard draft returns to your last save. Reset previews the example until you save the reset.",
          "Poți relua ciorna pe acest dispozitiv după închidere. Salvează pentru redare și partajare. Șterge ciorna revine la ultima salvare. Refă arată exemplul până când salvezi resetarea."))
      ])
    ])
  );
  const pressed = (b, on) => b.setAttribute("aria-pressed", String(on));
  const metre = n => n.toFixed(2).replace(".", ro ? "," : ".") + " m";
  const pct = n => n * 100 / 9 + "%";
  const snap = (x, max) => Math.min(max, Math.max(0, Math.round(x * scale) / scale));

  const selection = () => ({r:state.r, serving:state.serving, libero:state.libero, track:active.role});
  const dirtyDrafts = () => [...drafts.values()].filter(d => positions(d.f) !== d.saved);
  function getDraft({r, serving, libero}) {
    const key = slot(r, serving, libero);
    if (!drafts.has(key)) {
      const saved = setups.court(r, serving, libero);
      const pending = setups.readDraft(r, serving, libero);
      const original = RR.rotations.formation(r, serving, libero);
      drafts.set(key, {r, serving, libero, f:pending?.f || saved, role:pending?.role, kept:true, original,
        base:positions(original), saved:positions(saved), undoStack:[]});
    }
    return drafts.get(key);
  }
  function setup(patch) {
    if (drag) return;
    const switchingLibero = patch && "libero" in patch && !("r" in patch);
    const last = draft;
    Object.assign(state, patch);
    const {r, serving, libero} = state;
    state.guides = !!guides[r];
    const key = slot(r, serving, libero);
    draft = getDraft(state);
    if (patch || positions(draft.f) !== draft.saved || !dirtyDrafts().some(d => d.r === r)) choices[r] = key;
    ({f, undoStack} = draft);
    // Changing the badge mid-edit should keep the moves just made. Never
    // overwrite a separate court the coach has already saved or drafted.
    if (switchingLibero && ready && positions(last.f) !== last.saved && positions(f) === draft.saved &&
        !undoStack.length && !setups.load(r, serving, libero).custom) {
      for (const p of f.players) p.steps[1] = last.f.by(p.zone).steps[1].slice();
      draft.role = last.role;
      draft.kept = setups.writeDraft(r, serving, libero, f, last.role);
    }
    select(guides[r] || draft.role || (patch === null ? lesson.track : serving ? f.by(1).role : "S"));
    if (patch && positions(f) !== draft.saved) onEdit({r, serving, libero, track:active.role});
  }
  function select(role) {
    active = f.players.find(p => p.role === role);
    draft.role = role;
    state.track = role;
    if (state.guides && guides[state.r] !== role) {
      setGuide(state.r, role);
      onEdit(selection());
    }
    draw();
  }
  function remember() {
    // Edits always replace the coordinate pair so snapshots and model tables stay immutable.
    undoStack.push({role:active.role, positions:f.players.map(p => p.steps[1])});
    if (undoStack.length > 100) undoStack.shift();
  }
  function retain() {
    const {r, serving, libero} = state;
    choices[r] = slot(r, serving, libero);
    draft.kept = setups.writeDraft(r, serving, libero, f, active.role);
    if (draft.kept) onEdit({r, serving, libero, track:active.role});
  }
  function persist(play) {
    if (drag || !ready) return;
    if (!save.hidden) {
      const changes = dirtyDrafts();
      const invalid = changes.find(d => !validate(d.f, d.serving, ro).ok);
      if (invalid) {
        setup(situation(slot(invalid.r, invalid.serving, invalid.libero)));
        message.textContent = t("Fix or discard the draft in R", "Corectează sau șterge ciorna din R") +
          invalid.r + t(" before saving all six.", " înainte de a salva toate rotațiile.");
        options[invalid.r-1].focus();
        return;
      }
      if (!setups.saveAll(changes, state, choices)) {
        message.classList.add("has-error");
        message.textContent = t("Couldn’t save. Check this browser’s storage and try again. Your edits are still here.",
          "Salvarea a eșuat. Verifică stocarea în browser și încearcă din nou. Modificările sunt încă aici.");
        return;
      }
      for (const d of changes) {
        d.saved = positions(d.f);
        d.kept = true;
      }
      hasSet = true;
      Object.assign(originalChoices, choices);
      feedback();
    }
    applySetup(selection(), play);
  }
  function saveStatus(ok) {
    ready = ok;
    const current = positions(f);
    const dirty = current !== draft.saved;
    const original = current === draft.base;
    const changes = dirtyDrafts();
    const pending = new Set(changes.map(d => d.r));
    options.forEach((button, i) => {
      if (choices[i+1] !== originalChoices[i+1]) pending.add(i+1);
      button.classList.toggle("is-pending", pending.has(i+1));
    });
    undo.disabled = !undoStack.length;
    reset.disabled = original;
    discard.hidden = !dirty;
    save.hidden = hasSet && !pending.size;
    share.hidden = !save.hidden;
    save.disabled = !ok;
    replay.disabled = !ok;
    replay.lastChild.textContent = save.hidden ? t("Play setup", "Redă") : t("Save & play", "Salvează și redă");
    message.classList.toggle("has-error", !ok || !draft.kept);
    const label = "R" + state.r + " · " + scenarios[+state.serving].textContent +
      (state.libero ? " · Libero" : "") + " · ";
    const status = drag?.saved ? t("Moving…", "Mutare…") :
      !draft.kept ? t("Draft couldn’t be saved. Check browser storage.", "Ciorna nu a fost salvată. Verifică stocarea în browser.") :
      !ok ? t("Draft kept. Fix the highlighted positions before saving.", "Ciornă păstrată. Corectează pozițiile marcate înainte de salvare.") :
      dirty && original ? t("Save to restore the example.", "Salvează pentru a restabili exemplul.") :
      pending.size ? t("Unsaved changes in ", "Modificări nesalvate în ") + [...pending].sort().map(r => "R"+r).join(", ") :
      hasSet ? t("All six saved on this device", "Toate cele șase sunt salvate pe dispozitiv") :
        t("Example at serve contact", "Exemplu la serviciu");
    if (message.textContent !== label + status) message.textContent = label + status;
  }
  function draw() {
    board.update(f, state);
    options.forEach((button,i) => pressed(button, i + 1 === state.r));
    scenarios.forEach((button,i) => pressed(button, !!i === state.serving));
    pressed(libero, state.libero);
    pressed(lines, state.guides);
    lines.title = t("Overlap lines · R", "Linii de poziție · R") + state.r;
    lines.setAttribute("aria-label", lines.title);
    for (const [i, p] of f.players.entries()) {
      const person = guide.players[p.label];
      RR.rotationsBadge(roster[i], p.label, person);
      roster[i].dataset.position = pieces[p.role].dataset.position;
      roster[i].setAttribute("aria-label", (person ? person.full + " · " : "") + name(p.label) + " · " + zone(p.zone));
      pressed(roster[i], active === p);
      pressed(pieces[p.role], active === p);
    }
    const {left, top, right, bottom} = placement(f, active, state.serving);
    area.hidden = left > right || top > bottom;
    Object.assign(area.style, {left:pct((left+right)/2), top:pct((top+bottom)/2), width:pct(right-left), height:pct(bottom-top)});
    selected.textContent = [guide.players[active.label]?.full, active.label, name(active.label), zone(active.zone)].filter(Boolean).join(" · ");
    cue.textContent = relative(active, f, state.serving);
    explain.textContent = area.hidden ?
      t("Move a neighbour first to make space.", "Mută întâi un vecin pentru a face loc.") :
      t("Green shows where the center of " + active.label + " can go at contact.", "Verde arată unde poate fi centrul punctului " + active.label + " la serviciu.");
    const range = (lo, hi) => lo === hi ? metre(lo) : metre(lo).replace(" m", "") + "–" + metre(hi);
    limits.textContent = area.hidden ? "" : t("From left ", "De la stânga ") + range(left, right) +
      t("  ·  From net ", "  ·  De la fileu ") + range(top, bottom);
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
    saveStatus(ok);
    // Keep a live cue inside the court, even when the detailed checks sit
    // below the fold on a phone. Give the selected player's fault priority.
    const issue = errors.find(i => i.roles.includes(active.role)) || issues[0];
    caption.classList.toggle("has-error", !ok);
    caption.textContent = issue ? issue.text : state.guides ?
      (state.serving && active.zone === 1 ? t("Server · No overlap limits", "Serviciu · Fără restricții de poziție") :
        active.label + " · " + cue.textContent) : undoStack.length ?
      "✓ " + active.label + "  ·  " + metre(x) + t(" from left  ·  ", " de la stânga  ·  ") + metre(y) + t(" from net", " de la fileu") : help;
    const headline = ok ? t("In order at contact", "Ordine corectă la serviciu") :
      t("Fix the positioning", "Corectează pozițiile");
    const detail = issues.length ? issues.map(i => i.text) : [
      t("All " + count + " checks pass. Play to see the team move through these spots.",
        "Toate cele " + count + " verificări au trecut. Apasă Redă pentru a vedea cum se mișcă echipa.")];
    const key = headline + detail.join("");
    if (result.dataset.key === key) return;
    result.dataset.key = key;
    result.classList.toggle("has-error", !ok);
    result.replaceChildren(h("strong", {}, [icon(ok ? "ok" : "alert",18),headline]), ...detail.map(s => txt("p",s)));
  }
  function move(x, y) {
    const [oldX,oldY] = active.steps[1];
    const xy = [x === oldX ? oldX : snap(x,9), y === oldY ? oldY : snap(y, state.serving && active.zone === 1 ? 10.5 : 9)];
    if (xy.every((v,i) => v === active.steps[1][i])) return;
    if (!drag || !drag.saved) remember();
    if (drag) drag.saved = true;
    active.steps[1] = xy;
    Object.assign(pieces[active.role].style, coords(xy));
    board.drawGuides(f, state);
    if (!drag) retain();
    feedback();
  }
  const directions = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowRight:[1,0], ArrowLeft:[-1,0]};
  function nudge(key, step = 1 / scale) {
    if (drag) return;
    const [dx,dy] = directions[key];
    move(active.steps[1][0] + step * dx, active.steps[1][1] + step * dy);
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
        const moved = drag.saved;
        drag = null;
        if (moved) { retain(); feedback(); }
      }
    });
    piece.addEventListener("keydown", e => {
      if (!directions[e.key] || drag) return;
      e.preventDefault();
      if (active.role !== role) select(role);
      nudge(e.key, e.shiftKey ? .5 : 1 / scale);
    });
  }
  el.addEventListener("click", e => {
    if (drag || e.target.closest(".rt-player")) return;
    const rect = court.getBoundingClientRect();
    const x = 9 * (e.clientX - rect.left) / rect.width, y = 9 * (e.clientY - rect.top) / rect.height;
    // A click on the outside edge can be rounded to the next CSS pixel.
    const tolerance = 9 / rect.width;
    if (x >= -tolerance && x <= 9 + tolerance && y >= -tolerance &&
        y <= (state.serving && active.zone === 1 ? 10.5 : 9) + tolerance) move(x, y);
  });
  for (const row of setups.list()) {
    if (!row.draft) continue;
    getDraft(row);
    choices[row.r] = slot(row.r, row.serving, row.libero);
  }
  setup(null);
};

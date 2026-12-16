// One button per lineup slot, kept alive across rotations for focus and motion.
// Both paths and player centres use the court's 9 x 9 coordinate system.
window.RR = window.RR || {};
// Keep the role inside each named dot so coaching cues still match it. Only
// the name is scaled for width. Full names remain in the accessible label.
RR.rotationsBadge = (function () {
  const h = RR.ui.h;
  const measure = document.createElement("canvas").getContext("2d");
  function badge(el, code, person, zone) {
    const label = person?.short || code;
    if (el.dataset.code === code && el.dataset.text === label && el.classList.contains("is-named") === !!person) return;
    el.dataset.code = code;
    el.dataset.text = label;
    el.classList.toggle("is-named", !!person);
    el.replaceChildren(h("b", {text:label}));
    if (person) {
      measure.font = '800 100px "Hanken Grotesk", Arial, sans-serif';
      const width = measure.measureText(label).width / 100;
      el.style.setProperty("--rt-fit", Math.min(1, 2.82 / Math.max(1, width)));
      el.append(h("small", {text:code}));
    }
    if (zone) el.append(h("span"));
  }
  return badge;
})();
RR.rotationsCourt = function (guide, inspect) {
  "use strict";
  const h = RR.ui.h;
  const { t, zone, name, row } = guide;
  const order = RR.rotations.order;
  const marks = h("div", { class: "rt-marks", "aria-hidden": "true" });
  const pieces = {};
  const court = h("div", { class: "rt-wood" }, [
    h("div", { class: "rt-net", "aria-hidden": "true" }, [h("b", { text: t("Net", "Fileu") })]),
    h("div", { class: "rt-line", "aria-hidden": "true" }, [h("b", { text: "3 m" })]),
    marks,
    order.map(role => {
      const player = h("button", { type: "button", class: "rt-player", "data-role": role,
        onclick: () => inspect(role) }, [
        h("span", { class: "rt-badge", "aria-hidden": "true" }, [h("b"), h("span")])
      ]);
      pieces[role] = player;
      return player;
    })
  ]);
  const caption = h("div", { class: "rt-caption" });
  const el = h("div", { class: "rt-arena", role: "group",
    "aria-label": t("Court facing the net. Choose a player to learn her job.", "Teren cu fața la fileu. Alege un jucător pentru detalii.") }, [court, caption]);

  const { via, point, positionAt, passMoment } = RR.rotations;
  const coords = xy => ({left: xy[0] / 9 * 100 + "%", top: xy[1] / 9 * 100 + "%"});
  function path(from, to, control, accent, rotation) {
    const d = Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (!d && !control) return "";
    const dx = (to[0] - from[0]) / d, dy = (to[1] - from[1]) / d;
    const shift = (p, a) => [p[0] + dx * a, p[1] + dy * a];
    const start = rotation ? shift(from, .86) : from;
    const end = rotation ? shift(to, -.94) : to;
    const data = "M" + start.join(" ") + (control ? " Q" + control.join(" ") + " " : " L") + end.join(" ");
    const stroke = accent ? "#c1410b" : "#1b3348";
    return '<path d="' + data + '" stroke="white" stroke-opacity=".72" stroke-width=".108"/>' +
      '<path d="' + data + '" stroke="' + stroke + '" stroke-width=".065" stroke-dasharray=".1 .13" marker-end="url(#rt-' +
        (accent ? "active" : "normal") + ')"/>';
  }

  function arrows(f, state) {
    if (!state.paths) return "";
    const rotation = state.phase === 0;
    let lines = "";
    if (rotation) {
      for (const p of f.players) {
        // L must leave instead of rotating into the front row.
        if (p.label === "L" && p.zone === 5) continue;
        const to = f.by(p.zone === 1 ? 6 : p.zone - 1);
        lines += path(p.steps[0], to.steps[0], null, p.role === "S", true);
      }
    } else {
      const p = f.players.find(item => item.role === state.track);
      lines = path(p.steps[1], p.steps[2], via(p, state.r, state.serving, 1), true, false);
    }
    return '<svg viewBox="0 0 9 9" fill="none" stroke-linecap="round"><defs>' +
      ["normal", "active"].map((id, i) => '<marker id="rt-' + id +
        '" viewBox="0 0 10 10" refX="8" refY="5" markerUnits="userSpaceOnUse" markerWidth=".34" markerHeight=".34" orient="auto"><path d="M0 0L10 5L0 10 2.5 5Z" fill="' +
        (i ? "#c1410b" : "#1b3348") + '"/></marker>').join("") + '</defs>' + lines + '</svg>';
  }

  let previous, phaseCaption;
  function update(f, state) {
    const { r, phase, serving, paths, track } = state;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.classList.remove("in-transit");
    el.classList.toggle("is-serving", serving && phase !== 0);
    el.classList.toggle("show-zones", !!state.showZones);
    el.dataset.serverSide = f.by(1).steps[1][0] < 4.5 ? "left" : "right";
    el.classList.toggle("is-custom", !!f.custom);
    marks.innerHTML = arrows(f, state);
    f.players.forEach(p => {
      const button = pieces[p.role];
      const badge = button.lastChild;
      const active = p.role === track;
      // A libero inherits the rotation slot, but always keeps her own color.
      button.dataset.position = p.label.replace(/\d+$/, "");
      button.classList.toggle("is-tracked", active && !!phase);
      button.classList.toggle("is-passer", phase === 1 && p.passes);
      button.classList.toggle("is-libero", p.label === "L");
      const person = guide.players?.[p.label];
      button.setAttribute("aria-label", (person ? person.full + " · " : "") + p.label + " · " + name(p.label) + ", " + zone(p.zone) + ", " + row(p) +
        (phase === 1 && p.passes ? t(", passer", ", preluare") : ""));
      RR.rotationsBadge(badge, p.label, person, true);
      badge.lastChild.textContent = phase === 2 ?
        (p.front ? t("F", "I") : t("B", "II")) : p.zone;
      const position = p.steps[phase];
      Object.assign(button.style, coords(position));
      if (state.timing && button.getAnimations) button.getAnimations().forEach(a => a.cancel());
      if (previous && !state.practice && !state.timing && !reduced && button.animate) {
        const start = previous.xy[p.role];
        const adjacent = previous.r === r && (previous.serving === serving || !previous.phase) &&
          Math.abs(phase - previous.phase) === 1;
        const rotate = !phase && !previous.phase &&
          (RR.rotations.next(previous.r) === r || RR.rotations.next(r) === previous.r);
        const distance = Math.hypot(start[0] - position[0], start[1] - position[1]);
        if (distance > 0) {
          button.getAnimations().forEach(a => a.cancel());
          if ((adjacent || rotate) && previous.labels[p.role] === p.label) {
            const step = Math.min(phase, previous.phase);
            const frames = Array.from({length: 25}, (_, n) => coords(adjacent ?
              positionAt(p, r, serving, step, phase > previous.phase ? n / 24 : 1 - n / 24) :
              point(start, position, null, n / 24)));
            const travel = button.animate(frames, { duration: step ? 1600 : 950, easing: "cubic-bezier(.38,0,.32,1)" });
            button.classList.add("is-moving");
            travel.onfinish = travel.oncancel = () => {
              if (!button.getAnimations().length) button.classList.remove("is-moving");
            };
          } else {
            // A direct jump between unrelated diagrams is not a playing route.
            button.classList.remove("is-moving");
            button.animate([{opacity:.3}, {opacity:1}], {duration:210});
          }
        }
      }
    });
    previous = { r, phase, serving, xy: Object.fromEntries(f.players.map(p => [p.role, p.steps[phase]])),
      labels: Object.fromEntries(f.players.map(p => [p.role, p.label])) };
    phaseCaption = phase === 0 && paths ? t("Rotate clockwise when you win the serve", "Rotește la câștigarea serviciului") :
      phase === 1 && !serving ? t("Double rings mark the passers", "Cercurile duble indică preluarea") :
      phase === 1 && serving ? t("Server · ", "Servește · ") + (guide.players?.[f.server]?.short || f.server) :
      phase === 2 && state.showZones ? t("F = Front row   ·   B = Back row", "I = Linia întâi   ·   II = Linia a doua") :
      t("Tap a dot for the player’s job", "Atinge un punct pentru detalii");
    caption.textContent = phaseCaption;
  }
  // A shared clock for all six players. Seeking backwards follows the same
  // coached routes as a forward release, including the crossing lanes.
  function seek(f, state, frame) {
    const step = frame < 1 ? 0 : 1;
    const moving = !Number.isInteger(frame);
    el.classList.toggle("in-transit", moving);
    const label = moving && step ? state.serving ?
      t("After contact · Move to defense", "După lovitură · Treci în apărare") : frame < 1 + passMoment ?
      t("S releases · Passers read the serve", "S pleacă · Urmăriți serviciul") :
      t("After the pass · Approach or cover", "După preluare · Elan sau asigurare") : phaseCaption;
    if (caption.textContent !== label) caption.textContent = label;
    for (const p of f.players) {
      const pos = positionAt(p, state.r, state.serving, step, frame-step);
      Object.assign(pieces[p.role].style, coords(pos));
    }
  }
  return { el, update, court, pieces, coords, seek };
};

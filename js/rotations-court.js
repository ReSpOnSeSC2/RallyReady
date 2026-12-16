// One button per lineup slot, kept alive across rotations for focus and motion.
// Both paths and player centres use the court's 9 x 9 coordinate system.
window.RR = window.RR || {};
RR.rotationsCourt = function (guide, inspect) {
  "use strict";
  const h = RR.ui.h;
  const { t, zone, name, row } = guide;
  const order = RR.rotations.order;
  const netLabel = h("b", { text: t("Net", "Fileu") });
  const marks = h("div", { class: "rt-marks", "aria-hidden": "true" });
  const pieces = {};
  const court = h("div", { class: "rt-wood" }, [
    h("div", { class: "rt-net", "aria-hidden": "true" }, [netLabel]),
    h("div", { class: "rt-line", "aria-hidden": "true" }, [h("b", { text: "3 m" })]),
    marks,
    order.map(role => {
      const player = h("button", { type: "button", class: "rt-player", "data-role": role,
        onclick: () => inspect(role) }, [
        h("span", { class: "rt-athlete", "aria-hidden": "true" }),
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
    const start = rotation ? shift(from, dy < 0 ? 1.94 : .95) : from;
    const end = rotation ? shift(to, dy > 0 ? -1.96 : -1.02) : to;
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
  // Put the net label in a gap between heads, even in a front-row stack.
  function labelNet(f, phase) {
    const xs = f.players.map(p => p.steps[phase]).filter(([,y]) => y < 2).map(([x]) => x);
    let best = -Infinity, position;
    for (let x = 1.1; x < 8; x += .05) {
      const clearance = Math.min(1.8, ...xs.map(u => Math.abs(x-u))) - .04 * Math.abs(x-4.5);
      if (clearance > best) { best = clearance; position = x; }
    }
    netLabel.style.left = ((position / 9 + .055) / 1.11 * 100) + "%";
  }
  function update(f, state) {
    const { r, phase, serving, paths, track } = state;
    el.classList.remove("in-transit");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.classList.toggle("is-serving", serving && phase !== 0);
    el.classList.toggle("is-lineup", !phase);
    el.classList.toggle("is-markers", !!state.markers);
    el.dataset.serverSide = ["right", "center", "left"][(r-1)%3];
    labelNet(f, phase);
    marks.innerHTML = arrows(f, state);
    f.players.forEach(p => {
      const button = pieces[p.role];
      const sprite = button.firstChild;
      const badge = button.lastChild;
      const active = p.role === track;
      button.classList.toggle("is-setter", p.role === "S");
      button.classList.toggle("is-tracked", active && !!phase);
      button.classList.toggle("is-passer", phase === 1 && p.passes);
      button.classList.toggle("is-libero", p.label === "L");
      button.classList.toggle("is-offset", r === 6 && phase === 1 && !serving && p.role === "OPP");
      button.setAttribute("aria-label", p.label + " · " + name(p.label) + ", " + zone(p.zone) + ", " + row(p) +
        (phase === 1 && p.passes ? t(", passer", ", preluare") : ""));
      // The source atlas places the setter and five teammates in two rows of three.
      const i = order.indexOf(p.role);
      sprite.style.backgroundPosition = p.label === "L" ? "center" : (i % 3) * 50 + "% " + Math.floor(i / 3) * 100 + "%";
      badge.firstChild.textContent = p.label;
      badge.lastChild.textContent = phase === 2 ?
        (p.front ? t("F", "I") : t("B", "II")) : p.zone;
      const position = p.steps[phase];
      Object.assign(button.style, coords(position));
      if (state.timing && button.getAnimations) button.getAnimations().forEach(a => a.cancel());
      button.classList.remove("is-moving");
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
            travel.onfinish = () => button.classList.remove("is-moving");
          } else {
            // A direct jump between unrelated diagrams is not a playing route.
            button.animate([{opacity:.3}, {opacity:1}], {duration:210});
          }
        }
      }
    });
    previous = { r, phase, serving, xy: Object.fromEntries(f.players.map(p => [p.role, p.steps[phase]])),
      labels: Object.fromEntries(f.players.map(p => [p.role, p.label])) };
    phaseCaption = phase === 0 && paths ? t("Rotate clockwise when you win the serve", "Rotește la câștigarea serviciului") :
      phase === 1 && !serving ? t("Teal rings mark the passers", "Cercurile turcoaz indică preluarea") :
      phase === 1 && serving ? t("Server · ", "Servește · ") + f.server :
      phase === 2 ? t("F = Front row   ·   B = Back row", "I = Linia întâi   ·   II = Linia a doua") :
      t("Tap a player for details", "Atinge un jucător pentru detalii");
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

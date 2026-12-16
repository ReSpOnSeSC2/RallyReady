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

  // Dragging moves only the selected dot. Repaint its limits without
  // rebuilding the other players, restarting animations or moving focus.
  function drawGuides(f, state) {
    if (!state.guides || state.phase === 2) {
      marks.innerHTML = arrows(f, state);
      return;
    }
    const lines = RR.rotationsCourt.guidePaths(f, state);
    marks.innerHTML = lines ? '<svg class="rt-guides" viewBox="0 0 9 9">' + lines + '</svg>' : "";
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
    drawGuides(f, state);
    f.players.forEach(p => {
      const button = pieces[p.role];
      const badge = button.lastChild;
      const active = p.role === track;
      // A libero inherits the rotation slot, but always keeps her own color.
      button.dataset.position = p.label.replace(/\d+$/, "");
      button.classList.toggle("is-tracked", active && (!!phase || !!state.guides));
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
    phaseCaption = state.guides && phase !== 2 ? t("Tap a dot to see who she can’t cross", "Atinge un punct pentru a vedea limitele") :
      phase === 0 && paths ? t("Rotate clockwise when you win the serve", "Rotește la câștigarea serviciului") :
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
  return { el, update, court, pieces, coords, seek, drawGuides };
};

// The T belongs to the neighbour. Its bar follows the sideline for
// left/right checks and the net for front/back, even in a staggered stack.
RR.rotationsCourt.guidePaths = function (f, state) {
  "use strict";
  const {track, serving, phase} = state;
  const player = f.players.find(p => p.role === track);
  if (!player || phase === 2) return "";
  function clearance(x, y, x0, y0, x1, y1) {
    const dx = x1-x0, dy = y1-y0;
    const t = ((x-x0)*dx + (y-y0)*dy) / (dx*dx + dy*dy || 1);
    const along = Math.max(0, Math.min(1, t));
    return Math.hypot(x-x0-along*dx, y-y0-along*dy);
  }
  return RR.rotations.neighbours(player.zone, serving).map(([side, zone]) => {
    const neighbour = f.by(zone);
    const axis = side === "left" || side === "right" ? 0 : 1;
    const direction = side === "left" || side === "ahead" ? 1 : -1;
    // Work along the checked axis, then transpose for front/back pairs.
    const point = (a, b) => (axis ? [b,a] : [a,b]).join(" ");
    const from = player.steps[phase], to = neighbour.steps[phase];
    const a = from[axis], b = from[1-axis], u = to[axis], v = to[1-axis];
    const ok = (u-a) * direction > 0;
    // Prefer the near face of the dot. A close or staggered pair may
    // have more room beside it. Keep the cap clear of the other players.
    const faces = [[u-direction, v], [u, v-1.3], [u, v+1.3]];
    let best = Infinity, end, cross, turn;
    for (const [x,y] of faces) for (const bend of [0, -1.4, 1.4]) {
      const knee = x - direction * .4;
      const mid = (knee+a)/2 + bend, half = (b+y)/2;
      let cost = Math.hypot(x-a, y-b) + Math.abs(bend);
      if (x < .1 || x > 8.9 || y < .35 || y > 8.65 || mid < .2 || mid > 8.8) cost += 10;
      if (ok && (x-a) * direction <= 0) cost += 5;
      for (const p of f.players) {
        if (p === neighbour) continue;
        const pos = p.steps[phase];
        const distance = (i,j) => Math.hypot(pos[axis]-i, pos[1-axis]-j);
        if (distance(x,y) < 1.15 || distance(knee,y) < .95) cost += 7;
        // Avoid both the player and the zone number above her right shoulder.
        if (p === player) continue;
        const near = (i,j) => Math.min(clearance(i,j,a,b,mid,half), clearance(i,j,mid,half,knee,y));
        if (near(pos[axis], pos[1-axis]) < .92) cost += 6;
        if (state.showZones && near(pos[axis]+(axis ? -.55 : .55), pos[1-axis]+(axis ? .55 : -.55)) < .4) cost += 3;
      }
      if (cost < best) {
        best = cost;
        end = x;
        cross = y;
        turn = bend ? "L" + point(mid,half) : "";
      }
    }
    const d = "M" + point(a,b) + turn + "L" + point(end-direction*.4, cross) + "L" + point(end, cross) +
      "M" + point(end, cross-.26) + "L" + point(end, cross+.26);
    return '<path data-side="' + side + '" data-role="' + neighbour.role + '"' +
      (ok ? "" : ' class="is-invalid"') + ' d="' + d + '"/>';
  }).join("");
};

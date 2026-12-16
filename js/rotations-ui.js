// A coach can enter from Ideas with no team. This example lineup is independent
// of the saved roster. Keep the lesson position across navigation and EN/RO.
window.RR = window.RR || {};
RR.rotationsUI = (function () {
  "use strict";
  const h = RR.ui.h;
  const model = RR.rotations;
  const icons = {
    share: '<path d="M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2"/>',
    book: '<path d="M12 6c-3-2-6-2.5-10-1v14c4-1.5 7-1 10 1 3-2 6-2.5 10-1V5c-4-1.5-7-1-10 1v14"/>',
    quiz: '<path d="M7 4H4v16h16V4h-3"/><rect x="8" y="2" width="8" height="5" rx="1.5"/><path d="m8 13 3 3 5-5"/>',
    print: '<path d="M6 9V3h12v6M6 17H3V9h18v8h-3"/><path d="M6 14h12v7H6zM17 11.5h1"/>',
    move: '<path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4"/>',
    grid: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M9 4v16m6-16v16"/>',
    lines: '<circle cx="5" cy="12" r="3"/><path d="M8 12h12m0-6v12"/>',
    undo: '<path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2"/>',
    ok: '<path d="m4 12 5 5L20 6"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v1"/>',
    next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    prev: '<path d="M20 12H4m7-7-7 7 7 7"/>',
    play: '<path d="M6 4v16l13-8Z" fill="currentColor"/>',
    pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
    close: '<path d="M6 6l12 12M6 18 18 6"/>',
    tip: '<path d="M9 17c0-3-4-3.5-4-8a7 7 0 0 1 14 0c0 4.5-4 5-4 8zM10 21h4M12 17v-6m-2-2 2 2 2-2"/>',
    people: '<circle cx="9" cy="7" r="3.5"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4a3.5 3.5 0 0 1 0 7m2 3a6 6 0 0 1 4 5v2"/>',
    rotate: '<path d="M21 11a9 9 0 1 0-2 6M21 4v7h-7"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M7 17 17 7M7 7h10v10"/>'
  };
  const icon = (key, size) => h("span", { class: "rt-icon", html: RR.ui.icon(icons[key], size || 19) });
  const btn = (cl, children, onclick, title) => h("button", { class: cl, type: "button",
    "aria-label": title, title, onclick }, children);
  const txt = (tag, text, cl) => h(tag, { text, class: cl });
  const isRO = () => RR.i18n.getLang() === "ro";
  RR.i18n.add({ "5–1 rotations": "Rotații 5–1" });

  function entry() {
    return h("a", { class: "rt-entry", href: "#rotations", "data-no-i18n": "" }, [
      h("span", {}, [
        txt("small", isRO() ? "Lecție interactivă" : "Interactive lesson"),
        txt("strong", isRO() ? "Învață rotațiile 5–1" : "Learn 5–1 rotations")
      ]), icon("next", 21)
    ]);
  }

  function render(host) {
    const ro = isRO();
    const guide = RR.rotationsGuide(ro);
    const library = RR.rotationsLineups(guide, {icon, btn, txt, openDialog, goTo, edit:editNames, close:() => dialog.close()});
    const {setups, roster, state, shared, guides} = library;
    const {situation} = RR.rotationsSetups;
    state.track = guides[state.r] || state.track;
    let entries = setups.list();
    let pendingEdit;
    guide.players = roster.names;
    const { t, name, zone, row } = guide;
    const root = h("div", { class: "rt", "data-no-i18n": "" });
    host.append(root);
    let sheet, lastPrintKey;
    const dialog = h("dialog", { class: "rt-dialog", "aria-labelledby": "rt-dialog-title", "data-no-i18n": "" });
    const title = h("h1", { tabindex: "-1", text: t("5–1 Rotations", "Rotații 5–1") });
    const court = RR.rotationsCourt(guide, role => {
      if (!state.guides || state.phase === 2) { showPlayer(role); return; }
      setGuide(state.r, role);
      change({track:role, phase:state.phase});
    });
    function setGuide(r, role) {
      if (!library.setGuide(r, role)) library.notice.textContent = t(
        "Lines changed for now. Couldn’t save the setting on this device.",
        "Liniile s-au schimbat temporar. Nu am putut salva opțiunea pe dispozitiv.");
    }
    const intro = h("div", { class: "rt-intro" }, [
      h("div", {}, [title, library.bar]),
      h("div", { class: "rt-tools" }, [
        btn("rt-button rt-print", icon("print"), () => { stop(); window.print(); },
          t("Print all six rotations", "Tipărește toate rotațiile")),
        btn("rt-button", [icon("book"), t("Basics", "Ghid")], showGuide),
        btn("rt-button rt-dark", [icon("quiz"), t("Quiz", "Test")], quiz)
      ])
    ]);
    const selector = h("div", { class: "rt-select", role: "group", "aria-label": t("Rotation", "Rotație") });
    const tabs = [1, 2, 3, 4, 5, 6].map(r => {
      const lineup = model.lineup(r);
      const z = model.zones.find(i => lineup[i] === "S");
      const dots = h("span", { class: "rt-dots", "aria-hidden": "true" },
        model.zones.map(i => h("i", { class: i === z ? "is-s" : "" })));
      const label = t("Rotation ", "Rotația ") + r;
      const button = btn("rt-choice", [dots, h("span", {}, [
        txt("b", label, "rt-long"), txt("b", "R" + r, "rt-short"), txt("small", t("Setter · ", "S · ") + zone(z))
      ])], () => rotate(r, true), label + " · " + name("S") + " · " + zone(z));
      selector.append(button);
      return button;
    });
    const phases = [0, 1, 2].map(n => btn("rt-phase", [
      txt("b", String(n + 1)), h("span")
    ], () => change({phase: n})));
    const play = btn("rt-play", [], playSteps);
    const seek = h("input", {type:"range", min:0, max:200, step:1, value:0,
      "aria-label":t("Scrub through the movement", "Parcurge mișcarea")});
    const speed = btn("rt-speed", "1×", () => {
      rate = rate === 1 ? .5 : 1;
      speed.textContent = rate === 1 ? "1×" : "0.5×";
    }, t("Toggle half speed", "Schimbă viteza la jumătate"));
    const passage = txt("span", "", "rt-passage");
    const timeline = h("div", {class:"rt-timing", hidden:true}, [passage, seek, speed,
      btn("rt-end", icon("close",17), () => change({phase:Math.round(frame)}),
        t("Close playback", "Închide redarea"))
    ]);
    const prev = btn("rt-button rt-back", icon("prev"), () => step(-1), t("Previous step", "Pasul anterior"));
    const forward = btn("rt-button rt-go", [], () => step(1));
    const scenario = [t("Receiving", "Preluare"), t("Serving", "Serviciu")].map((s, i) =>
      btn("rt-mode", s, () => change({ serving: !!i, phase: 1, track: i ? formation.by(1).role : "S" })));
    const toggle = (key, label) => {
      const b = btn("rt-toggle", [txt("span", label), h("i", { "aria-hidden": "true" })], () => {
        if (key === "paths" && state.guides && state.phase !== 2) {
          setGuide(state.r);
          change({paths:true});
        } else change({[key]: !state[key]});
      });
      b.setAttribute("role", "switch");
      return b;
    };
    const paths = toggle("paths", t("Paths", "Trasee"));
    const libero = toggle("libero", "Libero");
    const controls = h("div", { class: "rt-controls" }, [
      h("div", { class: "rt-scenarios", role: "group", "aria-label": t("Situation", "Situație") }, scenario),
      paths, libero
    ]);
    const photo = h("div", { class: "rt-photo" });
    const text = h("div", { class: "rt-text" });
    const summary = h("div", { class: "rt-summary rt-box" }, [
      photo, text, h("div", { class: "rt-bottom" }, [prev, forward])
    ]);
    const live = h("span", { class: "rt-sr", "aria-live": "polite", "aria-atomic": "true" });
    const hint = h("div", { class: "rt-hint" });
    function showChecks() {
      const body = openDialog(t("Position check · R", "Verificare · R") + state.r);
      RR.rotationsCheck(body, state, formation, guide);
    }
    const check = btn("rt-check", [icon("quiz", 17), t("Check order", "Verifică")], showChecks);
    const zones = btn("rt-zones", [icon("grid", 16), h("span")], () => change({showZones: !state.showZones}));
    const lines = btn("rt-lines", [icon("lines", 18), t("Lines", "Limite")], () => {
      const track = state.serving && state.track === formation.by(1).role ? formation.by(3).role : state.track;
      const enable = !state.guides || state.phase === 2;
      setGuide(state.r, enable ? track : undefined);
      change({track:enable ? track : state.track, phase:state.phase === 2 ? 1 : state.phase});
    });
    const instruction = h("div", {class:"rt-limit", hidden:true}, [
      h("span", {role:"status"}), btn("rt-details", t("Details", "Detalii"), () => showPlayer(state.track))
    ]);
    function editPositions() {
      if (shared) { library.saveAs(); return; }
      RR.rotationsEditor(openDialog(t("Move players", "Mută jucători")), state, guide,
        {ro, icon, btn, txt, applySetup, setups, guides, setGuide, share:library.share, onEdit(selection) {
          pendingEdit = selection;
          setups.remember({...state, ...selection, phase:1});
        }});
    }
    const move = btn("rt-move", [icon("move", 17), h("span")], editPositions);
    const views = [shared ? t("Coach’s setup","Așezarea primită") : t("My setup", "Așezarea mea"), t("Example", "Exemplu")].map((label,i) =>
      btn("rt-view", label, () => change({example:!!i, phase:1})));
    const compare = h("div", {class:"rt-compare", hidden:true}, [
      h("div", {class:"rt-scenarios", role:"group", "aria-label":t("Compare setups", "Compară așezările")}, views),
      btn("rt-replay", [icon("play",15), t("Replay", "Reia")], () => {
        change({phase:0}, 1);
        playSteps();
      }, t("Replay from the lineup", "Reia de la așezarea inițială"))
    ]);
    const selectedCourt = r => situation(library.boardSet().preferred[r]);
    const breakdown = RR.rotationsBreakdown(guide, state, {btn, txt, icon, showPlayer, showChecks, change, toCourt, selectedCourt});
    const names = btn("rt-names", [icon("people",18), t("Names", "Nume")], library.names);
    function editNames() {
      roster.edit(openDialog(t("Player names", "Numele jucătorilor")), () => {
        dialog.close();
        change({phase:state.phase});
      });
    }
    const jump = btn("rb-jump", [icon("tip"), t("Why these positions?", "De ce stăm aici?"), icon("down",16)], () => {
      stop();
      breakdown.focus();
    });
    const board = h("section", { class: "rt-board rt-box", "aria-label": t("Interactive court", "Teren interactiv") }, [
      h("div", { class: "rt-steps" }, [phases, play]), compare, timeline, court.el, instruction, controls,
      h("div", { class:"rt-links" }, [jump, names]),
      h("div", { class:"rt-actions" }, [move, lines, zones, check])
    ]);
    const layout = h("div", { class: "rt-layout" }, [
      h("div", { class: "rt-left" }, [board, hint]), summary
    ]);
    root.append(intro, library.notice, selector, layout, breakdown.el, references(), dialog, live);
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      dialog.replaceChildren();
      if (pendingEdit) {
        entries = setups.list();
        change({...pendingEdit, phase:1, example:false});
        pendingEdit = null;
      }
    });
    dialog.addEventListener("click", e => {
      if (e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
    });

    let timer = null, frame = 0, rate = 1, hold = 0;
    let formation;
    function stop() {
      cancelAnimationFrame(timer);
      timer = null;
      paintPlay();
    }
    function paintPlay() {
      const label = timer ? t("Pause", "Pauză") : t("Play", "Redă");
      play.replaceChildren(icon(timer ? "pause" : "play", 15), txt("span", label));
      play.setAttribute("aria-label", timer ? label : t("Play movement", "Redă mișcarea"));
      play.title = play.getAttribute("aria-label");
    }
    function seekFrame(value, manual) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const position = reduced && !manual ? Math.round(value) : value;
      const phase = Math.ceil(position);
      const wasMoving = !Number.isInteger(frame);
      const from = phases[Math.floor(value)].lastChild.textContent;
      const to = phases[Math.ceil(value)].lastChild.textContent;
      frame = value;
      seek.value = Math.round(frame * 100);
      const label = from === to ? to : from + " → " + to;
      if (passage.textContent !== label) passage.textContent = label;
      seek.setAttribute("aria-valuetext", label + (from === to ? "" : " · " + Math.round(frame % 1 * 100) + "%"));
      if (phase !== state.phase || wasMoving !== !Number.isInteger(value)) {
        state.phase = phase;
        update();
      }
      court.seek(formation, state, position);
    }
    seek.addEventListener("pointerdown", stop);
    seek.addEventListener("input", () => {
      stop();
      hold = 0;
      seekFrame(Number(seek.value) / 100, true);
    });
    function playSteps() {
      if (timer) { stop(); return; }
      if (timeline.hidden || frame === 2) {
        timeline.hidden = false;
        frame = state.phase === 2 ? 0 : state.phase;
        hold = 320;
        court.update(formation, {...state, timing:true});
        seekFrame(frame);
      }
      let last = performance.now();
      function run(now) {
        if (!root.isConnected || document.hidden) { stop(); return; }
        const elapsed = Math.min(now-last, 100) * rate;
        last = now;
        if (hold > 0) hold -= elapsed;
        else {
          const goal = frame < 1 ? 1 : 2;
          seekFrame(Math.min(goal, frame + elapsed / (goal === 1 ? 2400 : 3000)));
          if (frame === 1) hold = 2400;
          if (frame === 2) { stop(); return; }
        }
        timer = requestAnimationFrame(run);
      }
      timer = requestAnimationFrame(run);
      paintPlay();
    }
    function goTo(selection, draft) {
      lastPrintKey = null;
      change({...modelSelection(selection), phase:1, example:false});
      if (draft) editPositions();
      else {
        dialog.close();
        board.scrollIntoView({block:"start"});
      }
    }
    function modelSelection({r, serving, libero}) {
      return {r, serving, libero, track:serving ? model.lineup(r)[1] : "S"};
    }
    function change(patch, returnPhase) {
      stop();
      if ("libero" in patch && !("phase" in patch) && setups.court(state.r, state.serving, patch.libero).custom) patch.phase = 1;
      const timing = !timeline.hidden;
      const keepFrame = timing && !("phase" in patch);
      timeline.hidden = !keepFrame;
      if (["r", "serving", "libero"].some(key => key in patch && patch[key] !== state[key])) state.example = false;
      Object.assign(state, patch);
      if (guides[state.r]) state.track = guides[state.r];
      // A comparison and the animation's moving playhead are temporary.
      if (!shared) setups.remember({...state, phase:returnPhase ?? state.phase});
      // Leave a scrubbed frame directly. Never replay a whole leg from a
      // cached endpoint that the athletes have not reached yet.
      update(timing);
      if (keepFrame) seekFrame(frame, true);
    }
    function applySetup(selection, replay) {
      // Save can stay open for editing another rotation. Save & play starts
      // before the contact frame so every edited player's arrival is visible.
      pendingEdit = null;
      entries = setups.list();
      lastPrintKey = null;
      if (replay) dialog.close();
      change({...selection, example:false, phase:replay ? 0 : 1, paths:true}, 1);
      if (replay) {
        board.scrollIntoView({block:"start"});
        play.focus({preventScroll:true});
        playSteps();
      }
    }
    function rotate(r, direct = false) {
      const choice = selectedCourt(r);
      const contact = direct && (shared || setups.hasSet() || setups.load(r, choice.serving, choice.libero).custom);
      change({...modelSelection(choice), phase:contact ? 1 : 0, example:false});
    }
    function step(n) {
      if (!timeline.hidden && !Number.isInteger(frame)) change({phase:n > 0 ? Math.ceil(frame) : Math.floor(frame)});
      else if (n === 1 && state.phase === 2) rotate(model.next(state.r));
      else if (n === -1 && state.phase === 0) rotate(state.r === 1 ? 6 : state.r - 1);
      else change({phase: state.phase + n});
      if (board.getBoundingClientRect().top < 40) board.scrollIntoView({block: "start"});
    }
    function update(snap) {
      const { r, phase, serving, track } = state;
      state.guides = !!guides[r];
      const showing = state.guides && phase !== 2;
      const saved = setups.court(r, serving, state.libero);
      const f = formation = saved.custom && state.example ? model.formation(r, serving, state.libero) : saved;
      const printKey = JSON.stringify([serving, state.libero, guide.players, guides]);
      if (lastPrintKey !== printKey) {
        sheet?.remove();
        const configured = shared || setups.hasSet() || entries.some(s => s.positions) || Object.keys(guides).length;
        const boards = configured ? setups.boards(library.boardSet()) : null;
        sheet = RR.rotationsPrint.build(ro, state.libero, boards, guide.players);
        lastPrintKey = printKey;
        document.body.appendChild(sheet);
      }
      const data = guide.lesson(f, r, phase, serving);
      const steps = [t("Lineup", "Așezare"), serving ? t("Our serve", "Serviciul") : t("Serve receive", "Preluare"),
        serving ? t("Defense", "Apărare") : t("Attack", "Atac")];
      const rotation = t("Rotation ", "Rotația ") + r;
      const pressed = (button, on) => button.setAttribute("aria-pressed", String(on));
      compare.hidden = !saved.custom;
      views.forEach((b, i) => pressed(b, i === (f.custom ? 0 : 1)));
      const here = entries.filter(s => s.serving === serving && s.libero === state.libero);
      const draft = here.some(s => s.r === r && s.draft);
      move.lastChild.textContent = shared ? t("Save copy", "Salvează copia") :
        draft ? t("Resume draft", "Reia ciorna") : t("Move players", "Mută jucători");
      tabs.forEach((b, i) => {
        pressed(b, i + 1 === r);
        const custom = entries.some(s => s.r === i + 1 && s.positions);
        b.classList.toggle("has-setup", custom);
        b.setAttribute("aria-label", b.title + (custom ? t(" · Custom positions"," · Poziții personalizate") : ""));
      });
      phases.forEach((b, i) => { pressed(b, i === phase); b.lastChild.textContent = steps[i]; });
      scenario.forEach((b, i) => pressed(b, !!i === serving));
      paths.setAttribute("aria-checked", String(state.paths && !showing));
      libero.setAttribute("aria-checked", String(state.libero));
      lines.title = t("Overlap lines · R", "Linii de poziție · R") + r;
      lines.setAttribute("aria-label", lines.title);
      pressed(lines, showing);
      zones.lastChild.textContent = phase === 2 ? t("Rows", "Linii") : t("Zones", "Zone");
      zones.title = phase === 2 ? t("Show row eligibility", "Arată liniile") : t("Show starting zones", "Arată zonele inițiale");
      pressed(zones, state.showZones);
      paintPlay();
      court.update(f, {...state, timing:snap || !timeline.hidden});
      const tracked = f.players.find(p => p.role === track);
      instruction.hidden = !showing || (!timeline.hidden && !Number.isInteger(frame));
      if (showing) instruction.firstChild.textContent = tracked.label + " · " +
        (serving && tracked.zone === 1 ? t("The server has no overlap limits.", "Jucătorul la serviciu nu are restricții de poziție.") :
          guide.relative(tracked, f, serving));
      const l = f.players.find(p => p.label === "L");
      const explanation = phase === 2 ? t("After contact, row status stays the same.", "După lovitură, linia nu se schimbă.") :
        state.showZones ? t("White numbers show starting zones", "Cifrele albe arată zonele inițiale") :
        t("Tap a dot for details or select Zones for starting order", "Atinge un punct pentru detalii sau Zone pentru ordinea inițială");
      hint.replaceChildren(txt("span", explanation));
      // Short adjustment arrows can sit under a foot or marker. Also state
      // the precise changes along both axes, using the same SI coordinates.
      if (phase && state.paths && !showing) {
        const [[x,y],[u,v]] = tracked.steps.slice(1);
        if (Math.hypot(u-x,v-y) < 1.5) {
          const metres = n => Math.abs(n).toFixed(2).replace(".", ro ? "," : ".") + " m ";
          const shift = [
            x !== u && metres(u-x) + (u>x ? t("right","spre dreapta") : t("left","spre stânga")),
            y !== v && metres(v-y) + (v>y ? t("back","înapoi") : t("toward the net","spre fileu"))
          ].filter(Boolean);
          hint.append(txt("b", tracked.label + t(" · Finish ", " · Final ") + shift.join(", ")));
        }
      }
      if (state.libero) {
        let note = f.server + t(" serves. L is off.", " servește. L e pe bancă.");
        if (f.nextServer === "L") note = t("Next rotation · MB1 returns in zone 4. L serves for MB2 in R6.",
          "Rotația următoare · MB1 revine în zona 4. L servește în locul lui MB2 în R6.");
        else if (f.server === "L") note = t("L serves for MB2 in R6, our one libero service spot this set.",
          "L servește în locul lui MB2 în R6, singura poziție de serviciu a jucătorului libero în acest set.");
        else if (l && l.zone === 5) note = t("On the next rotation, L leaves and " + l.role + " returns in zone 4. " + f.nextServer + " moves to 1 to serve.",
          "La următoarea rotație, L iese și " + l.role + " revine în zona 4. " + f.nextServer + " trece în 1 la serviciu.");
        else if (l && l.zone === 1) note = t(l.role + " serves in R" + r + ". L replaces her when receiving.",
          l.role + " servește în R" + r + ". L intră în locul său la preluare.");
        else if (l) note = t("L replaces ", "L în locul lui ") + l.role + ".";
        hint.append(txt("b", note));
      }
      if (track !== "S" && phase !== 0) hint.append(btn("rt-reset", t("Follow S", "Urmărește S"), () => {
        if (state.guides) setGuide(r, "S");
        change({track:"S"});
      }));
      breakdown.update(f);
      photo.dataset.photo = data.image;
      photo.replaceChildren(h("div", { class: "rt-photo-titles" }, [
        txt("h2", rotation), txt("span", "S · " + row(f.setter))
      ]));
      text.replaceChildren(
        txt("h3", data.heading),
        txt("p", data.body),
        h("dl", {}, data.facts.map(([k, v]) => h("div", {}, [txt("dt", k), txt("dd", v)]))),
        h("div", { class: "rt-tip" }, [icon("tip", 21), h("div", {}, [
          txt("b", t("Coach’s cue", "Indicație")), txt("p", data.cue)
        ])])
      );
      const moving = !timeline.hidden && !Number.isInteger(frame);
      const target = moving ? Math.ceil(frame) : phase + 1;
      prev.title = moving ? steps[Math.floor(frame)] : phase ? steps[phase - 1] : t("Previous rotation", "Rotația anterioară");
      prev.setAttribute("aria-label", prev.title);
      forward.replaceChildren(txt("span", target <= 2 ? t("Next · ", "Urmează · ") + steps[target] :
        t("Next rotation · R", "Rotația următoare · R") + model.next(r)), icon(target <= 2 ? "next" : "rotate"));
      live.textContent = [rotation, steps[phase], data.heading, data.body, data.cue, phase && tracked.label !== "S" ?
        t("Following ", "Urmărești ") + tracked.label : ""].join(". ");
    }

    function openDialog(label) {
      stop();
      const content = h("div", { class: "rt-dialog-body" });
      dialog.replaceChildren(h("div", { class: "rt-dialog-top" }, [
        h("h2", { id: "rt-dialog-title", text: label }),
        btn("rt-close", icon("close", 21), () => dialog.close(), t("Close", "Închide"))
      ]), content);
      if (!dialog.open) dialog.showModal();
      else dialog.querySelector(".rt-close").focus();
      dialog.scrollTop = 0;
      return content;
    }
    function quiz() {
      RR.rotationsQuiz.render(openDialog(t("Rotation quiz", "Test de rotații")), {ro, showRotation: r => {
        dialog.close();
        change({r, phase:0, serving:false, libero:false, track:"S", example:true});
        tabs[r - 1].focus({preventScroll:true});
        selector.scrollIntoView({block:"start"});
      }});
    }
    function toCourt(role) {
      if (role && state.guides) setGuide(state.r, role);
      change(role ? {track:role, phase:1, paths:true} : {phase:1});
      phases[1].focus({preventScroll:true});
      board.scrollIntoView({block:"start"});
    }
    function showPlayer(role) {
      const f = formation;
      const p = f.players.find(item => item.role === role);
      const person = guide.players[p.label];
      const body = openDialog((person ? person.full + " · " : "") + p.label + " · " + name(p.label));
      body.append(
        txt("p", "R" + state.r + "  /  " + t("Starts in zone ", "Începe în zona ") + p.zone + " · " + guide.spots[p.zone] + " · " + row(p), "rt-kicker"),
        txt("p", guide.roles.find(([id]) => p.label.startsWith(id))[1]),
        txt("h3", state.serving ? t("At our serve", "La serviciul nostru") : t("At their serve", "La serviciul advers")),
        txt("p", guide.relative(p, f, state.serving)),
        txt("h3", t("Why here?", "De ce aici?")),
        txt("p", guide.reason(p, f, state.r, state.serving)),
        txt("h3", state.serving ? t("Our defense", "În apărare") : t("Our first attack", "Primul atac")),
        txt("p", guide.assignment(p, state.serving, state.r)),
        btn("rt-button rt-go", [t("Follow ", "Urmărește ") + p.label, icon("next")], () => {
          dialog.close();
          toCourt(role);
        })
      );
    }
    function roleList() {
      return h("dl", { class: "rt-roles" }, guide.roles.map(([id, description]) =>
        h("div", {"data-position":id}, [txt("dt", id), h("dd", {}, [txt("b", name(id)), txt("p", description)])])));
    }
    function source() {
      return h("p", { class: "rt-source" }, [
        t("These are sample formations. Check local competition rules. ", "Aceste așezări sunt exemple. Verifică regulamentul competiției. "),
        h("a", { href:"https://usavolleyball.org/wp-content/uploads/2023/03/2025-2027-USAV-Indoor-Rules-Book_FINAL.pdf#page=37",
          target:"_blank", rel:"noopener" }, ["USAV Indoor 2025–27 · 7, 12–14, 19", icon("arrow", 15)])
      ]);
    }
    function showGuide() {
      const body = openDialog(t("5–1 basics", "Sistemul 5–1"));
      guide.basics.forEach(([label, text], i) => {
        body.append(txt("h3", (i+1) + ". " + label), txt("p", text));
        if (!i) body.append(roleList());
      });
      body.append(source(), btn("rt-button rt-go", [t("Back to court", "Înapoi la teren"), icon("next")], () => dialog.close()));
    }
    function references() {
      const section = (heading, children) => h("details", {}, [
        h("summary", {}, [heading, icon("down")]), h("div", { class: "rt-extra" }, children)
      ]);
      return h("section", { class: "rt-reference" }, [
        section(t("Player key", "Legenda posturilor"), [roleList(), h("a", { href:"#positions" },
          [t("Explore position guides", "Ghiduri pe posturi"), icon("next", 16)])]),
        section(t("When do we rotate?", "Când ne rotim?"), [txt("p", guide.basics[2][1]),
          txt("p", guide.basics[1][1])]),
        section(t("How to teach this on court", "Cum predai pe teren"), [
          txt("p", t("1. Give six players role cards. Start in R1. Call “their serve” and freeze everyone in receive. Ask S to name her neighbours before anyone moves.",
            "1. Dă fiecărui jucător câte un post. Porniți în R1. Spune „servesc ei” și oprește echipa la preluare. S numește vecinii înainte să se miște.")),
          txt("p", t("2. Clap for service contact. Have S run to target while the passers call the ball. Freeze again and have each hitter point to her approach lane.",
            "2. Bate din palme la serviciu. S aleargă la țintă, iar jucătorii de la preluare strigă. Oprește din nou și cere fiecărui atacant să arate direcția elanului.")),
          txt("p", t("3. Call “we win.” Reset to the lineup, rotate one place and name the server. Call “we score again” and check that nobody rotates. Repeat through R6 without looking at the screen.",
            "3. Spune „câștigăm”. Refaceți ordinea, rotiți un loc și numiți jucătorul la serviciu. Spune „încă un punct” și verifică să nu se rotească nimeni. Repetați până la R6 fără ecran."))
        ]), source()
      ]);
    }
    update();
    title.focus({preventScroll:true});
  }

  return { render, entry };
})();

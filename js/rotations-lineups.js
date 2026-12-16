// The practice board remains independent. Named lineups carry their own
// player assignments and overrides. A shared link opens in a read-only view.
window.RR = window.RR || {};
RR.rotationsLineups = function (guide, helpers) {
  "use strict";
  const {t} = guide;
  const {icon, btn, txt, openDialog, goTo, edit, close} = helpers;
  const h = RR.ui.h;
  const db = RR.state;
  const team = db.getState().team;
  const key = "rallyready.rotations.active.v1." + (team?.id || "guest");
  const prefix = "#rotations/";
  const linked = location.hash.startsWith(prefix);
  const incoming = linked && RR.rotationsLink.decode(location.hash.slice(prefix.length));
  const shared = !!incoming;
  const items = db.getRotationLineups();
  const practice = t("Practice board", "Tabla de antrenament");
  const error = t("Couldn’t save. Check the lineup name and available storage.", "Salvarea a eșuat. Verifică numele formației și spațiul disponibil.");
  const empty = {show:true, manual:true, picks:{}};
  let id;
  try { id = window.localStorage.getItem(key); } catch { /* storage unavailable */ }
  const item = shared ? {...incoming, assignment:empty} : items.find(row => row.id === id);
  function commit(patch) {
    if (shared || !item) return false;
    const previous = db.getRotationLineups().find(row => row.id === item.id);
    if (JSON.stringify(previous) !== JSON.stringify(item) || !db.saveRotationLineup({...item, ...patch})) return false;
    Object.assign(item, patch);
    return true;
  }
  const store = RR.rotationsSetups;
  const setups = item ? store.forLineup(item, shared ? null : commit) : store;
  const roster = RR.rotationsRoster(guide, item, commit);
  const state = shared ? store.initial(item.start) : setups.restore();
  // One Lines switch for the whole set. Keep separate player choices so
  // returning to a rotation still highlights the player the coach picked.
  const selected = setups.guides();
  const guides = {};
  function showLines(role, preferred = setups.bundle(state).preferred) {
    for (let r = 1; r <= 6; r++) {
      const lineup = RR.rotations.lineup(r);
      const serving = store.situation(preferred[r]).serving;
      // A server has no overlap comparisons. Start on a court player instead.
      guides[r] = selected[r] || (serving && role === lineup[1] ? lineup[3] : role);
    }
  }
  // Earlier saves and links may have only one or two rotations marked.
  const initialRole = selected[state.r] || Object.values(selected)[0];
  if (initialRole) showLines(initialRole);
  const boardSet = () => ({...setups.bundle(state), guides});
  const startFor = set => store.situation(set.preferred[item?.start.r || 1]);
  function setGuide(r, role, preferred) {
    if (guides[r] === role) return true;
    if (role) {
      selected[r] = role;
      if (guides[r]) guides[r] = role;
      else showLines(role, preferred);
    } else {
      for (const key of Object.keys(guides)) delete guides[key];
    }
    // Students can explore a link without writing into their own lineup.
    return shared || setups.setGuides(guides);
  }
  const situation = ({r, serving, libero}) => ({r, serving, libero});
  const describe = s => "R" + s.r + " · " + (s.serving ? t("Serving", "Serviciu") : t("Receiving", "Preluare")) +
    (s.libero ? " · Libero" : t(" · No libero", " · Fără libero"));
  const current = s => s.r === state.r && s.serving === state.serving && s.libero === state.libero;
  const label = t("Lineups", "Formații");
  const opener = btn("rl-library", [icon("people",17), txt("span", item?.name || label), icon("down",16)], library,
    (shared ? t("Shared lineup", "Formație primită") : label) + (item ? " · " + item.name : ""));
  const save = btn("rl-save", shared ? t("Save copy", "Salvează copia") : item ? t("Save as", "Copie") :
    t("Save lineup", "Salvează"), () => saveAs());
  const send = shared ? btn("rl-exit", t("Exit", "Ieși"), leave) :
    btn("rl-share", [icon("share",16), t("Share", "Trimite")], share, t("Share R1–R6", "Trimite R1–R6"));
  const bar = h("div", {class:"rl-bar"}, [opener, save, send]);
  const notice = h("p", {class:"rl-notice", role:"status"});
  if (linked && !incoming) notice.textContent = t("This lineup link is incomplete or invalid. Ask the coach to send it again.",
    "Linkul formației este incomplet sau nevalid. Cere antrenorului să îl retrimită.");
  if (shared) bar.classList.add("is-shared");

  function leave() {
    if (linked) history.replaceState(null, "", "#rotations");
    close();
    RR.app.route();
  }
  function activate(target, status) {
    try {
      if (target) window.localStorage.setItem(key, target.id);
      else window.localStorage.removeItem(key);
    } catch {
      status.textContent = t("Couldn’t switch lineups. Check browser storage.", "Nu am putut schimba formația. Verifică stocarea în browser.");
      return;
    }
    leave();
  }
  function panel(title) {
    const body = openDialog(title);
    body.classList.add("rl-panel");
    return body;
  }
  const feedback = () => h("p", {class:"rl-feedback", role:"status"});
  function listDrafts(body, rows) {
    const drafts = rows.filter(s => s.draft);
    if (!drafts.length) return;
    body.append(txt("strong", t("Unfinished changes", "Modificări neterminate")));
    const list = h("div", {class:"rl-slots"});
    for (const row of drafts) {
      list.append(h("div", {class:"rl-row"}, [
        txt("span", describe(row)),
        btn("rl-resume", t("Resume draft","Reia ciorna"), () => goTo(situation(row), true))
      ]));
    }
    body.append(list);
  }
  function library() {
    const body = panel(shared ? t("Shared lineup","Formație primită") : label);
    const status = feedback();
    body.append(txt("strong", item?.name || practice, "rl-title"));
    if (shared) body.append(txt("p", t("Explore all six rotations. Save a copy to keep this lineup on your device.",
      "Explorează cele șase rotații. Salvează o copie pentru a păstra formația pe dispozitiv.")));
    else if (item) {
      const info = txt("p", t("Starts at ", "Începe în ") + describe(item.start));
      const start = btn("rl-start", t("Start here", "Începe aici"), () => {
        const key = store.slot(state.r, state.serving, state.libero);
        const set = setups.bundle(state, {[state.r]:key});
        if (!commit({start:situation(state), preferred:set.preferred, slots:set.slots})) {
          status.textContent = error;
          return;
        }
        goTo(item.start, false);
      });
      start.disabled = current(item.start);
      const remove = btn("rl-remove", t("Delete","Șterge"), () => {
        const confirm = btn("rl-confirm", t("Delete lineup", "Șterge formația"), () => {
          if (!db.removeRotationLineup(item.id)) { status.textContent = error; return; }
          setups.forget();
          activate(null, status);
        });
        actions.replaceChildren(txt("p", t("Delete this lineup and its setups? Players stay on the roster.",
          "Ștergi formația și așezările ei? Jucătorii rămân în lot.")), btn("rl-cancel", t("Cancel","Renunță"), library), confirm);
      });
      const actions = h("div", {class:"rl-actions"}, [start,
        btn("rl-rename", t("Rename", "Redenumește"), () => saveAs(true)), remove]);
      body.append(info, actions);
    }
    body.append(status);
    summary(body, boardSet(), true);
    listDrafts(body, setups.list());
    if (shared) {
      body.append(btn("rt-button rt-dark", t("Save a copy", "Salvează o copie"), () => saveAs()));
      return;
    }
    body.append(txt("strong", team?.name || t("On this device", "Pe acest dispozitiv")));
    const list = h("div", {class:"rl-choices"});
    for (const target of [null, ...items]) {
      const active = (target?.id || null) === (item?.id || null);
      const desc = target ? t("R1–R6 · Starts at R", "R1–R6 · Începe în R") + target.start.r :
        t("R1–R6 on this device", "R1–R6 pe acest dispozitiv");
      const choice = btn("rl-choice", [h("span", {}, [txt("b", target?.name || practice), txt("small", desc)]),
        icon(active ? "ok" : "next",18)], () => {
        if (!target) { activate(null, status); return; }
        if (active) goTo(target.start, false);
        else activate(target, status);
      });
      choice.setAttribute("aria-current", String(active));
      list.append(choice);
    }
    body.append(list, btn("rt-button rt-dark", t("Save as new lineup", "Salvează ca formație nouă"), () => saveAs()));
  }

  function assignments() {
    return Object.fromEntries(Object.entries(roster.names).map(([role, p]) => [role, p.short]));
  }
  function dotList(labels) {
    return h("div", {class:"rl-players"}, [...RR.rotations.order, "L"].map(role =>
      h("span", {"data-position":role.replace(/\d$/, "")}, [txt("b", role), labels[role] || "–"])));
  }
  function draftNotice(body, rows) {
    const first = rows.find(s => s.draft && current(s)) || rows.find(s => s.draft);
    if (!first) return;
    body.append(h("div", {class:"rl-warning"}, [
      txt("p", t("Only saved positions are included. Save unfinished moves first to include them.",
        "Sunt incluse doar pozițiile salvate. Salvează mișcările neterminate pentru a le include.")),
      btn("rl-review", t("Resume draft","Reia ciorna") + " · " + describe(first), () => goTo(first, true))
    ]));
  }
  function summary(body, set, jump = false) {
    const boards = setups.boards(set);
    const count = boards.filter(b => b.f.custom).length;
    body.append(txt("strong", t("All six rotations", "Toate cele șase rotații")),
      h("div", {class:"rl-included"}, boards.map(b => {
        const content = [txt("b", "R" + b.r + (b.f.custom ? " ✓" : "")),
          txt("span", b.serving ? t("Serving", "Serviciu") : t("Receiving", "Preluare")),
          txt("small", b.libero ? "Libero" : t("No libero", "Fără libero"))];
        const card = jump ? btn("rl-round", content, () => goTo(situation(b), false), describe(b)) :
          h("div", {class:"rl-round"}, content);
        card.classList.toggle("is-custom", !!b.f.custom);
        return card;
      })),
      txt("p", count === 6 ? t("All six use your saved positions.", "Toate cele șase folosesc pozițiile salvate.") :
        count ? t("✓ marks custom positions. Other courts use the examples.",
        "✓ indică poziții personalizate. Celelalte terenuri folosesc exemplele.") :
        t("All six use the example positions.", "Toate cele șase folosesc pozițiile din exemple."), "rl-key"));
  }
  function saveAs(rename = false) {
    const body = panel(rename ? t("Rename lineup", "Redenumește formația") :
      shared ? t("Save a copy", "Salvează o copie") : t("Save R1–R6", "Salvează R1–R6"));
    const set = boardSet();
    const input = h("input", {type:"text", maxlength:48, required:true, autocomplete:"off",
      value:rename || shared ? item.name : "", placeholder:t("e.g. Saturday starters", "De ex. Titulari sâmbătă")});
    const status = feedback();
    const form = h("form", {class:"rl-form"}, [
      h("label", {}, [t("Lineup name", "Numele formației"),input]), status,
      h("button", {type:"submit", class:"rt-button rt-dark rl-submit", text:t("Save", "Salvează")})
    ]);
    form.addEventListener("submit", e => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name || items.some(row => (!rename || row !== item) && row.name.toLowerCase() === name.toLowerCase())) {
        status.textContent = t("Enter a unique lineup name.", "Introdu un nume nou pentru formație.");
        input.focus();
        return;
      }
      if (rename) {
        if (commit({name})) leave();
        else status.textContent = error;
        return;
      }
      const record = {id:db.genId("lineup"), teamId:team?.id || null, name, start:startFor(set), ...set,
        assignment:item?.labels ? empty : roster.snapshot()};
      if (item?.labels && Object.keys(item.labels).length) record.labels = item.labels;
      if (!db.saveRotationLineup(record)) { status.textContent = error; return; }
      activate(record, status);
    });
    const rows = setups.list();
    if (!rename) draftNotice(body, rows);
    body.append(form);
    if (!rename) {
      summary(body, set);
      const names = assignments();
      if (Object.keys(names).length) body.append(dotList(names));
      else if (!item?.labels) body.append(txt("p", t("Assign players or show names with Names below the court.",
        "Alege jucătorii sau afișează numele folosind Nume sub teren.")));
      body.append(txt("p", t("Opens a separate copy at R", "Deschide o copie separată în R") + startFor(set).r + "."));
    }
    input.focus();
    input.select();
  }
  function share() {
    const body = panel(t("Share R1–R6", "Trimite R1–R6"));
    const rows = setups.list();
    const set = boardSet();
    const start = startFor(set);
    const labels = assignments();
    const name = item?.name || t("5–1 lineup", "Formație 5–1");
    const status = feedback();
    const names = h("input", {type:"checkbox"});
    body.append(txt("strong", name, "rl-title"),
      txt("p", t("One link includes all six rotations, saved variations and player guides. Anyone with the link can open a copy.",
        "Un singur link include toate cele șase rotații, variantele salvate și liniile de ghidare. Oricine are linkul poate deschide o copie.")));
    if (Object.keys(labels).length) {
      const dots = dotList(labels);
      dots.hidden = true;
      names.addEventListener("change", () => { dots.hidden = !names.checked; });
      body.append(h("label", {class:"rl-include"}, [names,t("Include short names on dots", "Include numele scurte în cercuri")]), dots);
    }
    const manual = h("input", {type:"text", readonly:true, hidden:true, "aria-label":t("Lineup link","Linkul formației")});
    const link = () => {
      const token = RR.rotationsLink.encode({name, start, ...set, labels:names.checked ? labels : {}});
      if (!token) {
        status.textContent = t("Couldn’t create the link. Check the lineup and names.", "Nu am putut crea linkul. Verifică formația și numele.");
        return null;
      }
      const base = location.protocol === "file:" ? "https://responsesc2.github.io/RallyReady/" : location.href.split(/[?#]/)[0];
      return base + prefix + token;
    };
    function clear() { manual.hidden = true; manual.value = ""; status.textContent = ""; }
    names.addEventListener("change", clear);
    const copy = btn("rt-button rl-copy", t("Copy link","Copiază linkul"), async () => {
      const url = link();
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = t("Link copied. Paste it into your team chat.", "Link copiat. Lipește-l în conversația echipei.");
      } catch {
        manual.value = url;
        manual.hidden = false;
        manual.focus();
        manual.select();
        status.textContent = t("Select and copy this link.", "Selectează și copiază linkul.");
      }
    });
    const actions = h("div", {class:"rl-actions"}, [copy]);
    if (navigator.share) actions.append(btn("rt-button rt-dark rl-native", [icon("share",17), t("Share","Trimite")], async () => {
      const url = link();
      if (!url) return;
      try { await navigator.share({title:"RallyReady · " + name, url}); }
      catch (e) {
        if (e.name !== "AbortError") status.textContent = t("Use Copy link to share.", "Folosește Copiază linkul pentru a trimite.");
      }
    }));
    else copy.classList.add("rt-dark");
    draftNotice(body, rows);
    body.append(actions, manual, status);
    summary(body, set);
  }
  function names() {
    if (item?.labels) {
      const body = panel(t("Shared players","Jucători din link"));
      body.append(dotList(item.labels), txt("p", Object.keys(item.labels).length ?
        t("The dots use the labels sent by the coach. Your own team stays separate.",
          "Cercurile folosesc numele trimise de antrenor. Echipa ta rămâne separată.") :
        t("The coach shared role codes only.", "Antrenorul a trimis doar codurile posturilor.")));
      if (!shared && team) body.append(btn("rt-button", t("Replace with my players","Înlocuiește cu jucătorii mei"),
        item.teamId ? edit : () => saveAs()));
    } else if (item && !item.teamId && team) {
      saveAs();
    } else edit();
  }
  return {bar, notice, setups, roster, state, shared, names, saveAs, share, boardSet, guides, setGuide};
};

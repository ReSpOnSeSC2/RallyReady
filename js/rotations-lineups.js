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
    btn("rl-share", [icon("share",16), t("Share", "Trimite")], share);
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
  function listSlots(body, rows) {
    if (!rows.length) return;
    body.append(txt("strong", t("Custom positions", "Poziții personalizate")));
    const list = h("div", {class:"rl-slots"});
    for (const row of rows) {
      const select = draft => goTo(situation(row), draft);
      list.append(h("div", {class:"rl-row"}, [
        txt("span", describe(row)),
        row.positions && btn("rl-open", t("View","Vezi"), () => select(false)),
        row.draft && btn("rl-resume", t("Resume draft","Reia ciorna"), () => select(true))
      ].filter(Boolean)));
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
      const info = txt("p", "");
      function details() { info.textContent = t("Starts at ", "Începe în ") + describe(item.start); }
      details();
      const start = btn("rl-start", t("Start here", "Începe aici"), () => {
        if (!commit({start:situation(state)})) { status.textContent = error; return; }
        details();
        start.disabled = true;
        status.textContent = t("Starting rotation updated.", "Rotația de start a fost actualizată.");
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
    listSlots(body, setups.list());
    if (shared) {
      body.append(btn("rt-button rt-dark", t("Save a copy", "Salvează o copie"), () => saveAs()));
      return;
    }
    body.append(txt("strong", team?.name || t("On this device", "Pe acest dispozitiv")));
    const list = h("div", {class:"rl-choices"});
    for (const target of [null, ...items]) {
      const active = (target?.id || null) === (item?.id || null);
      const desc = target ? describe(target.start) : t("Original board and its saved setups", "Tabla originală și așezările ei salvate");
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
  function summary(body, rows) {
    const custom = rows.filter(s => s.positions);
    body.append(txt("p", t("All six rotations · Serving and receiving · Libero on and off",
      "Toate cele șase rotații · Serviciu și preluare · Cu și fără libero")));
    if (custom.length) {
      body.append(txt("strong", t("Includes your custom positions", "Include pozițiile tale personalizate")),
        h("div", {class:"rl-included"}, custom.map(row => txt("span",describe(row)))));
    } else body.append(txt("p", t("All positions use the examples.", "Toate pozițiile folosesc exemplele.")));
  }
  function saveAs(rename = false) {
    const body = panel(rename ? t("Rename lineup", "Redenumește formația") :
      shared ? t("Save a copy", "Salvează o copie") : t("Save lineup", "Salvează formația"));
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
      const record = {id:db.genId("lineup"), teamId:team?.id || null, name, start:situation(state), slots:setups.snapshot(),
        assignment:item?.labels ? empty : roster.snapshot()};
      if (item?.labels && Object.keys(item.labels).length) record.labels = item.labels;
      if (!db.saveRotationLineup(record)) { status.textContent = error; return; }
      activate(record, status);
    });
    const rows = setups.list();
    if (!rename) draftNotice(body, rows);
    body.append(form);
    if (!rename) {
      body.append(txt("strong", t("Starts at ", "Începe în ") + describe(state)));
      const names = assignments();
      if (Object.keys(names).length) body.append(dotList(names));
      else if (!item?.labels) body.append(txt("p", t("Assign players or show names with Names below the court.",
        "Alege jucătorii sau afișează numele folosind Nume sub teren.")));
      summary(body, rows);
      body.append(txt("p", t("Saving opens a separate copy. Changes to the copy stay in this lineup.",
        "La salvare se deschide o copie separată. Modificările copiei rămân în această formație.")));
    }
    input.focus();
    input.select();
  }
  function share() {
    const body = panel(t("Share lineup", "Trimite formația"));
    const rows = setups.list();
    const slots = setups.snapshot();
    const labels = assignments();
    const name = item?.name || t("5–1 lineup", "Formație 5–1");
    const status = feedback();
    const names = h("input", {type:"checkbox"});
    const choices = [situation(state), ...rows.filter(s => s.positions && !current(s))];
    const custom = s => slots[store.slot(s.r, s.serving, s.libero)];
    if (item && !current(item.start) && !custom(item.start)) choices.push(item.start);
    const select = h("select", {}, choices.map((s, i) => h("option", {value:String(i),
      text:describe(s) + (custom(s) ? t(" · Custom", " · Personalizat") : "")})));
    // Lead with the coach's saved positions even if she was browsing examples.
    if (!custom(state) && choices.some(custom)) select.selectedIndex = choices.findIndex(custom);
    body.append(txt("strong", name, "rl-title"),
      txt("p", t("Anyone with this link can open a copy in RallyReady. Send a new link after changes.",
        "Oricine are linkul poate deschide o copie în RallyReady. După modificări, trimite un link nou.")),
      h("label", {class:"rl-starting"}, [t("Open at", "Deschide în"),select]));
    if (Object.keys(labels).length) {
      const dots = dotList(labels);
      dots.hidden = true;
      names.addEventListener("change", () => { dots.hidden = !names.checked; });
      body.append(h("label", {class:"rl-include"}, [names,t("Include short names on dots", "Include numele scurte în cercuri")]), dots);
    }
    const manual = h("input", {type:"text", readonly:true, hidden:true, "aria-label":t("Lineup link","Linkul formației")});
    const link = () => {
      const token = RR.rotationsLink.encode({name, start:situation(choices[select.selectedIndex]),
        labels:names.checked ? labels : {}, slots});
      if (!token) {
        status.textContent = t("Couldn’t create the link. Check the lineup and names.", "Nu am putut crea linkul. Verifică formația și numele.");
        return null;
      }
      const base = location.protocol === "file:" ? "https://responsesc2.github.io/RallyReady/" : location.href.split(/[?#]/)[0];
      return base + prefix + token;
    };
    function clear() { manual.hidden = true; manual.value = ""; status.textContent = ""; }
    names.addEventListener("change", clear);
    select.addEventListener("change", clear);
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
    summary(body, rows);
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
  return {bar, notice, setups, roster, state, shared, names, saveAs};
};

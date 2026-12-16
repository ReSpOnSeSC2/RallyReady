// Resolve the seven teaching roles against the active team. Store only player
// IDs and display preferences, separately from the team's actual lineup.
window.RR = window.RR || {};
RR.rotationsRoster = function (guide, item, commit) {
  "use strict";
  const { t, name } = guide;
  const order = RR.rotations.order;
  const roles = [...order, "L"];
  const team = RR.state?.getState?.()?.team;
  const key = team?.id && "rallyready.rotations.names.v1." + team.id;
  const people = new Map();
  const names = {};
  const fallback = {
    "Setter":"S", "Outside hitter":"OH", "Middle blocker":"MB", "Opposite":"OPP", "Libero":"L",
    "Defensive specialist":"DS", S:"S", OH:"OH", MB:"MB", OPP:"OPP", L:"L"
  };
  const type = role => role.replace(/\d$/, "");
  function hint(position, slot) {
    const code = RR.positions?.abbr?.(position) || fallback[position] || "";
    return /^(OH|MB)[12]$/.test(slot) && type(slot) === code ? slot : code;
  }
  for (const p of Array.isArray(team?.roster) ? team.roster : []) {
    const full = typeof p?.name === "string" && p.name.trim().replace(/\s+/g, " ");
    if (!p?.id || !full || people.has(String(p.id))) continue;
    const id = String(p.id);
    people.set(id, {id, full, number:String(p.number ?? ""),
      primary:hint(p.position, p.rotationSlot), secondary:hint(p.position2, p.rotationSlot2)});
  }
  const roster = [...people.values()];
  const lineup = order.map((_, i) => people.get(String(team?.lineup?.[i + 1])));
  // Anchor the service order on the setter. Without one identified in the
  // starting six, zone 1 corresponds to S in the teaching lineup (R1).
  const setter = Math.max(0, lineup.findIndex(p => p?.primary === "S"));
  const rotation = (6 - setter) % 6 + 1;
  function automatic() {
    const result = {};
    const used = new Set();
    function put(role, p) {
      if (!p || result[role] || used.has(p.id)) return;
      result[role] = p.id;
      used.add(p.id);
    }
    const slots = RR.rotations.lineup(rotation);
    lineup.forEach((p, i) => put(p?.primary === "L" ? "L" : slots[i + 1], p));
    // Within each priority, reserve numbered preferences first so a generic
    // outside or middle never takes the only slot requested by a teammate.
    for (const position of ["primary", "secondary"]) {
      for (const role of roles) put(role, roster.find(p => !used.has(p.id) && p[position] === role));
      for (const role of roles) put(role, roster.find(p => !used.has(p.id) && p[position] === type(role)));
    }
    for (const role of roles) put(role, roster.find(p => !used.has(p.id) && !p.primary && !p.secondary));
    return result;
  }
  const auto = automatic();

  function load() {
    const defaults = {manual:false, show:true, picks:{...auto}};
    if (!key) return defaults;
    try {
      const saved = item ? item.assignment : JSON.parse(window.localStorage.getItem(key));
      if (!saved || typeof saved.picks !== "object" || !saved.picks) return defaults;
      const picks = {};
      for (const role of roles) {
        const id = saved.picks[role];
        if (people.has(id) && !Object.values(picks).includes(id)) picks[role] = id;
      }
      return {manual:saved.manual === true, show:saved.show !== false, picks};
    } catch {
      return defaults;
    }
  }
  const chosen = config => config.manual ? config.picks : auto;
  const take = (text, length) => Array.from(text).slice(0, length).join("");
  function display(config) {
    for (const role of roles) delete names[role];
    if (!config.show) return;
    const picks = chosen(config);
    const firsts = {};
    for (const role of roles) {
      const p = people.get(picks[role]);
      if (p) {
        const first = p.full.split(" ")[0];
        firsts[role] = Array.from(first).length > 9 ? take(first, 8) + "…" : first;
      }
    }
    const used = new Set();
    for (const [role, first] of Object.entries(firsts)) {
      const p = people.get(picks[role]);
      const words = p.full.split(" ");
      const duplicate = Object.entries(firsts).some(([r, s]) => r !== role && s.toLowerCase() === first.toLowerCase());
      const suffix = text => take(first, 8 - text.length) + " " + text;
      let short = first;
      if (duplicate && words.length > 1) short = suffix(take(words[words.length - 1], 1).toUpperCase());
      if (((duplicate && words.length === 1) || used.has(short.toLowerCase())) && p.number) short = suffix(take(p.number, 3));
      let n = 2;
      while (used.has(short.toLowerCase())) short = suffix(String(n++));
      used.add(short.toLowerCase());
      names[role] = { full:p.full, short };
    }
  }
  // Freeze the resolved automatic picks into the named lineup. Names still
  // follow roster edits because local assignments use player IDs.
  function snapshot(config = load()) {
    const picks = Object.fromEntries(Object.entries(chosen(config)).filter(([, id]) => people.has(id)));
    return {manual:true, show:config.show, picks};
  }
  if (item?.labels) {
    // A shared copy must never fill in blanks from the recipient's roster.
    for (const [role, short] of Object.entries(item.labels)) names[role] = {full:short, short};
  } else display(load());

  function edit(body, done) {
    const h = RR.ui.h;
    body.classList.add("rn-editor");
    if (!roster.length) {
      body.append(h("p", { text:t("Add players to your team to show their names inside the dots. You can keep practicing with role codes.",
        "Adaugă jucători în echipă pentru a le vedea numele în cercuri. Poți exersa și cu abrevierile posturilor.") }));
      if (RR.state?.getState) body.append(h("a", { class:"rt-button", href:"#players", text:t("Go to Players →", "Deschide Jucători →") }));
      return;
    }
    const draft = load();
    const button = (cl, label, onclick) => h("button", { type:"button", class:cl, text:label, onclick });
    const show = button("rn-show", t("Names on dots", "Nume în cercuri"), () => {
      draft.show = !draft.show;
      refresh();
    });
    show.setAttribute("role", "switch");
    show.append(h("i", { "aria-hidden":"true" }));
    const modes = [t("Automatic", "Automat"), t("Manual", "Manual")].map((label, i) =>
      button("rn-" + (i ? "manual" : "auto"), label, () => {
        draft.manual = !!i;
        draft.show = true;
        refresh();
      }));
    const note = h("p", { class:"rn-note" });
    const status = h("p", { class:"rn-status", role:"status" });
    const selects = {};
    const slots = roles.map(role => {
      const select = h("select", { "data-role":role, "aria-label":role + " · " + name(role) }, [
        h("option", { value:"", text:t("Code only", "Doar codul") + " · " + role }),
        roster.map(p => h("option", { value:p.id, text:(p.number ? "#" + p.number + " " : "") +
          [p.full, p.primary, p.secondary].filter(Boolean).join(" · ") }))
      ]);
      selects[role] = select;
      select.addEventListener("change", () => {
        if (!draft.manual) draft.picks = {...auto};
        draft.manual = draft.show = true;
        const id = select.value;
        const other = id && roles.find(r => draft.picks[r] === id && role !== r);
        if (other) draft.picks[other] = draft.picks[role];
        draft.picks[role] = id;
        refresh();
        if (other) status.textContent = t("Updated both roles", "Am actualizat ambele posturi") + " · " + role + " ↔ " + other;
      });
      return h("label", { class:"rn-slot", "data-position":type(role) }, [
        h("b", {text:role}), h("span", {text:name(role)}), select
      ]);
    });
    function refresh() {
      status.textContent = "";
      show.setAttribute("aria-checked", String(draft.show));
      modes.forEach((b, i) => b.setAttribute("aria-pressed", String(!!i === draft.manual)));
      const source = lineup.some(Boolean) ? t(`Your lineup takes priority as R${rotation}. `, `Așezarea ta are prioritate în R${rotation}. `) : "";
      note.textContent = !draft.show ? t("Only role codes will appear. Your assignments stay saved.",
        "Apar doar codurile posturilor. Repartizarea rămâne salvată.") :
        draft.manual ? t("Choose a player for each role. Picking someone already assigned swaps the two roles.",
          "Alege un jucător pentru fiecare post. Dacă alegi un jucător deja repartizat, cele două posturi se schimbă între ele.") :
        source + t("Check the suggested roles based on positions and roster order. Change any player to switch to Manual.",
          "Verifică propunerile bazate pe posturi și ordinea din lot. Schimbă un jucător ca să treci la modul manual.");
      for (const role of roles) selects[role].value = chosen(draft)[role] || "";
    }
    const save = button("rn-save rt-button rt-go", t("Save", "Salvează"), () => {
      try {
        if (!key || RR.state.getState().team?.id !== team.id) throw new Error();
        if (item) {
          if (!commit({assignment:snapshot(draft), labels:undefined})) throw new Error();
        } else window.localStorage.setItem(key, JSON.stringify(draft));
      } catch {
        status.textContent = t("Couldn’t save on this device. Check the active team and browser storage.",
          "Nu s-a putut salva pe acest dispozitiv. Verifică echipa activă și stocarea din browser.");
        return;
      }
      display(item ? item.assignment : draft);
      done();
    });
    body.append(
      h("div", {class:"rn-team"}, [h("strong", {text:team.name}), show]),
      h("div", {class:"rn-mode", role:"group", "aria-label":t("Assign players", "Repartizează jucători")}, modes),
      note, h("div", {class:"rn-slots"}, slots), status,
      h("div", {class:"rn-actions"}, [h("a", {href:"#players", text:t("Players →", "Jucători →")}), save])
    );
    refresh();
  }
  return { names, edit, snapshot };
};

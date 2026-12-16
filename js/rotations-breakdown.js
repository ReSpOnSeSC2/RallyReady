// A fixed view of service contact, independent of the playhead on the main court.
window.RR = window.RR || {};
RR.rotationsBreakdown = function (guide, state, actions) {
  "use strict";
  const h = RR.ui.h;
  const { t, zone, name, spots } = guide;
  const { btn, txt, icon, showPlayer, showChecks, change, toCourt } = actions;
  const model = RR.rotations;
  const title = h("h2", { id:"rb-title", tabindex:"-1", text:t("Why these positions?", "De ce stăm aici?") });
  const contact = RR.rotationsCourt(guide, showPlayer);
  const current = h("strong");
  const heading = h("h3");
  const insight = h("p");
  const key = h("div", { class:"rb-key" });
  const proof = btn("rb-proof", [], showChecks);
  const rows = h("tbody", { role:"rowgroup" });
  const caption = txt("caption", "", "rt-sr");

  // Keep the controls in place as a coach compares successive formations.
  function select(r, serving, libero) {
    const top = el.getBoundingClientRect().top;
    if (r !== state.r) ({serving, libero} = actions.selectedCourt(r));
    change({r, serving, libero, phase:1, track:serving ? model.lineup(r)[1] : "S"});
    // Above us, the main lesson can change height when its text wraps.
    window.scrollBy(0, el.getBoundingClientRect().top - top);
  }
  const modes = [t("Receiving", "Preluare"), t("Serving", "Serviciu")].map((label, i) =>
    btn("rt-mode", label, () => select(state.r, !!i, state.libero)));
  const libero = btn("rt-toggle rb-libero", ["Libero", h("i", { "aria-hidden":"true" })],
    () => select(state.r, state.serving, !state.libero));
  libero.setAttribute("role", "switch");
  const nav = h("div", { class:"rb-nav" }, [
    btn("rb-prev", icon("prev"), () => select(state.r === 1 ? 6 : state.r - 1, state.serving, state.libero),
      t("Previous rotation", "Rotația anterioară")),
    current,
    btn("rb-next", icon("next"), () => select(model.next(state.r), state.serving, state.libero),
      t("Next rotation", "Rotația următoare"))
  ]);
  const rules = t("Required at serve contact", "Poziția obligatorie la serviciu");
  const why = t("Why here?", "De ce aici?");
  const ruleNote = h("p");
  const next = btn("rt-button rt-dark rb-advance", [h("span"), icon("next", 17)], () => {
    select(model.next(state.r), state.serving, state.libero);
    focus();
  });
  const el = h("section", { class:"rb rt-box", "aria-labelledby":"rb-title" }, [
    h("div", { class:"rb-header" }, [
      title, nav, h("div", {class:"rt-scenarios", role:"group", "aria-label":t("Situation", "Situație")}, modes), libero
    ]),
    h("div", { class:"rb-main" }, [
      h("div", { class:"rb-aside" }, [
        h("div", { class:"rb-intro" }, [heading, insight]),
        contact.el, key, proof
      ]),
      h("div", { class:"rb-table" }, [
        h("table", { role:"table" }, [
          caption,
          h("thead", {role:"rowgroup"}, [
            h("tr", {role:"row"}, [t("Player", "Jucător"), t("Zone", "Zonă"), rules, why].map(label =>
              h("th", {scope:"col", role:"columnheader", text:label})))
          ]),
          rows
        ]),
        h("div", {class:"rb-note"}, [icon("tip"), ruleNote])
      ])
    ]),
    h("div", { class:"rb-footer" }, [
      txt("p", t("Tap a player for her next move.", "Atinge un jucător pentru mișcarea următoare.")),
      btn("rt-button rb-back", [t("Back to court", "Înapoi la teren"), icon("down", 16)], () => toCourt()), next
    ])
  ]);

  function playerRow({p, rule, why:reason}) {
    const person = guide.players[p.label];
    const player = btn("rb-player", [], () => showPlayer(p.role),
      (person ? person.full + " · " : "") + p.label + " · " + name(p.label) + " · " + zone(p.zone));
    RR.rotationsBadge(player, p.label, person);
    player.dataset.position = p.label.replace(/\d+$/, "");
    return h("tr", {role:"row"}, [
      h("th", {role:"rowheader", scope:"row"}, [player]),
      h("td", {role:"cell", class:"rb-zone"}, [
        txt("b", zone(p.zone)), txt("span", spots[p.zone])
      ]),
      h("td", {role:"cell", class:"rb-rule"}, [h("small", {"aria-hidden":"true", text:rules}), rule]),
      h("td", {role:"cell", class:"rb-reason"}, [h("small", {"aria-hidden":"true", text:why}), reason])
    ]);
  }

  let last;
  function update(f) {
    const { r, serving, libero:useLibero } = state;
    const id = JSON.stringify([r, serving, useLibero, guide.players, f.players.map(p => p.steps[1])]);
    if (id === last) return;
    last = id;
    const data = guide.breakdown(f, r, serving);
    current.textContent = "R" + r;
    next.firstChild.textContent = t("Next · R", "Urmează · R") + model.next(r);
    caption.textContent = current.textContent + " · " + modes[+serving].textContent + " · " + rules;
    modes.forEach((button, i) => button.setAttribute("aria-pressed", String(!!i === serving)));
    libero.setAttribute("aria-checked", String(useLibero));
    heading.textContent = data.title;
    insight.textContent = data.insight;
    ruleNote.textContent = t(
      "Face the net. Zones show the rotation order. USAV checks feet at the hit. ",
      "Privește spre fileu. Zonele arată ordinea în rotație. USAV verifică picioarele la lovitură. ") +
      (serving ? t("The server is exempt from overlap checks. ", "Cel care servește nu intră în comparații. ") : "") +
      t("The exact spacing is a coaching choice.", "Antrenorul alege distanțele.");
    contact.update(f, {r, serving, phase:1, showZones:true, practice:true});
    key.replaceChildren(
      txt("span", serving ? t("Server → defense", "Serviciu → apărare") :
        t("Passers, left to right", "Preluare, de la stânga")),
      txt("strong", serving ? f.server + " → " + guide.assignment(f.by(1), true, r) :
        f.passers.map(p => p.label).join(" → "))
    );
    if (useLibero) {
      const l = f.players.find(p => p.label === "L");
      key.append(txt("p", l ? t("L replaces ", "L în locul lui ") + l.role + "." :
        f.server + t(" serves. L sits out.", " servește. L e pe bancă.")));
    }
    const ok = data.passed === data.total && (!serving || data.serverOK);
    proof.classList.toggle("is-invalid", !ok);
    proof.replaceChildren(icon(ok ? "ok" : "alert", 18), h("span", {}, [
      txt("b", data.passed + "/" + data.total + t(" overlap checks passed", " verificări de poziție reușite")),
      serving ? txt("span", data.serverOK ? t("Server in the service zone", "Serviciu din zona corectă") :
        t("Check the server’s feet", "Verifică picioarele la serviciu")) : null,
      txt("u", t("See each check", "Vezi fiecare verificare"))
    ]), icon("next", 16));
    rows.replaceChildren(...data.rows.map(playerRow));
  }
  function focus() {
    title.focus({preventScroll:true});
    el.scrollIntoView({block:"start"});
  }
  return { el, update, focus };
};

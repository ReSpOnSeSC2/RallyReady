// Print the six selected contact formations, or a starting-order reference
// when called without boards. Keep names in a key so tight stacks are readable.
window.RR = window.RR || {};

RR.rotationsPrint = (function () {
  "use strict";

  function build(ro, libero, boards, players) {
    var h = RR.ui.h;
    function t(en, romanian) { return ro ? romanian : en; }

    const contacts = boards?.length === 6;
    const names = contacts ? [...RR.rotations.order, "L"].filter(code =>
      players?.[code]?.short && boards.some(({f}) => f.players.some(p => p.label === code))) : [];
    const guides = contacts && boards.some(board => board.track);

    function role(code, name) {
      return h("span", {}, [h("strong", { text: code }), " " + name]);
    }

    function rule(title, text) {
      return h("div", {}, [h("h3", { text: title }), h("p", { text: text })]);
    }

    function contact({r, serving, libero, f, track}) {
      // The frame includes the service area and enough clearance for dots on
      // either sideline. Only model coordinates and role codes enter the SVG.
      const paths = track && RR.rotationsCourt?.guidePaths?.(f, {phase:1, track, serving, guides:true});
      const dots = f.players.map(p => {
        const [x, y] = p.steps[1];
        const marked = p.role === (track || "S");
        return '<g transform="translate(' + x + ' ' + y + ')">' +
          '<circle r=".64" fill="white" stroke="' + (marked ? "#913600" : "#354554") +
          '" stroke-width="' + (marked ? ".12" : ".04") + '"/>' +
          '<text text-anchor="middle" y=".15" font-size=".44" font-weight="800">' + p.label + '</text></g>';
      }).join("");
      const diagram = '<svg viewBox="-.75 -.75 10.5 12" aria-hidden="true">' +
        '<path d="M0 0V9H9V0 M0 3H9" stroke="#596774" stroke-width=".05" fill="none"/>' +
        '<path d="M0 0H9" stroke="#111923" stroke-width=".15"/>' +
        (paths ? '<g class="rt-guides" fill="none">' + paths + '</g>' : "") + dots + '</svg>';
      return h("section", {class:"rp-order"}, [
        h("h3", {}, ["R" + r, h("span", {text:serving ? t("Serving","Serviciu") : t("Receiving","Preluare")})]),
        h("div", {class:"rp-diagram", html:diagram}),
        h("p", {}, [libero ? "Libero" : t("No libero","Fără libero"),
          h("b", {text:t("S in zone ", "S în zona ") + f.setter.zone})])
      ]);
    }

    function court(rotation) {
      if (contacts) return contact(boards.find(board => board.r === rotation));
      var lineup = RR.rotations.lineup(rotation);
      var formation = RR.rotations.formation(rotation, true, libero);
      var zones = RR.rotations.zones;
      var setter = zones.find(function (zone) { return lineup[zone] === "S"; });
      var spots = zones.map(function (zone) {
        return h("div", { class: "rp-spot" }, [
          h("span", { class: lineup[zone] === "S" ? "rp-setter" : null }, [
            h("small", { text: String(zone) }),
            h("b", { text: formation.by(zone).label })
          ])
        ]);
      });
      return h("section", { class: "rp-order" }, [
        h("h3", {}, [
          "R" + rotation,
          h("span", { text: t("S in zone ", "S în zona ") + setter })
        ]),
        h("div", { class: "rp-net", text: t("Net", "Fileu") }),
        h("div", { class: "rp-court" }, spots),
        h("p", {}, [t("If we serve", "Dacă servim"), h("b", { text: formation.server })]),
        h("p", {}, [t("Next if we win on receive", "Câștigăm la preluare"), h("b", { text: formation.nextServer })])
      ]);
    }

    function row(title, count, rotations) {
      return h("section", { class: "rp-row" }, [
        h("h2", {}, [title, h("span", { text: count })]),
        h("div", { class: "rp-grid" }, rotations.map(court))
      ]);
    }

    return h("div", { id: "rr-print-area", class: contacts ? "rp rp-contacts" : "rp", lang: ro ? "ro" : "en", "data-no-i18n": true }, [
      h("header", {}, [
        h("h1", { text: t("5–1 rotations", "Rotațiile în sistemul 5–1") }),
        h("b", { text: "RallyReady" })
      ]),
      h("p", { text: contacts ? t(
        "At serve contact · Net at the top · " + (guides ? "Stop lines show who the highlighted player cannot cross." : "The bold ring marks the setter."),
        "La serviciu · Fileul sus · " + (guides ? "Liniile arată de cine nu poate trece jucătorul evidențiat." : "Cercul gros indică ridicătorul.")
      ) : t(
        "Follow the circled setter through all six rotations. The small numbers mark the court zones.",
        "Urmărește ridicătorul încercuit în toate cele șase rotații. Cifrele mici indică zonele terenului."
      ) }),
      names.length ? h("div", {class:"rp-key rp-names"}, names.map(code => role(code, players[code].short))) :
      h("div", { class: "rp-key" }, [
        role("S", t("Setter", "Ridicător")),
        role("OPP", t("Opposite", "Opus")),
        role("OH1 / OH2", t("Outside hitters", "Extreme")),
        role("MB1 / MB2", t("Middle blockers", "Centrali"))
      ]),
      row(t("Setter in the back row", "Ridicător în linia a doua"),
        t("3 front-row hitters", "3 atacanți în linia întâi"), [1, 2, 3]),
      row(t("Setter in the front row", "Ridicător în linia întâi"),
        t("2 other front-row hitters", "Alți 2 atacanți în linia întâi"), [4, 5, 6]),
      h("div", { class: "rp-rules" }, [
        rule(t("When do we rotate?", "Când rotim?"), t(
          "Rotate one spot clockwise only when we win while receiving. The player in zone 2 moves to 1 to serve. After R6, return to R1. If we win on our serve, the same player serves again.",
          "Rotim o poziție în sensul acelor de ceasornic doar când câștigăm la preluare. Jucătorul din zona 2 trece în 1 și servește. După R6 revenim la R1. Dacă punctăm pe serviciul nostru, servește același jucător."
        )),
        rule(t("Check feet at serve contact", "Verifică picioarele la serviciu"), t(
          "Both teams hold their order except the server, who serves from behind the end line. Check left to right in each row and front to back in pairs (4–5, 3–6, 2–1). Switch spots after the hit.",
          "În ambele echipe, verifică ordinea stânga–dreapta pe rânduri și față–spate pe perechi (4–5, 3–6, 2–1). Excepție face cel care servește din spatele liniei de fund. Schimbați locurile după lovitură."
        ))
      ]),
      h("footer", {}, [
        h("span", {}, [h("b", { text: "L " }), contacts ? t("Libero · Back-row replacement", "Libero · Înlocuire în linia a doua") : libero ? t(
          "Serving lineups shown. L serves for MB2 in R6 and receives for MB1 in R3.",
          "Așezări la serviciu. L servește pentru MB2 în R6 și preia pentru MB1 în R3."
        ) : t(
          "Libero can replace a middle in the back row.",
          "Libero poate înlocui un central din linia a doua."
        )]),
        h("span", { text: "USAV Indoor 2025–27 · 7.4–7.6, 12.2, 12.4, 19.3" })
      ])
    ]);
  }

  return { build: build };
})();

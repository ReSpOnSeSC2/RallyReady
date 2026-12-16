// Six rotational orders on a single sheet. The screen and sheet share the same
// zone assignments, including the selected libero serving slot.
window.RR = window.RR || {};

RR.rotationsPrint = (function () {
  "use strict";

  function build(ro, libero) {
    var h = RR.ui.h;
    function t(en, romanian) { return ro ? romanian : en; }

    function role(code, name) {
      return h("span", {}, [h("strong", { text: code }), " " + name]);
    }

    function rule(title, text) {
      return h("div", {}, [h("h3", { text: title }), h("p", { text: text })]);
    }

    function court(rotation) {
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

    return h("div", { id: "rr-print-area", class: "rp", lang: ro ? "ro" : "en", "data-no-i18n": true }, [
      h("header", {}, [
        h("h1", { text: t("5–1 rotations", "Rotațiile în sistemul 5–1") }),
        h("b", { text: "RallyReady" })
      ]),
      h("p", { text: t(
        "Follow the circled setter through all six rotations. The small numbers mark the court zones.",
        "Urmărește ridicătorul încercuit în toate cele șase rotații. Cifrele mici indică zonele terenului."
      ) }),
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
        h("span", {}, [h("b", { text: "L " }), libero ? t(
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

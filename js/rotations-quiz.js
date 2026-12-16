// One coaching decision per 5–1 rotation. The lesson and quiz share the same
// starting six. A retry keeps the correct calls and revisits only missed ones.
window.RR = window.RR || {};

RR.rotationsQuiz = (function () {
  "use strict";

  var h = RR.ui.h;
  var zones = [4, 3, 2, 5, 6, 1];

  // USAV indoor 2025–27, rules 7.4, 7.6, 12.2 and 14.6. The first option
  // defines the correct call. Shuffle the display order on each attempt.
  function situation(r, p, t) {
    switch (r) {
      case 1:
        return {
          question: t("You win a point on their serve. Who serves next?",
            "Câștigi punctul pe serviciul advers. Cine servește acum?"),
          options: [p[2], p[1], p[6]],
          why: t("Your team won the serve. Rotate one spot clockwise. " + p[2] + " moves from zone 2 to zone 1 to serve. S moves to zone 6.",
            "Ai câștigat serviciul. Echipa se rotește un loc în sensul acelor de ceasornic. " + p[2] + " trece din zona 2 în zona 1 la serviciu. S trece în zona 6.")
        };
      case 2:
        return {
          question: t(p[1] + " serves an ace. What do you tell the team?",
            p[1] + " reușește un as. Ce spui echipei?"),
          options: [
            t("Stay in R2. " + p[1] + " serves again.", "Rămânem în R2. " + p[1] + " servește din nou."),
            t("Rotate to R3. " + p[2] + " serves.", "Trecem în R3. " + p[2] + " servește."),
            t("Go back to R1. S serves.", "Revenim în R1. S servește.")
          ],
          why: t("You scored on your own serve, so the same player serves again. Rotate only when you win the serve back.",
            "Ai câștigat punctul pe propriul serviciu. Același jucător servește din nou. Echipa se rotește doar când recâștigă serviciul.")
        };
      case 3:
        return {
          question: t("At the instant they serve, which front-row player must be ahead of S?",
            "Când adversarii lovesc mingea la serviciu, cine din prima linie trebuie să fie în fața lui S?"),
          options: [p[4], p[3], p[2]],
          why: t("S is in zone 5, paired with " + p[4] + " in zone 4. Check the feet. Keep " + p[4] + " clearly closer to the net than S until the serve is hit.",
            "S este în zona 5, în pereche cu " + p[4] + " din zona 4. Verifică poziția picioarelor. Până la lovitura de serviciu, " + p[4] + " trebuie să fie mai aproape de fileu decât S.")
        };
      case 4:
        return {
          question: t("S takes the second ball. Which two teammates are front-row hitters?",
            "S ridică mingea. Ce doi coechipieri pot ataca din prima linie?"),
          options: [p[3] + " + " + p[2], p[6] + " + " + p[1], p[3] + " + " + p[5]],
          why: t("S has rotated to zone 4. That leaves " + p[3] + " in zone 3 and " + p[2] + " in zone 2 as the other two front-row players.",
            "S a ajuns în zona 4. Ceilalți doi jucători din prima linie sunt " + p[3] + " în zona 3 și " + p[2] + " în zona 2.")
        };
      case 5:
        return {
          question: t("You’re receiving. When can S and " + p[2] + " switch places in the front row?",
            "Echipa ta e la preluare. Când pot S și " + p[2] + " să schimbe locurile în prima linie?"),
          options: [
            t("Just after the server hits the ball", "Imediat după lovitura de serviciu"),
            t("At the referee’s whistle", "La fluierul arbitrului"),
            t("As the server tosses the ball", "Când adversarul aruncă mingea în aer")
          ],
          why: t("At service contact, " + p[2] + " must still be to the right of S. Once the ball is struck, S can move right to set.",
            "La lovitura de serviciu, " + p[2] + " trebuie să fie încă în dreapta lui S. Imediat după lovitură, S poate trece în dreapta pentru a ridica.")
        };
      case 6:
        return {
          question: t("S and OPP are at the net during a rally. Who can block an opponent’s spike?",
            "S și OPP sunt la fileu în timpul schimbului. Cine poate bloca atacul advers?"),
          options: [t("S only", "Doar S"), t("OPP only", "Doar OPP"), t("Both players", "Amândoi")],
          why: t("S starts in zone 2 and can block. OPP starts in zone 5 and stays a back-row player for the whole rally, even at the net.",
            "S pornește din zona 2 și poate bloca. OPP pornește din zona 5 și rămâne jucător de linia a doua pe tot parcursul schimbului, chiar și lângă fileu.")
        };
    }
  }

  function court(p, t) {
    var labels = zones.map(function (z) { return t("Zone ", "Zona ") + z + " · " + p[z]; });
    return h("div", {
      class: "rq-court", role: "img",
      "aria-label": t("Front row from left. ", "Prima linie de la stânga. ") + labels.slice(0, 3).join(", ") +
        t(". Back row from left. ", ". Linia a doua de la stânga. ") + labels.slice(3).join(", ")
    }, [
      h("span", { class: "rq-net", text: t("Net", "Fileu") }),
      zones.map(function (z) {
        return h("span", {
          class: "rq-spot",
          "data-position": p[z].replace(/\d+$/, "")
        }, [
          h("small", { text: z }), h("b", { text: p[z] })
        ]);
      })
    ]);
  }

  function mark(correct) {
    return h("span", {
      class: "rq-mark", "aria-hidden": "true",
      html: RR.ui.icon(correct ? '<path d="m5 12 4 4L19 6"/>' : '<path d="M6 6l12 12M6 18 18 6"/>')
    });
  }

  function render(host, options) {
    function t(en, ro) { return options.ro ? ro : en; }
    var root = h("div", { class: "rq", "data-no-i18n": "" });
    host.replaceChildren(root);
    var rotations = [1, 2, 3, 4, 5, 6];
    var outcomes = {};
    var round = rotations;
    var index = 0;

    function ask() {
      var r = round[index];
      var positions = RR.rotations.lineup(r);
      var item = situation(r, positions, t);
      var order = [0, 1, 2];
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
      }

      var heading = h("h3", { class: "rq-question", tabindex: "-1", text: item.question });
      var answers = order.map(function (choice, k) {
        return h("button", {
          type: "button", class: "rq-answer", onclick: function () { choose(choice); }
        }, [
          h("span", { class: "rq-letter", "aria-hidden": "true", text: "ABC"[k] }),
          h("span", { text: item.options[choice] })
        ]);
      });
      root.className = "rq";
      root.replaceChildren(
        h("div", { class: "rq-meta" }, [
          h("span", { text: t("Question ", "Întrebarea ") + (index + 1) + t(" of ", " din ") + round.length }),
          h("span", { text: t("Rotation ", "Rotația ") + r })
        ]),
        heading, court(positions, t),
        h("div", { class: "rq-answers" }, answers)
      );
      heading.focus();

      function choose(choice) {
        var correct = choice === 0;
        outcomes[r] = correct;
        answers.forEach(function (btn, k) {
          btn.disabled = true;
          var right = order[k] === 0;
          if (right || order[k] === choice) {
            btn.classList.add(right ? "is-correct" : "is-wrong");
            btn.appendChild(mark(right));
          }
        });
        var last = index === round.length - 1;
        var next = h("button", {
          type: "button", class: "rq-primary", "aria-describedby": "rq-feedback",
          text: last ? t("See results", "Vezi rezultatele") : t("Next question", "Întrebarea următoare"),
          onclick: function () { index++; if (last) results(); else ask(); }
        });
        root.append(
          h("div", { id: "rq-feedback", class: "rq-feedback " + (correct ? "is-correct" : "is-wrong") }, [
            h("strong", { text: correct ? t("Correct!", "Corect!") : t("Correct answer · ", "Răspuns corect · ") + item.options[0] }),
            h("p", { text: item.why })
          ]),
          next
        );
        next.focus();
      }
    }

    function results() {
      var missed = rotations.filter(function (r) { return !outcomes[r]; });
      var score = h("h3", {
        class: "rq-score", tabindex: "-1",
        text: (rotations.length - missed.length) + t(" of 6 correct", " din 6 corecte")
      });
      root.className = "rq rq-result";
      root.replaceChildren(score);
      if (missed.length) {
        root.appendChild(h("button", {
          type: "button", class: "rq-primary", text: t("Retry missed questions", "Reia întrebările greșite"),
          onclick: function () { round = missed; index = 0; ask(); }
        }));
      }
      root.append(
        h("p", { text: t("Choose a rotation to review on court.", "Alege rotația pe care vrei să o revezi pe teren.") }),
        h("div", { class: "rq-review" }, rotations.map(function (r) {
          return h("button", {
            type: "button", class: "rq-link " + (outcomes[r] ? "is-correct" : "is-wrong"),
            "aria-label": t("Review rotation ", "Revezi rotația ") + r +
              (outcomes[r] ? t(", correct", ", corect") : t(", missed", ", greșit")),
            onclick: function () { options.showRotation(r); }
          }, [mark(outcomes[r]), "R" + r]);
        })),
        h("button", {
          type: "button", class: "rq-again", text: t("Restart quiz", "Reia testul"),
          onclick: function () { outcomes = {}; round = rotations; index = 0; ask(); }
        })
      );
      score.focus();
    }

    ask();
  }

  return { render: render };
})();

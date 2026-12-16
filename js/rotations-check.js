// Isolate one USAV 7.4 comparison at a time. A scale drawing uses the
// contact coordinates and an explicit square stance instead of inferring
// shoe locations from perspective, player art or floating labels.
window.RR = window.RR || {};
RR.rotationsCheck = function (body, state, f, guide) {
  "use strict";
  const { t } = guide;
  const h = RR.ui.h;
  const checks = RR.rotations.alignment(f, state.serving);
  const diagram = h("div", { class:"rt-proof" });
  const caption = h("div", { class:"rt-rule", "aria-live":"polite" });
  const buttons = h("div", { class:"rt-tests", role:"group", "aria-label":t("Choose a positioning check", "Alege o verificare") });
  const next = h("button", { type:"button", class:"rt-button rt-go" });
  const choose = checks.map((c, i) => {
    const pair = c.second ? c.first.zone + "–" + c.second.zone : t("Serve", "Serv.");
    const button = h("button", { type:"button", text:pair, onclick: () => paint(i) });
    buttons.appendChild(button);
    return button;
  });
  body.append(h("p", { class:"rt-kicker", text: (state.serving ? t("Our serve", "Serviciul nostru") :
    t("Their serve", "Serviciul advers")) + t(" · At the instant of contact", " · La lovitura de serviciu") }),
    diagram, buttons, caption, next,
    h("p", { class:"rt-footnote", text:t("White marks show example feet. The last feet on the floor count. The 3 m line does not divide the two rows. USAV 7.4 and 12.4.",
      "Marcajele albe arată poziții posibile ale picioarelor. Contează ultimul contact cu solul. Linia de 3 m nu separă cele două linii de jucători. USAV 7.4 și 12.4.") }));
  function paint(i) {
    const c = checks[i];
    const {first, second, axis} = c;
    const a = first.label + " (" + first.zone + ")";
    const b = second ? second.label + " (" + second.zone + ")" : "";
    const vertical = axis === "toe" || axis === "serve";
    const rule = axis === "serve" ?
      t(a + " serves from behind the end line.", a + " servește din spatele liniei de fund.") :
      vertical ? t(a + " must be closer to the net than " + b + ".", a + " trebuie să fie mai aproape de fileu decât " + b + ".") :
      t(a + " must stay left of " + b + ".", a + " trebuie să fie la stânga lui " + b + ".");
    const detail = {
      left:t("Compare the two feet nearest the left sideline, one from each player.", "Compară picioarele cele mai apropiate de tușa stângă, câte unul de la fiecare jucător."),
      right:t("Compare the two feet nearest the right sideline, one from each player.", "Compară picioarele cele mai apropiate de tușa dreaptă, câte unul de la fiecare jucător."),
      toe:t("Compare each player’s nearest foot to the net. They can stand far apart sideways.", "Compară piciorul cel mai apropiat de fileu al fiecăruia. Distanța laterală nu contează."),
      serve:t("The server is exempt from the order checks. Stay within the width of the court and off the end line at takeoff or contact.", "Cel care servește este exceptat de la verificarea ordinii. La desprindere sau lovitură, rămâi între prelungirile tușelor și nu călca linia de fund.")
    };
    choose.forEach((button, j) => button.setAttribute("aria-pressed", String(i === j)));
    caption.replaceChildren(
      h("b", {text:(c.ok ? t("In order", "Corect") : t("Check failed", "Poziție greșită")) + " · " + (i+1) + "/" + checks.length}),
      h("strong", {text:rule}), h("p", {text:detail[axis]})
    );
    next.textContent = i === checks.length - 1 ? t("Back to court", "Înapoi la teren") : t("Next check →", "Următoarea verificare →");
    next.onclick = () => {
      if (i === checks.length - 1) { body.closest("dialog").close(); return; }
      paint(i+1);
      if (diagram.getBoundingClientRect().top < 70) diagram.scrollIntoView({block:"start"});
    };

    // 40 drawing units per metre. Marks are 26 cm long, with the two
    // outside boot edges 80 cm apart. Dashed lines project the foot edges
    // onto a common axis so the comparisons also work for stacked players.
    const edge = p => 40 * RR.rotations.footprints(p)[axis === "serve" ? "toe" : axis];
    const [x1, x2] = second ? [edge(first),edge(second)] : [360,edge(first)];
    const band = vertical ? 'x="0" width="360" y="' + x1 + '" height="' + (x2-x1) + '"' :
      'y="0" height="360" x="' + x1 + '" width="' + (x2-x1) + '"';
    const guides = [x1,x2].map(v => '<path d="M' + (vertical ? '0 ' + v + 'h360' : v + ' 0v360') +
      '" stroke="#087369" stroke-width="2.3" stroke-dasharray="5 3"/>').join("");
    const spots = f.players.map(p => {
      const focus = p === first || p === second;
      const [x, y] = p.steps[1].map(v => v * 40);
      const color = focus ? "#102943" : "#617180";
      const position = p.label.replace(/\d+$/, "");
      return '<g data-position="' + position + '" transform="translate(' + x + ' ' + y + ')">' +
        (focus ? '<rect x="-29" y="-38" width="58" height="29" rx="14.5" fill="#102943"/>' : "") +
        '<rect x="-26" y="-35" width="52" height="23" rx="11.5" fill="var(--rt-role, #102943)"' +
          (focus ? ' stroke="white" stroke-width="1.5"' : "") + '/>' +
        '<text y="-19" font-size="14" font-weight="800" fill="var(--rt-role-ink, white)">' + p.label + ' · ' + p.zone + '</text>' +
        [-16,10].map(left => '<rect x="' + left + '" y="-5.2" width="6" height="10.4" rx="2.8" fill="white" stroke="' + color + '" stroke-width="1.6"/>').join("") +
        (focus ? '<circle r="3.6" fill="#e54d10" cy="' + (vertical ? -5.2 : 0) + '" cx="' +
          (vertical ? -13 : axis === "left" ? -16 : 16) + '"/>' : "") + '</g>';
    }).join("");
    const view = state.serving ? "-9 -26 378 449" : "-9 -26 378 395";
    diagram.innerHTML = '<svg aria-hidden="true" viewBox="' + view + '" text-anchor="middle">' +
      '<rect width="360" height="360" fill="#fae2c5" stroke="white" stroke-width="3"/>' +
      '<path d="M0 119h360" stroke="white" stroke-width="2"/>' +
      '<text x="180" y="-8" font-size="14" font-weight="800" fill="white">' + t("NET","FILEU") + '</text>' +
      '<rect ' + band + ' fill="#00a38c" opacity=".14"/>' + guides + spots + '</svg>';
  }
  paint(0);
};

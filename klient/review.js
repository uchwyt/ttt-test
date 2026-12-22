"use strict";
const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const work = {
  stala: "Stałe godziny",
  dwie_zmiany: "Praca dwuzmianowa",
  trzy_zmiany: "Praca trzyzmianowa",
  elastyczna: "Elastyczne lub nieregularne godziny",
  bez_pracy: "Bez pracy",
};
const homes = { wies: "Wieś", miasto: "Miasto", przedmiescia: "Przedmieścia" };
const contexts = {
  rodzina: "Rodzina",
  sport: "Sport",
  sluzba: "Służba",
  mysliwy: "Łowiectwo",
  wies: "Wieś",
};
const kids = {
  niemowle: "Niemowlę",
  przedszkolak: "Przedszkolak",
  uczen: "Dziecko w wieku szkolnym",
  nastolatek: "Nastolatek",
};
const groups = [
  "Mieszane",
  "Owczarki i psy pasterskie",
  "Pinczery, sznaucery, molosy i szwajcarskie psy pasterskie",
  "Teriery",
  "Jamniki",
  "Szpice i psy w typie pierwotnym",
  "Psy gończe i posokowce",
  "Wyżły",
  "Aportery, płochacze i psy dowodne",
  "Psy ozdobne i do towarzystwa",
  "Charty",
];
const traitNames = Object.fromEntries(
  people.cechy.cechy.map((c) => [c.id, c.nazwa]),
);
traitNames.timing = "Wyczucie chwili";
const origin = {
  hodowla: "Hodowla",
  schronisko: "Schronisko",
  prywatne: "Od osoby prywatnej",
};
const age = (n) =>
  new Intl.NumberFormat("pl-PL", {
    style: "unit",
    unit: "year",
    unitDisplay: "long",
  }).format(n);
const signed = (x) => (x > 0 ? "+" + x : String(x));
const often = (v) =>
  v > 70
    ? "Bardzo często"
    : v > 45
      ? "Regularnie"
      : v > 20
        ? "Czasami"
        : "Sporadycznie";
const sizeLabel = (k) => {
  const [lo, hi] = rules.preferencje_ras.wielkosci[k],
    name = { male: "Małe", srednie: "Średnie", duze: "Duże" }[k] || k;
  return name + " psy (" + (lo ? (hi < 200 ? lo + "–" + hi : "od " + lo) : "do " + hi) + " kg)";
};
const strength = (v) =>
  (Math.abs(v) > rules.preferencje_ras.limit
    ? "silnie"
    : Math.abs(v) > 10
      ? "wyraźnie"
      : "lekko") +
  (v > 0 ? " lubi" : " nie lubi");
const cash = (x) => x.toLocaleString("pl-PL") + " zł";
const hh = (m) =>
  String(Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
const title = (t, body) => "<article><h2>" + esc(t) + "</h2>" + body + "</article>";
const row = (a, b) =>
  '<div class="row"><span>' + esc(a) + "</span><strong>" + esc(b) + "</strong></div>";
const pill = (t, on = false) =>
  '<span class="pill ' + (on ? "on" : "") + '">' + esc(t) + "</span>";
const pills = (xs) => '<div class="pills">' + xs.join("") + "</div>";
const metric = (k, v, sub) =>
  '<div class="metric"><span class="eyebrow">' +
  esc(k) +
  "</span><b>" +
  esc(v) +
  "</b><small>" +
  esc(sub) +
  "</small></div>";
const metrics = (xs) => '<div class="metrics">' + xs.join("") + "</div>";
const scale = (k, v, accent = false, display = v) =>
  '<div class="scale ' +
  (accent ? "accent" : "") +
  '"><span>' +
  esc(k) +
  '</span><div class="track"><i style="width:' +
  esc(v) +
  '%"></i></div><strong>' +
  esc(display) +
  "</strong></div>";
const stack = (...xs) => '<div class="stack">' + xs.join("") + "</div>";
const grid = (...xs) => '<div class="grid">' + xs.join("") + "</div>";
const slider = (k, id, v, min = 0, max = 100, step = 1) =>
  "<label>" +
  esc(k) +
  '<input id="' +
  id +
  '" type="range" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  esc(v) +
  '"></label>';
const option = (k, v) => '<option value="' + esc(k) + '">' + esc(v) + "</option>";
const historyList = [];
let sample,
  calendar,
  tab = "profile";
function identity() {
  const { klient: c, pies: p } = sample;
  $("identity").innerHTML =
    '<div class="person"><div class="avatar">' +
    esc(c.imie[0] + c.nazwisko[0]) +
    '</div><div><div class="eyebrow">Klient · #' +
    esc(c.ziarno) +
    "</div><h1>" +
    esc(c.imie + " " + c.nazwisko) +
    "</h1><p>" +
    age(c.wiek) +
    " · " +
    homes[c.miejsce] +
    " · " +
    work[c.praca] +
    "</p>" +
    pills(c.konteksty.map((k) => pill(contexts[k]))) +
    '</div></div><div class="dog"><div><div class="eyebrow">Pies klienta</div><h1>' +
    esc(p.imie) +
    "</h1><p>" +
    esc(p.rasa) +
    " · " +
    (p.plec === "pies" ? "Pies" : "Suka") +
    " · " +
    age(p.wiek) +
    " · " +
    esc(p.waga.toLocaleString("pl-PL")) +
    " kg</p>" +
    pills([pill(rules.trudnosci[sample.para.zgloszenie], true)]) +
    "</div>" +
    dogs.svg(p) +
    "</div>";
}
function overview() {
  const { klient: c, para: b, sprzet: g } = sample,
    h = c.cechy;
  const traits = (keys) =>
    keys
      .split(" ")
      .map((k) => scale(traitNames[k], h[k]))
      .join("");
  const style = people.style.find((x) => x.id === c.styl);
  const equipment = (items) =>
    items.length
      ? pills(items.map((k) => pill(people.sprzet[k])))
      : "<p>Brak</p>";
  const activities = Object.entries(c.aktywnosci)
    .sort((a, b) => b[1].teraz - a[1].teraz)
    .map(([k, a]) => {
      const name = rules.aktywnosci[k][0];
      if (!a.teraz)
        return (
          '<div class="activity"><div class="row"><span>' +
          esc(name) +
          '</span><strong class="green">Nowa</strong></div><p class="plan">Chce zacząć · ' +
          often(a.plan).toLowerCase() +
          "</p></div>"
        );
      const change =
        a.plan === a.teraz
          ? ""
          : '<p class="plan">' +
            (a.plan === 0
              ? "Chce zrezygnować"
              : (a.plan > a.teraz ? "↑ Chce częściej" : "↓ Chce rzadziej") +
                " · " +
                often(a.plan).toLowerCase() +
                " (" +
                esc(signed(a.plan - a.teraz)) +
                ")") +
            "</p>";
      return (
        '<div class="activity">' +
        row(name, often(a.teraz)) +
        '<div class="track"><i style="width:' +
        esc(a.teraz) +
        '%"></i></div>' +
        change +
        "</div>"
      );
    })
    .join("");
  const changes = Object.values(c.aktywnosci).some((a) => a.plan !== a.teraz);
  return (
    metrics([
      metric("Codzienne ćwiczenia", c.minuty + " min", "Łącznie z zajęciami"),
      metric(
        "Budżet miesięczny",
        cash(calendar.budzet),
        "Limit w pilnej sytuacji · " + cash(calendar.pilny),
      ),
      metric(
        "Pewność prowadzenia",
        b.oceny.pewnosc_prowadzenia + " / 100",
        "Pies · " + sample.pies.imie,
      ),
      metric("Motywacja", b.oceny.motywacja + " / 100", "Do pracy z tym psem"),
    ]) +
    grid(
      stack(
        title(
          "Umiejętności opiekuna",
          traits(
            "doswiadczenie_w_opiece doswiadczenie_w_szkoleniu timing percepcja wytrzymalosc_marszowa kontrola_fizyczna_na_smyczy",
          ),
        ),
        title(
          "Podejście do szkolenia",
          scale(
            "Preferowane metody",
            b.oceny.metody,
            true,
            signed(b.oceny.metody - 50),
          ) +
            "<p>−50 awersja · 0 neutralnie · +50 nagrody</p>" +
            traits(
              "otwartosc_na_zmiane_metod zaangazowanie realizm elastycznosc_wydatkow",
            ),
        ),
      ),
      stack(
        title(
          "Temperament",
          traits("spokoj cierpliwosc empatia konsekwencja") +
            "<h3>Styl rozmowy · " +
            esc(style.nazwa) +
            "</h3><p>" +
            esc(style.opis) +
            "</p>",
        ),
        title(
          "Dom i tryb życia",
          row("Dzieci", c.dzieci.map((k) => kids[k]).join(", ") || "Brak") +
            row("Psy w domu", c.psy) +
            row("Dostęp do ogrodu", c.ogrod ? "Tak" : "Nie") +
            row("Transport", c.auto ? "Dostęp do samochodu" : "Bez samochodu") +
            traits("aktywnosc_fizyczna zajetosc wspolna_aktywnosc"),
        ),
      ),
      stack(
        title(
          "Aktywności",
          "<p>Jak często robi to z psem teraz." +
            (changes ? " Zmiana w planach poniżej." : " Bez zmian w planach.") +
            "</p>" +
            (activities || "<p>Brak aktywności poza codziennymi potrzebami psa.</p>"),
        ),
        title(
          "Sprzęt",
          "<h3>Na zajęciach</h3>" +
            equipment(g.zabrane) +
            "<h3>W domu</h3>" +
            equipment(g.posiadane.filter((k) => !g.zabrane.includes(k))),
        ),
      ),
    )
  );
}
function pairReview() {
  const { klient: c, para: b, pies: p, preferencje: f } = sample,
    t = b.oceny;
  const breedName = (k) => dogs.breeds.find((x) => x.id === k).nazwa;
  const reasonOf = (cel, k) =>
    f.powody.find((x) => x.cel === cel && String(x.wartosc) === String(k));
  const prefRow = (name, v, note) =>
    '<div class="row"><span>' +
    esc(name) +
    (note ? "<small>" + esc(note) + "</small>" : "") +
    '</span><strong class="' +
    (v > 0 ? "green" : "red") + " nowrap" +
    '">' +
    esc(signed(v)) +
    " · " +
    strength(v) +
    "</strong></div>";
  const prefs = [
    ...Object.entries(f.wielkosci).map(([k, v]) => [sizeLabel(k), v, "wielkosc", k]),
    ...Object.entries(f.wyglad).map(([k, v]) => [
      rules.preferencje_ras.wyglady[k],
      v,
      "wyglad",
      k,
    ]),
    ...Object.entries(f.grupy).map(([k, v]) => [groups[k], v, "grupa", k]),
    ...Object.entries(f.rasy).map(([k, v]) => [breedName(k), v, "rasa", k]),
  ]
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .map(([name, v, cel, k]) => {
      const why = reasonOf(cel, k),
        g = cel === "rasa" && dogs.breeds.find((x) => x.id === k).fci[0];
      const note = why
        ? rules.zdarzenia_osobiste[why.id].nazwa
        : g && g in f.grupy
          ? "Grupa " + groups[g].split(",")[0].toLowerCase() + " · " + signed(f.grupy[g])
          : "";
      return prefRow(name, v, note);
    })
    .join("");
  const history =
    b.zdarzenia
      .map((k) => {
        const [name, type] = rules.zdarzenia[k];
        return row(
          name,
          { dodatnie: "Pozytywne", ujemne: "Negatywne", mieszane: "Mieszane" }[
            type
          ],
        );
      })
      .join("") || "<p>Brak istotnych wydarzeń.</p>";
  return (
    metrics([
      metric(
        "Czas razem",
        b.miesiace + " mies.",
        t.czas_razem + "% czasu od ukończenia przez psa 2 miesięcy",
      ),
      metric(
        "Ostatnie postępy",
        b.miesiace < 2 ? "Za wcześnie na ocenę" : signed(b.postep),
        rules.trudnosci[b.zgloszenie],
      ),
      metric(
        "Pierwsze wrażenie",
        p.atrakcja + " / 100",
        "Na podstawie rasy, grupy i wielkości",
      ),
      metric(
        "Dopasowanie",
        t.dopasowanie + " / 100",
        "Na podstawie cech tego psa",
      ),
    ]) +
    grid(
      stack(
        title(
          "Preferencje klienta",
          (prefs
            ? "<p>Od −100 (nie lubi) do +100 (lubi). Silne preferencje mają powód: przeszłość klienta albo zauroczenie.</p>" +
              prefs +
              "<p>Ten pies: " +
              esc(
                [sizeLabel(p.wielkosc)]
                  .concat(p.wyglad.map((k) => rules.preferencje_ras.wyglady[k]))
                  .join(" · "),
              ) +
              "</p>"
            : "<p>Brak wyraźnych preferencji co do rasy, grupy, wielkości czy wyglądu psa. Tak jest u większości klientów.</p>"),
        ),
        title(
          "Imię psa",
          row(
            "Co wpłynęło na wybór imienia",
            c.konteksty.map((k) => contexts[k]).join(" · "),
          ) +
            row("Pochodzenie", origin[p.pochodzenie]) +
            "<p>Kod psa · " +
            esc(p.kod) +
            "</p>",
        ),
      ),
      stack(
        title(
          "Oczekiwania a cechy psa",
          "<p>Niebieski pasek pokazuje oczekiwania klienta, a zielony cechy psa.</p>" +
            Object.entries(f.cechy)
              .map(
                ([k, v]) =>
                  "<h3>" +
                  esc(rules.preferencje[k]) +
                  "</h3>" +
                  scale("Oczekiwania", v) +
                  scale("Pies", p.cechy[k], true),
              )
              .join(""),
        ),
      ),
      stack(
        title(
          "Wspólna historia",
          history +
            row("Pewność prowadzenia", t.pewnosc_prowadzenia) +
            slider("Ostatnie postępy", "progress", b.postep, -100, 100) +
            '<div id="motivation"></div><p>Zmień postępy, by zobaczyć, jak cierpliwość wpływa na motywację. Symulacja nie zmienia danych pary.</p>',
        ),
        title(
          "Zmiana metody",
          "<p>Sprawdź, czy opiekun spróbuje nowej metody poza zajęciami. Symulacja nie zmienia profilu.</p>" +
            slider("Zaufanie do trenera", "trust", 55) +
            slider("Poczucie bezpieczeństwa", "safety", 60) +
            '<div id="ready"></div>' +
            row("Początkowe preferencje", signed(c.cechy.metody - 50)) +
            row("Przy tym psie", signed(t.metody - 50)),
        ),
      ),
    )
  );
}
function schedule() {
  const c = sample.klient;
  const base = c.miejsce === "wies" ? 45 : c.miejsce === "miasto" ? 10 : 22;
  return (
    '<div class="dual schedule">' +
    stack(
      title(
        "Dostępne terminy",
        '<p>Pod datą widać godziny dostępności wraz z dojazdem. Na zielono zaznaczono możliwy początek zajęć najbliższy preferowanej godzinie.</p><div id="days" class="calendar"></div><p>* Zmiana w stałym grafiku · Czas lokalny · Dojazd w obie strony</p>',
      ),
      title(
        "Grafik pracy",
        "<p>" +
          work[c.praca] +
          ' · Uwzględnia nadgodziny i pracę w weekendy</p><div id="shifts" class="pills"></div>',
      ),
    ) +
    stack(
      title(
        "Symulacja zajęć",
        '<p>Zmień przykładowy czas dojazdu i koszty, aby porównać różne miejsca zajęć.</p><label>Miejsce zajęć<select id="venue">' +
          option(5, "Pobliski park · pieszo") +
          option(
            base + (c.auto ? 0 : 25),
            "Rynek · " + (c.auto ? "samochodem" : "komunikacją miejską"),
          ) +
          option(
            (c.miejsce === "wies" ? 12 : 35) + (c.auto ? 0 : 25),
            "Las · " + (c.auto ? "samochodem" : "komunikacją miejską"),
          ) +
          "</select></label>" +
          slider("Dojazd w jedną stronę (min)", "travel", 5, 0, 120, 5) +
          slider("Czas zajęć (min)", "duration", 60, 15, 120, 15) +
          slider("Cena zajęć (zł)", "fee", 150, 0, 400, 10) +
          slider("Koszt dojazdu w obie strony (zł)", "cost", 0, 0, 200, 5) +
          '<div id="visit"></div>',
      ),
      title(
        "Budżet miesięczny",
        row("Stały przedział", c.budzet.join(" – ") + " zł") +
          row("Do dyspozycji", cash(calendar.budzet)) +
          row("Limit w pilnej sytuacji", cash(calendar.pilny)) +
          scale("Elastyczność wydatków", c.cechy.elastycznosc_wydatkow) +
          "<p>Budżet określa, na ile zajęć stać klienta. O wydatkach decyduje on przy każdym spotkaniu.</p>",
      ),
    ) +
    "</div>"
  );
}
function updateSliders(ids) {
  for (const id of ids) {
    const input = $(id);
    input.parentElement.firstChild.textContent =
      input.parentElement.firstChild.textContent.split(" · ")[0] +
      " · " +
      input.value;
  }
}
function visit() {
  updateSliders(["travel", "duration", "fee", "cost"]);
  const r = +$("travel").value,
    len = +$("duration").value,
    price = +$("fee").value + +$("cost").value;
  const offset =
    (new Date(Date.UTC(calendar.rok, calendar.miesiac - 1, 1)).getUTCDay() +
      6) %
    7;
  let count = 0;
  $("days").innerHTML =
    ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Niedz"]
      .map((x) => "<small>" + x + "</small>")
      .join("") +
    "<div></div>".repeat(offset) +
    calendar.dni
      .map((d) => {
        const choices = d.okno ? slots(d, r, len) : [];
        const nearest = choices.sort(
          (a, b) =>
            Math.abs(a - d.preferowana * 60) - Math.abs(b - d.preferowana * 60),
        )[0];
        if (choices.length) count++;
        return (
          '<div class="day ' +
          (d.okno ? "open " : "") +
          (choices.length ? "fit" : "") +
          '" title="' +
          (d.okno
            ? "Preferowana godzina rozpoczęcia " + hh(d.preferowana * 60)
            : "Brak dostępności") +
          '">' +
          esc(d.dzien) +
          (d.wyjatek ? "*" : "") +
          (d.okno
            ? "<small>" +
              esc(d.od) +
              "–" +
              esc(d.do) +
              "</small><small>" +
              (choices.length ? hh(nearest) : "Za mało czasu") +
              "</small>"
            : "") +
          "</div>"
        );
      })
      .join("");
  const first = calendar.dni[0].start;
  $("shifts").innerHTML =
    calendar.praca
      .filter(([a]) => a >= first && a < first + calendar.dni.length * 24)
      .map(([a, b]) =>
        pill(
          1 +
            Math.floor((a - first) / 24) +
            " · " +
            hh((a % 24) * 60) +
            "–" +
            hh((b % 24) * 60) +
            (b % 24 <= a % 24 ? " +1" : ""),
        ),
      )
      .join("") || "Brak zmian w tym miesiącu";
  $("visit").innerHTML =
    row("Liczba dostępnych dni", count) +
    row("Łączny czas z dojazdem", 2 * r + len + " min") +
    row("Koszt jednego spotkania", cash(price)) +
    row(
      "Liczba zajęć w budżecie",
      price ? Math.floor(calendar.budzet / price) : "Bezpłatnie",
    ) +
    row(
      "Pozostało do celu dziennego",
      practice(sample.klient.minuty, len) + " min",
    );
}
function output() {
  return { ...sample, kalendarz: calendar, wybor_rasy: +$("breed").value };
}
function render() {
  for (const button of $("tabs").children)
    button.setAttribute("aria-pressed", String(button.dataset.tab === tab));
  $("content").innerHTML =
    tab === "profile"
      ? overview()
      : tab === "pair"
        ? pairReview()
        : tab === "schedule"
          ? schedule()
          : title(
              "Wygenerowane dane",
              "<pre>" + esc(JSON.stringify(output(), null, 2)) + "</pre>",
            );
  if (tab === "pair") {
    const refresh = () => {
      updateSliders(["trust", "safety", "progress"]);
      const h = sample.klient.cechy,
        b = sample.para,
        progress = +$("progress").value;
      $("motivation").innerHTML =
        scale(
          "Motywacja",
          motivation(
            h.zaangazowanie,
            b.zgodnosc,
            h.cierpliwosc,
            b.wplyw_zdarzen,
            progress,
          ),
          true,
        ) + row("Cierpliwość", h.cierpliwosc);
      $("ready").innerHTML = scale(
        "Gotowość do zmiany",
        readiness(
          sample.klient,
          { ...b, postep: progress },
          +$("trust").value,
          +$("safety").value,
        ),
        true,
      );
    };
    $("progress").oninput = $("trust").oninput = $("safety").oninput = refresh;
    refresh();
  }
  if (tab === "schedule") {
    $("venue").onchange = () => {
      $("travel").value = $("venue").value;
      $("cost").value =
        $("venue").selectedIndex === 0 ? 0 : sample.klient.auto ? 30 : 10;
      visit();
    };
    for (const id of ["travel", "duration", "fee", "cost"])
      $(id).oninput = visit;
    visit();
  }
}
function load(seed) {
  const breed = +$("breed").value,
    date = $("year").value + "-" + $("month").value;
  if (!$("month").reportValidity()) return;
  sample = generate(seed, breed);
  calendar = month(sample.klient, ...date.split("-").map(Number));
  $("seed").value = seed;
  const key = [seed, breed, date].join("/");
  const idx = historyList.findIndex((h) => h.key === key);
  if (idx >= 0) historyList.splice(idx, 1);
  historyList.unshift({
    seed,
    breed,
    date,
    key,
    label:
      sample.klient.imie +
      " " +
      sample.klient.nazwisko +
      " · " +
      sample.pies.imie +
      " · " +
      date +
      " · #" +
      seed,
  });
  historyList.length = Math.min(20, historyList.length);
  $("notice").textContent = "";
  identity();
  render();
}
$("month").innerHTML = Array.from({ length: 12 }, (_, i) =>
  option(
    String(i + 1).padStart(2, "0"),
    new Date(2026, i, 1).toLocaleString("pl-PL", { month: "long" }),
  ),
).join("");
$("year").innerHTML = Array.from({ length: 80 }, (_, i) =>
  option(2020 + i, 2020 + i),
).join("");
$("month").value = "12";
$("year").value = "2026";
$("work").innerHTML =
  option("", "Dowolny tryb") +
  Object.entries(work)
    .map(([k, v]) => option(k, v))
    .join("");
$("breed").innerHTML =
  option(-3, "Dobierz według preferencji") +
  option(-2, "Mieszaniec") +
  dogs.breeds
    .map((x, i) => [i, x])
    .filter(([, x]) => x.grywalna !== false)
    .sort((a, b) => a[1].nazwa.localeCompare(b[1].nazwa, "pl"))
    .map(([i, x]) => option(i, x.nazwa))
    .join("");
$("roll").onclick = () => {
  if (!$("month").reportValidity()) return;
  for (let i = 0; i < 500; i++) {
    const seed = Math.floor(Math.random() * 4294967296);
    if (!$("work").value || client(seed).praca === $("work").value) {
      load(seed);
      return;
    }
  }
  $("notice").textContent =
    "Po 500 próbach nie udało się wylosować tego trybu pracy. Sprawdź wagi.";
};
$("controls").onsubmit = (e) => {
  e.preventDefault();
  load(+$("seed").value);
};
$("year").onchange =
  $("breed").onchange =
  $("month").onchange =
    () => load(sample.klient.ziarno);
$("tabs").onclick = (e) => {
  if (e.target.dataset.tab) {
    tab = e.target.dataset.tab;
    render();
  }
};
$("recent").onclick = () => {
  $("list").replaceChildren(
    ...historyList.map((h) => {
      const b = document.createElement("button");
      b.textContent = h.label;
      b.onclick = () => {
        $("breed").value = h.breed;
        [$("year").value, $("month").value] = h.date.split("-");
        load(h.seed);
        $("history").close();
      };
      return b;
    }),
  );
  $("history").showModal();
};
$("close").onclick = () => $("history").close();
$("export").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(output(), null, 2)], { type: "application/json" }),
  );
  link.download = "klient-" + sample.klient.ziarno + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
document.addEventListener("keydown", (e) => {
  if (
    e.key.toLowerCase() === "n" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !$("history").open &&
    !e.target.matches("input,select,textarea")
  )
    $("roll").click();
});
load(17);

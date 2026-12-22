const rules = people.reguly;
const clamp = (x, lo = 0, hi = 100) =>
  Math.min(hi, Math.max(lo, Math.round(x)));
class Draw {
  constructor(seed, stream) {
    let x = seed ^ Math.imul(stream, 2654435761);
    x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
    x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
    this.x = x ^ (x >>> 16);
  }
  next() {
    this.x = (Math.imul(1664525, this.x) + 1013904223) >>> 0;
    return this.x / 4294967296;
  }
  int(a, b) {
    return a + Math.floor(this.next() * (b - a + 1));
  }
  one(list) {
    return list[this.int(0, list.length - 1)];
  }
  weighted(pairs) {
    let n = this.next() * pairs.reduce((s, [, w]) => s + w, 0);
    for (const [k, w] of pairs) {
      n -= w;
      if (n < 0) return k;
    }
    throw Error("Empty distribution");
  }
  pick(map) {
    return this.weighted(Object.entries(map));
  }
  band(list) {
    return this.weighted(list.map(([a, b, w]) => [[a, b], w]));
  }
}
function client(ziarno) {
  if (!Number.isInteger(ziarno) || ziarno < 0 || ziarno > 4294967295)
    throw RangeError("Invalid seed");
  let l = new Draw(ziarno, 1);
  const plec = l.pick(rules.plec),
    wiek = l.int(...l.band(rules.wiek)),
    imie = l.weighted(people.imiona[plec]),
    nazwisko = l.one(people.nazwiska)[plec],
    styl = l.weighted(people.style.map((s) => [s.id, s.waga]));
  l = new Draw(ziarno, 2);
  const cechy = {};
  for (const [k, v] of Object.entries(people.profil)) {
    let z = 0;
    for (let i = 0; i < 12; i++) z += l.next();
    cechy[k] = clamp(
      v + (z - 6) * (rules.odchylenia[k] ?? people.cechy.rozrzut),
    );
  }
  const t = cechy.doswiadczenie_w_szkoleniu,
    o = cechy.doswiadczenie_w_opiece;
  for (const [k, x] of [
    ["timing", t],
    ["percepcja", (t + o) / 2],
  ])
    cechy[k] = clamp(cechy[k] + ((x - 50) * rules.wplyw_doswiadczenia) / 50);
  l = new Draw(ziarno, 3);
  const miejsce = l.pick(rules.miejsce),
    auto = l.next() < rules.szanse.auto,
    ogrod = l.next() < rules.szanse.ogrod,
    psy = +l.pick(rules.psy),
    mozliweDzieci = Object.entries(rules.wiek_dziecka).filter(
      ([k]) => rules.wiek_rodzica[k][0] <= wiek && wiek <= rules.wiek_rodzica[k][1],
    ),
    dzieci = Array.from({ length: +l.pick(rules.dzieci) }, () => {
      if (mozliweDzieci.some(([, w]) => w)) return l.weighted(mozliweDzieci);
      l.next();
    }).filter(Boolean),
    zawod = l.pick(rules.praca),
    praca =
      new Draw(ziarno, 10).next() <
      (rules.emerytura.find(([a, b]) => a <= wiek && wiek <= b)?.[2] ?? 0)
        ? "bez_pracy"
        : zawod,
    minuty = l.int(...l.band(rules.czas)),
    budzet = l.band(rules.budzet);
  l = new Draw(ziarno, 4);
  const aktywnosci = {};
  const mozliwe = Object.keys(rules.aktywnosci).filter(
    (k) => rules.aktywnosci[k][1] && (k !== "ogrod" || ogrod),
  );
  for (const k of mozliwe) {
    const p = rules.aktywnosci[k][1];
    if (l.next() < Math.min(1, p * (0.5 + cechy.aktywnosc_fizyczna / 100))) {
      const teraz = l.int(1, 100);
      aktywnosci[k] = { teraz, plan: teraz };
    }
  }
  const pl = rules.plany;
  if (l.next() < pl.szansa * (0.5 + cechy.wspolna_aktywnosc / 100)) {
    const zmiana = l.int(...l.band(pl.wielkosc)),
      nowe = mozliwe.filter((k) => !(k in aktywnosci)),
      obecne = Object.keys(aktywnosci);
    if (nowe.length && (!obecne.length || l.next() < pl.nowa)) {
      const k = l.weighted(nowe.map((k) => [k, rules.aktywnosci[k][1]]));
      aktywnosci[k] = { teraz: 0, plan: zmiana };
    } else if (obecne.length) {
      const a = aktywnosci[l.weighted(obecne.map((k) => [k, 1]))];
      const znak = l.next() < pl.spadek ? -1 : 1;
      a.plan = clamp(a.teraz + znak * zmiana);
    }
  }
  const konteksty = Object.keys(people.konteksty).filter((k) =>
    people.konteksty[k].aktywnosci.some((a) => aktywnosci[a]),
  );
  if (miejsce === "wies") konteksty.push("wies");
  if (l.next() < rules.szanse.rodzina || !konteksty.length)
    konteksty.push("rodzina");
  return {
    ziarno,
    plec,
    wiek,
    imie,
    nazwisko,
    styl,
    cechy,
    miejsce,
    auto,
    ogrod,
    psy,
    dzieci,
    praca,
    minuty,
    budzet,
    aktywnosci,
    konteksty,
  };
}
const limit = (cash, max, flex) =>
  Math.min(max, Math.floor((cash * (50 + flex)) / 50));
const practice = (daily, lesson) => Math.max(0, daily - lesson);

function month(c, year, number) {
  const id = year * 12 + number,
    l = new Draw(c.ziarno, 5),
    cash = new Draw(c.ziarno, id + 100);
  const budzet = cash.int(...c.budzet),
    pilny = limit(budzet, c.budzet[1], c.cechy.elastycznosc_wydatkow);
  const first = Date.UTC(year, number - 1, 1) / 86400000,
    count = new Date(Date.UTC(year, number, 0)).getUTCDate();
  const shift = +l.pick(rules.start),
    hours = +l.pick(rules.godziny),
    weekend = l.next() < rules.szanse.weekend;
  const restDay = l.int(0, 4),
    extraDay = l.int(5, 6),
    phase = l.int(0, 5);
  const days = Array.from({ length: 7 }, (_, i) => ({
    i,
    rank: l.next(),
    fav: l.one(i >= 5 ? [9, 10, 11, 15] : [10, 17, 18, 19]),
  })).sort((a, b) => a.rank - b.rank);
  const n = clamp(
    7 -
      c.cechy.zajetosc * 0.06 -
      Math.min(
        2,
        c.dzieci.length * 0.45 + (c.dzieci.includes("niemowle") ? 0.8 : 0),
      ),
    1,
    7,
  );
  const praca = [],
    dni = [];
  for (let day = first - 2; day < first + count + 1; day++) {
    const r = new Draw(c.ziarno, day + 100000),
      weekday = (day + 3) % 7,
      week = Math.floor((day + 3) / 7);
    const work = weekend
      ? weekday === extraDay || (weekday < 5 && weekday !== restDay)
      : weekday < 5;
    let schedule;
    switch (c.praca) {
      case "stala":
        if (hours === 24 ? (day + phase) % 3 === 0 : work)
          schedule = [shift, hours];
        break;
      case "dwie_zmiany":
      case "trzy_zmiany":
        if (work)
          schedule =
            rules.zmiany[(week + phase) % (c.praca === "dwie_zmiany" ? 2 : 3)];
        break;
      case "elastyczna":
        if (r.next() < 0.65) schedule = [r.int(7, 13), r.int(4, 8)];
        break;
    }
    if (schedule) {
      const [a, h] = schedule,
        start = day * 24 + a;
      praca.push([
        start,
        start + h + (h <= 10 && r.next() < rules.szanse.nadgodziny ? 1 : 0),
      ]);
    }
  }
  for (let i = 0; i < count; i++) {
    const day = first + i,
      start = day * 24,
      r = new Draw(c.ziarno, day + 200000),
      rank = days.findIndex((d) => d.i === (day + 3) % 7);
    const change = r.next() < rules.szanse.wyjatek;
    const d = { dzien: i + 1, start, okno: false, wyjatek: change };
    dni.push(d);
    const usualDay = rank < n;
    if (usualDay === change) continue;
    let gaps = [[7, 22]];
    for (const [a, b] of praca) {
      const lo = a - start - 1,
        hi = b - start + (b - a >= 20 || b % 24 < 8 ? 8 : 1);
      if (hi <= 7 || lo >= 22) continue;
      gaps = gaps
        .flatMap(([u, v]) => [
          [u, Math.min(v, lo)],
          [Math.max(u, hi), v],
        ])
        .filter(([u, v]) => v - u >= 2);
    }
    if (!gaps.length) continue;
    const preferred = days[rank].fav;
    const cost = ([a, b]) => Math.abs(preferred - clamp(preferred, a, b - 1));
    const [a, b] = gaps.sort((x, y) => cost(x) - cost(y))[0];
    const preferowana = clamp(preferred, a, b - 1),
      len = Math.min(b - a, r.int(2, 6)),
      od = clamp(preferowana - 1, a, b - len);
    Object.assign(d, { okno: true, od, do: od + len, preferowana });
  }
  return { rok: year, miesiac: number, budzet, pilny, dni, praca };
}
function slots(d, travel, duration, trainerFrom = 0, trainerUntil = 1440) {
  if (d.okno === false) return [];
  const out = [];
  const first = Math.max(d.od * 60 + travel, trainerFrom),
    last = Math.min(d.do * 60 - travel, trainerUntil) - duration;
  for (let m = Math.ceil(first / 15) * 15; m <= last; m += 15) out.push(m);
  return out;
}
function equipment(c) {
  const l = new Draw(c.ziarno, 6),
    s = rules.sprzet;
  const zabrane = [l.pick(s.smycz), l.pick(s.prowadzenie)],
    posiadane = [...zabrane];
  for (const [k, p] of Object.entries(s.dodatki)) {
    const modifier = ["kolczatka", "obroza_elektryczna"].includes(k)
      ? Math.max(0, (65 - c.cechy.metody) / 25)
      : 1;
    if (!posiadane.includes(k) && l.next() < Math.min(1, p * modifier)) {
      posiadane.push(k);
      if (l.next() < 0.52) zabrane.push(k);
    }
  }
  return { posiadane, zabrane };
}
const P = rules.preferencje_ras;
const sizeOf = (kg) =>
  Object.keys(P.wielkosci).find(
    (k) => kg >= P.wielkosci[k][0] && kg < P.wielkosci[k][1],
  );
const typicalKg = (x) => x.subpopulacje[0].biologia.waga_kg.pies[1];
function looksOf(fen, kg) {
  const fluffy =
    fen.dlugosc_siersci === "dluga" ||
    (fen.dlugosc_siersci === "srednia" && fen.podszerstek === "gesty");
  const out = [fluffy ? "puszysty" : fen.dlugosc_siersci === "krotka" ? "krotkowlosy" : ""];
  if (
    fluffy &&
    (kg < 15 || ["nad_grzbietem", "zawiniety_na_grzbiecie"].includes(fen.noszenie_ogona))
  )
    out.push("slodki");
  return out.filter(Boolean);
}
let breedLooks;
const typicalLooks = (i) => {
  breedLooks ||= dogs.breeds.map((x, j) => {
    if (x.grywalna === false) return [];
    const p = dogs.draw(j, -1, "", 1);
    return looksOf(p.fen, p.cialo.wg);
  });
  return breedLooks[i];
};
function preferences(c) {
  const r = new Draw(c.ziarno, 7),
    rasy = {},
    grupy = {},
    wielkosci = {},
    wyglad = {},
    powody = [],
    cechy = {};
  const breeds = dogs.breeds.filter((x) => x.grywalna !== false && x.fci[0]);
  const groupIds = [...new Set(breeds.map((x) => x.fci[0]))].sort(
    (a, b) => a - b,
  );
  const likedGroups = () =>
    new Set(Object.keys(grupy).filter((g) => grupy[g] > 0).map(Number));
  for (const [id, e] of Object.entries(rules.zdarzenia_osobiste)) {
    if (e.kontekst && !c.konteksty.includes(e.kontekst)) continue;
    const chance = typeof e.szansa === "number" ? e.szansa : e.szansa[c.plec];
    if (r.next() >= chance) continue;
    const v = r.int(...e.sila);
    let cel;
    if (e.cel === "wielkosc") wielkosci[(cel = e.wartosc)] = v;
    else if (e.cel === "wyglad") {
      const pool = e.wartosc.filter((k) => !(k in wyglad));
      if (!pool.length) continue;
      wyglad[(cel = r.one(pool))] = v;
    } else if (e.cel === "grupa") {
      const pool = (e.wartosc || groupIds).filter((g) => !(g in grupy));
      if (!pool.length) continue;
      grupy[(cel = r.one(pool))] = v;
    } else {
      const liked = likedGroups(),
        pool = breeds.filter(
          (x) => !(x.id in rasy) && (v > 0 || !liked.has(x.fci[0])),
        );
      rasy[(cel = r.one(pool).id)] = v;
    }
    powody.push({ id, cel: e.cel, wartosc: cel, sila: v });
  }
  const reasonGroups = new Set([
    ...Object.keys(grupy).map(Number),
    ...breeds.filter((x) => x.id in rasy).map((x) => x.fci[0]),
  ]);
  const casual = (q) =>
    r.next() < q.przeciw
      ? -r.int(...r.band(q.sila_przeciw))
      : r.int(...r.band(q.sila));
  if (r.next() < P.grupa.szansa) {
    const pool = groupIds.filter((g) => !reasonGroups.has(g));
    if (pool.length) grupy[r.one(pool)] = casual(P.grupa);
  }
  if (r.next() < P.rasa.szansa) {
    const pool = breeds.filter((x) => !(x.id in rasy)),
      liked = pool.filter((x) => grupy[x.fci[0]] > 0),
      b = r.one(liked.length && r.next() < P.w_grupie ? liked : pool),
      g = grupy[b.fci[0]];
    rasy[b.id] =
      g > 0
        ? r.next() < P.rasa.przeciw
          ? -r.int(3, P.odchylenie)
          : Math.min(
              reasonGroups.has(b.fci[0]) ? 100 : P.limit,
              g + r.int(...r.band(P.rasa.sila)),
            )
        : casual(P.rasa);
  }
  if (r.next() < P.wyglad.szansa) {
    const pool = Object.keys(P.wyglady).filter((k) => !(k in wyglad));
    if (pool.length) wyglad[r.one(pool)] = casual(P.wyglad);
  }
  for (const k of Object.keys(rules.preferencje)) cechy[k] = r.int(5, 95);
  return { rasy, grupy, wielkosci, wyglad, powody, cechy };
}
const breedPreference = (pref, x) =>
  pref.rasy[x.id] ?? pref.grupy[x.fci[0]] ?? 0;
const attraction = (pref, x, kg, looks) =>
  clamp(
    50 +
      0.6 *
        (breedPreference(pref, x) +
          (pref.wielkosci[sizeOf(kg)] || 0) +
          looks.reduce((s, k) => s + (pref.wyglad[k] || 0), 0)),
  );
function dog(c, pref, breed) {
  const l = new Draw(c.ziarno, 8);
  let ri = breed;
  if (ri === -3) {
    ri =
      l.next() < dogs.mixedShare
        ? -2
        : l.weighted(
            dogs.breeds.map((x, i) => [
              i,
              x.grywalna === false
                ? 0
                : Math.max(
                    0.15,
                    attraction(pref, x, typicalKg(x), typicalLooks(i)) / 50,
                  ),
            ]),
          );
  }
  dogs.settings.opiekun = c.konteksty;
  try {
    const p = dogs.draw(ri, -1, "", l.int(1, 2147483647));
    return {
      kod: p.kod,
      imie: p.imie,
      rasa: p.R.nazwa,
      id: p.R.id,
      plec: p.plec,
      wiek: p.wiek,
      fen: p.fen,
      waga: p.cialo.wg,
      wielkosc: sizeOf(p.cialo.wg),
      wyglad: looksOf(p.fen, p.cialo.wg),
      pochodzenie: p.IM.pochodzenie,
      atrakcja: attraction(pref, p.R, p.cialo.wg, looksOf(p.fen, p.cialo.wg)),
      cechy: Object.fromEntries(
        Object.entries(p.cechy).map(([k, x]) => [k, x.v]),
      ),
    };
  } finally {
    dogs.settings.opiekun = "";
  }
}
function motivation(engagement, affinity, patience, events, progress) {
  return clamp(
    0.5 * engagement +
      0.5 * affinity +
      events +
      progress * 0.18 -
      (100 - patience) * Math.max(0, -progress) * 0.002,
  );
}
function pair(c, p, pref) {
  let key = c.ziarno;
  for (const ch of p.kod) key = Math.imul(key ^ ch.charCodeAt(0), 16777619);
  const r = new Draw(key, 9),
    h = c.cechy;
  const miesiace = r.int(1, Math.max(1, Math.floor(p.wiek * 12) - 2));
  const czas_razem = clamp((100 * miesiace) / Math.max(1, p.wiek * 12 - 2));
  const match = Object.entries(pref.cechy).map(([k, v]) =>
    Math.abs(p.cechy[k] - v),
  );
  const dopasowanie = clamp(
    100 - match.reduce((s, x) => s + x, 0) / match.length,
  );
  const weight = 0.5 + 0.2 * Math.min(1, miesiace / 24);
  const affinity = p.atrakcja * (1 - weight) + dopasowanie * weight;
  const events = Object.keys(rules.zdarzenia).filter(
    (k) =>
      k !== "incydent" ||
      r.next() < (rules.szanse.incydent * p.cechy.reaktywnosc) / 50,
  );
  const zdarzenia = [],
    count = Math.min(
      +r.pick(rules.liczba_zdarzen),
      Math.floor(miesiace / 2),
      events.length,
    );
  let confidence =
      0.5 * h.doswiadczenie_w_opiece +
      0.25 * h.kontrola_fizyczna_na_smyczy +
      0.25 * (100 - p.cechy.reaktywnosc) +
      r.int(-15, 15) +
      (pref.wielkosci[p.wielkosc] < 0 ? pref.wielkosci[p.wielkosc] / 4 : 0),
    delta = 0;
  for (let i = 0; i < count; i++) {
    const k = events.splice(r.int(0, events.length - 1), 1)[0];
    zdarzenia.push(k);
    confidence += rules.zdarzenia[k][2];
    delta += rules.zdarzenia[k][3];
  }
  const postep = miesiace < 2 ? 0 : r.int(-100, 100);
  const motywacja = motivation(
    h.zaangazowanie,
    affinity,
    h.cierpliwosc,
    delta,
    postep,
  );
  const metody = clamp(
    h.metody +
      (zdarzenia.includes("incydent") ? -6 : 0) +
      clamp((50 - p.cechy.reaktywnosc) / 6, -7, 7),
  );
  return {
    miesiace,
    zgodnosc: affinity,
    wplyw_zdarzen: delta,
    postep,
    zdarzenia,
    zgloszenie: r.one(Object.keys(rules.trudnosci)),
    oceny: {
      czas_razem,
      pewnosc_prowadzenia: clamp(confidence),
      motywacja,
      dopasowanie,
      metody,
    },
  };
}
function readiness(c, b, trust, safety) {
  return clamp(
    0.25 * c.cechy.otwartosc_na_zmiane_metod +
      0.2 * b.oceny.pewnosc_prowadzenia +
      0.2 * trust +
      0.35 * safety +
      0.1 * b.postep,
  );
}
function generate(seed, breed = -3) {
  const klient = client(seed),
    preferencje = preferences(klient),
    pies = dog(klient, preferencje, breed);
  return {
    klient,
    preferencje,
    pies,
    para: pair(klient, pies, preferencje),
    sprzet: equipment(klient),
  };
}

(function () {
  'use strict';
  const jestLiczba = (x) => typeof x === 'number' && isFinite(x);
  const CIALO = { wg: 'Masa dorosłego (kg)', wz: 'Wzrost w kłębie (cm)', zycie: 'Długość życia (lata)', dor: 'Dorastanie (mies.)', miot: 'Wielkość miotu' };
  const BIOLOGIA = { waga_kg: 'cialo:wg', wzrost_cm: 'cialo:wz', dlugosc_zycia_lat: 'cialo:zycie', wiek_dorastania_mies: 'cialo:dor', wielkosc_miotu: 'cialo:miot' };
  const REGULY = { wiek: 'wiek', plec: 'plec', budzet: 'budzet', czas: 'minuty', praca: 'praca', emerytura: 'praca', miejsce: 'miejsce', psy: 'psy', dzieci: 'dzieci',
    wiek_dziecka: 'wiek_dzieci', wiek_rodzica: 'wiek_dzieci', aktywnosci: 'aktywnosci', plany: 'plany', zdarzenia: 'zdarzenia', liczba_zdarzen: 'zdarzenia',
    sprzet: 'sprzet', preferencje_ras: 'preferencje', zdarzenia_osobiste: 'preferencje', style: 'styl' };
  const PRACA = { stala: 'Stałe godziny', dwie_zmiany: 'Dwie zmiany', trzy_zmiany: 'Trzy zmiany', elastyczna: 'Elastyczna', bez_pracy: 'Bez pracy' };
  const MIEJSCE = { wies: 'Wieś', miasto: 'Miasto', przedmiescia: 'Przedmieścia' };
  const DZIECI = { niemowle: 'Niemowlę', przedszkolak: 'Przedszkolak', uczen: 'Uczeń', nastolatek: 'Nastolatek' };
  const KONTEKST = { rodzina: 'Rodzina', sport: 'Sport', sluzba: 'Służba', mysliwy: 'Łowiectwo', wies: 'Wieś' };
  const PREF = { wielkosci: 'Wielkość psa', wyglad: 'Wygląd psa', grupy: 'Grupa ras', rasy: 'Rasa' };
  const napis = (x) => (x && typeof x === 'object' ? x.pl || x.en || '' : String(x)).replace(/_/g, ' ');
  const liczba = (id, nazwa, grupa, z, skala100 = false) => ({ id, nazwa, grupa, typ: 'liczba', skala100, z });
  const jedna = (id, nazwa, grupa, z) => ({ id, nazwa, grupa, typ: 'jedna', z });
  const wiele = (id, nazwa, grupa, z) => ({ id, nazwa, grupa, typ: 'wiele', z });

  function miaryPsa(D, silnik) {
    const m = D.cechy.map((c) => liczba('cecha:' + c.id, c.nazwa, 'Cechy', (p) => p.cechy[c.id].v, true));
    for (const [k, n] of Object.entries(CIALO)) m.push(liczba('cialo:' + k, n, 'Ciało', (p) => p.cialo[k]));
    m.push(wiele('schorzenia', 'Schorzenia (udział psów)', 'Zdrowie', (p) => (p.chore.length ? p.chore.map(([s]) => D.schorzenia[s].nazwa) : ['Zdrowy'])));
    for (const f of D.fenotyp) m.push(jedna('wyglad:' + f.id, f.nazwa, 'Wygląd', (p) => napis(p.fen[f.id] ?? 'brak')));
    m.push(jedna('rasa', 'Rasa', 'Pochodzenie', (p) => p.R.nazwa), jedna('plec', 'Płeć', 'Pochodzenie', (p) => p.plec),
      jedna('wariant', 'Linia, typ, odmiana', 'Pochodzenie', (p) => (p.ped ? 'mieszaniec' : silnik.wariant(p.R, p.S))));
    const wzor = silnik.draw(-1, -1, '', 1);
    wzor.gwiazdki.forEach((x, i) => m.push(liczba('gwiazdki:' + i, x.nazwa, 'Gwiazdki grup (0–100)', (p) => p.gwiazdki[i].v, true)));
    for (const x of wzor.zach.lista) m.push(liczba('zach:' + x.nazwa, x.nazwa, 'Zachowania teraz', (p) => p.zach.lista.find((y) => y.nazwa === x.nazwa)?.v, true));
    m.push(jedna('zabawa', 'Ulubiona zabawa', 'Zabawa', (p) => p.zabawa[0].nazwa));
    return m;
  }

  function miaryKlienta(L) {
    const R = L.reguly;
    const m = L.cechy.cechy.filter((c) => c.id in L.profil).map((c) => liczba('cecha:' + c.id, napis(c.nazwa), 'Cechy klienta', (a) => a.klient.cechy[c.id], true));
    m.push(liczba('wiek', 'Wiek', 'Życie', (a) => a.klient.wiek), jedna('plec', 'Płeć', 'Życie', (a) => (a.klient.plec === 'k' ? 'Kobieta' : 'Mężczyzna')),
      liczba('minuty', 'Codzienne ćwiczenia (min)', 'Życie', (a) => a.klient.minuty), liczba('budzet', 'Budżet miesięczny: górna granica (zł)', 'Życie', (a) => a.klient.budzet[1]),
      jedna('praca', 'Praca', 'Życie', (a) => PRACA[a.klient.praca] || napis(a.klient.praca)), jedna('miejsce', 'Miejsce', 'Życie', (a) => MIEJSCE[a.klient.miejsce] || napis(a.klient.miejsce)),
      liczba('dzieci', 'Liczba dzieci', 'Życie', (a) => a.klient.dzieci.length), wiele('wiek_dzieci', 'Wiek dzieci', 'Życie', (a) => (a.klient.dzieci.length ? [...new Set(a.klient.dzieci)].map((k) => DZIECI[k] || napis(k)) : ['Bez dzieci'])),
      liczba('psy', 'Psy w domu', 'Życie', (a) => a.klient.psy), jedna('styl', 'Styl rozmowy', 'Życie', (a) => napis(L.style.find((s) => s.id === a.klient.styl).nazwa)),
      wiele('konteksty', 'Konteksty', 'Życie', (a) => a.klient.konteksty.map((k) => KONTEKST[k] || napis(k))),
      wiele('aktywnosci', 'Aktywności', 'Życie', (a) => { const x = Object.keys(a.klient.aktywnosci).map((k) => napis(R.aktywnosci[k][0])); return x.length ? x : ['Brak']; }),
      jedna('plany', 'Zmiana planów', 'Życie', (a) => { const z = Object.values(a.klient.aktywnosci).find((x) => x.plan !== x.teraz); return !z ? 'Bez zmian' : !z.teraz ? 'Chce zacząć coś nowego' : z.plan > z.teraz ? 'Chce częściej' : 'Chce rzadziej'; }),
      wiele('sprzet', 'Sprzęt klienta', 'Życie', (a) => a.sprzet.posiadane.map((k) => napis(L.sprzet[k] ?? k))),
      jedna('rasa', 'Pies klienta: rasa', 'Klient i pies', (a) => (a.pies.id === 'mieszaniec' ? 'Mieszaniec' : a.pies.rasa)),
      wiele('preferencje', 'Preferencje co do psa', 'Klient i pies', (a) => { const x = Object.keys(PREF).filter((k) => Object.keys(a.preferencje[k]).length).map((k) => PREF[k]); return x.length ? x : ['Brak preferencji']; }),
      wiele('zdarzenia', 'Wspólna historia', 'Klient i pies', (a) => (a.para.zdarzenia.length ? a.para.zdarzenia.map((k) => napis(R.zdarzenia[k][0])) : ['Brak wydarzeń'])),
      liczba('para:atrakcja', 'Pierwsze wrażenie', 'Klient i pies', (a) => a.pies.atrakcja, true));
    for (const [k, n] of [['dopasowanie', 'Dopasowanie'], ['motywacja', 'Motywacja'], ['pewnosc_prowadzenia', 'Pewność prowadzenia'], ['metody', 'Preferowane metody przy tym psie']]) {
      m.push(liczba('para:' + k, n, 'Klient i pies', (a) => a.para.oceny[k], true));
    }
    return m;
  }

  function utworz(zrodlo, opcje) {
    const D = Object.assign({}, zrodlo.pies(), { imiona: zrodlo.imiona });
    const psy = globalThis.TTTSilniki.psy(D);
    let miary, losuj;
    if (opcje.rodzaj === 'pies') {
      miary = miaryPsa(D, psy);
      const stale = { losowy: -3, mieszaniec: -2, rasowy: -1 };
      const ri = opcje.kogo in stale ? stale[opcje.kogo] : D.rasy.findIndex((r) => r.id === opcje.kogo);
      if (ri === -1 && opcje.kogo !== 'rasowy') throw new Error('nie ma rasy ' + opcje.kogo);
      losuj = (z) => psy.draw(ri, ri >= 0 ? opcje.wariant ?? -1 : -1, opcje.plec || '', z);
    } else {
      const L = zrodlo.ludzie();
      const k = globalThis.TTTSilniki.ludzie(L, psy);
      miary = miaryKlienta(L);
      losuj = (z) => k.generate(z);
    }
    const dane = {};
    for (const m of miary) dane[m.id] = m.typ === 'liczba' ? new Float64Array(opcje.ile) : new Array(opcje.ile);
    const zle = new Set();
    let i = 0;
    return {
      get gotowe() { return i / opcje.ile; },
      krok(ms) {
        const koniec = Date.now() + ms;
        while (i < opcje.ile) {
          const x = psy.bezImion(() => losuj(i + 1));
          for (const m of miary) {
            const v = m.z(x);
            if (m.typ === 'liczba' && !jestLiczba(v)) zle.add(m.id);
            dane[m.id][i] = m.typ === 'liczba' && !jestLiczba(v) ? NaN : v;
          }
          i++;
          if (Date.now() >= koniec) break;
        }
        return i >= opcje.ile;
      },
      wynik: () => ({ n: opcje.ile, miary, dane, zepsute: zle.size, zepsuteMiary: miary.filter((m) => zle.has(m.id)).map((m) => m.nazwa) }),
    };
  }

  const pl = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
  function koszyki(serie, miara, krok = 10) {
    const czyste = serie.map((s) => Array.from(s).filter(jestLiczba));
    const licz = (nazwy, ktory) => {
      const k = nazwy.map((nazwa) => ({ nazwa, ile: serie.map(() => 0) }));
      czyste.forEach((s, j) => s.forEach((v) => { k[ktory(v)].ile[j]++; }));
      return k;
    };
    if (miara.skala100) {
      const n = Math.ceil(100 / krok);
      const nazwy = Array.from({ length: n }, (_, i) => `${i ? i * krok + 1 : 0}–${Math.min(100, (i + 1) * krok)}`);
      return licz(nazwy, (v) => Math.max(0, Math.min(n - 1, Math.ceil(v / krok) - 1)));
    }
    let min = Infinity, max = -Infinity, calk = true;
    for (const s of czyste) for (const v of s) { if (v < min) min = v; if (v > max) max = v; if (!Number.isInteger(v)) calk = false; }
    if (min === Infinity) return [];
    let w = calk ? 1 : 0.1;
    for (let r = w; ; r *= 10) {
      const dobra = [1, 2, 5].map((x) => x * r).find((x) => Math.floor(max / x + 1e-9) - Math.floor(min / x + 1e-9) < 12);
      if (dobra) { w = dobra; break; }
    }
    const od = Math.floor(min / w + 1e-9), n = Math.floor(max / w + 1e-9) - od + 1;
    const nazwy = Array.from({ length: n }, (_, i) => { const a = (od + i) * w; return calk ? (w === 1 ? pl(a) : `${pl(a)}–${pl(a + w - 1)}`) : `${pl(a)} do <${pl(a + w)}`; });
    return licz(nazwy, (v) => Math.floor(v / w + 1e-9) - od);
  }
  function kategorie(serie, miara) {
    const m = new Map();
    serie.forEach((s, j) => { for (const x of s) for (const k of miara.typ === 'wiele' ? x : [x]) { if (!m.has(k)) m.set(k, serie.map(() => 0)); m.get(k)[j]++; } });
    return [...m].map(([nazwa, ile]) => ({ nazwa, ile })).sort((a, b) => Math.max(...b.ile) - Math.max(...a.ile));
  }
  function opisz(s) {
    const v = Float64Array.from(Array.from(s).filter(jestLiczba)).sort(), n = v.length;
    if (!n) return { n: 0 };
    const q = (p) => v[Math.min(n - 1, Math.floor(p * n))];
    const srednia = v.reduce((a, x) => a + x, 0) / n;
    return { n, srednia, odch: Math.sqrt(v.reduce((a, x) => a + (x - srednia) ** 2, 0) / n), mediana: q(0.5), p5: q(0.05), p95: q(0.95) };
  }

  function porownaj(przed, po, id, krok = 10) {
    const wyniki = po ? [przed, po] : [przed];
    const miara = wyniki[wyniki.length - 1].miary.find((m) => m.id === id) || przed.miary.find((m) => m.id === id);
    if (!miara) return null;
    const serie = wyniki.map((w) => w.dane[id] || []);
    let inne = 0;
    if (po) for (let i = 0; i < przed.n; i++) if (String(serie[0][i]) !== String(serie[1][i])) inne++;
    return { miara, n: przed.n, zmienione: inne / przed.n, koszyki: miara.typ === 'liczba' ? koszyki(serie, miara, krok) : kategorie(serie, miara), serie: miara.typ === 'liczba' ? serie.map(opisz) : null };
  }

  function najwieksze(przed, po) {
    const szum = 3.5 * Math.sqrt(2 / przed.n), wynik = [];
    for (const m of przed.miary) {
      if (!po.dane[m.id]) continue;
      if (m.typ === 'liczba') {
        const [a, b] = [opisz(przed.dane[m.id]), opisz(po.dane[m.id])];
        if (!a.n || !b.n) continue;
        const zm = b.srednia - a.srednia, sila = Math.abs(zm) / (a.odch || Math.abs(a.srednia) * 0.05 || 1);
        if (sila > szum) wynik.push({ id: m.id, nazwa: m.nazwa, sila, opis: `średnia ${pl(Math.round(a.srednia * 10) / 10)} → ${pl(Math.round(b.srednia * 10) / 10)}` });
      } else {
        let naj = null;
        for (const k of kategorie([przed.dane[m.id], po.dane[m.id]], m)) {
          const [a, b] = k.ile.map((x) => x / przed.n), p = (a + b) / 2, sila = Math.abs(b - a) / Math.sqrt(Math.max(p * (1 - p), 1 / przed.n));
          if (!naj || sila > naj.sila) naj = { id: m.id, nazwa: m.nazwa, sila, opis: `${k.nazwa}: ${pl(Math.round(a * 1000) / 10)}% → ${pl(Math.round(b * 1000) / 10)}%` };
        }
        if (naj && naj.sila > szum) wynik.push(naj);
      }
    }
    return wynik.sort((a, b) => b.sila - a.sila);
  }

  function rodzajDla(plik) {
    const rasa = /^dane\/psy\/rasy\/(.+)\.json$/.exec(plik);
    if (rasa) return { rodzaj: 'pies', kogo: rasa[1] };
    const pies = /^dane\/psy\/(cechy|geny|fenotyp|schorzenia|alergie|mieszance|krzyzowki|linie)\.json$/.exec(plik);
    if (pies) return { rodzaj: 'pies', kogo: /mieszance|krzyzowki/.test(pies[1]) ? 'mieszaniec' : 'losowy' };
    if (/^dane\/ludzie\/(klienci|cechy|style|profile\/(klient|rodzina|wies|sport|mysliwy|sluzba))\.json$/.test(plik)) return { rodzaj: 'klient' };
    return null;
  }
  function miaraDla(sciezka, miary) {
    const ma = (id) => miary.some((m) => m.id === id);
    if (sciezka.includes('zrodla')) return null;
    for (const k of [...sciezka].reverse()) {
      const kand = [k && typeof k === 'object' ? k.id : k].flatMap((x) => ['cecha:' + x, 'wyglad:' + x, BIOLOGIA[x]]);
      const t = kand.find((id) => id && ma(id));
      if (t) return t;
    }
    if (sciezka[0] === 'zdrowie' && ma('schorzenia')) return 'schorzenia';
    if (sciezka.includes('udzial') && ma('wariant')) return 'wariant';
    return ma('wiek') && ma(REGULY[sciezka[0]]) ? REGULY[sciezka[0]] : null;
  }

  globalThis.TTTProba = { utworz, koszyki, porownaj, najwieksze, miaraDla, rodzajDla };
})();

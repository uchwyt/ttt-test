(function () {
  'use strict';
  const PROFIL = ['cechy', 'biologia', 'geny', 'wyglad', 'zdrowie'];
  const SCALANE = ['cechy', 'biologia', 'geny', 'wyglad'];
  const STRUKTURA = ['warianty', 'rodzaj_wariantow', 'linie', 'typy_hodowlane', 'klasyfikacja_odmian'];
  const DZIEDZICZONE = ['cechy', 'linie', 'biologia', 'geny', 'typy_hodowlane', 'wyglad'];
  const WLASNE_KARTY = ['id', 'nazwa', 'rodzic', 'rodzice', 'opis'];
  const METADANE = ['zrodla', 'zweryfikowane'];
  const ZRODLO_OSI = { id: 'os:I5', opis: 'Brak wartości w karcie, u przodków i w FCI: cała oś 0-100, typowo 50.' };

  const kopia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const jestObiekt = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const scal = (a, b) => Object.assign({}, a, b);

  function rowne(a, b) {
    if (a === b) return true;
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => rowne(x, b[i]));
    if (jestObiekt(a) && jestObiekt(b)) {
      const ka = Object.keys(a);
      return ka.length === Object.keys(b).length && ka.every((k) => has(b, k) && rowne(a[k], b[k]));
    }
    return false;
  }

  function polaczObiekt(dotad, warstwa) {
    const wynik = scal(dotad, warstwa);
    if (jestObiekt(dotad.cechy) && jestObiekt(warstwa.cechy)) wynik.cechy = scal(dotad.cechy, warstwa.cechy);
    if (Array.isArray(dotad.zrodla) && Array.isArray(warstwa.zrodla)) {
      wynik.zrodla = dotad.zrodla.concat(warstwa.zrodla.filter((z) => !dotad.zrodla.includes(z)));
      wynik.zweryfikowane = dotad.zweryfikowane === true && warstwa.zweryfikowane === true;
    }
    return wynik;
  }

  function zdrowie(baza, warstwa) {
    const m = new Map();
    for (const w of baza || []) m.set(w.schorzenie, w);
    for (const w of warstwa || []) m.set(w.schorzenie, w);
    return [...m.values()];
  }

  function nadpisz(profil, warstwa) {
    const wynik = Object.assign({}, profil);
    for (const pole of PROFIL) {
      if (!has(warstwa, pole)) continue;
      if (pole === 'zdrowie') wynik[pole] = zdrowie(wynik[pole], warstwa[pole]);
      else if (SCALANE.includes(pole) && jestObiekt(wynik[pole]) && jestObiekt(warstwa[pole])) {
        wynik[pole] = pole === 'wyglad' ? polaczObiekt(wynik[pole], warstwa[pole]) : scal(wynik[pole], warstwa[pole]);
      } else wynik[pole] = warstwa[pole];
    }
    return wynik;
  }

  function laczone(...slowniki) {
    const wynik = {};
    for (const slownik of slowniki) {
      for (const [ident, wpis] of Object.entries(slownik || {})) {
        const dotad = has(wynik, ident) ? wynik[ident] : {};
        const bezProfilu = {};
        for (const [k, v] of Object.entries(wpis)) if (!PROFIL.includes(k)) bezProfilu[k] = v;
        wynik[ident] = nadpisz(scal(dotad, bezProfilu), wpis);
        if (has(dotad, 'typy_hodowlane') && has(wpis, 'typy_hodowlane')) {
          wynik[ident].typy_hodowlane = laczone(dotad.typy_hodowlane, wpis.typy_hodowlane);
        }
      }
    }
    return wynik;
  }

  function komorki(wpisy, gdzie) {
    const udzialy = {};
    for (const [ident, wpis] of Object.entries(wpisy)) {
      const u = has(wpis, 'udzial') ? wpis.udzial : 0;
      if (typeof u !== 'number' || u < 0) throw new Error(`${gdzie}.${ident}: udział musi być liczbą nieujemną`);
      udzialy[ident] = u;
    }
    let suma = 0;
    for (const u of Object.values(udzialy)) suma += u;
    const reszta = 1 - suma;
    if (reszta < -1e-9) throw new Error(`${gdzie}: udziały sumują się do więcej niż 1`);
    return [[null, Math.max(reszta, 0)]].concat(Object.keys(udzialy).sort().map((k) => [k, udzialy[k]]));
  }

  function kwalifikuj(wartosc, przedrostek) {
    if (jestObiekt(wartosc)) {
      const w = {};
      for (const [k, v] of Object.entries(wartosc)) {
        w[k] = k === 'zrodla' && Array.isArray(v) && v.every((z) => typeof z === 'string')
          ? v.map((z) => `${przedrostek}:${z}`) : kwalifikuj(v, przedrostek);
      }
      return w;
    }
    if (Array.isArray(wartosc)) return wartosc.map((v) => kwalifikuj(v, przedrostek));
    return kopia(wartosc);
  }

  const definicje = (zrodla, przedrostek) =>
    (zrodla || []).filter(jestObiekt).map((z) => scal(z, { id: `${przedrostek}:${z.id}` }));

  function dodajDefinicje(karta, defs) {
    const znane = new Set(karta.zrodla.map((z) => z.id));
    for (const z of defs) if (!znane.has(z.id)) karta.zrodla.push(z);
  }

  function rodziceKarty(karta) {
    const ident = karta.id;
    if (has(karta, 'rodzic') && has(karta, 'rodzice')) throw new Error(`karta ${ident}: podaj rodzic albo rodzice, nie oba`);
    if (has(karta, 'rodzice')) {
      const r = karta.rodzice;
      if (!Array.isArray(r) || r.length < 2 || new Set(r.map(String)).size !== r.length || !r.every((x) => typeof x === 'string' && x)) {
        throw new Error(`karta ${ident}: rodzice to lista co najmniej dwóch różnych id`);
      }
      return r.slice();
    }
    const r = karta.rodzic;
    if (r === undefined || r === null) return [];
    if (typeof r !== 'string' || !r) throw new Error(`karta ${ident}: rodzic to id karty`);
    return [r];
  }

  const SEP = '\u0001';
  function liscie(karta) {
    const wynik = new Map(), obecne = new Set(), meta = {};
    for (const [pole, wartosc] of Object.entries(karta)) {
      if (WLASNE_KARTY.includes(pole) || pole === 'zrodla') continue;
      if (DZIEDZICZONE.includes(pole) && jestObiekt(wartosc)) {
        obecne.add(pole);
        for (const [klucz, w] of Object.entries(wartosc)) {
          if (pole === 'wyglad' && METADANE.includes(klucz)) meta[klucz] = w;
          else if (pole === 'wyglad' && klucz === 'cechy' && jestObiekt(w)) {
            obecne.add('wyglad.cechy');
            for (const [c, v] of Object.entries(w)) wynik.set([pole, klucz, c].join(SEP), v);
          } else wynik.set([pole, klucz].join(SEP), w);
        }
      } else wynik.set(pole, wartosc);
    }
    return [wynik, obecne, meta];
  }

  function bezMetadanych(w) {
    if (jestObiekt(w)) {
      const o = {};
      for (const [k, v] of Object.entries(w)) if (!METADANE.includes(k)) o[k] = bezMetadanych(v);
      return o;
    }
    if (Array.isArray(w)) return w.map(bezMetadanych);
    return w;
  }

  function scalMetadane(a, b) {
    if (jestObiekt(a) && jestObiekt(b)) {
      const wynik = {};
      for (const [k, v] of Object.entries(a)) wynik[k] = scalMetadane(v, b[k]);
      if (Array.isArray(a.zrodla) && Array.isArray(b.zrodla)) {
        wynik.zrodla = a.zrodla.concat(b.zrodla.filter((z) => !a.zrodla.includes(z)));
      }
      if (has(a, 'zweryfikowane') || has(b, 'zweryfikowane')) wynik.zweryfikowane = a.zweryfikowane === true && b.zweryfikowane === true;
      return wynik;
    }
    if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((x, i) => scalMetadane(x, b[i]));
    return a;
  }

  function wartosc(defs) {
    const karty = Object.keys(defs).sort();
    let wynik = defs[karty[0]];
    for (const k of karty.slice(1)) wynik = scalMetadane(wynik, defs[k]);
    return wynik;
  }

  function porzadek(rasa, rodziceFn) {
    const wynik = [];
    const odwiedz = (id) => {
      if (wynik.includes(id)) return;
      for (const r of rodziceFn(id)) odwiedz(r);
      wynik.push(id);
    };
    odwiedz(rasa);
    return wynik;
  }

  function zlozGraf(karty, rasa, rodziceFn) {
    const przodkowie = {}, gotowe = {};
    function wezel(ident, sciezka) {
      if (sciezka.includes(ident)) throw new Error('cykl rodziców: ' + sciezka.concat([ident]).join(' → '));
      if (!has(karty, ident)) throw new Error('brak karty rodzica ' + ident);
      if (has(gotowe, ident)) return gotowe[ident];
      const karta = karty[ident];
      przodkowie[ident] = new Set();
      const kandydaci = new Map(); let obecne = new Set(); const meta = {};
      for (const rodzic of rodziceFn(ident)) {
        const [lr, or, mr] = wezel(rodzic, sciezka.concat([ident]));
        przodkowie[ident].add(rodzic);
        for (const p of przodkowie[rodzic]) przodkowie[ident].add(p);
        for (const x of or) obecne.add(x);
        Object.assign(meta, mr);
        for (const [klucz, defs] of lr) {
          if (!kandydaci.has(klucz)) kandydaci.set(klucz, {});
          Object.assign(kandydaci.get(klucz), defs);
        }
      }
      const [wlasne, obecneW, metaW] = liscie(kwalifikuj(karta, karta.id || ident));
      const wynikLisci = new Map(), konflikty = [];
      for (const [klucz, defs] of kandydaci) {
        if (wlasne.has(klucz)) continue;
        const najblizsze = {};
        for (const [k, w] of Object.entries(defs)) {
          if (!Object.keys(defs).some((q) => przodkowie[q].has(k))) najblizsze[k] = w;
        }
        const dane = Object.values(najblizsze).map(bezMetadanych);
        if (dane.slice(1).some((d) => !rowne(d, dane[0]))) konflikty.push(klucz.split(SEP).join('.'));
        wynikLisci.set(klucz, najblizsze);
      }
      if (konflikty.length) {
        const e = new Error(`konflikt rodziców w karcie ${ident}: ${konflikty.sort().join(', ')}`);
        e.karta = ident; e.sciezki = konflikty;
        throw e;
      }
      for (const [k, w] of wlasne) wynikLisci.set(k, { [ident]: w });
      if (Object.keys(metaW).length) meta[ident] = metaW;
      for (const x of obecneW) obecne.add(x);
      gotowe[ident] = [wynikLisci, obecne, meta];
      return gotowe[ident];
    }

    const [lisc, obecne, meta] = wezel(rasa, []);
    const wynik = {};
    for (const pole of obecne) if (!pole.includes('.')) wynik[pole] = {};
    const pochodzenieWygladu = new Set();
    const posortowane = [...lisc].map((p, i) => [p, i]).sort((x, y) => {
      const a = x[0][0].split(SEP)[0], b = y[0][0].split(SEP)[0];
      return a < b ? -1 : a > b ? 1 : x[1] - y[1];
    }).map((x) => x[0]);
    for (const [klucz, defs] of posortowane) {
      const w = wartosc(defs), czesci = klucz.split(SEP);
      if (czesci.length === 1) wynik[czesci[0]] = w;
      else if (czesci.length === 2) {
        if (!has(wynik, czesci[0])) wynik[czesci[0]] = {};
        wynik[czesci[0]][czesci[1]] = w;
      } else {
        if (!has(wynik, czesci[0])) wynik[czesci[0]] = {};
        if (!has(wynik[czesci[0]], czesci[1])) wynik[czesci[0]][czesci[1]] = {};
        wynik[czesci[0]][czesci[1]][czesci[2]] = w;
      }
      if (czesci[0] === 'wyglad') for (const k of Object.keys(defs)) pochodzenieWygladu.add(k);
    }
    if (obecne.has('wyglad.cechy')) {
      if (!has(wynik, 'wyglad')) wynik.wyglad = {};
      if (!has(wynik.wyglad, 'cechy')) wynik.wyglad.cechy = {};
    }
    for (const ident of porzadek(rasa, rodziceFn)) {
      if (!has(meta, ident) || !(pochodzenieWygladu.has(ident) || ident === rasa)) continue;
      if (!has(wynik, 'wyglad')) wynik.wyglad = {};
      const wyglad = wynik.wyglad;
      if (Array.isArray(meta[ident].zrodla)) {
        const dotad = wyglad.zrodla || [];
        wyglad.zrodla = dotad.concat(meta[ident].zrodla.filter((z) => !dotad.includes(z)));
      }
      if (has(meta[ident], 'zweryfikowane')) {
        wyglad.zweryfikowane = (has(wyglad, 'zweryfikowane') ? wyglad.zweryfikowane : true) === true && meta[ident].zweryfikowane === true;
      }
    }
    for (const pole of WLASNE_KARTY) if (has(karty[rasa], pole)) wynik[pole] = karty[rasa][pole];
    wynik.zrodla = [];
    for (const ident of porzadek(rasa, rodziceFn)) dodajDefinicje(wynik, definicje(karty[ident].zrodla, karty[ident].id || ident));
    return wynik;
  }

  function uzupelnij(karta, fci, cechy) {
    let poziomy = [];
    if (jestObiekt(karta.fci)) {
      const ng = karta.fci.grupa, ns = karta.fci.sekcja;
      const grupa = (fci.grupy || []).find((g) => g.numer === ng);
      const sekcja = ((grupa || {}).sekcje || []).find((s) => s.numer === ns);
      if (!sekcja) throw new Error(`w fci.json nie ma grupy ${ng}, sekcji ${ns}`);
      poziomy = [kwalifikuj(sekcja.cechy || {}, 'fci'), kwalifikuj(grupa.cechy || {}, 'fci')];
    }
    const wynik = Object.assign({}, karta.cechy || {});
    let osUzyta = false, fciUzyte = false;
    for (const c of cechy.cechy || []) {
      const cecha = c.id;
      if (has(wynik, cecha)) continue;
      const poziom = poziomy.find((p) => has(p, cecha));
      if (poziom) { wynik[cecha] = poziom[cecha]; fciUzyte = true; }
      else { wynik[cecha] = { min: 0, typowo: 50, max: 100, zrodla: [ZRODLO_OSI.id], zweryfikowane: false }; osUzyta = true; }
    }
    karta.cechy = wynik;
    if (fciUzyte) dodajDefinicje(karta, definicje(fci.zrodla, 'fci'));
    if (osUzyta) dodajDefinicje(karta, [Object.assign({}, ZRODLO_OSI)]);
    return karta;
  }

  function wczytajRase(pliki, rasa) {
    const karty = {}, doWczytania = [rasa];
    while (doWczytania.length) {
      const id = doWczytania.pop();
      if (has(karty, id)) continue;
      const k = pliki[`dane/psy/rasy/${id}.json`];
      if (!k) throw new Error('brak karty rodzica ' + id);
      karty[id] = k;
      doWczytania.push(...rodziceKarty(k));
    }
    const zlozona = zlozGraf(karty, rasa, (id) => rodziceKarty(karty[id]));
    return uzupelnij(zlozona, pliki['dane/psy/fci.json'], pliki['dane/psy/cechy.json']);
  }

  function subpopulacje(karta) {
    const baza = {};
    for (const [k, v] of Object.entries(karta)) if (!STRUKTURA.includes(k)) baza[k] = v;
    const rodzaj = karta.rodzaj_wariantow;
    const warianty = karta.warianty && karta.warianty.length ? karta.warianty : [{ id: null, udzial: 1 }];
    const wynik = [];
    for (const wariant of warianty) {
      const idW = has(wariant, 'id') ? wariant.id : null;
      const gdzieW = idW !== null ? `warianty.${idW}` : '';
      const profilW = nadpisz(baza, wariant);
      const linie = laczone(karta.linie, wariant.linie);
      for (const [idL, udzialL] of komorki(linie, (gdzieW + '.linie').replace(/^\.+/, ''))) {
        const linia = idL !== null && has(linie, idL) ? linie[idL] : {};
        const profilL = nadpisz(profilW, linia);
        const typy = laczone(karta.typy_hodowlane, wariant.typy_hodowlane, linia.typy_hodowlane);
        const gdzieT = [gdzieW.replace(/^\.+/, ''), idL ? `linie.${idL}` : '', 'typy_hodowlane'].filter(Boolean).join('.');
        for (const [idT, udzialT] of komorki(typy, gdzieT)) {
          const profil = nadpisz(profilL, idT !== null && has(typy, idT) ? typy[idT] : {});
          const uw = has(wariant, 'udzial') ? wariant.udzial : 1;
          wynik.push({ wariant: idW, linia: idL, typ: idT, udzial: uw * udzialL * udzialT,
            rodzaj_wariantu: idW !== null ? (rodzaj === undefined ? null : rodzaj) : null, profil: kopia(profil) });
        }
      }
    }
    return wynik;
  }

  function zakres(v) {
    const zr = v.zrodla || [];
    const zmierzone = zr.some((z) => !z.endsWith(':szacunek') && z !== 'szacunek');
    return [v.min, v.typowo, v.max, zmierzone ? 1 : 0];
  }
  function bio(b) {
    const out = {};
    for (const [k, v] of Object.entries(b)) {
      if (jestObiekt(v) && has(v, 'min')) out[k] = zakres(v);
      else if (jestObiekt(v)) { out[k] = {}; for (const [p, x] of Object.entries(v)) out[k][p] = zakres(x); }
    }
    return out;
  }
  function bezOpisow(x) {
    if (jestObiekt(x)) {
      const o = {};
      for (const [k, v] of Object.entries(x)) if (!['opis', 'zrodla', 'zweryfikowane'].includes(k)) o[k] = bezOpisow(v);
      return o;
    }
    if (Array.isArray(x)) return x.map(bezOpisow);
    return x;
  }
  const pl = (o, k, d = null) => (o && has(o, k) && o[k] !== undefined ? o[k] : d);

  function danePsa(pliki) {
    const czytaj = (n) => {
      const d = pliki['dane/psy/' + n];
      if (d === undefined) throw new Error('brak pliku dane/psy/' + n);
      return d;
    };
    const cechy = czytaj('cechy.json').cechy;
    const geny = czytaj('geny.json').geny;
    const fenotyp = czytaj('fenotyp.json').cechy;
    const schorzenia = czytaj('schorzenia.json').schorzenia;
    const alergie = bezOpisow(czytaj('alergie.json'));
    const linie = {};
    for (const l of czytaj('linie.json').linie) linie[l.id] = l.nazwa;
    const spisPelny = czytaj('spis.json').rasy;
    const grywalna = {};
    for (const r of spisPelny) grywalna[r.id] = pl(r, 'grywalna', true);
    const spis = spisPelny.map((r) => r.id).filter((id) => pliki[`dane/psy/rasy/${id}.json`] !== undefined);

    const rasy = spis.map((rid) => {
      const surowa = czytaj(`rasy/${rid}.json`);
      const karta = wczytajRase(pliki, rid);
      const nazwyW = {};
      for (const w of surowa.warianty || []) nazwyW[w.id] = w.nazwa.pl;
      const typy = {};
      const zbierzTypy = (x) => {
        if (jestObiekt(x)) {
          for (const [k, v] of Object.entries(x.typy_hodowlane || {})) typy[k] = v.nazwa.pl;
          for (const v of Object.values(x)) zbierzTypy(v);
        } else if (Array.isArray(x)) x.forEach(zbierzTypy);
      };
      zbierzTypy(surowa);
      const subs = subpopulacje(karta).map((s) => {
        const p = s.profil, w = p.wyglad;
        const c = {};
        for (const [k, v] of Object.entries(p.cechy)) c[k] = zakres(v);
        const g = {};
        for (const [k, v] of Object.entries(p.geny || {})) g[k] = v.czestosci;
        return {
          wariant: s.wariant, linia: s.linia, typ: s.typ, udzial: s.udzial,
          cechy: c, biologia: bio(p.biologia), geny: g,
          wyglad: { cechy: pl(w, 'cechy', {}), umaszczenia: pl(w, 'umaszczenia', []), uszy: pl(w, 'uszy'), ogon: pl(w, 'ogon'), znaki: pl(w, 'znaki', []) },
          zdrowie: (p.zdrowie || []).map((z) => [z.schorzenie, z.prawdopodobienstwo]),
        };
      });
      const fci = karta.fci || {};
      return {
        id: rid, grywalna: grywalna[rid], nazwa: surowa.nazwa.pl, en: pl(surowa.nazwa, 'en'),
        fci: [pl(fci, 'grupa'), pl(fci, 'sekcja'), pl(fci, 'wzorzec')],
        rodzaj_wariantow: pl(surowa, 'rodzaj_wariantow'), warianty: nazwyW, typy,
        klasyfikacja: pl(surowa, 'klasyfikacja_odmian'), subpopulacje: subs,
      };
    });
    const schor = {};
    for (const s of schorzenia) schor[s.id] = { nazwa: s.nazwa, rodzaj: s.rodzaj, dziedziczenie: pl(s, 'dziedziczenie', 'zlozone'), opis: pl(s, 'opis', '') };
    return {
      cechy: cechy.map((c) => ({ id: c.id, nazwa: c.nazwa, grupa: c.grupa, os: c.os })),
      geny: geny.map((g) => ({ id: g.id, nazwa: pl(g, 'nazwa'), allele: g.allele, domyslny: g.domyslny, letalne: pl(g, 'letalne', []) })),
      fenotyp: fenotyp.map((f) => ({ id: f.id, nazwa: f.nazwa, zrodlo: f.zrodlo, wartosci: f.wartosci })),
      alergie, schorzenia: schor, mieszance: czytaj('mieszance.json'), krzyzowki: czytaj('krzyzowki.json').krzyzowki,
      linie, rasy,
    };
  }

  globalThis.TTTSklad = { danePsa, wczytajRase, subpopulacje, rodziceKarty };
})();

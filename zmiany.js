(function () {
  'use strict';
  const FORMAT = 'ttt-zmiany/1';
  const jestObiekt = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  function rowne(a, b) {
    if (a === b) return true;
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => rowne(x, b[i]));
    if (jestObiekt(a) && jestObiekt(b)) {
      const ka = Object.keys(a);
      return ka.length === Object.keys(b).length && ka.every((k) => has(b, k) && rowne(a[k], b[k]));
    }
    return false;
  }

  const zId = (lista) => lista.length > 0 && lista.every((x) => jestObiekt(x) && (typeof x.id === 'string' || typeof x.id === 'number'))
    && new Set(lista.map((x) => x.id)).size === lista.length;

  function roznice(plik, a, b, sciezka = [], wynik = []) {
    if (rowne(a, b)) return wynik;
    if (jestObiekt(a) && jestObiekt(b)) {
      for (const k of Object.keys(a)) {
        if (!has(b, k)) wynik.push({ plik, sciezka: sciezka.concat([k]), stare: a[k] });
        else roznice(plik, a[k], b[k], sciezka.concat([k]), wynik);
      }
      for (const k of Object.keys(b)) if (!has(a, k)) wynik.push({ plik, sciezka: sciezka.concat([k]), nowe: b[k] });
      return wynik;
    }
    if (Array.isArray(a) && Array.isArray(b) && zId(a) && zId(b)) {
      const idB = new Set(b.map((x) => x.id)), idA = new Set(a.map((x) => x.id));
      const wspolneA = a.filter((x) => idB.has(x.id)).map((x) => x.id);
      const wspolneB = b.filter((x) => idA.has(x.id)).map((x) => x.id);
      if (wspolneA.join('\u0001') === wspolneB.join('\u0001')) {
        for (const x of a) if (!idB.has(x.id)) wynik.push({ plik, sciezka: sciezka.concat([{ id: x.id }]), stare: x });
        b.forEach((x, i) => {
          const krok = sciezka.concat([{ id: x.id }]);
          if (!idA.has(x.id)) wynik.push({ plik, sciezka: krok, nowe: x, po: i ? b[i - 1].id : null });
          else roznice(plik, a.find((y) => y.id === x.id), x, krok, wynik);
        });
        return wynik;
      }
    }
    wynik.push({ plik, sciezka, stare: a, nowe: b });
    return wynik;
  }

  function zestaw(oryginaly, edytowane, meta = {}) {
    const zmiany = [];
    for (const plik of Object.keys(edytowane)) {
      if (!has(oryginaly, plik)) throw new Error('nieznany plik ' + plik);
      roznice(plik, oryginaly[plik], edytowane[plik], [], zmiany);
    }
    return Object.assign({ format: FORMAT }, meta, { zmiany, uwagi: meta.uwagi || [] });
  }

  function sprawdzKsztalt(z) {
    if (!jestObiekt(z) || typeof z.plik !== 'string') throw new Error('zmiana bez pliku');
    if (!Array.isArray(z.sciezka)) throw new Error(`${z.plik}: sciezka musi być listą`);
    for (const k of z.sciezka) {
      const dobry = typeof k === 'string' || (jestObiekt(k) && Object.keys(k).join() === 'id' && (typeof k.id === 'string' || typeof k.id === 'number'));
      if (!dobry) throw new Error(`${z.plik}: zły krok ścieżki ${JSON.stringify(k)}`);
    }
    if (!has(z, 'stare') && !has(z, 'nowe')) throw new Error(`${z.plik} ${opis(z.sciezka)}: zmiana nie ma ani stare ani nowe`);
    if (has(z, 'po') && !(z.sciezka.length && jestObiekt(z.sciezka[z.sciezka.length - 1]) && !has(z, 'stare') && has(z, 'nowe'))) {
      throw new Error(`${z.plik} ${opis(z.sciezka)}: po tylko przy nowym wpisie listy`);
    }
  }

  function zastosuj(pliki, zestawZmian) {
    if (!zestawZmian || zestawZmian.format !== FORMAT || !Array.isArray(zestawZmian.zmiany)) throw new Error('to nie jest zestaw zmian ' + FORMAT);
    const wynik = {};
    for (const z of zestawZmian.zmiany) {
      sprawdzKsztalt(z);
      if (!has(pliki, z.plik)) throw new Error('nie ma pliku ' + z.plik);
      if (!has(wynik, z.plik)) wynik[z.plik] = JSON.parse(JSON.stringify(pliki[z.plik]));
      const sc = z.sciezka;
      if (!Array.isArray(sc) || !sc.length) {
        if (!has(z, 'stare') || !has(z, 'nowe') || !rowne(wynik[z.plik], z.stare)) throw new Error(`${z.plik}: inna zawartość niż w zmianie`);
        wynik[z.plik] = z.nowe;
        continue;
      }
      let rodzic = wynik[z.plik];
      for (const krok of sc.slice(0, -1)) {
        rodzic = krokDo(rodzic, krok, z);
        if (rodzic === undefined) throw new Error(`${z.plik}: nie ma ${opis(sc)}`);
      }
      const ost = sc[sc.length - 1];
      const teraz = krokDo(rodzic, ost, z);
      if (has(z, 'stare') ? !rowne(teraz, z.stare) : teraz !== undefined) throw new Error(`${z.plik} ${opis(sc)}: obecna wartość nie zgadza się ze starą w zmianie`);
      ustaw(rodzic, ost, z);
    }
    return wynik;
  }

  function krokDo(rodzic, krok, z) {
    if (jestObiekt(krok)) {
      if (!Array.isArray(rodzic)) throw new Error(`${z.plik} ${opis(z.sciezka)}: krok {id} poza listą`);
      return rodzic.find((x) => jestObiekt(x) && x.id === krok.id);
    }
    if (!jestObiekt(rodzic)) throw new Error(`${z.plik} ${opis(z.sciezka)}: krok ${krok} poza obiektem`);
    return has(rodzic, krok) ? rodzic[krok] : undefined;
  }

  function ustaw(rodzic, krok, z) {
    if (jestObiekt(krok)) {
      const i = rodzic.findIndex((x) => jestObiekt(x) && x.id === krok.id);
      if (!has(z, 'nowe')) { rodzic.splice(i, 1); return; }
      if (i >= 0) { rodzic[i] = z.nowe; return; }
      const po = has(z, 'po') ? z.po : null;
      const j = po === null ? 0 : rodzic.findIndex((x) => jestObiekt(x) && x.id === po) + 1;
      if (po !== null && j === 0) throw new Error(`${z.plik} ${opis(z.sciezka)}: nie ma wpisu ${po}, po którym ma stać nowy`);
      rodzic.splice(j, 0, z.nowe);
      return;
    }
    if (!has(z, 'nowe')) delete rodzic[krok];
    else rodzic[krok] = z.nowe;
  }

  const opis = (sciezka) => (sciezka || []).map((k) => (jestObiekt(k) ? `[${k.id}]` : k)).join('.');

  const ZNACZNIK = /<\s*[A-Za-z!\/?][^<>]*>?/g;
  function znaczniki(pliki, zestawZmian) {
    const wynik = [], tekst = {};
    const zbierz = (v, out) => {
      if (typeof v === 'string') out.push(v);
      else if (Array.isArray(v)) v.forEach((x) => zbierz(x, out));
      else if (jestObiekt(v)) for (const k of Object.keys(v)) { out.push(k); zbierz(v[k], out); }
    };
    for (const z of (zestawZmian && Array.isArray(zestawZmian.zmiany)) ? zestawZmian.zmiany : []) {
      if (!jestObiekt(z)) continue;
      const teksty = [];
      zbierz(z.nowe, teksty); zbierz(z.sciezka, teksty);
      if (!has(tekst, z.plik)) tekst[z.plik] = has(pliki, z.plik) ? JSON.stringify(pliki[z.plik]) : '';
      for (const t of teksty) for (const m of t.match(ZNACZNIK) || []) if (!tekst[z.plik].includes(m)) wynik.push(m);
    }
    return wynik;
  }

  globalThis.TTTZmiany = { FORMAT, roznice, zestaw, zastosuj, opis, rowne, znaczniki };
})();

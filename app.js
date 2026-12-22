{
  const $ = (id) => document.getElementById(id);
  const Z = globalThis.TTTZmiany;
  const KLUCZ = 'ttt-strona-testowa/v1';
  const jestObiekt = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  const kopia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const krotko = (v, n = 120) => { const s = v === undefined ? '—' : JSON.stringify(v); return s.length > n ? s.slice(0, n) + '…' : s; };

  function h(tag, attrs, ...dzieci) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (k === 'value') e.value = v;
      else if (k === 'checked') e.checked = !!v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const d of dzieci.flat()) if (d !== null && d !== undefined && d !== false) e.append(d instanceof Node ? d : String(d));
    return e;
  }

  let D = null;                 // zrodla.json
  let oryg = {};                // original files
  let edyt = {};                // edited copies of touched files
  let uwagi = [];               // comments: {plik, sciezka, tekst}
  let zestaw = null;            // current change set (cached)
  let wybor = { plik: null, kolekcja: null, id: null, tryb: 'form' };
  let podpisGeneratorow = null; // change set the generators last got
  let daneRamek = {};           // what the preview frames get: {pies, ludzie, imiona}
  let imionaPsow = null;        // dog names (pies/imiona.json), loaded by the page
  const sortowanie = {};
  let ostatnia = null;          // last edited place, so the quick test shows the value being edited

  const plik = (p) => (p in edyt ? edyt[p] : oryg[p]);
  const doEdycji = (p) => { if (!(p in edyt)) edyt[p] = kopia(oryg[p]); return edyt[p]; };
  const kolekcjeW = (d) => (jestObiekt(d) ? Object.keys(d).filter((k) => Array.isArray(d[k]) && d[k].length && d[k].every((x) => jestObiekt(x) && 'id' in x)) : []);
  const nazwaWpisu = (x) => {
    if (!jestObiekt(x)) return '';
    const n = x.nazwa;
    return typeof n === 'string' ? n : jestObiekt(n) ? n.pl || n.en || '' : '';
  };
  const ETYKIETY = {
    'dane/psy/sprzet.json': 'Sprzęt', 'dane/psy/jedzenie.json': 'Jedzenie', 'dane/psy/pakiety.json': 'Pakiety (podstawa i dodatki)',
    'dane/psy/cechy.json': 'Cechy psa', 'dane/psy/geny.json': 'Geny', 'dane/psy/fenotyp.json': 'Wygląd (fenotyp)',
    'dane/psy/schorzenia.json': 'Schorzenia', 'dane/psy/alergie.json': 'Alergie', 'dane/psy/mieszance.json': 'Mieszańce',
    'dane/psy/krzyzowki.json': 'Krzyżówki', 'dane/psy/linie.json': 'Linie', 'dane/psy/fci.json': 'Grupy FCI',
    'dane/psy/spis.json': 'Spis ras', 'dane/ludzie/klienci.json': 'Reguły klientów', 'dane/ludzie/cechy.json': 'Cechy ludzi',
    'dane/ludzie/style.json': 'Style rozmowy', 'dane/ludzie/role.json': 'Role', 'dane/ludzie/drzewko.json': 'Drzewko gracza',
    'dane/ludzie/postacie.json': 'Postacie', 'dane/ludzie/imiona.json': 'Imiona ludzi', 'dane/ludzie/nazwiska.json': 'Nazwiska',
  };
  const etykieta = (p) => {
    if (ETYKIETY[p]) return ETYKIETY[p];
    if (p.startsWith('dane/psy/rasy/')) return nazwaWpisu(oryg[p]) || p.slice(14, -5);
    if (p.startsWith('dane/ludzie/profile/')) return 'Profil: ' + (oryg[p].nazwa || p.slice(20, -5));
    return p.replace(/^dane\//, '');
  };
  const GRUPY = [
    ['Sprzęt i jedzenie', (p) => /dane\/psy\/(sprzet|jedzenie|pakiety)\.json$/.test(p)],
    ['Rasy', (p) => p.startsWith('dane/psy/rasy/')],
    ['Model psa', (p) => p.startsWith('dane/psy/')],
    ['Ludzie i klienci', (p) => p.startsWith('dane/ludzie/')],
    ['Inne', () => true],
  ];

  function przelicz() {
    if (!D) return zestaw;
    zestaw = Z.zestaw(oryg, edyt, { baza: D.baza, autor: $('autor').value.trim(), notatka: $('notatka').value.trim(),
      utworzono: new Date().toISOString(), uwagi });
    const n = zestaw.zmiany.length + uwagi.length;
    $('licznik').textContent = n;
    $('licznik').classList.toggle('ma', n > 0);
    const ta = $('tekst-zestawu');
    if (ta && !ta.hidden) ta.value = JSON.stringify(zestaw, null, 1);
    return zestaw;
  }
  const stan = () => ({ baza: D && D.baza, zmiany: zestaw ? zestaw.zmiany : [], uwagi, autor: $('autor').value, notatka: $('notatka').value });
  function zapisz() {
    if (!D) return;
    przelicz();
    try { localStorage.setItem(KLUCZ, JSON.stringify(stan())); } catch (e) { /* no storage: edits last this visit */ }
    proba.poZmianie();
  }
  function odtworz(s) {
    if (!s || !Array.isArray(s.zmiany)) return;
    $('autor').value = s.autor || '';
    $('notatka').value = s.notatka || '';
    uwagi = Array.isArray(s.uwagi) ? s.uwagi : [];
    try {
      edyt = Z.zastosuj(oryg, { format: Z.FORMAT, zmiany: s.zmiany });
      if (s.zmiany.length) komunikat(`Przywrócono twoje zmiany (${s.zmiany.length}).`, 'ok');
    } catch (e) {
      edyt = {};
      $('wklej').value = JSON.stringify({ format: Z.FORMAT, baza: s.baza, zmiany: s.zmiany, uwagi }, null, 1);
      komunikat('Dane gry zmieniły się od twojej ostatniej wizyty i zapisanych zmian nie da się nałożyć (' + e.message + '). Są w polu „Wczytaj zestaw” w zakładce Twoje zmiany: skopiuj je i wyślij.', 'blad');
    }
  }
  function komunikat(tekst, rodzaj) {
    $('pasek').replaceChildren(h('span', { class: rodzaj }, tekst));
  }

  function doGeneratorow() {
    przelicz();
    const podpis = JSON.stringify(zestaw.zmiany);
    if (podpis === podpisGeneratorow) return;
    const pliki = Object.assign({}, oryg, edyt);
    const dane = { imiona: imionaPsow };
    const bledy = [];
    try { dane.pies = globalThis.TTTSklad.danePsa(pliki); } catch (e) { bledy.push('Generator psów: ' + e.message); }
    try { dane.ludzie = globalThis.TTTLudzie.daneLudzi(pliki, D.sprzet_dostepny); } catch (e) { bledy.push('Generator klientów: ' + e.message); }
    daneRamek = dane;
    podpisGeneratorow = podpis;
    for (const f of document.querySelectorAll('.ramka iframe')) {
      try { f.contentWindow.location.reload(); } catch (e) { f.src = f.getAttribute('src'); }
    }
    if (bledy.length) komunikat('Te zmiany psują składanie danych, generator używa danych bez nich. ' + bledy.join(' '), 'blad');
    else if (zestaw.zmiany.length) komunikat(`Generatory używają danych gry z twoimi zmianami (${zestaw.zmiany.length}). Wylosuj ponownie, żeby zobaczyć efekt.`, 'ok');
    else $('pasek').replaceChildren();
  }

  const ZAKLADKI = ['pies', 'klient', 'dane', 'zmiany'];
  function pokaz() {
    const z = ZAKLADKI.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'pies';
    for (const n of ZAKLADKI) $('z-' + n).hidden = n !== z;
    for (const a of document.querySelectorAll('#zakladki a')) a.setAttribute('aria-current', a.dataset.z === z ? 'page' : 'false');
    if (!D) return;
    if (z === 'pies' || z === 'klient') {
      doGeneratorow();
      const r = $('z-' + z);
      if (!r.firstChild) r.append(h('iframe', { src: z + '/index.html', title: z === 'pies' ? 'Generator psów' : 'Generator klientów' }));
    }
    if (z === 'dane' && !wybor.plik) rysujListe();
    if (z === 'zmiany') rysujZmiany();
  }

  function rysujListe() {
    const zmienione = new Map();
    for (const z of (zestaw || przelicz()).zmiany) zmienione.set(z.plik, (zmienione.get(z.plik) || 0) + 1);
    const pliki = Object.keys(oryg);
    const uzyte = new Set();
    const lista = [];
    for (const [nazwa, test] of GRUPY) {
      const tu = pliki.filter((p) => !uzyte.has(p) && test(p));
      if (!tu.length) continue;
      tu.forEach((p) => uzyte.add(p));
      tu.sort((a, b) => etykieta(a).localeCompare(etykieta(b), 'pl'));
      lista.push(h('h3', null, nazwa));
      for (const p of tu) {
        const kol = kolekcjeW(oryg[p]);
        const ile = kol.length && !p.startsWith('dane/psy/rasy/') ? kol.reduce((s, k) => s + plik(p)[k].length, 0) : null;
        lista.push(h('button', { 'aria-current': p === wybor.plik ? 'true' : 'false', onclick: () => wybierz(p) },
          h('span', null, etykieta(p)),
          zmienione.get(p) ? h('small', { class: 'zm' }, `${zmienione.get(p)} zm.`) : ile !== null ? h('small', null, ile) : null));
      }
    }
    $('lista').replaceChildren(...lista);
  }

  function szukaj() {
    const q = $('szukaj').value.trim().toLowerCase();
    if (q.length < 2) { $('wyniki').replaceChildren(); return; }
    const wyniki = [];
    for (const p of Object.keys(oryg)) {
      const d = plik(p);
      if (etykieta(p).toLowerCase().includes(q)) wyniki.push([p, null, null, etykieta(p), 'plik']);
      for (const k of kolekcjeW(d)) {
        for (const x of d[k]) {
          if (wyniki.length > 60) break;
          if (JSON.stringify(x).toLowerCase().includes(q)) wyniki.push([p, k, x.id, nazwaWpisu(x) || String(x.id), etykieta(p) + ' · ' + k]);
        }
      }
    }
    $('wyniki').replaceChildren(...(wyniki.length ? wyniki.slice(0, 60).map(([p, k, id, n, gdzie]) =>
      h('button', { onclick: () => wybierz(p, k, id) }, h('span', null, n), h('small', null, gdzie))) : [h('p', { class: 'mniej' }, 'Nic nie znaleziono.')]));
  }

  function wybierz(p, kolekcja = null, id = null) {
    const kol = kolekcjeW(plik(p));
    wybor = { plik: p, kolekcja: kolekcja || (p.startsWith('dane/psy/rasy/') ? null : kol[kol.length - 1] || null), id, tryb: wybor.tryb === 'json' && wybor.plik === p ? 'json' : 'form' };
    if (location.hash !== '#dane') location.hash = 'dane';
    rysujListe();
    rysujEdytor();
    $('edytor').scrollIntoView({ block: 'start' });
  }

  function orygDla(p, sciezka) {
    let o = oryg[p], t = plik(p);
    for (const k of sciezka) {
      if (o === undefined) return undefined;
      if (Array.isArray(t) && typeof k === 'number' && jestObiekt(t[k]) && 'id' in t[k] && Array.isArray(o)) {
        const id = t[k].id;
        o = o.find((x) => jestObiekt(x) && x.id === id);
      } else o = jestObiekt(o) || Array.isArray(o) ? o[k] : undefined;
      t = t === undefined || t === null ? undefined : t[k];
    }
    return o;
  }
  const wartoscW = (d, sciezka) => sciezka.reduce((x, k) => (x === undefined || x === null ? undefined : x[k]), d);
  function ustaw(p, sciezka, v) {
    const d = doEdycji(p);
    const rodzic = wartoscW(d, sciezka.slice(0, -1));
    ostatnia = { plik: p, sciezka };
    rodzic[sciezka[sciezka.length - 1]] = v;
    poEdycji();
  }
  function poEdycji() {
    zapisz();
    rysujListe();
    odswiezTabele();
  }

  const plikiGry = (edytowane) => (edytowane ? Object.assign({}, oryg, edyt) : oryg);
  const proba = globalThis.TTTPanelProby({
    box: $('proba'), h, pliki: plikiGry, ostatnia: () => ostatnia,
    podpis: () => (przelicz().zmiany.length ? JSON.stringify(zestaw.zmiany) : ''),
    zrodlo: (edytowane) => { const pliki = plikiGry(edytowane); return { pies: () => globalThis.TTTSklad.danePsa(pliki), ludzie: () => globalThis.TTTLudzie.daneLudzi(pliki, D.sprzet_dostepny), imiona: imionaPsow }; },
  });

  function rysujEdytor() {
    const p = wybor.plik;
    if (!p) return;
    proba.pokaz(p);
    const d = plik(p);
    const kol = kolekcjeW(d);
    const elementy = [];
    elementy.push(h('div', { class: 'naglowek' },
      h('div', null, h('h2', null, etykieta(p)), h('div', { class: 'sciezka' }, p)),
      h('div', { class: 'akcje' },
        h('button', { class: 'maly', 'aria-pressed': String(wybor.tryb === 'form'), onclick: () => { wybor.tryb = 'form'; rysujEdytor(); } }, 'Formularz'),
        h('button', { class: 'maly', 'aria-pressed': String(wybor.tryb === 'json'), onclick: () => { wybor.tryb = 'json'; rysujEdytor(); } }, 'JSON'),
        h('button', { class: 'maly', onclick: (e) => komentarz(e.target.closest('.naglowek'), p, []) }, 'Komentarz do pliku'))));
    if (jestObiekt(d) && typeof d.opis === 'string') {
      elementy.push(h('details', { class: 'opis' }, h('summary', null, 'Opis pliku'), h('p', null, d.opis)));
    }
    elementy.push(listaKomentarzy(p, []));
    if (wybor.tryb === 'json') {
      const sciezka = wybor.kolekcja && wybor.id !== null ? [wybor.kolekcja, plik(p)[wybor.kolekcja].findIndex((x) => x.id === wybor.id)] : [];
      elementy.push(edytorJson(p, sciezka[1] === -1 ? [] : sciezka));
    } else if (kol.length && !p.startsWith('dane/psy/rasy/')) {
      const reszta = Object.keys(d).filter((k) => !kol.includes(k));
      elementy.push(h('div', { class: 'kolekcje', role: 'group', 'aria-label': 'Części pliku' },
        kol.map((k) => h('button', { class: 'maly', 'aria-pressed': String(wybor.kolekcja === k), onclick: () => { wybor.kolekcja = k; wybor.id = null; rysujEdytor(); } }, `${k} (${d[k].length})`)),
        reszta.length ? h('button', { class: 'maly', 'aria-pressed': String(wybor.kolekcja === null), onclick: () => { wybor.kolekcja = null; wybor.id = null; rysujEdytor(); } }, 'pozostałe pola') : null));
      if (wybor.kolekcja && kol.includes(wybor.kolekcja)) {
        elementy.push(h('input', { id: 'filtr', type: 'search', placeholder: `Filtruj ${wybor.kolekcja}…`, 'aria-label': 'Filtruj wpisy', oninput: odswiezTabele }));
        elementy.push(h('div', { class: 'tabela', id: 'tabela-wpisow' }));
        elementy.push(h('div', { id: 'wpis' }));
      } else {
        const sam = h('div', { class: 'drzewo' });
        for (const k of reszta) sam.append(pole(p, [k], 0));
        elementy.push(sam);
      }
    } else {
      const drzewo = h('div', { class: 'drzewo' });
      for (const k of Object.keys(d)) drzewo.append(pole(p, [k], 0));
      elementy.push(drzewo);
    }
    $('edytor').replaceChildren(...elementy);
    if ($('tabela-wpisow')) { odswiezTabele(); rysujWpis(); }
  }

  function edytorJson(p, sciezka) {
    const v = wartoscW(plik(p), sciezka);
    const ta = h('textarea', { rows: 24, spellcheck: 'false', 'aria-label': 'JSON' });
    ta.value = JSON.stringify(v, null, 1);
    const blad = h('p', { class: 'blad-json', role: 'status' });
    return h('div', null,
      h('p', { class: 'mniej' }, sciezka.length ? `Wpis ${wartoscW(plik(p), sciezka).id} jako JSON.` : 'Cały plik jako JSON. Zmiany w kluczach i nowe pola tylko tutaj.'),
      ta, blad,
      h('div', { class: 'przyciski' }, h('button', { class: 'go', onclick: () => {
        let nowa;
        try { nowa = JSON.parse(ta.value); } catch (e) { blad.textContent = 'To nie jest poprawny JSON: ' + e.message; return; }
        if (sciezka.length) ustaw(p, sciezka, nowa);
        else { edyt[p] = nowa; poEdycji(); }
        blad.textContent = 'Zapisano.';
      } }, 'Zastosuj JSON')));
  }

  function kolumny(lista) {
    const ile = {};
    for (const x of lista) for (const [k, v] of Object.entries(x)) {
      if (['id', 'nazwa', 'opis', 'zrodla', 'zweryfikowane'].includes(k)) continue;
      if (v === null || typeof v !== 'object' || (jestObiekt(v) && (v.pl || 'typowo' in v))) ile[k] = (ile[k] || 0) + 1;
    }
    return Object.keys(ile).sort((a, b) => ile[b] - ile[a]).slice(0, 7);
  }
  const komorka = (v) => {
    if (v === undefined || v === null) return '';
    if (jestObiekt(v)) return v.pl !== undefined ? v.pl : 'typowo' in v ? `${v.min}–${v.typowo}–${v.max}` : '{…}';
    if (Array.isArray(v)) return `[${v.length}]`;
    return String(v);
  };
  function odswiezTabele() {
    const t = $('tabela-wpisow');
    if (!t || !wybor.kolekcja) return;
    const p = wybor.plik, k = wybor.kolekcja;
    const lista = plik(p)[k] || [];
    const orygMapa = new Map((oryg[p][k] || []).map((x) => [x.id, x]));
    const maNazwe = lista.some((x) => nazwaWpisu(x));
    const kol = kolumny(lista);
    const q = (($('filtr') || {}).value || '').trim().toLowerCase();
    let wiersze = lista.filter((x) => !q || JSON.stringify(x).toLowerCase().includes(q));
    const s = sortowanie[p + k];
    if (s) {
      const wart = (x) => (s.k === 'nazwa' ? nazwaWpisu(x) : komorka(x[s.k]));
      wiersze = wiersze.slice().sort((a, b) => {
        const x = wart(a), y = wart(b), nx = Number(x), ny = Number(y);
        const r = x !== '' && y !== '' && !isNaN(nx) && !isNaN(ny) ? nx - ny : String(x).localeCompare(String(y), 'pl');
        return s.dir * r;
      });
    }
    const naglowki = ['id'].concat(maNazwe ? ['nazwa'] : [], kol);
    const sortuj = (kk) => { const o = sortowanie[p + k]; sortowanie[p + k] = { k: kk, dir: o && o.k === kk ? -o.dir : 1 }; odswiezTabele(); };
    const tabela = h('table', null,
      h('thead', null, h('tr', null, naglowki.map((n) => h('th', { scope: 'col', 'aria-sort': 'none', tabindex: '0', onclick: () => sortuj(n), onkeydown: (e) => { if (e.key === 'Enter') sortuj(n); } }, n)))),
      h('tbody', null, wiersze.map((x) => {
        const o = orygMapa.get(x.id);
        const klasa = !o ? 'nowy' : Z.rowne(o, x) ? '' : 'zmieniony';
        return h('tr', { class: klasa, 'aria-selected': String(x.id === wybor.id), tabindex: '0',
          onclick: () => { wybor.id = x.id; odswiezTabele(); rysujWpis(); $('wpis').scrollIntoView({ block: 'nearest' }); },
          onkeydown: (e) => { if (e.key === 'Enter') { wybor.id = x.id; odswiezTabele(); rysujWpis(); } } },
          h('td', null, String(x.id)), maNazwe ? h('td', null, nazwaWpisu(x)) : null,
          kol.map((c) => h('td', { class: typeof x[c] === 'number' ? 'liczba' : '' }, komorka(x[c]))));
      })));
    t.replaceChildren(tabela);
    const usuniete = [...orygMapa.keys()].filter((id) => !lista.some((x) => x.id === id));
    if (usuniete.length) t.append(h('p', { class: 'mniej', style: 'padding:6px 10px' }, 'Usunięte: ' + usuniete.join(', ')));
  }

  function rysujWpis() {
    const box = $('wpis');
    if (!box) return;
    const p = wybor.plik, k = wybor.kolekcja;
    const lista = plik(p)[k];
    const i = lista.findIndex((x) => x.id === wybor.id);
    if (i < 0) { box.replaceChildren(h('p', { class: 'mniej' }, 'Kliknij wiersz, żeby zobaczyć i zmienić wpis. Kolumny sortują się po kliknięciu.')); return; }
    const x = lista[i];
    const o = (oryg[p][k] || []).find((y) => y.id === x.id);
    let potwierdz = false;
    const nowyId = h('input', { placeholder: 'id nowego wpisu', 'aria-label': 'id nowego wpisu', hidden: true });
    const akcje = h('div', { class: 'akcje' },
      h('button', { class: 'maly', onclick: (e) => {
        if (nowyId.hidden) { nowyId.hidden = false; nowyId.value = x.id + '_2'; nowyId.focus(); e.target.textContent = 'Dodaj kopię'; return; }
        const id = nowyId.value.trim();
        if (!id || lista.some((y) => y.id === id)) { nowyId.classList.add('zle'); return; }
        const d = doEdycji(p);
        d[k].splice(i + 1, 0, Object.assign(kopia(x), { id }));
        wybor.id = id; poEdycji(); rysujWpis();
      } }, 'Duplikuj jako nowy'), nowyId,
      o && !Z.rowne(o, x) ? h('button', { class: 'maly', onclick: () => { ustaw(p, [k, i], kopia(o)); rysujWpis(); } }, 'Cofnij zmiany wpisu') : null,
      h('button', { class: 'maly uwaga', onclick: (e) => {
        if (!potwierdz) { potwierdz = true; e.target.textContent = 'Na pewno usunąć?'; return; }
        doEdycji(p)[k].splice(i, 1); wybor.id = null;
        if (!o) uwagi = uwagi.filter((u) => !(u.plik === p && u.sciezka[0] === k && u.sciezka[1] && u.sciezka[1].id === x.id));
        poEdycji(); rysujWpis();
      } }, 'Usuń wpis'),
      h('button', { class: 'maly', onclick: (e) => komentarz(e.target.closest('.wpis'), p, [k, { id: x.id }]) }, 'Komentarz'));
    const drzewo = h('div', { class: 'drzewo' });
    for (const kk of Object.keys(x)) drzewo.append(pole(p, [k, i, kk], 1));
    box.replaceChildren(h('div', { class: 'wpis' },
      h('h3', null, (nazwaWpisu(x) || x.id) + (o ? '' : ' (nowy)')), h('div', { class: 'sciezka' }, `${k} › ${x.id}`),
      akcje, listaKomentarzy(p, [k, { id: x.id }]), drzewo));
  }

  const jestZakres = (v) => jestObiekt(v) && typeof v.min === 'number' && typeof v.typowo === 'number' && typeof v.max === 'number';
  const proste = (v) => v === null || typeof v !== 'object';

  function pole(p, sciezka, glebia) {
    const v = wartoscW(plik(p), sciezka);
    const o = orygDla(p, sciezka);
    const zm = !Z.rowne(v, o);
    const klucz = String(sciezka[sciezka.length - 1]);
    if (jestZakres(v)) return poleZakresu(p, sciezka, v, o, zm, klucz);
    if (proste(v)) return poleProste(p, sciezka, v, o, zm, klucz);
    if (Array.isArray(v) && v.length <= 8 && v.every((x) => typeof x === 'number' || typeof x === 'string')) {
      const odswiezPole = () => wiersz.replaceWith(pole(p, sciezka, glebia));
      const wiersz = h('div', { class: 'pole' + (zm ? ' zm' : '') }, h('span', { class: 'klucz' }, klucz),
        h('div', { class: 'wartosc liczby' }, v.map((x, j) => wejscie(p, sciezka.concat([j]), x, `${klucz} ${j + 1}`)),
          h('button', { class: 'cofnij', title: 'Dodaj element', 'aria-label': 'Dodaj element', onclick: () => { doEdycji(p); const a = wartoscW(edyt[p], sciezka); a.push(kopia(a[a.length - 1] ?? '')); poEdycji(); odswiezPole(); } }, '+'),
          v.length ? h('button', { class: 'cofnij', title: 'Usuń ostatni', 'aria-label': 'Usuń ostatni element', onclick: () => { doEdycji(p); wartoscW(edyt[p], sciezka).pop(); poEdycji(); odswiezPole(); } }, '−') : null),
        zm ? przyciskCofnij(p, sciezka, o) : h('span'));
      return wiersz;
    }
    const ile = Array.isArray(v) ? v.length : Object.keys(v).length;
    const podpis = jestObiekt(v) ? nazwaWpisu(v) || (v.schorzenie ?? v.id ?? '') : '';
    const otwarta = glebia === 0 && ile <= 12;
    const det = h('details', { class: 'grupa' + (zm ? ' zm' : ''), open: otwarta },
      h('summary', null, klucz + ' ', h('small', null, (Array.isArray(v) ? `[${ile}]` : `{${ile}}`) + (podpis ? ' ' + podpis : '') + (zm ? ' · zmienione' : ''))));
    const rysuj = () => {
      if (det.dataset.gotowe) return;
      det.dataset.gotowe = '1';
      const teraz = wartoscW(plik(p), sciezka);
      const klucze = Array.isArray(teraz) ? teraz.map((_, j) => j) : Object.keys(teraz);
      for (const kk of klucze) {
        const wiersz = pole(p, sciezka.concat([kk]), glebia + 1);
        if (Array.isArray(teraz)) {
          wiersz.append(h('button', { class: 'cofnij', title: 'Usuń element', 'aria-label': 'Usuń element ' + kk, onclick: () => { doEdycji(p); wartoscW(edyt[p], sciezka).splice(kk, 1); poEdycji(); odswiezPole(); } }, '×'));
        }
        det.append(wiersz);
      }
      if (Array.isArray(teraz)) {
        det.append(h('div', { class: 'akcje' }, h('button', { class: 'maly', onclick: () => {
          doEdycji(p);
          const a = wartoscW(edyt[p], sciezka);
          const nowy = a.length ? kopia(a[a.length - 1]) : '';
          if (jestObiekt(nowy) && 'id' in nowy) nowy.id = String(nowy.id) + '_nowy';
          a.push(nowy); poEdycji(); odswiezPole();
        } }, '+ dodaj element (kopia ostatniego)')));
      }
      if (zm) det.append(h('div', { class: 'akcje' }, przyciskCofnij(p, sciezka, o, 'Cofnij całą grupę')));
    };
    if (otwarta) rysuj(); else det.addEventListener('toggle', rysuj, { once: true });
    const odswiezPole = () => { const n = pole(p, sciezka, glebia); if (n.tagName === 'DETAILS') n.open = true; det.replaceWith(n); n.querySelector('summary')?.focus(); };
    return det;
  }

  function przyciskCofnij(p, sciezka, o, tekst = '↺') {
    return h('button', { class: 'cofnij', title: 'Przywróć wartość z gry', 'aria-label': 'Przywróć wartość z gry', onclick: (e) => {
      const el = e.target.closest('.pole, details');
      if (o === undefined) { doEdycji(p); const r = wartoscW(edyt[p], sciezka.slice(0, -1)); if (Array.isArray(r)) r.splice(sciezka[sciezka.length - 1], 1); else delete r[sciezka[sciezka.length - 1]]; poEdycji(); rysujEdytor(); return; }
      ustaw(p, sciezka, kopia(o));
      const n = pole(p, sciezka, 1);
      el.replaceWith(n);
    } }, tekst);
  }

  function wejscie(p, sciezka, v, etyk) {
    if (typeof v === 'boolean') {
      return h('input', { type: 'checkbox', checked: v, 'aria-label': etyk, onchange: (e) => { ustaw(p, sciezka, e.target.checked); oznacz(e.target, p, sciezka); } });
    }
    if (typeof v === 'number') {
      return h('input', { type: 'number', step: 'any', value: String(v), 'aria-label': etyk, onchange: (e) => {
        const n = Number(e.target.value);
        if (e.target.value.trim() === '' || !isFinite(n)) { e.target.classList.add('zle'); return; }
        e.target.classList.remove('zle'); ustaw(p, sciezka, n); oznacz(e.target, p, sciezka);
      } });
    }
    if (v === null) {
      return h('input', { value: '', placeholder: 'brak (null)', 'aria-label': etyk, onchange: (e) => {
        let n = e.target.value.trim();
        if (n === '' || n === 'null') n = null; else { try { n = JSON.parse(n); } catch (er) { /* plain text */ } }
        ustaw(p, sciezka, n); oznacz(e.target, p, sciezka);
      } });
    }
    const dlugi = String(v).length > 70 || sciezka[sciezka.length - 1] === 'opis';
    return h(dlugi ? 'textarea' : 'input', { value: String(v), rows: dlugi ? Math.min(8, Math.ceil(String(v).length / 90) + 1) : undefined, 'aria-label': etyk,
      style: dlugi ? 'font:15px/1.45 Inter,sans-serif' : undefined,
      onchange: (e) => { ustaw(p, sciezka, e.target.value); oznacz(e.target, p, sciezka); } });
  }
  function oznacz(el, p, sciezka) {
    const w = el.closest('.pole');
    if (w) w.classList.toggle('zm', !Z.rowne(wartoscW(plik(p), sciezka), orygDla(p, sciezka)));
  }

  function poleProste(p, sciezka, v, o, zm, klucz) {
    return h('div', { class: 'pole' + (zm ? ' zm' : '') }, h('label', null, klucz),
      h('div', { class: 'wartosc' }, wejscie(p, sciezka, v, klucz), zm ? h('small', { class: 'mniej' }, 'w grze: ' + krotko(o, 80)) : null),
      zm ? przyciskCofnij(p, sciezka, o) : h('span'));
  }

  function poleZakresu(p, sciezka, v, o, zm, klucz) {
    const pasek = h('div', { class: 'pasek-zakresu', 'aria-hidden': 'true' });
    const rysujPasek = () => {
      const t = wartoscW(plik(p), sciezka);
      const sk = (x) => Math.max(0, Math.min(100, x <= 100 && t.max <= 100 ? x : (x / Math.max(t.max, 1)) * 100));
      pasek.replaceChildren(h('i', { style: `left:${sk(t.min)}%;width:${Math.max(1, sk(t.max) - sk(t.min))}%` }), h('b', { style: `left:calc(${sk(t.typowo)}% - 2px)` }));
    };
    rysujPasek();
    const liczba = (k) => h('label', { class: 'mniej' }, h('small', null, k + ' '), (() => {
      const e = wejscie(p, sciezka.concat([k]), v[k], `${klucz} ${k}`);
      e.addEventListener('change', () => { rysujPasek(); oznacz(e, p, sciezka); });
      return e;
    })());
    const inne = Object.keys(v).filter((k) => !['min', 'typowo', 'max'].includes(k));
    const wiecej = h('details', { class: 'grupa' }, h('summary', null, h('small', null, (v.zrodla || []).join(', ') || 'źródła')));
    wiecej.addEventListener('toggle', () => { if (!wiecej.dataset.gotowe) { wiecej.dataset.gotowe = 1; for (const k of inne) wiecej.append(pole(p, sciezka.concat([k]), 2)); } }, { once: true });
    return h('div', { class: 'pole' + (zm ? ' zm' : '') }, h('span', { class: 'klucz' }, klucz),
      h('div', { class: 'wartosc' }, h('div', { class: 'zakres' }, liczba('min'), liczba('typowo'), liczba('max'), pasek),
        zm ? h('small', { class: 'mniej' }, `w grze: ${o ? `${o.min}–${o.typowo}–${o.max}` : 'brak'}`) : null, inne.length ? wiecej : null),
      zm ? przyciskCofnij(p, sciezka, o) : h('span'));
  }

  const tenSam = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function listaKomentarzy(p, sciezka) {
    const moje = uwagi.filter((u) => u.plik === p && tenSam(u.sciezka, sciezka));
    return h('div', { class: 'komentarze' }, moje.map((u) => h('div', { class: 'komentarz' }, u.tekst, ' ',
      h('button', { class: 'cofnij', onclick: () => { uwagi = uwagi.filter((x) => x !== u); zapisz(); rysujEdytor(); } }, 'usuń'))));
  }
  function komentarz(gdzie, p, sciezka) {
    if (!gdzie || gdzie.querySelector('.nowy-komentarz')) return;
    const ta = h('textarea', { rows: 3, placeholder: 'Co tu jest nie tak albo co sprawdzić? Komentarz trafi do zestawu zmian.', 'aria-label': 'Komentarz', style: 'font:15px Inter,sans-serif' });
    const box = h('div', { class: 'nowy-komentarz formularz' }, ta, h('div', { class: 'akcje' },
      h('button', { class: 'maly go', onclick: () => { const t = ta.value.trim(); if (t) { uwagi.push({ plik: p, sciezka, tekst: t }); zapisz(); } rysujEdytor(); } }, 'Dodaj komentarz'),
      h('button', { class: 'maly', onclick: () => box.remove() }, 'Anuluj')));
    gdzie.after(box);
    ta.focus();
  }

  function rysujZmiany() {
    przelicz();
    const zm = zestaw.zmiany;
    const grupy = new Map();
    zm.forEach((z, i) => { if (!grupy.has(z.plik)) grupy.set(z.plik, []); grupy.get(z.plik).push([z, i]); });
    const elementy = [];
    if (!zm.length && !uwagi.length) elementy.push(h('p', { class: 'mniej' }, 'Nie masz jeszcze zmian. Zmień coś w zakładce Dane albo dodaj komentarz.'));
    for (const [p, lista] of grupy) {
      elementy.push(h('div', { class: 'plik-zmian' }, h('h3', null, etykieta(p) + ' ', h('small', { class: 'mniej' }, p)),
        lista.map(([z, i]) => h('div', { class: 'zmiana' },
          h('div', { class: 'gdzie' }, Z.opis(z.sciezka) || '(cały plik)'),
          h('div', { class: 'co' }, 'stare' in z ? h('del', null, krotko(z.stare)) : h('em', { class: 'mniej' }, 'nowe'), ' → ',
            'nowe' in z ? h('ins', null, krotko(z.nowe)) : h('em', { class: 'mniej' }, 'usunięte')),
          h('button', { class: 'maly', onclick: () => cofnijZmiane(i) }, 'Cofnij')))));
    }
    if (uwagi.length) {
      elementy.push(h('div', { class: 'plik-zmian' }, h('h3', null, 'Komentarze'), uwagi.map((u) => h('div', { class: 'zmiana' },
        h('div', { class: 'gdzie' }, etykieta(u.plik) + ' ' + Z.opis(u.sciezka)), h('div', { class: 'co' }, u.tekst),
        h('button', { class: 'maly', onclick: () => { uwagi = uwagi.filter((x) => x !== u); zapisz(); rysujZmiany(); } }, 'Usuń')))));
    }
    $('lista-zmian').replaceChildren(...elementy);
  }
  function cofnijZmiane(i) {
    const reszta = zestaw.zmiany.filter((_, j) => j !== i);
    try { edyt = Z.zastosuj(oryg, { format: Z.FORMAT, zmiany: reszta }); }
    catch (e) { komunikat('Tej zmiany nie da się cofnąć osobno (' + e.message + '). Cofnij ją w zakładce Dane.', 'blad'); return; }
    zapisz(); rysujZmiany(); if (wybor.plik) { rysujListe(); rysujEdytor(); }
  }

  function tekstZestawu() { return JSON.stringify(przelicz(), null, 1); }

  function wlaczPrzyciski() {
    $('kopiuj').addEventListener('click', async () => {
      if (!D) return;
      const t = tekstZestawu();
      const n = zestaw.zmiany.length, u = uwagi.length;
      if (!n && !u) { $('kopiowanie').textContent = 'Nie ma czego kopiować: brak zmian i komentarzy.'; return; }
      try {
        await navigator.clipboard.writeText(t);
        $('kopiowanie').textContent = `Skopiowano ${n} zmian i ${u} komentarzy. Wklej je w wiadomości do osoby, od której masz link.`;
      } catch (e) {
        $('tekst-zestawu').hidden = false; $('tekst-zestawu').value = t; $('tekst-zestawu').select();
        $('kopiowanie').textContent = 'Przeglądarka nie pozwoliła skopiować. Tekst jest zaznaczony poniżej: skopiuj go skrótem Ctrl+C albo Cmd+C.';
      }
    });
    $('zaznacz').addEventListener('click', () => { const ta = $('tekst-zestawu'); ta.hidden = false; ta.value = tekstZestawu(); ta.focus(); ta.select(); });
    let potwierdzWczytaj = false, potwierdzCzysc = false;
    $('wczytaj').addEventListener('click', (e) => {
      if (!D) return;
      let z;
      try { z = JSON.parse($('wklej').value); } catch (er) { $('wczytywanie').textContent = 'To nie jest poprawny JSON.'; return; }
      if (!z || z.format !== Z.FORMAT || !Array.isArray(z.zmiany)) { $('wczytywanie').textContent = 'To nie jest zestaw zmian ' + Z.FORMAT + '.'; return; }
      const obce = Z.znaczniki(oryg, z);
      if (obce.length) { $('wczytywanie').textContent = 'Odrzucono: zestaw dodaje znaczniki HTML, których nie ma w danych gry (' + obce.slice(0, 3).join(' ') + '). Zapytaj autora, skąd się wzięły.'; return; }
      if ((zestaw.zmiany.length || uwagi.length) && !potwierdzWczytaj) { potwierdzWczytaj = true; e.target.textContent = 'Na pewno? Zastąpi twoje zmiany'; return; }
      try { edyt = Z.zastosuj(oryg, z); }
      catch (er) { $('wczytywanie').textContent = 'Nie da się nałożyć zestawu na obecne dane gry: ' + er.message; return; }
      uwagi = Array.isArray(z.uwagi) ? z.uwagi : [];
      potwierdzWczytaj = false; e.target.textContent = 'Wczytaj zestaw';
      zapisz(); rysujZmiany(); rysujListe(); if (wybor.plik) rysujEdytor();
      $('wczytywanie').textContent = `Wczytano ${z.zmiany.length} zmian od ${z.autor || 'nieznanej osoby'}${z.notatka ? ': ' + z.notatka : ''}${z.baza && z.baza !== D.baza ? ' (zrobione na innej wersji danych gry)' : ''}.`;
    });
    $('wyczysc').addEventListener('click', (e) => {
      if (!potwierdzCzysc) { potwierdzCzysc = true; e.target.textContent = 'Na pewno wyczyścić wszystko?'; return; }
      potwierdzCzysc = false; e.target.textContent = 'Wyczyść wszystkie zmiany';
      edyt = {}; uwagi = []; zapisz(); rysujZmiany(); $('pasek').replaceChildren(); rysujListe(); if (wybor.plik) rysujEdytor();
    });
    for (const id of ['autor', 'notatka']) $(id).addEventListener('input', zapisz);
    $('szukaj').addEventListener('input', szukaj);
    addEventListener('hashchange', pokaz);
    addEventListener('message', (e) => {
      const nasza = [...document.querySelectorAll('.ramka iframe')].some((f) => f.contentWindow && f.contentWindow === e.source);
      if (!nasza || !e.data) return;
      if (e.data.ttt === 'blad') komunikat('Błąd w podglądzie: ' + e.data.tekst, 'blad');
      if (e.data.ttt === 'chce-dane') e.source.postMessage({ ttt: 'dane', dane: daneRamek }, e.origin === 'null' ? '*' : e.origin);
    });
    addEventListener('claude:export', (e) => {
      if (!wybor.kolekcja || !wybor.plik) return;
      e.detail.setRows('#tabela-wpisow', (plik(wybor.plik)[wybor.kolekcja] || []).map((x) => ({ id: String(x.id), nazwa: nazwaWpisu(x), dane: JSON.stringify(x) })));
    });
  }

  async function wczytajDane() {
    const r = await fetch('zrodla.json');
    if (!r.ok) throw new Error('zrodla.json: ' + r.status);
    const czytnik = r.body.getReader();
    const kawalki = []; let ile = 0;
    for (;;) {
      const { done, value } = await czytnik.read();
      if (done) break;
      kawalki.push(value); ile += value.length;
      $('baza').textContent = `Wczytywanie danych gry… ${(ile / 1e6).toFixed(1)} MB`;
    }
    const bajty = new Uint8Array(ile); let o = 0;
    for (const k of kawalki) { bajty.set(k, o); o += k.length; }
    return JSON.parse(new TextDecoder().decode(bajty));
  }

  async function start(zapamietane) {
    wlaczPrzyciski();
    pokaz();
    try { D = await wczytajDane(); }
    catch (e) { $('baza').textContent = 'Nie udało się wczytać danych gry: ' + e.message; return; }
    oryg = D.pliki;
    try { imionaPsow = await (await fetch('pies/imiona.json')).json(); } catch (e) { imionaPsow = null; }
    $('baza').textContent = `Dane gry: wersja ${D.baza.slice(0, 8)} z ${D.zbudowano} · ${Object.keys(oryg).length} plików`;
    let s = zapamietane && Array.isArray(zapamietane.zmiany) ? zapamietane : null;
    if (!s) { try { s = JSON.parse(localStorage.getItem(KLUCZ) || 'null'); } catch (e) { s = null; } }
    odtworz(s);
    przelicz();
    window.claude?.hot?.snapshot?.(() => stan());
    pokaz();
  }

  if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data ?? null);
}

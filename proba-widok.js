(function () {
  'use strict';
  const P = globalThis.TTTProba;
  const lb = new Intl.NumberFormat('pl-PL', { useGrouping: 'always' });
  const pl1 = (x) => (Math.round(x * 10) / 10).toLocaleString('pl-PL');

  globalThis.TTTPanelProby = function (o) {
    const { h, box } = o;
    let plik = null, opcje = null, miara = null, krok = 10, bieg = 0, wlaczona = false, licznik = null, policzone = null;
    let ras = null;                      // breeds with variant labels, from the unedited data
    let przed = null, po = null;         // {klucz, wynik}
    const stan = h('p', { class: 'mniej', role: 'status' }), wynik = h('div');

    function rasy() {
      if (ras) return ras;
      const D = Object.assign({}, o.zrodlo(false).pies(), { imiona: null });
      const s = globalThis.TTTSilniki.psy(D);
      ras = D.rasy.map((r) => ({ id: r.id, nazwa: r.nazwa, warianty: r.subpopulacje.map((x) => s.wariant(r, x)) })).sort((a, b) => a.nazwa.localeCompare(b.nazwa, 'pl'));
      return ras;
    }
    function domyslne(p) {
      const r = P.rodzajDla(p);
      if (!r) return null;
      if (r.rodzaj === 'pies' && p.startsWith('dane/psy/rasy/') && !rasy().some((x) => x.id === r.kogo)) {
        const pliki = o.pliki(false);
        const dziecko = rasy().find((x) => { const k = pliki[`dane/psy/rasy/${x.id}.json`]; return k && [k.rodzic].concat(k.rodzice || []).some((y) => (y && y.rasa || y) === r.kogo); });
        r.kogo = dziecko ? dziecko.id : 'losowy';
      }
      return Object.assign({ wariant: -1, plec: '', ile: opcje ? opcje.ile : 10000 }, r);
    }

    const wybor = (etykieta, wartosc, pozycje, zmiana) => {
      const s = h('select', { onchange: (e) => zmiana(e.target.value) }, pozycje.map(([v, n]) => h('option', { value: v }, n)));
      s.value = String(wartosc);
      return h('label', null, etykieta, s);
    };
    const zmien = (k, naLiczbe) => (v) => { opcje[k] = naLiczbe ? Number(v) : v; if (k === 'kogo') opcje.wariant = -1; rysuj(); if (wlaczona) uruchom(); };

    function rysuj() {
      box.hidden = !opcje;
      if (!opcje) return;
      const pola = [];
      if (opcje.rodzaj === 'pies') {
        pola.push(wybor('Kogo losować', opcje.kogo, [['losowy', 'losowy pies (jak w Polsce)'], ['rasowy', 'losowa rasa'], ['mieszaniec', 'mieszaniec']].concat(rasy().map((r) => [r.id, r.nazwa])), zmien('kogo')));
        const r = rasy().find((x) => x.id === opcje.kogo);
        if (r && r.warianty.length > 1) pola.push(wybor('Linia, typ, odmiana', opcje.wariant, [[-1, 'według udziałów']].concat(r.warianty.map((n, i) => [i, n])), zmien('wariant', true)));
        pola.push(wybor('Płeć', opcje.plec, [['', 'obie'], ['pies', 'psy'], ['suka', 'suki']], zmien('plec')));
      }
      pola.push(wybor('Ile', opcje.ile, [[1000, '1 000'], [10000, '10 000'], [30000, '30 000']], zmien('ile', true)));
      box.replaceChildren(h('h2', null, 'Szybki test'),
        h('p', { class: 'mniej' }, opcje.rodzaj === 'pies' ? 'Losuje te same psy na danych z gry i po twoich zmianach.' : 'Losuje tych samych klientów na danych z gry i po twoich zmianach.'),
        h('div', { class: 'pola-proby' }, pola),
        h('div', { class: 'przyciski' }, h('button', { class: 'go', onclick: () => { wlaczona = true; uruchom(); } }, 'Uruchom test')),
        stan, wynik);
    }

    const klucz = (podpis) => JSON.stringify([opcje, podpis]);
    async function policz(edytowane, podpis, nr) {
      const proba = P.utworz(o.zrodlo(edytowane), Object.assign({}, opcje));
      const k = klucz(podpis);
      while (!proba.krok(40)) {
        stan.textContent = `${edytowane ? 'Po zmianach' : 'Dane z gry'}: ${Math.round(proba.gotowe * 100)}%`;
        await new Promise((r) => setTimeout(r));
        if (nr !== bieg) return null;      // a newer run or another file took over
      }
      return { klucz: k, wynik: proba.wynik() };
    }
    async function uruchom() {
      const nr = ++bieg, podpis = o.podpis();
      policzone = podpis;
      stan.className = 'mniej';
      stan.textContent = 'Losowanie…';
      await new Promise((r) => setTimeout(r));
      if (nr !== bieg) return;
      try {
        if (!przed || przed.klucz !== klucz('')) { const w = await policz(false, '', nr); if (!w) return; przed = w; }
      } catch (e) { blad('Nie udało się wylosować: ' + e.message); return; }
      po = null;
      if (podpis) {
        try { const w = await policz(true, podpis, nr); if (!w) return; po = w; }
        catch (e) { blad('Po twoich zmianach generator nie działa: ' + e.message + '. Popraw albo cofnij zmianę.'); return; }
      }
      stan.textContent = '';
      if (po && po.wynik.zepsute) { stan.className = 'blad-json'; stan.textContent = 'Po zmianach część wyników nie jest liczbą: ' + po.wynik.zepsuteMiary.slice(0, 5).join(', ') + '. Sprawdź edytowane wartości.'; }
      rysujWynik();
    }
    function blad(t) { stan.className = 'blad-json'; stan.textContent = t; wynik.replaceChildren(); }

    function rysujWynik() {
      if (!przed || !opcje) { wynik.replaceChildren(); return; }
      const a = przed.wynik, b = po && po.wynik;
      const ruch = b ? P.najwieksze(a, b) : [];
      if (!a.miary.some((m) => m.id === miara)) miara = null;
      if (!miara) miara = ruch.length ? ruch[0].id : a.miary[0].id;
      const r = P.porownaj(a, b, miara, krok);
      const grupy = new Map();
      for (const m of a.miary) { if (!grupy.has(m.grupa)) grupy.set(m.grupa, []); grupy.get(m.grupa).push(m); }
      const lista = h('select', { onchange: (e) => { miara = e.target.value; rysujWynik(); } }, [...grupy].map(([g, ms]) => h('optgroup', { label: g }, ms.map((m) => h('option', { value: m.id }, m.nazwa)))));
      lista.value = miara;
      const pola = [h('label', null, 'Co pokazać', lista)];
      if (r.miara.skala100) pola.push(wybor('Przedziały co', krok, [[5, '5'], [10, '10'], [20, '20']], (v) => { krok = Number(v); rysujWynik(); }));
      wynik.replaceChildren(...[
        h('div', { class: 'pola-proby' }, pola),
        r.serie ? statystyki(r, b) : null,
        wykres(r, a.n, b),
        b ? h('p', { class: 'mniej' }, `Inny wynik ma ${pl1(r.zmienione * 100)}% ${opcje.rodzaj === 'pies' ? 'psów' : 'klientów'}.` + (r.zmienione > 0 && r.zmienione < 0.9 && maWarianty() && miara.startsWith('cecha:') ? ' Linie i typy z własną wartością tej cechy nie biorą jej z całej rasy.' : '')) : null,
        b ? zmiany(ruch) : h('p', { class: 'mniej' }, 'To rozkład na danych z gry. Zmień wartość, a test policzy się ponownie i pokaże oba rozkłady obok siebie.'),
      ].filter(Boolean));
    }
    const maWarianty = () => opcje.rodzaj === 'pies' && (rasy().find((x) => x.id === opcje.kogo) || { warianty: [] }).warianty.length > 1;
    function statystyki(r, b) {
      const w = (n, f) => h('tr', null, h('th', { scope: 'row' }, n), r.serie.map((s) => h('td', { class: 'liczba' }, s.n ? f(s) : '—')));
      return h('table', { class: 'statystyki' }, h('thead', null, h('tr', null, h('td'), h('th', { scope: 'col' }, h('i', { class: 'probka przed' }), 'w grze'), b ? h('th', { scope: 'col' }, h('i', { class: 'probka po' }), 'po zmianach') : null)),
        h('tbody', null, w('średnia', (s) => pl1(s.srednia)), w('mediana', (s) => pl1(s.mediana)), w('90% mieści się w', (s) => `${pl1(s.p5)}–${pl1(s.p95)}`)));
    }
    function wykres(r, n, b) {
      const ile = r.koszyki.slice(0, 15), max = Math.max(1, ...ile.flatMap((k) => k.ile));
      const wiersze = [];
      for (const k of ile) {
        k.ile.forEach((x, j) => wiersze.push(h('tr', { class: j ? 'po' : 'przed' }, j ? null : h('th', { scope: 'rowgroup', rowspan: k.ile.length }, k.nazwa),
          h('td', { class: 'slupek' }, h('i', { style: `width:${(x / max) * 100}%` })), h('td', { class: 'liczba' }, lb.format(x)), h('td', { class: 'liczba' }, pl1((x / n) * 100) + '%'))));
      }
      return h('div', null, !r.serie && b ? h('p', { class: 'mniej' }, h('i', { class: 'probka przed' }), 'w grze ', h('i', { class: 'probka po' }), 'po zmianach') : null,
        h('table', { class: 'rozklad' }, h('caption', null, `${r.miara.nazwa}: ${lb.format(n)} ${opcje.rodzaj === 'pies' ? 'psów' : 'klientów'}`), h('tbody', null, wiersze)),
        r.koszyki.length > ile.length ? h('p', { class: 'mniej' }, `Pokazano 15 najczęstszych z ${r.koszyki.length}.`) : null);
    }
    function zmiany(ruch) {
      if (!ruch.length) return h('p', { class: 'mniej' }, 'Żaden wynik nie zmienił się wyraźnie: różnice mieszczą się w przypadkowym rozrzucie takiej próby.');
      return h('div', { class: 'ruch' }, h('h3', null, 'Co się najbardziej zmieniło'), ruch.slice(0, 8).map((x) => h('button', { 'aria-pressed': String(x.id === miara), onclick: () => { miara = x.id; rysujWynik(); } }, h('span', null, x.nazwa), h('small', null, x.opis))));
    }

    return {
      pokaz(p) {
        if (p === plik) return;
        plik = p; bieg++; clearTimeout(licznik); wlaczona = false; miara = null; przed = po = null;
        stan.textContent = ''; wynik.replaceChildren();
        try { opcje = domyslne(p); } catch (e) { opcje = null; }
        rysuj();
      },
      poZmianie() {
        if (!opcje) return;
        const z = o.ostatnia();
        if (z && z.plik === plik && przed) miara = P.miaraDla(z.sciezka, przed.wynik.miary) || miara;
        if (!wlaczona || o.podpis() === policzone) return;
        clearTimeout(licznik);
        licznik = setTimeout(uruchom, 300);
      },
    };
  };
})();

(function () {
  'use strict';
  const KONTEKSTY = ['rodzina', 'wies', 'sport', 'mysliwy', 'sluzba'];

  function daneLudzi(pliki, dostepneSprzet) {
    const plik = (n) => {
      const d = pliki[`dane/ludzie/${n}.json`];
      if (d === undefined) throw new Error(`brak pliku dane/ludzie/${n}.json`);
      return d;
    };
    const dostepne = new Set(dostepneSprzet);
    const sprzet = {};
    for (const x of pliki['dane/psy/sprzet.json'].przedmioty) if (dostepne.has(x.id)) sprzet[x.id] = x.nazwa;
    const konteksty = {};
    for (const k of KONTEKSTY) konteksty[k] = plik('profile/' + k);
    return {
      reguly: plik('klienci'), profil: plik('profile/klient').cechy, konteksty,
      style: plik('style').style, cechy: plik('cechy'), imiona: plik('imiona').imiona,
      nazwiska: plik('nazwiska').nazwiska, sprzet,
    };
  }

  globalThis.TTTLudzie = { daneLudzi, KONTEKSTY };
})();

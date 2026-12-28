// Gece kıyafetleri (kiyafet ajanı; S/t31_kiyafet): crop üstler, mini etekler, kısa elbiseler. Numaralar kalıcı, öteki listelerle çakışmasın diye 101'den başlar.
export default [
  { b: 'ust', no: 101, ad: 'Askılı crop', d: 'ust-crop-askili', c: 1, r: [0, 0], nr: 2, ds: 1, bs: 0, f: 650, ks: 'orme' },
  { b: 'ust', no: 102, ad: 'Kısa kollu crop', d: 'ust-crop-tisort', c: 1, r: [5, 0], nr: 2, ds: 1, bs: 1, f: 700, ks: 'orme' },
  { b: 'ust', no: 103, ad: 'Uzun kollu crop', d: 'ust-crop-uzun', c: 1, r: [35, 35], nr: 2, ds: 1, bs: 0, f: 850, ks: 'orme' },
  { b: 'ust', no: 104, ad: 'Kolsuz balıkçı crop', d: 'ust-crop-kolsuz', c: 1, r: [0, 0], nr: 2, ds: 1, bs: 0, f: 900, ks: 'orme' },
  { b: 'alt', no: 101, ad: 'Kot mini etek', d: 'alt-etek-mini-kot', c: 1, r: [15, 0], nr: 1, ds: 0, bs: 0, f: 1150, ks: 'kot' },
  { b: 'alt', no: 102, ad: 'Deri mini etek', d: 'alt-etek-mini-deri', c: 1, r: [0, 0], nr: 1, ds: 0, bs: 0, f: 2400, ks: 'deri' },
  { b: 'alt', no: 103, ad: 'Pileli mini etek', d: 'alt-etek-mini-pile', c: 1, r: [34, 0], nr: 1, ds: 1, bs: 0, f: 1250, ks: 'yun' },
  { b: 'alt', no: 105, ad: 'Askılı gece elbisesi', d: 'elbise-askili', c: 1, tulum: 1, r: [35, 35], nr: 1, ds: 1, bs: 0, f: 2900, ks: 'orme' },
  { b: 'alt', no: 106, ad: 'Uzun kollu mini elbise', d: 'elbise-uzunkol', c: 1, tulum: 1, r: [20, 0], nr: 2, ds: 1, bs: 0, f: 3200, ks: 'orme' },
];

// Deneme görevi (yalnız ?mestest): motorun her parçasını sırayla kullanır; yeni görev dosyaları için de örnek
import { MESLEK } from './meslek.js';
MESLEK.push({ id: 'test', ad: 'Deneme', alt: 'Yolcuyu al, bırak, parayı al', arac: 'pol', renk: '#c98bff', kur(C, M) {
  let n, h, k, sure = 0, rahat = 0, hal = '';
  const al = () => { // yolcu kaldırımda el sallar
    n = M.nokta({ min: M.kisaT || 250, max: M.uzunT || 900 }); h = M.halka(n); k = M.kisi(null, n); k.bekle(1); M.rota(n); hal = 'al'; job.tus = null;
  }, gotur = () => { // bindi: yeni durak
    n = M.nokta({ min: M.kisaT || 250, max: M.uzunT || 900 }); h = M.halka(n, 'dur', 'yesil'); M.rota(n); sure = 40 + n.km * 75; rahat = 1; M.sarsinti(); M.carpma(); hal = 'gotur';
  }, indir = () => { hal = 'in'; h.sil(); M.rota(null); k.in('arka', () => { k.o.n = n; k.git(); const u = 60 + n.km * 60, b = Math.round(u * .3 * rahat); M.say(1); M.para(u + b, [['Yolculuk', u], ['Rahat sürüş', b]], { yazi: `${n.ad}, ${n.alt}`, tus: 'Sıradaki', sonra: al }); }); };
  const job = { tus: null, basla: al, bitir() { k = null; }, get hal() { return hal; }, get k() { return k; }, get n() { return n; }, get h() { return h; },
    bas(a) { if (a === 'cagir') { hal = 'bin'; h.sil(); M.rota(null); k.bin('arka', gotur); job.tus = null; } },
    guncel(dt) {
      if (hal === 'al') { M.kart({ ust: 'Yolcuyu al', alt: `${n.ad}, ${n.alt}`, ipucu: h.ic ? 'Dur, yolcu biniyor' : M.kalan() < 60 ? 'Çizgili yerde dur' : '' }); job.tus = h.ic && M.P.speed < 2 ? ['Yolcuyu al', 'Dur ya da dokun', 'cagir'] : null; if (M.durdu(h, .6)) job.bas('cagir'); }
      else if (hal === 'bin') M.kart({ ust: 'Yolcu biniyor', alt: 'Bekle' });
      else if (hal === 'gotur') { sure -= dt; rahat = Math.max(0, rahat - M.sarsinti() * .05); M.kart({ ust: 'Yolcuyu götür', alt: `${n.ad}, ${n.alt}`, sure, cubuk: rahat, ipucu: h.ic ? 'Dur' : '' }); if (M.durdu(h, .5)) indir(); }
      else if (hal === 'in') M.kart({ ust: 'Yolcu iniyor', alt: 'Bekle' });
    } };
  return job;
} });

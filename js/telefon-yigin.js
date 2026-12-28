/* TELEFON YIĞINI: dokunmatik ekranda görev yazısı (#ogs), bildirim (#toast), arama çubuğu (#arC) ve görev kartı (#msk) birbirinin ve düğmelerin üstüne binmez.
   Arama çubuğunun yeri sabittir (yan ekranda üst düğmelerin altı, paranın solu), yazılar ölçülüp alt alta dizilir. Küçük oyun (#ogo) açıkken arkadaki düğmeler çekilir.
   Ölçüm yalnız görünen bir şey değişince yapılır (saniyede en çok 7), yerler html üstündeki --yg* değişkenleriyle verilir. */
const D = document, E = D.documentElement, $ = i => D.getElementById(i), { max, min, round } = Math;
const YAN = '(orientation:landscape) and (max-height:460px)', DIK = '(orientation:portrait) and (max-width:820px)';
const CSS = `html body.t.arV #bMik .cn{display:none}html body.t.yaya.sl #dnsB{display:none}html body.t.arV #para i{position:absolute;right:0;top:25px;font-size:16px}
@media ${YAN}{html body.t.arV:not(.tl) #arC{top:calc(56px + var(--st));right:calc(132px + var(--sr));max-width:200px;gap:2px;padding:1px 2px 1px 10px}html body.t.arV:not(.tl) #arC .d{width:38px;height:38px}html body.t.arV #odaB{top:calc(101px + var(--st))}html body.t.arV :is(#skc,#arn){left:calc(50% - 62px)}
html body.t.yaya:is(.sl,:has(#act:not([hidden]))) #odaB{max-height:29px;overflow:hidden}
html body.t:has(#msk:not([hidden])) #arn{left:calc(145px + clamp(190px,calc(100vw - 404px - var(--sl) - var(--sr)),262px) + var(--sl));right:auto;top:calc(13px + var(--st));transform:none;gap:2px}html body.t:has(#msk:not([hidden])) #arn i{width:14px;height:14px}
html.ygy body.t #ogs{left:var(--ygx)!important;top:var(--ygo)!important;max-width:var(--ygw)!important;transform:translateX(-50%);font-size:14.5px;padding:4px 10px}html.ygy body.t #toast{left:var(--ygx)!important;top:var(--ygt)!important;max-width:var(--ygw)!important;transform:translateX(-50%)!important;margin-top:0!important;font-size:16px;line-height:1.2;padding:6px 13px}html.ygs body.t #ogs{visibility:hidden}
html body.t #ogo{top:auto;bottom:calc(8px + var(--sb));transform:translateX(-50%)}html.ygm body.t:has(#ogo) #msk{visibility:hidden}}
@media (orientation:landscape) and (max-height:385px){html body.t.yaya:is(.sl,:has(#act:not([hidden]))) #odaB{display:none}}
@media ${DIK}{html body.t.arV:not(.tl) #arC{top:calc(125px + var(--st))}html body.t.arV:not(:has(:is(#msk,#gvk):not([hidden]))) #odaB{top:calc(173px + var(--st))}html body.t.arV:is(.skc,.arn) #odaB{display:none}html.ygh body.t.arV #hdf{top:var(--ygh)!important}html body.t:has(#arG:not([hidden])) #hdf{visibility:hidden}html.ygy body.t #ogs{left:var(--ygx);top:var(--ygo);max-width:var(--ygw);transform:translateX(-50%)}html.ygt body.t #toast{left:var(--ygx)!important;top:var(--ygt)!important;max-width:var(--ygw)!important;transform:translateX(-50%)!important;margin-top:0!important}html body.t #ogo{top:auto;bottom:calc(26px + var(--sb));transform:translateX(-50%)}}
html body.t:is(:has(#ogo),:has(#ogr:not([hidden]))) :is(#touch,#act,#dnsB,#slN,#toast,#lit){visibility:hidden}html body.t:has(#ogo) #odaB,html body.t:has(#ogr:not([hidden])) #spd{visibility:hidden}
body.t #tlf .li.isl:not(.tek) .k.a{grid-column:1/-1}`;
export default function (KAR, C) {
  const st = D.createElement('style'); st.textContent = CSS; D.head.append(st); let im = '', bk = 0, tz = 0; const son = {};
  const yaz = (k, v) => { v = round(v) + 'px'; if (son[k] !== v) { son[k] = v; E.style.setProperty(k, v); } }, sin = (k, v) => { v = !!v; if (son[k] !== v) { son[k] = v; E.classList.toggle(k, v); } }, kutu = e => { if (!e || e.hidden || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden' ? r : null; };
  const UST = ['msk', 'gvk', 'race', 'ctk', 'skc', 'arn', 'arG', 'arS', 'dav', 'arC'], YANI = ['act', 'slW', 'slR', 'slG', 'slA', 'spB', 'yB'];
  function diz() {
    const W = innerWidth, H = innerHeight, B = D.body, o = $('ogs'), t = $('toast'), oa = !!o && !o.hidden, ta = t?.style.opacity === '1', yan = W > H && H <= 460, dik = !yan && W < H && W <= 820, og = $('ogo'); let y = false, yt = false, yh = false, ys = false;
    if (yan && (oa || ta) && !og && C.mode() === 'play' && !B.classList.contains('tl')) {
      // düğmelerin solunda, haritanın sağında kalan sütun; önce yukarıdaki kartların altı
      const U = UST.map(i => i === 'dav' && !B.classList.contains('dav') ? null : kutu($(i))).filter(Boolean); if (oa || U.length) { y = true;
        const x0 = 142 + (parseFloat(getComputedStyle(E).getPropertyValue('--sl')) || 0), yaya = B.classList.contains('yaya'); let x1 = W - 10, ust = 74; for (const i of YANI) { const r = kutu($(i)); if (r && r.left > W * .45 && r.bottom > 96 && r.top < 224) x1 = min(x1, r.left - 8); }
        for (let i = 0; i < 3; i++) for (const r of U) if (r.left < x1 - 6 && r.right > x0 + 6 && r.top < ust + 46 && r.bottom > ust - 5) { if (r.left > x0 + 190 && r.left - 8 >= x0 + 236 && r.bottom < 104) x1 = min(x1, r.left - 8); else ust = r.bottom + 6; }
        ys = !yaya && oa && ta && x1 - x0 < 300; /* dar ekranda arabada ikisi sığmaz: bildirim bitince görev yazısı döner */
        yaz('--ygx', (x0 + x1) / 2); yaz('--ygw', max(150, x1 - x0)); yaz('--ygo', ust); sin('ygy', 1); yaz('--ygt', oa && !ys ? ust + o.getBoundingClientRect().height + 5 : ust); } }
    else if (dik) {
      const a = kutu($('act')), q = oa && !og ? kutu(o) : null; if (q) { let u = 346; const m = kutu($('msk')); if (m && m.bottom > u - 6) u = m.bottom + 8; const cak = a && a.top < u + 64 && a.bottom > u; y = true; let x1 = cak ? a.left - 8 : W - 12; yaz('--ygx', (12 + x1) / 2); yaz('--ygw', x1 - 12); yaz('--ygo', u); sin('ygy', 1); if (ta) { const r = t.getBoundingClientRect(), n = kutu(o); if (n && (son.ygt || r.top < n.bottom + 3 && r.bottom > n.top - 3)) { yt = true; const T = n.bottom + 6; for (const i of YANI) { const b = kutu($(i)); if (b && b.left > W * .5 && b.top < T + 50 && b.bottom > T) x1 = min(x1, b.left - 8); } yaz('--ygx', (12 + x1) / 2); yaz('--ygw', x1 - 12); yaz('--ygt', T); } } }
      if (B.classList.contains('arV')) { const c = kutu($('arC')); if (c && c.bottom > 199) { yh = true; yaz('--ygh', c.bottom + 8); } } }
    const g = og && yan ? og.getBoundingClientRect() : null, m = g ? $('msk')?.getBoundingClientRect() : null; sin('ygm', g && m && g.top < m.bottom - 2); sin('ygy', y); sin('ygt', yt); sin('ygh', yh); sin('ygs', ys);
  }
  const imza = () => { const B = D.body, z = i => { const e = $(i); return !e || e.hidden ? '' : e.textContent.length || 1; }, t = $('toast'); return innerWidth + '|' + innerHeight + B.className + '|' + (t?.style.opacity === '1' ? t.textContent : '') + '|' + z('ogs') + '|' + z('msk') + '|' + z('gvk') + '|' + z('act') + '|' + z('skc') + '|' + z('arC') + '|' + z('arG') + '|' + z('arS') + '|' + z('arn') + '|' + ($('slW')?.className || '') + ($('slR')?.className || '') + ($('spB')?.className || '') + (B.lastElementChild?.id || ''); };
  KAR.kanca('kare', dt => { if ((bk += dt) < .14) return; bk = 0; if (!D.body.classList.contains('t')) return; const i = imza(); if (i === im && (tz += .14) < 1.4) return; im = i; tz = 0; try { diz(); } catch (e) { if (!son.h) { son.h = 1; console.warn('telefon-yigin', e); } } });
}

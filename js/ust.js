// DİK TELEFONDA ÜST ÇUBUK: harita, telefon ve menü hep görünür; öbür düğmeler "diğer" düğmesiyle açılır ve kendiliğinden kapanır.
const D = document, B = D.body, top = D.getElementById('top');
const st = D.createElement('style'); st.textContent = `#top #bDah{display:none}
@media(orientation:portrait) and (max-width:520px){body.t #top #bDah{display:grid;order:-1}
body.t.ustK #top>:not(#bDah,#bMap,#bTel,#bMenu,#bMik){display:none!important}body.t.ustK #top #bMik{top:54px}body.t.ustK #hud #para,body.t.ustK #para{top:calc(76px + var(--st))}body.t.ustK #hud #odaB{top:calc(122px + var(--st))}body.t.ustK #hdf{top:calc(174px + var(--st))!important}body.t.ustK #konL{top:calc(122px + var(--st) + var(--odaH,0px))!important}
body.t:not(.ustK) #top #bMik{position:static;order:10}body.t:not(.ustK) #para{right:calc(126px + var(--sr))}body.t:not(.ustK) #bDah{border-color:var(--sun);color:var(--sun)}}`;
D.head.append(st);
const b = D.createElement('button'); b.id = 'bDah'; b.type = 'button'; b.title = 'Diğer düğmeler'; b.setAttribute('aria-label', 'Diğer düğmeler'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="3.4" d="M5 12h.01M12 12h.01M19 12h.01"/></svg>';
let z = 0; const kapa = () => { B.classList.add('ustK'); b.setAttribute('aria-expanded', 'false'); }, kur = () => { clearTimeout(z); z = setTimeout(() => { if (D.getElementById('bLit')?.getAttribute('aria-expanded') === 'true') kur(); else kapa(); }, 7000); };
if (top) { top.append(b); kapa(); b.onclick = () => { if (B.classList.contains('ustK')) { B.classList.remove('ustK'); b.setAttribute('aria-expanded', 'true'); kur(); } else { const l = D.getElementById('bLit'); if (l?.getAttribute('aria-expanded') === 'true') l.click(); clearTimeout(z); kapa(); } }; top.addEventListener('click', e => { if (!b.contains(e.target) && !B.classList.contains('ustK')) kur(); }); }

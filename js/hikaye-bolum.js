/* HİKÂYE: KIRLANGIÇ. Yirmi yıl önce Rıza Usta (Dayı), kız kardeşi ve ortağı Vedat elleriyle tek bir araba yaptı: Kırlangıç. Bir gece kayboldu.
   Kişiler ve 6 bölümün verisi burada; nasıl oynandığı js/hikaye-motor.js'te. Yerler İzmit ve Başiskele'nin gerçek yerleridir (x, z).
   Yeni bölüm: diziye { no, ad, yer, x, z, harf, odul, adim: [...] } ekle. Oyuncunun sözü k: 'ben'. */
const PI = Math.PI;
export const KIM = {
  ben: { ad: 'Sen', renk: '#ffffff' },
  dayi: { ad: 'Dayın', renk: '#ffb540', kod: '023518135' },
  elif: { ad: 'Elif', renk: '#5fd8c4', boy: .95, kod: { cins: 1, ten: 2, sac: 59, sacr: 1, kas: 1, ust: 8, ustr: 20, alt: 5, altr: 1, ayak: 7, ayakr: 11, saat: 1, kemer: 1, kemerr: 11 } },
  vedat: { ad: 'Vedat', renk: '#9db7ff', kod: { cins: 0, ten: 2, yuz: 3, sac: 5, sacr: 11, sakal: 1, kas: 1, kiris: 2, ust: 12, ustr: 1, dis: 5, disr: 2, alt: 8, altr: 0, ayak: 9, ayakr: 0 } },
  tekin: { ad: 'Tekin', renk: '#ff7b80', kod: { cins: 0, ten: 1, yuz: 5, sac: 7, sacr: 12, kas: 7, kiris: 2, ust: 7, ustr: 0, dis: 1, disr: 12, alt: 8, altr: 1, ayak: 10, ayakr: 11, gozluk: 1, gozlukr: 45, camr: 2, saat: 4 } },
  nazmi: { ad: 'Nazmi Kaptan', renk: '#e6c27a', kod: { cins: 0, ten: 3, yuz: 2, sac: 3, sacr: 13, sakal: 4, kas: 6, kasr: 13, kiris: 3, ust: 11, ustr: 13, alt: 1, altr: 14, ayak: 8, ayakr: 0, sapka: 10, sapkar: 14 } },
  adam: { ad: 'Nöbetçi', renk: '#ff7b80', kod: [{ cins: 0, ten: 2, sac: 1, sacr: 0, sakal: 1, ust: 1, ustr: 1, dis: 3, disr: 0, alt: 5, altr: 0, ayak: 8, ayakr: 0 }, { cins: 0, ten: 3, yuz: 4, sac: 2, sacr: 1, ust: 10, ustr: 2, alt: 1, altr: 14, ayak: 7, ayakr: 11, sapka: 1, sapkar: 0 }, { cins: 0, ten: 1, yuz: 6, sac: 6, sacr: 3, sakal: 3, sakalr: 3, ust: 1, ustr: 0, dis: 1, disr: 0, alt: 1, altr: 1, ayak: 8, ayakr: 0 }] }
};
export const KIRLANGIC = { id: 'mel', renk: '#0f5a78', plaka: '41 KRL 04', ad: 'Kırlangıç' }, VEDAT = { id: 'pas', renk: '#7d8388', plaka: '41 VDT 61' };
const DEPO = { x: 652, z: 3406, yaw: -2.834 }, dep = (a, b) => [DEPO.x + a * Math.cos(DEPO.yaw) + b * Math.sin(DEPO.yaw), DEPO.z - a * Math.sin(DEPO.yaw) + b * Math.cos(DEPO.yaw)], SAN = [1284, 280], BAS = [420, 3558], VED = [-1604, 3996], GAL = [476, 2636], PET = [1179, 3056], KUR = [-5492, -912];
const YUK = [[0, -8.5, 7, PI / 2], [0, .5, 1.5, 0], [0, 8.5, 6.5, PI / 2], [0, -15.5, -3, 0], [0, -4, -7, PI / 2], [0, 7.5, -4, 0], [0, 15.5, -9, 0], [1, 3.6, 11, .3], [2, -14, 12, .1], [4, 12.5, 11, 0], [3, -6, 1, PI / 2], [4, -10, -13.4, 0], [1, 3, -13.6, 1.4]]; // deponun konteyner, sandık, beton engel ve varilleri: [tür, yan, ön, açı] (tür: js/cete-sahne.js TUR)
export const BOLUM = [
  { no: 1, ad: 'Eski Usta', harf: 'D', yer: 'İzmit sahili', x: -1318, z: -1206, odul: 5000, kapanis: 'Yirmi yıl sonra ilk iz. Vedat şehre dönmüş, Elif onu sanayide bekliyor.', adim: [
    { t: 'sahne', kn: 1, yer: [-1318, -1206], kisi: [['dayi', -.62, 0, 'ben'], ['ben', .62, .1, 'dayi']], soz: [
      { k: 'dayi', s: 'Geldin mi yeğenim. Otur derdim ama vakit yok.', kam: 'genis' },
      { k: 'ben', s: 'Hayırdır dayı, telefonda sesin kötüydü.', kam: 'omuz' },
      { k: 'dayi', s: 'Sabah dükkânın kapısına bir kutu bırakmışlar. İçinden bir gösterge saati çıktı.', kam: 'yakin', el: 'anlat' },
      { k: 'dayi', s: 'Kırlangıç’ın saati bu. Annenle, hurda bir Meltem’den elimizle yaptığımız arabanın.', kam: 'omuz', el: 'anlat' },
      { k: 'ben', s: 'Hani bir gecede kaybolan araba mı?', kam: 'yakin' },
      { k: 'dayi', s: 'O işte. Ortağım Vedat da aynı gece ortadan kayboldu. Yirmi yıldır ses yok.', kam: 'yakin' },
      { k: 'dayi', s: 'Elif bu saati okur. Sanayide dükkânı var, birazdan çekmeye çıkacak. Yetiş ona.', kam: 'genis', el: 'isaret' },
      { k: 'ben', s: 'Tamam dayı, yoldayım.', kam: 'yakin' }] },
    { t: 'git', kn: 1, x: SAN[0], z: SAN[1], bas: [-1318, -1206], ad: 'Elif’in dükkânı', ust: 'Kutuyu Elif’e yetiştir', alt: 'Sanayi', sure: 345, hasar: 'dayi', gec: 'Elif dükkânı kapatıp çıktı.', soz: [['dayi', 'Kutuyu çok sarsma, saatin camı gevşek.'], ['dayi', 'Elif gençtir ama eli bizden iyidir.', .4], ['elif', 'Dükkândayım, kepengi indirmeden gel.', .75]] },
    { t: 'sahne', yer: SAN, kisi: [['elif', -.6, 0, 'ben'], ['ben', .6, .1, 'elif']], soz: [
      { k: 'elif', s: 'Rıza Usta’nın yeğeni sensin demek. Ver bakayım şunu.', kam: 'genis' },
      { k: 'ben', s: 'Dayım çok heyecanlandı. Gerçekten o arabanın mı?', kam: 'omuz' },
      { k: 'elif', s: 'Onun. Vidaları yeni sökülmüş, bak. Kilometresi de geçen ay dönmüş.', kam: 'yakin', el: 'anlat' },
      { k: 'ben', s: 'Yani Kırlangıç hâlâ yürüyor.', kam: 'yakin' },
      { k: 'elif', s: 'Yürüyor. Kutunun dibinde bir de not var: Vedat döndü, akşam sanayiden geçecek.', kam: 'omuz', el: 'anlat' },
      { k: 'elif', s: 'Akşam gel. Bakalım bizi nereye götürecek.', kam: 'yakin' }] }] },
  { no: 2, ad: 'Gölge', harf: 'E', yer: 'Sanayi', x: SAN[0], z: SAN[1], odul: 8000, saat: 18.1, kapanis: 'Kırlangıç Başiskele’de bir depoda. Vedat’ın kimden yana olduğu belli değil.', adim: [
    { t: 'sahne', kn: 1, yer: SAN, kisi: [['elif', -.6, 0, 'ben'], ['ben', .6, .1, 'elif']], soz: [
      { k: 'elif', s: 'Tam vaktinde geldin. Gri araba, köşeden çıkmak üzere.', kam: 'genis', el: 'isaret' },
      { k: 'ben', s: 'Vedat o mu, emin misin?', kam: 'omuz' },
      { k: 'elif', s: 'Dayının duvarında resmi asılı. O. Saçına ak düşmüş yalnız.', kam: 'yakin' },
      { k: 'elif', s: 'Peşine takıl ama burnuna girme. Durduğu yer bize lazım.', kam: 'omuz', el: 'anlat' },
      { k: 'ben', s: 'Telefonum açık, konuşuruz.', kam: 'yakin' }] },
    { t: 'takip', kn: 1, koy: 1, ad: 'Vedat', arac: VEDAT.id, renk: VEDAT.renk, plaka: VEDAT.plaka, yol: [SAN, dep(0, 20)], hiz: 1.4, en: 21, soz: [[.03, 'elif', 'Araya bir iki araba al, aynasına bakıyordur.'], [.3, 'ben', 'Ana yola çıktı, Başiskele tarafına gidiyor.'], [.42, 'elif', 'Dayın ona kardeşim derdi. Sonra adını bile anmadı.'], [.62, 'ben', 'Başiskele’ye girdik sayılır.'], [.86, 'elif', 'Yavaşla, duracak gibi.']] },
    { t: 'sahne', araba: 200, yer: dep(-2, 12), r: 1.6, esya: { ...DEPO, K: YUK }, kisi: [['vedat', -.7, 0, 'tekin'], ['tekin', .7, 0, 'vedat']], arac: [{ ...VEDAT, yan: -3.6, on: -4.2, a: 1.2 }], soz: [
      { k: 'tekin', s: 'Gelmişsin. Hâlâ inatçısın Vedat.', kam: 'uzak', sn: 3.4 },
      { k: 'vedat', s: 'O arabada benim de emeğim var. Sattırmam sana.', kam: 'yakin' },
      { k: 'tekin', s: 'Cuma gecesi gemiye biniyor. Alıcı hazır, parası hazır.', kam: 'yakin', el: 'anlat' },
      { k: 'vedat', s: 'Rıza duyarsa ne olacak?', kam: 'omuz' },
      { k: 'tekin', s: 'Duyduğunda araba denizde olur.', kam: 'yakin' },
      { k: 'elif', s: 'Hepsini duydum. Araba o depoda. Kanıt lazım, gece bakarız.', kam: 'uzak', sn: 4.6 }] }] },
  { no: 3, ad: 'Sessiz Göz', harf: 'E', yer: 'Serdar, Başiskele', x: BAS[0], z: BAS[1], odul: 12000, saat: 19.6, kapanis: 'Evrakta Tekin’in imzası var, Vedat’ın adı yok. Şimdi onu dinleme vakti.', adim: [
    { t: 'sahne', kn: 1, yer: BAS, kisi: [['elif', -.6, 0, 'ben'], ['ben', .6, .1, 'elif']], soz: [
      { k: 'elif', s: 'Depoda üç nöbetçi var. Üçü de sıkılmış ama kör değil.', kam: 'genis' },
      { k: 'ben', s: 'Bana ne lazım?', kam: 'yakin' },
      { k: 'elif', s: 'Üç fotoğraf. Araba, gemi evrakı ve çekicinin plakası.', kam: 'yakin', el: 'anlat' },
      { k: 'elif', s: 'Baktıkları yere girme. Koşarsan duyarlar, yürü.', kam: 'omuz', el: 'isaret' },
      { k: 'ben', s: 'Girer çıkarım, ruhları duymaz.', kam: 'yakin' }] },
    { t: 'gizli', kn: 1, ...DEPO, ad: 'Depo', gir: [2, 18.6], park: dep(16, 25), cik: 33, soz: [['elif', 'Biraz uzağa park et, gerisini yürü.']],
      K: YUK,
      arac: [{ ...KIRLANGIC, yan: -9.5, on: -10.4, a: PI / 2 }, { id: 'van', renk: '#d9dcd8', plaka: '41 TKN 34', yan: 14.6, on: 2.4, a: PI }],
      F: [[-6.2, -9.6, 'Kırlangıç', ['ben', 'Buldum. Boyası hâlâ duruyor.']], [3, -11.4, 'Gemi evrakı', ['ben', 'Gemi kâğıtları. Altında Tekin’in imzası var.']], [12, 6, 'Çekicinin plakası', ['ben', 'Plaka da tamam.']]],
      N: [{ yol: [[-13, 14.4, 1.6], [8, 14.4, 1.6]], hiz: 1.2, uz: 8.5 }, { yol: [[-3.4, -2.8, 1.4], [4.2, -2.8, 0], [4.2, -9.4, 2, PI], [4.2, -2.8, 0]], hiz: 1.15, uz: 8 }, { yol: [[11, -1.6, 2.2, 0], [11, -13, 1.6], [-1, -15.6, 1.2], [11, -13, 0]], hiz: 1.25, uz: 8 }] },
    { t: 'git', kn: 1, x: BAS[0], z: BAS[1], bas: dep(16, 25), ad: 'Elif', ust: 'Elif’in yanına dön', alt: 'Serdar' },
    { t: 'sahne', yer: BAS, kisi: [['elif', -.6, 0, 'ben'], ['ben', .6, .1, 'elif']], soz: [
      { k: 'elif', s: 'Göster bakayım. Güzel, imza net çıkmış.', kam: 'genis' },
      { k: 'ben', s: 'Hepsi Tekin’in adına. Vedat hiçbir yerde geçmiyor.', kam: 'omuz', el: 'anlat' },
      { k: 'elif', s: 'Demek o da bizim gibi arıyor. Kutuyu bırakan da odur belki.', kam: 'yakin' },
      { k: 'elif', s: 'Az önce aradı. Yarın sahilde seni bekliyormuş, tek başına.', kam: 'yakin', el: 'tel' }] }] },
  { no: 4, ad: 'Peşimizdekiler', harf: 'V', yer: 'Başiskele, Sahil', x: VED[0], z: VED[1], odul: 15000, saat: 15.5, kapanis: 'Dayın ve Vedat yirmi yıl sonra yan yana. Sırada her şeyi gören bir kaptan var.', adim: [
    { t: 'sahne', kn: 1, yer: VED, kisi: [['vedat', -.65, 0, 'ben'], ['ben', .65, .1, 'vedat']], soz: [
      { k: 'vedat', s: 'Rıza’nın yeğenisin sen. Gözlerin annenin gözleri.', kam: 'genis' },
      { k: 'ben', s: 'Kırlangıç’ı sen mi çaldın?', kam: 'yakin' },
      { k: 'vedat', s: 'Hayır. O gece dükkânın kapısını açık bırakan bendim. Utandım, kaçtım.', kam: 'yakin' },
      { k: 'vedat', s: 'Tekin aldı götürdü. Yirmi yıldır izini sürüyorum. Kutuyu da ben bıraktım.', kam: 'omuz', el: 'anlat' },
      { k: 'ben', s: 'Bunu dayıma sen anlatacaksın.', kam: 'yakin' },
      { k: 'vedat', s: 'Anlatırım. Önce şu gelen arabalara bak, Tekin’in adamları. Bin çabuk.', kam: 'genis', el: 'isaret' }] },
    { t: 'kac', kn: 1, bas: VED, x: GAL[0], z: GAL[1], ad: 'Dayın', ust2: 'Dayının yanına git', gel: [-2032, 4128], soz: [['vedat', 'Sür, arkana bakma. Ana yola çık.']], son: ['vedat', 'Atlattık. Rıza nerede bekliyor?'] },
    { t: 'sahne', yer: GAL, r: 2.2, kisi: [['dayi', -.95, -.1, 'vedat'], ['vedat', .55, -.45, 'dayi'], ['ben', .7, .95, 'dayi']], soz: [
      { k: 'dayi', s: 'Sen.', kam: 'yakin', sn: 1.9 },
      { k: 'vedat', s: 'Ben, Rıza. Yirmi yıl geç kaldım.', kam: 'yakin' },
      { k: 'dayi', s: 'O sabah kapı açıktı. Hep sen çaldın sandım.', kam: 'omuz' },
      { k: 'vedat', s: 'Açık bırakan bendim, çalan Tekin. Hakkını helal et.', kam: 'yakin' },
      { k: 'dayi', s: 'Önce arabayı alalım, onu sonra konuşuruz.', kam: 'yakin', el: 'anlat' },
      { k: 'ben', s: 'Evrakta bir isim daha var: Nazmi Kaptan.', kam: 'genis', bak: 'dayi' },
      { k: 'vedat', s: 'O gece iskeledeydi. Ne olduysa gözüyle gördü.', kam: 'yakin', bak: 'ben' }] }] },
  { no: 5, ad: 'Yol Arkadaşı', harf: 'N', yer: 'Mahmutpaşa', x: PET[0], z: PET[1], odul: 20000, saat: 9.4, kapanis: 'Defter artık dayında. Tekin sıkıştı, Kırlangıç’ı kaçırmaya hazırlanıyor.', adim: [
    { t: 'sahne', kn: 1, yer: PET, r: 2.2, kisi: [['nazmi', -.95, 0, 'ben'], ['ben', .7, .6, 'nazmi'], ['elif', .5, -.75, 'nazmi']], soz: [
      { k: 'nazmi', s: 'O arabayı mavnaya ben yükledim. Çalıntı olduğunu sonradan duydum.', kam: 'genis' },
      { k: 'ben', s: 'Defterini sakladın mı kaptan?', kam: 'yakin' },
      { k: 'nazmi', s: 'Sakladım. Tarih, saat, Tekin’in imzası, hepsi duruyor.', kam: 'yakin', el: 'anlat' },
      { k: 'elif', s: 'Kaptan benim kamyonetle gelecek. Defter de yanımızda.', kam: 'yakin', bak: 'ben' },
      { k: 'elif', s: 'Tekin haber almış. Yolda üstümüze gelirlerse sen uzaklaştır.', kam: 'genis', el: 'isaret', bak: 'ben' },
      { k: 'ben', s: 'Arkanızdayım.', kam: 'yakin', bak: 'elif' }] },
    { t: 'konvoy', kn: 1, ad: 'Kamyonet', kim: 'elif', arac: 'van', renk: '#e7e2d6', plaka: '41 ELF 26', yol: [PET, SAN], hiz: 1.3, en: 19, dalga: [[.13, 1], [.42, 2], [.74, 2]], soz: [[.02, 'elif', 'Yola çıktık, arkamızda kal.'], [.12, 'nazmi', 'Şu siyah araba deminden beri bizimle.'], [.34, 'nazmi', 'Denizde fırtına gördüm, bunlar bir şey değil.'], [.66, 'elif', 'Sanayiye az kaldı, dayan.']] },
    { t: 'sahne', yer: SAN, r: 2.2, kisi: [['dayi', -.95, 0, 'nazmi'], ['nazmi', .6, -.5, 'dayi'], ['ben', .7, .85, 'dayi']], soz: [
      { k: 'dayi', s: 'Hoş geldin kaptan. Zahmet verdik sana.', kam: 'genis' },
      { k: 'nazmi', s: 'Zahmet değil, borç. Al, defter burada.', kam: 'yakin', el: 'anlat' },
      { k: 'dayi', s: 'Bununla arabanın bizim olduğunu herkese gösteririz.', kam: 'yakin' },
      { k: 'ben', s: 'Dayı, Vedat arıyor.', kam: 'yakin', el: 'tel' },
      { k: 'vedat', s: 'Tekin gemiyi beklemiyor. Arabayı Kuruçeşme’den karayoluyla kaçıracak.', kam: 'genis' }] }] },
  { no: 6, ad: 'Kırlangıç', harf: 'K', yer: 'Kuruçeşme sahili', x: KUR[0], z: KUR[1], odul: 40000, saat: 17.4, araba: 1, kapanis: 'Kırlangıç yirmi yıl sonra eve döndü.', adim: [
    { t: 'sahne', kn: 1, yer: KUR, kisi: [['vedat', -.65, 0, 'ben'], ['ben', .65, .1, 'vedat']], soz: [
      { k: 'vedat', s: 'Şu sokaktan çıkacak. Sahil yolundan başka yolu yok.', kam: 'genis', el: 'isaret' },
      { k: 'ben', s: 'Çarpmadan nasıl durdururum?', kam: 'yakin' },
      { k: 'vedat', s: 'Soğutmasını ben yaptım, zayıf yeri orası. Zorlanınca hararet yapar.', kam: 'yakin', el: 'anlat' },
      { k: 'vedat', s: 'Peşini bırakma, hep hızlı gitsin. Gerisini motor halleder.', kam: 'omuz' },
      { k: 'ben', s: 'Geliyor. Atla arkadaki arabaya.', kam: 'yakin' }] },
    { t: 'kovala', kn: 1, koy: 1, ad: 'Kırlangıç', arac: KIRLANGIC.id, renk: KIRLANGIC.renk, plaka: KIRLANGIC.plaka, yol: [KUR, [-1318, -1206], SAN], hiz: 2.05, en: 35, sure: 118, ara: [.3, .6], dalga: [.35, .62], soz: [[.05, 'dayi', 'Yeğenim, araba sağlam gelsin, gerisi mühim değil.'], [.24, 'vedat', 'Sesi değişti, ısınıyor. Bırakma.'], [.5, 'vedat', 'İbresi kırmızıya gelmiştir artık.'], [.82, 'dayi', 'Az kaldı, sakın çarpma.']] },
    { t: 'sahne', tut: 1, araba: 500, yer: H => { const a = H.X.krl || [...H.A].find(a => a.tut); if (a) H.X.krl = a; const p = a || H.C.P.pos; return [p.x, p.z]; }, r: 2.2, kisi: [['tekin', -1.1, -.2, 'dayi'], ['dayi', .5, -.75, 'tekin'], ['vedat', 1.2, .25, 'tekin'], ['ben', .2, 1.05, 'dayi']], soz: [
      { k: 'tekin', s: 'Yirmi yıl gözüm gibi baktım ben o arabaya.', kam: 'yakin' },
      { k: 'dayi', s: 'Bakmadın Tekin, sakladın.', kam: 'yakin' },
      { k: 'vedat', s: 'Defter bizde, kaptan da konuştu. Bu iş bitti.', kam: 'yakin' },
      { k: 'tekin', s: 'Alın. Bende hiç böyle ses vermedi zaten.', kam: 'omuz', yuru: [['tekin', -7, -4]] },
      { k: 'dayi', s: 'Şu direksiyonu annen kendi eliyle dikmişti.', kam: { hedef: H => H.X.krl || H.C.P.pos, d: 5.2, a: .5, y: 1.3, by: .55, en: 2.5, kay: .32 }, bak: 'ben' },
      { k: 'dayi', s: 'Bizden geçti artık. Kırlangıç senin.', kam: 'yakin', bak: 'ben', el: 'anlat' },
      { k: 'ben', s: 'Dayı, ne diyeceğimi bilemedim.', kam: 'yakin' },
      { k: 'vedat', s: 'Bir şey deme. Bakımını aksatma, yeter.', kam: 'genis', bak: 'ben' }] }] }
];

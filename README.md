# Ufuk

Tarayıcıda oynanan üç boyutlu açık dünya araba oyunu. Kurulum yok, telefonda, tablette ve bilgisayarda çalışır.

**Oyna: https://yusaszn.github.io/ufuk/**

İzmit haritasıyla doğrudan açmak için: https://yusaszn.github.io/ufuk/?harita=izmit

## Arkadaşlarla

Oyunu açan herkes kendiliğinden aynı ortak sunucuya girer; arkadaşına linki göndermen yeter. Bir sunucu 12 kişiliktir, dolunca oyun seni sıradakine alır. Ayrı oynamak isteyen lobide özel oda kurar; oraya yalnızca linki ya da kodu olan girer.

Arada oyun sunucusu yoktur: oyuncular birbirine doğrudan bağlanır, odanın sahibi olmaz, içeridekiler onu ayakta tutar. Bu yüzden aynı yerdeki kişiler ve oyuncuları buluşturan herkese açık servisler (HiveMQ, EMQX, Mosquitto, Google ve Cloudflare STUN) teknik olarak internet adresini görebilir. Mikrofonu açarsan yalnız yakınındakiler duyar; ses uzaklaştıkça kısılır, 60 metrede biter.

## Kariyer

Karakterini oluşturursun, ilk araban düz bir Tofaş olur. Çalışıp yarıştıkça para kazanırsın; parayla galeriden ya da telefondan araba alır, modifiyecide arabanı, berberde ve giyim mağazasında kendini değiştirirsin. Garajındaki arabayı telefondan yanına çağırabilirsin.

- **Görevler:** taksi, polis, ambulans, itfaiye, kurye ve tırla yük taşıma
- **Yarışlar:** sprint, tur, zamana karşı, drift, drag ve eleme; kolay, orta, zor
- **Dükkânlar:** galeri, modifiyeci, oto yıkama, berber, giyim, market, silahçı ve poligon

## Arabada ve sahilde

Arkadaşların arabanın öbür koltuklarına binebilir. Bagaj açılır; içine katlanır sandalye koyup sahilde kurabilir, birlikte oturabilirsiniz.

## Bilgisayarında çalıştırma

Node.js kuruluysa bu klasörde `node sunucu.mjs` yaz ve http://localhost:8123 adresini aç. Windows'ta `Oyna.bat` aynı işi yapar.

## Kaynaklar

- Yol, bina ve kıyı verisi: © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), ODbL 1.0
- Haritada çizilmemiş binalar: [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), CDLA Permissive 2.0
- Yükseklik: Mapzen/AWS Terrain Tiles (SRTM ve diğerleri)
- Üç boyutlu çizim: [three.js](https://threejs.org), MIT (`lib/three-LICENSE.txt`)
- Ses kayıtlarının sahipleri ve lisansları oyunun menüsündeki "Ses ve harita kaynakları" bölümünde ve `js/ses-veri.js` dosyasında yazar.

Araçlar kurgudur, gerçek markalarla bir bağı yoktur. Binaların kat sayıları ve bazı yol genişlikleri tahmindir.

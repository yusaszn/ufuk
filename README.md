# Ufuk

Tarayıcıda oynanan üç boyutlu açık dünya araba oyunu. Kurulum yok, telefonda, tablette ve bilgisayarda çalışır.

**Oyna: https://yusaszn.github.io/ufuk/**

İzmit haritasıyla doğrudan açmak için: https://yusaszn.github.io/ufuk/?harita=izmit

## Arkadaşlarla

Menüden lobiyi aç, oda kur ve "Linki paylaş" düğmesine bas. Linke dokunan arkadaşın aynı odaya gelir. Oyuncular birbirine doğrudan bağlanır, arada oyun sunucusu yoktur. Aynı odadaki kişiler ve oyuncuları buluşturan herkese açık servisler (HiveMQ, EMQX, Mosquitto, Google ve Cloudflare STUN) teknik olarak internet adresini görebilir; linki yalnızca tanıdıklarına gönder. Oyun bilgisi oda koduyla şifrelenir.

## Bilgisayarında çalıştırma

Node.js kuruluysa bu klasörde `node sunucu.mjs` yaz ve http://localhost:8123 adresini aç. Windows'ta `Oyna.bat` aynı işi yapar.

## Kaynaklar

- Yol, bina ve kıyı verisi: © [OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright), ODbL 1.0
- Haritada çizilmemiş binalar: [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), CDLA Permissive 2.0
- Yükseklik: Mapzen/AWS Terrain Tiles (SRTM ve diğerleri)
- Üç boyutlu çizim: [three.js](https://threejs.org), MIT (`lib/three-LICENSE.txt`)
- Ses kayıtlarının sahipleri ve lisansları oyunun menüsündeki "Ses ve harita kaynakları" bölümünde ve `js/ses-veri.js` dosyasında yazar.

Araçlar kurgudur, gerçek markalarla bir bağı yoktur. Binaların kat sayıları ve bazı yol genişlikleri tahmindir.

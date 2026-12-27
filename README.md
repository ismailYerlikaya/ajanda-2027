# Ajanda 2027

Telefon ve bilgisayarda çalışan, çevrimdışı açılabilen kişisel ajanda. Çerçeve ve derleme adımı yok.

- **Bilgisayarda deneme:** `baslat.bat` (Python gerekir), adres `http://localhost:2027/`
- **Test:** `npm test`
- **Yayın:** GitHub Pages, `main` dalı, kök klasör. Dosya değişince `sw.js` içindeki `VERSION` artırılmalı; yeni dosyalar `FILES` listesine eklenmeli.

## Veriler

Kayıtlar tarayıcıda (IndexedDB) durur. Eşitleme açılırsa gzip + AES-256-GCM (PBKDF2-SHA256, 600.000 tur) ile şifrelenip
gizli bir GitHub deposundaki `ajanda.enc.json` dosyasına yazılır. Çakışmada kayıt bazında en yeni değişiklik kazanır.
Bu depoya kişisel veri ya da yedek dosyası **koyma**.

## Kaynaklar

Hava: Open-Meteo (CC BY 4.0) · Besin: Open Food Facts (ODbL) · Yazı tipi: Barlow (SIL OFL 1.1)

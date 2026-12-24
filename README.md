# Miyo

<img src="app/miyo.svg" width="140" alt="Miyo">

Bələdçin **Miyo**: qutudakı pişik tablarını saxlayır.

"Yadımda qalsın" deyə açıq saxlanan tablar üçün rəf: niyə lazım olduğunu yaz, saxla, tabı bağla.

## Nə edir
- Ayrıca Windows proqramı: bölmələr (Gələnlər, İdeya, Plan, Sonra baxılacaq, Daimi), qruplar, axtarış, linksiz fikirlər
- `Ctrl+Alt+S`: hər yerdən yeni fikir (kopyalanmış link avtomatik yazılır)
- Brauzer köməkçisi (`Alt+Shift+S`): tabı qeydlə appa göndərib bağlayır, bütün tabları bir kliklə yığır
- Saatın yanında işləyir, ehtiyat nüsxə (JSON) və bərpa

## Quraşdırma (Windows)
1. `Miyo-win` arxivini daimi bir qovluğa çıxarın, `Miyo.exe` faylını açın. Proqram imzalanmayıb, ona görə Windows xəbərdarlıq göstərə bilər.
2. Brauzer köməkçisi: `chrome://extensions` (Edge: `edge://extensions`) açın, **Developer mode**-u yandırın, **Load unpacked** ilə `extension` qovluğunu seçin.

Köməkçi işləməsi üçün app açıq olmalıdır. Məlumatlar `%APPDATA%\\Miyo\\items.json` faylında saxlanılır.

## Mənbə koddan işə salma
```
cd app
npm install
npm start
npm run build:win
```

## Plan
- [x] Windows
- [ ] macOS
- [ ] iPhone
- [ ] Sinxronizasiya

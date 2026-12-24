<img src="app/ui/miyo.svg" width="120" alt="Qutudakı pişik Miyo">

# Miyo

"Yadımda qalsın" deyə açıq saxladığın tablar üçün qutu. Linki niyə lazım olduğu ilə birlikdə saxla, tabı rahat bağla.

![Ev səhifəsi](docs/ev.png)

## Nə edir

- **Tabları qrup-qrup ayırır.** Brauzerdə `Alt+Shift+S` bas: ikisini bir plana, ikisini bir ideyaya, birini daimi yerə göndər. Saxlanılan tablar bağlanır.
- **Planlar.** Hər plan bir qutudur: linklər, videolar, məqsəd və addımlar. Bütün linklərini bir kliklə açırsan.
- **İdeyalar.** Bir fikrə bir neçə link bağlanır. Köhnə ideyaları Miyo özü yada salır.
- **Videolar.** YouTube linkləri özü növbəyə düşür.
- **Tab tarixçəsi.** Brauzer bağlansa və ya çöksə, açıq tabların siyahısı qalır və bərpa olunur.
- **Xatırlatmalar**, `Ctrl+K` axtarışı, hər yerdən `Ctrl+Alt+S` ilə tez saxlama, geri alma, açıq və tünd görünüş, gündəlik ehtiyat nüsxə.
- **GitHub (istəyə görə).** Developersənsə, profilin, repoların və son hərəkətlərin ayrıca bölmə olur. Deyilsənsə, heç görünmür.

| Plan | Brauzer köməkçisi |
|---|---|
| ![Plan səhifəsi](docs/plan.png) | ![Köməkçi](docs/komekci.png) |

## Quraşdırma (Windows)

1. [Releases](https://github.com/codekharye-dev/Miyo/releases) bölməsindən `Miyo-win.zip` faylını yüklə, daimi bir qovluğa çıxar və `Miyo.exe`-ni aç. Proqram imzalanmayıb, ona görə Windows xəbərdarlıq göstərə bilər.
2. Brauzerdə genişlənmələr səhifəsini aç (`chrome://extensions`, `brave://extensions`, `edge://extensions`), **Developer mode**-u yandır, **Load unpacked** ilə `extension` qovluğunu seç.

## Məxfilik

Qeydlər və tab tarixçəsi yalnız sənin kompüterində saxlanılır, hesab lazım deyil. Miyo internetə yalnız saxladığın linkin başlığını və ikonasını, video şəkillərini və qoşmusansa GitHub məlumatını almaq üçün çıxır. Gizli pəncərələr tarixçəyə yazılmır, tarixçəni ayarlardan söndürmək olar.

## Mənbə koddan

```
cd app
npm install
npm start      # appı açır
npm test       # testlər
npm run build:win
```

## Növbəti

- [x] Windows
- [ ] macOS
- [ ] iPhone və cihazlar arası sinxronizasiya

İkonlar: [Lucide](https://lucide.dev) (ISC). Şriftlər: Onest və Unbounded (OFL).

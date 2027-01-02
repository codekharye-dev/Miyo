<img src="app/ui/miyo.svg" width="120" alt="Qutudakı pişik Miyo">

# Miyo

> [!IMPORTANT]
> **© 2026 codekharye-dev. Bütün hüquqlar qorunur.**
> Miyo-nu [Releases](https://github.com/codekharye-dev/Miyo/releases/latest) bölməsindən pulsuz endirib şəxsi məqsədlə işlədə bilərsən. Kodu, dizaynı, adı və Miyo pişiyini icazəsiz kopyalamaq, dəyişib yaymaq və ya öz işin kimi təqdim etmək qadağandır.
>
> **All rights reserved.** Free to download and use personally. Copying, modifying, redistributing or rebranding the code, design, name or cat character without written permission is not allowed. See [LICENSE](LICENSE).

"Yadımda qalsın" deyə açıq saxladığın tablar üçün qutu. Linki niyə lazım olduğu ilə birlikdə saxla, tabı rahat bağla.

![Ev səhifəsi](docs/ev.png)

![Otaq rəngləri](docs/otaqlar.png)

![Təqvim, dərs cədvəli və hazır mətnlər](docs/teqvim.png)

## Nə edir

- **Tabları qrup-qrup ayırır.** Brauzerdə `Alt+Shift+S` bas: ikisini bir qovluğa, ikisini bir ideyaya, birini daimi yerə göndər. Saxlanılan tablar bağlanır. Səhifədə mətn seçib sağ klik etsən, mənbəsi ilə birlikdə nota düşür.
- **Miyo-nun otağı.** Ana səhifədə günün vaxtına görə dəyişən pəncərə, hər gün girdiyin saytların rəfi və bu günün işləri var. Bitirdiyin hər iş həftəyə pəncə izi qoyur və Miyo-ya yeni geyim açır. Dörd otaq rəngi, hərəsinin açıq və tünd görünüşü.
- **Sürüşdür, yerinə düşsün.** Linki, ideyanı, videonu və ya notu tutub qovluğa, bölməyə və ya "Bu gün" siyahısına at.
- **Miyo ekranında gəzir.** Sol klik və ya `Ctrl+Alt+M` qutusunu açır: Ctrl+V bas və ya sürüşdür, şəkil, fayl, link və mətn yerinə düşsün. "20 dəq çay" yazsan xatırladır, "sabah 14:00 lab" yazsan təqvimə qoyur. Bu günün işləri, son atılanlar və fokus taymeri də oradadır. Siçan çarxı ölçüsünü dəyişir, sağ klik menyu, iki klik appı açır.
- **Siyahım.** Filmlər və seriallar afişa ilə: qaldığın bölüm, qiymətin, yeni bölüm xəbəri, "Nə izləyim?" və ilin yekunu. Siyahını yapışdıra və ya Netflix-in `NetflixViewingHistory.csv` faylını verə bilərsən. Məlumat TVmaze (CC BY-SA) və Vikipediyadandır, açar lazım deyil.
- **Miyo telefonda.** [codekharye-dev.github.io/Miyo](https://codekharye-dev.github.io/Miyo/) ünvanını aç. Android-də [Miyo.apk](https://github.com/codekharye-dev/Miyo/releases/download/android/Miyo.apk) yüklənir: xatırlatmalar kilidli ekranda gəlir, istənilən appın Paylaş siyahısında Miyo var. iPhone-da səhifəni ana ekrana qoy. İnternetsiz işləyir, kompüterdəki Miyo ilə birbaşa və şifrəli (WebRTC) sinxron olur: qeydlər, Siyahım, təqvim, fayllar.
- **Sürətli göndərmə.** QR kodu oxut, linki, şəkli və faylı eyni Wi-Fi ilə qutuya at. iPhone-un Paylaş düyməsinə də əlavə olunur. Bu günün işləri, Siyahım və kompüterdəki fayllar telefonda açılır.
- **Qovluqlar.** Hər qovluq bir iş masasıdır: bir ideyanın faylları, şəkilləri, linkləri, notları, kiçik kağızları və görüləcək işləri yanaşı durur. İstədiyin yerə çəkirsən, içində qovluq açırsan.
- **Fayllar.** Miyo-ya atdığın bütün şəkil və sənədlər günlərə görə.
- **İdeyalar.** Bir fikrə bir neçə link bağlanır. Köhnə ideyaları Miyo özü yada salır.
- **Videolar.** YouTube linkləri özü növbəyə düşür.
- **Tab tarixçəsi.** Brauzer bağlansa və ya çöksə, açıq tabların siyahısı qalır və bərpa olunur.
- **Xatırlatmalar**, `Ctrl+K` axtarışı, hər yerdən `Ctrl+Alt+S` ilə tez saxlama, geri alma, açıq və tünd görünüş, gündəlik ehtiyat nüsxə.
- **Notlar.** 12 metod: sərbəst, şəkilli izah, Cornell, fikir xəritəsi, video notu, eskiz, siyahı, səsli not, Feynman, 6 sual, vacib və təcili, müqayisə. Hər birinin üç addımlıq şəkilli izahı var.
- **AI ilə imtahana hazırlıq.** Cornell notunda mühazirədən sual-cavab hazırlayır, boş cavabları doldurur, yazdığın cavabları yoxlayır və zəif yerləri təkrar etdirir. API açarı və ödəniş yoxdur: Miyo sorğunu kopyalayır, sən onu öz Claude, ChatGPT və ya Gemini söhbətinə yapışdırırsan, cavabı kopyalayanda Miyo özü götürür. Kompüterində [Ollama](https://ollama.com) varsa, model birbaşa Miyo-nun içində işləyir.
- **Claude qoşması (istəyə görə).** Claude masaüstü appında "bunu Miyo-ya not al" deyirsən, o da uyğun metodu seçib notu yazır, link və ideya saxlayır, qovluq qurur, qeydlərində axtarır. Heç nə silə bilmir. Miyo-da Ayarlar > Claude bölməsində icazə verib **Claude-a əlavə et** bas.
- **Təqvim.** "Hər cümə axşamı 09:00-10:20 Şəbəkələr" yaz, Miyo günü, saatı və təkrarı özü oxuyur. İmtahana, təhvilə və sınaq müddətinin bitməsinə neçə gün qaldığını göstərir, vaxtında xəbər verir. Üst və alt həftəni tanıyan dərs cədvəli var, hamısı bir faylla telefonun təqviminə köçür.
- **Hazır mətnlər.** Promptlar, həştəqlər, məktublar. `{mövzu}` kimi yerləri kopyalayanda soruşur. Başqa proqramda `Ctrl+Alt+V` bas, mətni seç, yapışdır.
- **Ekran şəkli.** `Ctrl+Alt+X`, sahəni seç, üstündə ox və nömrə çək, kopyala və ya nota qoy.
- **Özü yenilənir.** Bir dəfə qur, sonrakı versiyaları Yeniliklər səhifəsindən bir düymə ilə al. Paketin tamlığı yoxlanır, yenilənmə alınmasa köhnə versiya geri qayıdır, qeydlərə toxunulmur. Yoxlama üçün Miyo GitHub-a baxır, bunu söndürmək olur.
- **Alətlər.** Fokus taymeri, hesablama və vahid çevirmə, valyuta, QR kod, şəkil kiçiltmə, PDF yığma, mətn təmizləmə, rəng götürmə, parol, kopyalama tarixçəsi, təsadüfi seçim. Fayllar kompüterdən çıxmır.
- **GitHub (istəyə görə).** Developersənsə, profilin, repoların və son hərəkətlərin ayrıca bölmə olur. Deyilsənsə, heç görünmür.

![Not alma metodları](docs/notlar.png)

![İmtahan yoxlaması](docs/imtahan.png)

![Siyahım](docs/siyahim.png)

![Telefondakı Miyo](docs/telefon.png)

![Ekrandakı Miyo](docs/pisik.png)

| Şəkilli izah | Alətlər |
|---|---|
| ![Şəkilli izah](docs/sekilli-izah.png) | ![Alətlər](docs/aletler.png) |

| Qovluq | Brauzer köməkçisi |
|---|---|
| ![Qovluq masası](docs/plan.png) | ![Köməkçi](docs/komekci.png) |

## Quraşdırma (Windows)

1. [Releases](https://github.com/codekharye-dev/Miyo/releases) bölməsindən `Miyo-win.zip` faylını yüklə, daimi bir qovluğa çıxar və `Miyo.exe`-ni aç. Proqram imzalanmayıb, ona görə Windows xəbərdarlıq göstərə bilər.
2. Brauzerdə genişlənmələr səhifəsini aç (`chrome://extensions`, `brave://extensions`, `edge://extensions`), **Developer mode**-u yandır, **Load unpacked** ilə `extension` qovluğunu seç.

## Məxfilik

Qeydlər və tab tarixçəsi yalnız sənin kompüterində saxlanılır, hesab lazım deyil. Miyo internetə yalnız saxladığın linkin başlığını və ikonasını, video şəkillərini, Mərkəzi Bankın məzənnəsini (valyuta və ya axtarış açılanda) və qoşmusansa GitHub məlumatını almaq üçün çıxır. Claude qoşması əvvəlcədən söndürülüdür. Yandırsan, Claude-un oxuduğu qeydlər onun söhbətinə düşür. AI söhbətinə yalnız sənin özün yapışdırdığın mətn gedir. Cavabı gözləyərkən Miyo kopyalanan mətnə baxır və yalnız bu sorğunun kodu olanı götürür. Kopyalama tarixçəsi əvvəlcədən söndürülüb, yandırsan, yalnız app açıq olduğu müddətdə yaddaşda qalır. Gizli pəncərələr tarixçəyə yazılmır, tarixçəni ayarlardan söndürmək olar.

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
- [x] Telefon və cihazlar arası sinxronizasiya

İkonlar: [Lucide](https://lucide.dev) (ISC). Şriftlər: Onest və Unbounded (OFL). Kitabxanalar: pdf-lib, qrcode-generator və Trystero (MIT), jsQR (Apache-2.0).

© 2026 codekharye-dev. Bütün hüquqlar qorunur. Şərtlər: [LICENSE](LICENSE). Yuxarıdakı ikon, şrift və kitabxanalar öz lisenziyaları ilə qalır.

# DevMatch Web

**CV iddia eder, kaynak kod kanıtlar.** DevMatch, geliştiricinin CV'sindeki teknolojileri herkese açık GitHub repolarındaki proje dosyalarıyla karşılaştırır ve ilana uyumunu gösterir. Şirketler adayları kanıtlarıyla inceleyip mülakata çağırır, geliştiriciler ilanlara başvurup süreci izler.

- **Canlı site:** http://devmatch.runasp.net (hesap açmadan "örnekle gez" ile denenebilir)
- **API ve mobil uygulama:** [efemalis/devmatch, `web-api` dalı](https://github.com/efemalis/devmatch/tree/web-api)

| Parça | Teknoloji |
| --- | --- |
| Web sitesi (bu repo) | React, TypeScript, Vite, Tailwind CSS |
| API | ASP.NET Core, Entity Framework Core, JWT |
| Veritabanı | SQL Server |
| Mobil | Flutter |

## Çalıştırma

```bash
npm install
npm run dev
```

Site `http://localhost:5173` adresinde açılır. "Hesap açmadan örnekle gez" ile sunucu olmadan örnek verilerle denenir.

### Gerçek hesaplarla

Hesaplar ve kayıtlar [DevMatch.Api](https://github.com/efemalis/devmatch/tree/web-api/DevMatch.Api) üzerinden gelir, mobil uygulamayla aynı veritabanını kullanır. Sitenin kullandığı uçlar `web-api` dalındadır. .NET 10 SDK ve SQL Server kuruluyken ayrı bir terminalde:

```bash
git clone -b web-api https://github.com/efemalis/devmatch.git DevMatch
cd DevMatch/DevMatch.Api
dotnet run
```

- API `http://localhost:5000` adresinde çalışır. Başka bir adres için `.env.local` dosyasına `VITE_API_URL=...` yazılır.
- Geliştirici hesabında, 19 şirketin herkese açık ilan servislerinden (Greenhouse, Lever, Ashby, Recruitee) Türkiye'deki yazılım ilanları da listelenir. Uyum puanı aynı kurallarla hesaplanır, başvuru şirketin kendi sayfasında yapılır. Şirket listesi `DevMatch.Api/Services/ExternalJobs.cs` dosyasındadır.
- Bu ilanlardan uyumu %70 ve üzeri olanlar bildirim olarak düşer, "Başvurdum" denilenler Başvurular sayfasında izlenir. Piyasa sayfası en çok aranan teknolojileri, ilan sayfasındaki CV ise yalnızca kodda kanıtlananları gösterir.
- Geliştirici Kanıtlarım sayfasından izin verirse, başvurmadığı şirketler de onu Yetenek ara sayfasında bulup görüşmeye çağırabilir. İzin kapalı başlar ve doğrulanmış GitHub hesabı ister.
- GitHub'ı bağlı geliştirici taramayı tek düğmeyle onaylayıp başlatır. "Kanıtlarımı güncel tut" ayrı bir izindir ve kapalı başlar; açıkken API günde bir yeni kod var mı diye bakar (`Evidence:RefreshHours`).
- API ilk açılışta eksik tabloları veritabanına kendisi ekler.
- GitHub ile giriş ve hesap bağlama için [GitHub'da bir OAuth uygulaması](https://github.com/settings/applications/new) açılır (Homepage `http://localhost:5173`, callback `http://localhost:5173/github`). Kimliği git'e girmeyen `DevMatch.Api/appsettings.Local.json` dosyasına yazılır: `{"GitHub":{"ClientId":"...","ClientSecret":"..."}}`. Hiçbir izin istenmez. Aynı kimlik tarama sınırını da saatte 60 istekten 5000'e çıkarır. Site başka bir adresteyse `GitHub:CallbackUrl` de verilir.

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Otomatik testler |
| `npm run lint` | Kod denetimi |
| `npm run build` | Tür denetimi ve yayın paketi |
| `npm run measure -- <klasör>` | Doğruluk ölçümünü, `scripts/accuracy/dataset.json` içindeki repoların klonlarıyla yineler |
| `npm run export-skills` | Teknoloji kurallarını API'ye aktarır |
| `npm run export-parity` | API'nin eşdeğerlik testleri için örnek sonuç üretir |

## Kanıt kuralları

- Yalnızca herkese açık, fork olmayan ve arşivlenmemiş repolar, açık onayla taranır.
- `.csproj`, `package.json`, `Dockerfile` gibi proje dosyalarına bakılır. README kanıt sayılmaz.
- `flutter create` komutunun yazdığı Swift, Kotlin ve C++ dosyaları o dillerin kanıtı sayılmaz.
- Her iddia dört durumdan birini alır: Doğrulandı, Kısmen doğrulandı, Public kanıt yok, Doğrulanamaz.
- Commit'lerinin en az %90'ı başka hesaplara ait olan repo tam kanıt sayılmaz. Her kanıtta kişinin o repodaki commit payı yazar.
- Geliştirici eksik bulduğu sonuca dosya göstererek itiraz edebilir. Dosya aynı kurallarla yeniden incelenir, sonuç kötüleşmez.
- Kapalı kaynak veya sayısal iddialar puanı düşürmez.
- Aynı dosyalar her zaman aynı sonucu verir. Teknoloji kuralları `src/lib/skills.ts` dosyasındadır; değişince `npm run export-skills` çalıştırılır, çünkü hesaplı taramayı API aynı kurallarla yapar.

## Doğruluk

`/dogruluk` sayfası, kurallar yazılırken hiç kullanılmamış 13 repodaki ölçümü gösterir: 66 doğrulamanın hepsi doğru, var olan 80 teknolojinin 67'si bulundu. Repolardaki teknolojileri ölçümden önce bir yapay zekâ (Claude) işaretledi, bir insan ayrıca kontrol etmedi. Bu repolardaki bazı hatalar sonradan düzeltildiği için aynı repolarla yeniden ölçüm yayımlanmamalı (`--write`), yeni repolar seçilmelidir.

## Kişisel veriler

`/gizlilik` sayfası aydınlatma metnidir (`src/data/privacy.ts`). Kullanıcı, Ayarlar'daki Hesap sekmesinden verilerini indirebilir ve hesabını silebilir. Yayından önce metne veri sorumlusunun adı ve başvuru adresi yazılmalı, yurt dışına aktarımın dayanağı kesinleştirilmeli ve metin bir hukukçuya gösterilmelidir.

## Yapı

| Yer | İçerik |
| --- | --- |
| `src/lib` | Tarama, CV okuma, puanlama ve veri kuralları |
| `src/pages` | Sayfalar |
| `src/components` | Ekran parçaları |
| `src/data` | Örnek adaylar ve ilanlar |

## Şu anki sınırlar

- GitHub anahtarı yoksa saatte 60 istek verir; bu, saatte yaklaşık 2 yeni tarama demektir. Anahtarla sınır saatte 5000 istektir. Bir taramada en çok 8 repo okunur.
- GitHub hesabının sahipliği, GitHub ile bağlanarak (OAuth) doğrulanır. Doğrulanmadan siteden başvuru yapılamaz ve rapor yayınlanamaz. Mobilden yapılan başvurularda bu şart yoktur; şirket adayın yanında "doğrulanmadı" bilgisini görür.
- CV dosyası tarayıcıda okunur ve gönderilmez. Hesapla taramada yalnızca CV'den çıkarılan teknoloji iddiaları sunucuya gider. Resim olarak taranmış PDF'ler okunamaz.

## Yayın

`npm run build -- --mode hosted` siteyi API ile aynı adresten çalışacak biçimde derler. `dist` içeriği, `dotnet publish -c Release` çıktısındaki `wwwroot` klasörüne konur. Sunucuda `appsettings.Local.json` içine `Hosted: true`, `ConnectionStrings:DefaultConnection`, `Jwt:Key` ve GitHub ile giriş için `GitHub:ClientId`, `GitHub:ClientSecret`, `GitHub:CallbackUrl` yazılır.

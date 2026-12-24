# DevMatch Web

**CV iddia eder, kaynak kod kanıtlar.** DevMatch, geliştiricinin CV'sindeki teknolojileri herkese açık GitHub repolarındaki proje dosyalarıyla karşılaştırır ve ilana uyumunu gösterir.

## Çalıştırma

```bash
npm install
npm run dev
```

Site `http://localhost:5173` adresinde açılır. Hesap gerekmez, giriş ekranından şirket veya geliştirici tarafı seçilir.

| Komut | Ne yapar |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm test` | Otomatik testler |
| `npm run lint` | Kod denetimi |
| `npm run build` | Tür denetimi ve yayın paketi |

## Kanıt kuralları

- Yalnızca herkese açık, fork olmayan ve arşivlenmemiş repolar, açık onayla taranır.
- `.csproj`, `package.json`, `Dockerfile` gibi proje dosyalarına bakılır. README kanıt sayılmaz.
- Her iddia dört durumdan birini alır: Doğrulandı, Kısmen doğrulandı, Public kanıt yok, Doğrulanamaz.
- Kapalı kaynak veya sayısal iddialar puanı düşürmez.
- Aynı dosyalar her zaman aynı sonucu verir. Teknoloji kuralları `src/lib/skills.ts` dosyasındadır.

## Yapı

| Yer | İçerik |
| --- | --- |
| `src/lib` | Tarama, CV okuma, puanlama ve veri kuralları |
| `src/pages` | Sayfalar |
| `src/components` | Ekran parçaları |
| `src/data` | Örnek adaylar ve ilanlar |

## Şu anki sınırlar

- `DevMatch.Api` henüz bağlı değil. Kayıtlar yalnızca tarayıcıda durur, `src/lib/store.ts` API ile değişecek tek yerdir.
- GitHub girişsiz kullanımda saatte 60 istek verir; bu, saatte yaklaşık 3 yeni tarama demektir. Bir taramada en çok 8 repo okunur.
- CV tarayıcıda okunur, hiçbir yere gönderilmez. Resim olarak taranmış PDF'ler okunamaz.

React, TypeScript, Vite ve Tailwind CSS ile geliştirildi.

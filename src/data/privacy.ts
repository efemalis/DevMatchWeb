type Text = readonly [tr: string, en: string];

/**
 * Aydınlatma metni (6698 sayılı Kanun, madde 10). Sitenin gerçekten yaptığını anlatır;
 * yeni bir veri türü veya alıcı eklenince burası da değişmelidir.
 */
export const PRIVACY: { title: Text; items: Text[] }[] = [
  {
    title: ["Veri sorumlusu", "Data controller"],
    items: [
      ["DevMatch henüz yayında değil. Veri sorumlusunun adı ve başvuru adresi, site yayına çıkmadan önce buraya yazılacak.", "DevMatch isn't live yet. The data controller's name and contact address will be added here before the site is published."],
    ],
  },
  {
    title: ["Hangi verileri tutuyoruz", "What we store"],
    items: [
      ["Hesap: ad, e-posta, geri çevrilemeyecek biçimde saklanan şifre özeti, rol, unvan, konum ve GitHub kullanıcı adı.", "Account: name, email, an irreversible hash of your password, role, job title, location and GitHub username."],
      ["GitHub'ı bağlarsan: GitHub hesap numaran, kullanıcı adın ve hesabını GitHub ile açtıysan görünen adın. GitHub'ın verdiği geçici anahtar saklanmaz; gizli repolarına erişim istenmez.", "If you connect GitHub: your GitHub account number, username and, if you sign up with GitHub, your display name. The temporary key GitHub gives us isn't stored, and we don't ask for access to private repos."],
      ["Kolaylıklar: kaydettiğin aramalar ve mesaj şablonların.", "Conveniences: your saved searches and message templates."],
      ["Kanıtlar: CV'nden çıkarılan iddialar, herkese açık repolarından dosya adları ve kısa kod parçaları, repodaki commit payın, itirazların.", "Evidence: claims taken from your CV, file names and short code excerpts from your public repos, your share of commits, and your disputes."],
      ["Süreç: ilanlar, başvurular, görüşme saatleri, mesajlar, bildirimler ve kaydettiklerin.", "Process: jobs, applications, interview times, messages, notifications and saved items."],
      ["Şirketin iç kayıtları: aday hakkındaki notlar ve mülakat puanları.", "Company records: notes about candidates and interview ratings."],
      ["Web'de CV dosyan yalnızca tarayıcında okunur, sunucuya gönderilmez. Mobil uygulamada ise CV metni analiz için sunucuya gönderilir ve saklanır.", "On the web, your CV file is only read in your browser and is never sent to the server. The mobile app does send the CV text to the server for analysis, and it is stored there."],
    ],
  },
  {
    title: ["Neden ve hangi hukuki sebeple", "Why, and on what legal basis"],
    items: [
      ["Hesabını açmak, başvurunu iletmek ve görüşmeyi ayarlamak için: aramızdaki sözleşmenin kurulması ve yürütülmesi (madde 5/2-c).", "To open your account, pass on your application and arrange interviews: entering into and performing our agreement (article 5/2-c)."],
      ["GitHub taraması, raporun herkese açılması ve şirketlerin seni aramada bulması için: açık rızan (madde 5/1). Kanıtların kendiliğinden güncellenmesi ayrı bir izindir ve kapalı başlar. Hepsini istediğin an kapatabilirsin.", "To scan GitHub, publish your report and let companies find you in search: your explicit consent (article 5/1). Keeping your evidence up to date automatically is a separate permission that starts off. You can turn off any of these at any time."],
      ["Veriler, formlara yazdıklarından, yüklediğin CV'den ve GitHub'ın herkese açık adreslerinden elektronik ortamda toplanır. Reklam veya izleme aracı kullanmıyoruz.", "Data is collected electronically from what you type into forms, the CV you upload and GitHub's public endpoints. We use no advertising or tracking tools."],
    ],
  },
  {
    title: ["Kimler görür", "Who sees it"],
    items: [
      ["Başvurduğun şirket: adın, unvanın, konumun, GitHub kullanıcı adın, kanıtların ve ona yazdığın mesajlar.", "Companies you apply to: your name, job title, location, GitHub username, evidence and the messages you send them."],
      ["İzin verirsen başka şirketler aramada, raporunu yayınlarsan bağlantıyı açan herkes: adın ve kanıtların. Bu sayfalarda e-posta adresin yer almaz.", "Other companies in search if you allow it, and anyone with the link if you publish your report: your name and evidence. Your email isn't shown on these pages."],
      ["Mobil uygulamada da aynı kural geçerli: seni yalnızca aranmaya izin verdiysen veya ilanına başvurduysan görürler. Listede adın, unvanın, konumun ve kanıtların yer alır, e-posta adresin yer almaz.", "The same rule applies in the mobile app: companies see you only if you allow search or applied to their job. The list shows your name, job title, location and evidence, not your email."],
      ["GitHub (ABD): GitHub ile giriş yaparsan veya hesabını bağlarsan GitHub bunu bilir; tarama sırasında kullanıcı adın, herkese açık repolarını okumak için GitHub'a gönderilir. Yurt dışına aktarımın dayanağı (madde 9) yayından önce kesinleştirilecek.", "GitHub (USA): GitHub knows when you sign in with it or connect your account; during a scan your username is sent to GitHub to read your public repos. The basis for this transfer abroad (article 9) will be finalised before the site is published."],
      ["Başka şirketlerin ilanları onların servislerinden çekilir; bu sırada senin hakkında bilgi gönderilmez.", "Jobs from other companies are fetched from their own services. Nothing about you is sent when that happens."],
    ],
  },
  {
    title: ["Ne kadar saklanır", "How long we keep it"],
    items: [
      ["Hesabını silene kadar. Silince hesabınla birlikte kanıtların, başvuruların, mesajların ve şirketlerin senin hakkındaki notları kalıcı olarak silinir.", "Until you delete your account. Deleting it permanently removes your evidence, applications, messages and the notes companies keep about you."],
      ["Oturum bilgisi yalnızca açık sekmede tutulur ve en geç 7 günde geçersiz olur. Hesapsız gezdiğin örnek veriler kendi tarayıcında kalır.", "Your session is kept only in the open tab and expires within 7 days. Sample data you explore without an account stays in your browser."],
    ],
  },
  {
    title: ["Otomatik değerlendirme", "Automated assessment"],
    items: [
      ["Uyum puanı, dosyalara uygulanan sabit kurallarla hesaplanır. İşe alım kararını puan değil şirket verir. Yanlış bulduğun sonuca Kanıtlarım sayfasından itiraz edebilirsin.", "The match score is calculated by applying fixed rules to files. The company makes the hiring decision, not the score. You can dispute a result you think is wrong on the My evidence page."],
    ],
  },
  {
    title: ["Hakların", "Your rights"],
    items: [
      ["Kanunun 11. maddesine göre verilerinin işlenip işlenmediğini, amacını ve yurt içinde veya dışında kimlere aktarıldığını öğrenebilirsin.", "Under article 11 you can ask whether your data is processed, for what purpose, and who it is shared with in Turkey or abroad."],
      ["Yanlış verinin düzeltilmesini, verilerinin silinmesini ve bunların aktarılan kişilere bildirilmesini isteyebilirsin.", "You can ask for wrong data to be corrected, for your data to be deleted, and for the people it was shared with to be told."],
      ["Yalnızca otomatik analizden çıkan aleyhine bir sonuca itiraz edebilir, kanuna aykırı işleme yüzünden uğradığın zararın giderilmesini isteyebilirsin.", "You can object to a result against you that comes only from automated analysis, and claim compensation for damage caused by unlawful processing."],
      ["Ayarlar'daki Hesap sekmesinden verilerini indirebilir ve hesabını silebilirsin. İndirilen dosyada şirketlerin senin hakkındaki iç notları ve puanları yer almaz; bunları veri sorumlusundan istersin.", "In the Account tab of Settings you can download your data and delete your account. The file doesn't include companies' internal notes and ratings about you; ask the data controller for those."],
    ],
  },
];

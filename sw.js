/* Türkan İdrak Tefekkür — çevrimdışı katman
   Her istek önce ağa gider; ağ yoksa son kaydedilen kopya gösterilir.
   Böylece güncellemeler hemen gelir, internet kesilince uygulama boş açılmaz.

   30 Kasım 2026: Tarayıcı, arka planda kapattığı bir sekmeyi geri açarken ya da bilgisayar açılışında sekmeleri geri
   getirirken sayfanın elindeki eski kopyasını sunucuya sormadan gösterebiliyor (tablette 29 Kasım'dan önceki manzara
   böyle göründü). Artık sayfanın kendisi her açılışta sunucuya sorulur: değişmemişse sunucu yalnızca "aynı" der,
   değiştiyse yenisi gelir. Bu dosya değişip yeni sürüm devreye girdiğinde de açık duran eski sayfalar bir kez yenilenir.

   21 Aralık 2026: "Önce ağ" ağ yokken işliyordu ama ağ ölü hatta takılınca (telefon uyurken modem bağlantıyı düşürmüş,
   tarayıcı fark etmemiş) cevap da hata da gelmiyor, uygulama geç açılıyor, manzara boş kalıyordu. Artık sayfa ve görseller
   birkaç saniyede gelmezse kayıtlı kopya gösterilir; ağdan istek arkada sürer, gelirse kopya tazelenir, bir dahaki açılışta
   yenisi görünür. Kayıtlı kopya yoksa ağ beklenir. Akış dosyalarına (.json) karışılmaz: onların süresini, kesilmesini ve
   yedek yollarını sayfa kendisi yönetir. Önbellek adı (SURUM) değişmedi: kayıtlı kopyalar korunur, açık sayfalar yenilenmez. */
const SURUM = "ti-2";
const CEKIRDEK = ["./", "manifest.json", "anka-192.png", "anka-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(CEKIRDEK)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  const hazirlik = (async () => {
    const adlar = await caches.keys();
    const eskiler = adlar.filter(a => a !== SURUM);
    await Promise.all(eskiler.map(a => caches.delete(a)));
    await self.clients.claim();
    return eskiler.length > 0;
  })();
  e.waitUntil(hazirlik);
  // Önceki bir sürüm vardıysa (ilk kurulum değilse) açık duran uygulama sayfaları bir kez yenilenir: eski kopya ekranda kalmasın.
  // Bu iş bilerek etkinleşmenin dışında: etkinleşme yenilemeyi beklerse, yenilemenin isteği de etkinleşmeyi bekler ve ikisi kilitlenir.
  hazirlik.then(async eskiVardi => {
    if (!eskiVardi) return;
    const pencereler = await self.clients.matchAll({ type: "window" });
    for (const p of pencereler) {
      let yol = "";
      try { yol = new URL(p.url).pathname; } catch (_) { continue; }
      if (!/\/(index\.html)?$/.test(yol)) continue;      // yalnızca ana uygulama sayfası; Tefekkür yazıları ve kayıt sayfası olduğu gibi kalır
      p.navigate(p.url).catch(() => {});
    }
  }).catch(() => {});
});

function anahtar(istek, adres) {
  // akis.json?t=… ve ?y=… gibi sorgular tek kopyada toplansın
  if (istek.mode === "navigate" || /\.json$/.test(adres.pathname)) return adres.origin + adres.pathname;
  return istek;
}

// Sayfanın kendisi (gezinme isteği) tarayıcının elindeki kopyaya güvenilmeden sunucuya sorularak alınır
function agdan(istek) {
  if (istek.mode !== "navigate") return fetch(istek);
  let sor;
  try { sor = new Request(istek, { cache: "no-cache" }); } catch (_) { return fetch(istek); }
  return fetch(sor);
}

// genis: ağ hata verdiyse (bağlantı yok) her sayfa isteğine ana sayfanın kopyası verilebilir, eskisi gibi.
// Yalnız süre dolduysa ağ belki yavaş ama işliyordur: o zaman yalnız aynı sayfanın kopyası verilir, başka sayfa yerine ana sayfa açılmaz.
async function kayitliKopya(istek, adres, genis) {
  const depo = await caches.open(SURUM);
  const kayit = await depo.match(anahtar(istek, adres));
  if (kayit) return kayit;
  const kok = new URL("./", self.location.href);
  if (istek.mode === "navigate" && (genis || adres.pathname === kok.pathname || adres.pathname === kok.pathname + "index.html")) {
    const ana = await depo.match(kok.href);
    if (ana) return ana;
  }
  return null;
}

// Ağdan ilk cevabın beklendiği süre; dolunca kayıtlı kopya varsa o gösterilir
const BEKLE_SAYFA = 4000, BEKLE_DOSYA = 3000;
const uyku = ms => new Promise(coz => setTimeout(coz, ms));

self.addEventListener("fetch", e => {
  const istek = e.request;
  if (istek.method !== "GET") return;
  const adres = new URL(istek.url);
  if (adres.origin !== self.location.origin) return;   // yayıncı görselleri, çeviri, yazı tipleri: dokunma
  if (/\.mp4$/i.test(adres.pathname)) return;           // açılış videosu: tarayıcının kendi önbelleği yönetsin

  let kayitIsi = Promise.resolve();
  const ag = agdan(istek).then(yanit => {
    if (yanit.ok && yanit.type === "basic") {
      const kopya = yanit.clone();
      kayitIsi = caches.open(SURUM).then(c => c.put(anahtar(istek, adres), kopya)).catch(() => {});
    }
    return yanit;
  });
  // Kayıtlı kopya gösterilse de ağdan gelen yanıt kopyaya yazılana kadar işçi kapanmasın
  e.waitUntil(ag.then(() => kayitIsi, () => {}));

  e.respondWith((async () => {
    if (/\.json$/i.test(adres.pathname)) {               // akış dosyaları: süreyi sayfa yönetir
      try { return await ag; }
      catch (hata) { const kayit = await kayitliKopya(istek, adres, true); if (kayit) return kayit; throw hata; }
    }
    const sonuc = await Promise.race([
      ag.then(yanit => ({ yanit }), hata => ({ hata })),
      uyku(istek.mode === "navigate" ? BEKLE_SAYFA : BEKLE_DOSYA).then(() => null)
    ]);
    if (sonuc && sonuc.yanit) return sonuc.yanit;
    const kayit = await kayitliKopya(istek, adres, !!(sonuc && sonuc.hata));
    if (kayit) return kayit;
    if (sonuc && sonuc.hata) throw sonuc.hata;
    return ag;                                            // kayıtlı kopya yok: ağı beklemekten başka yol yok
  })());
});

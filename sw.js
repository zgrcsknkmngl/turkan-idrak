/* Türkan İdrak Tefekkür — çevrimdışı katman
   Her istek önce ağa gider; ağ yoksa son kaydedilen kopya gösterilir.
   Böylece güncellemeler hemen gelir, internet kesilince uygulama boş açılmaz.

   30 Kasım 2026: Tarayıcı, arka planda kapattığı bir sekmeyi geri açarken ya da bilgisayar açılışında sekmeleri geri
   getirirken sayfanın elindeki eski kopyasını sunucuya sormadan gösterebiliyor (tablette 29 Kasım'dan önceki manzara
   böyle göründü). Artık sayfanın kendisi her açılışta sunucuya sorulur: değişmemişse sunucu yalnızca "aynı" der,
   değiştiyse yenisi gelir. Bu dosya değişip yeni sürüm devreye girdiğinde de açık duran eski sayfalar bir kez yenilenir. */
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

self.addEventListener("fetch", e => {
  const istek = e.request;
  if (istek.method !== "GET") return;
  const adres = new URL(istek.url);
  if (adres.origin !== self.location.origin) return;   // yayıncı görselleri, çeviri, yazı tipleri: dokunma
  if (/\.mp4$/i.test(adres.pathname)) return;           // açılış videosu: tarayıcının kendi önbelleği yönetsin

  e.respondWith((async () => {
    try {
      const yanit = await agdan(istek);
      if (yanit.ok && yanit.type === "basic") {
        const kopya = yanit.clone();
        caches.open(SURUM).then(c => c.put(anahtar(istek, adres), kopya)).catch(() => {});
      }
      return yanit;
    } catch (hata) {
      const depo = await caches.open(SURUM);
      const kayit = await depo.match(anahtar(istek, adres));
      if (kayit) return kayit;
      if (istek.mode === "navigate") {
        const ana = await depo.match(new URL("./", self.location.href).href);
        if (ana) return ana;
      }
      throw hata;
    }
  })());
});

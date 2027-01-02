/* Türkan İdrak Tefekkür — kaynak tarayıcı
   GitHub'ın sunucusunda yarım saatte bir çalışır. Ürettikleri:
     akis.json          bütün yazılar (özgün dilleriyle; çeviriyi okur kendi cihazında ister)
     y/<kod>/index.html her yazının paylaşım sayfası (önizleme kartı + İdrak'a yönlendirme)
     sitemap.xml, robots.txt, .nojekyll, tefekkur.json (yoksa)
     otag.json, otag/   Otağ: son 72 saatin önem puanları ve her günün seçkisi (Panoya İğnelenenler)
   Hiçbir dış bağımlılığı yok, kurulum gerektirmez. */

const fs = require("fs");
const crypto = require("crypto");

/* YouTube kanalı (2 Ocak 2027): kanalın yalnız uzun yayınları (kanal kimliğinin UC'si yerine UULF: YouTube'un kendi "Videolar" listesi);
   kısa yayınlar (Shorts) akışı doldurmasın. O liste açılmazsa kanalın bütün yüklemelerinden kısalar ayıklanarak alınır. */
function ytKanal(kimlik) {
  const b = "https://www.youtube.com/feeds/videos.xml?";
  return { url: b + "playlist_id=UULF" + kimlik.slice(2), yedek: b + "channel_id=" + kimlik, yasakYol: /^\/shorts\//i };
}
const KAYNAKLAR = [
  /* ===================== DÜŞÜNCE KURULUŞLARI =====================
     ✓ = besleme adresi kurumun kendi sitesinden veya RSS dizininden doğrulandı
     G = kurum besleme vermiyor, Google Haberler üzerinden                      */

  // -- Kuzey Amerika --
  // 23 Ekim 2026: yazısını açınca ücret ya da abonelik isteyen kaynaklar çıkarılmıştı; 7 Kasım 2026'da bu karar geri alındı, hepsi
  // dosyanın sonundaki ABONELİKLİ KÖKLÜ KAYNAKLAR bölümüne geri döndü. O gün çıkarılanlar:
  // Le Monde, SCMP, The Hindu, Japan Times, Christian Sci. Monitor, Haaretz, The New York Times, The Wall Street Journal, Financial Times, Reuters, The Brazilian Report, The East African, The Jakarta Post, Foreign Affairs, Foreign Policy, World Politics Review, MIT Teknoloji, The Diplomat, The Economist, Le Monde Diplomatique, Caixin, Nikkei Asia, Bloomberg Opinion, Project Syndicate, London Review of Books, Times Literary Supplement, New York Review of Books, The Bookseller, Le Monde des Livres, El País Babelia, Cahiers du Cinéma
  { ad:"RAND", ulke:"ABD", tur:"kurum", url:"https://www.rand.org/pubs/new.xml" },                        // ✓
  { ad:"FPRI", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:fpri.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                               // ✓
  { ad:"War on the Rocks", ulke:"ABD", tur:"kurum", url:"https://warontherocks.com/feed/" },                          // ✓
  { ad:"National Interest", ulke:"ABD", tur:"kurum", url:"https://nationalinterest.org/feed",
    yedek:"https://news.google.com/rss/search?q=site:nationalinterest.org+when:120d&hl=en-US&gl=US&ceid=US:en" },   // ✓ kendi beslemesi zaman zaman 403 veriyor; o zaman yedek yol
  { ad:"Long War Journal", ulke:"ABD", tur:"kurum", url:"https://www.longwarjournal.org/feed" },                      // ✓
  { ad:"Cipher Brief", ulke:"ABD", tur:"kurum", url:"https://www.thecipherbrief.com/feeds/feed.rss" },            // ✓
  { ad:"Foreign Policy In Focus", ulke:"ABD", tur:"kurum", url:"https://fpif.org/feed/" },                              // ✓
  { ad:"Brookings", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:brookings.edu+when:120d&hl=en-US&gl=US&ceid=US:en" },                                    // G
  { ad:"AEI", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:aei.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                                          // G
  { ad:"Carnegie", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:carnegieendowment.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                            // G
  { ad:"CIPS Kanada", ulke:"Kanada", tur:"kurum", url:"https://www.cips-cepi.ca/feed/" },                           // ✓

  // -- Avrupa --
  { ad:"Chatham House", ulke:"İngiltere", tur:"kurum", url:"https://www.chathamhouse.org/path/whatsnew.xml" },           // ✓
  { ad:"Crisis Group", ulke:"Belçika", tur:"kurum", url:"https://www.crisisgroup.org/rss" },                          // ✓
  { ad:"ECFR", ulke:"Avrupa", tur:"kurum", url:"https://news.google.com/rss/search?q=site:ecfr.eu+when:120d&hl=en-US&gl=US&ceid=US:en" },                                    // ✓
  { ad:"Foreign Policy Centre", ulke:"İngiltere", tur:"kurum", url:"https://fpc.org.uk/feed/" },                              // ✓
  // Berlin Policy Journal 2020'de kapandı; DGAP yerine Internationale Politik Quarterly'yi çıkarıyor
  { ad:"IPQ Berlin", ulke:"Almanya", tur:"dergi", url:"https://news.google.com/rss/search?q=site:ip-quarterly.com+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },   // G
  { ad:"Bruegel", ulke:"Belçika", tur:"kurum", url:"https://news.google.com/rss/search?q=site:bruegel.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                                      // G
  { ad:"SWP Berlin", ulke:"Almanya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:swp-berlin.org+when:120d&hl=en-US&gl=US&ceid=US:en" },   // G
  { ad:"Elcano", ulke:"İspanya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:realinstitutoelcano.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                          // G

  // -- Türkiye --
  { ad:"SETA", ulke:"Türkiye", tur:"kurum", url:"https://news.google.com/rss/search?q=site:setav.org+when:120d&hl=tr&gl=TR&ceid=TR:tr" },                                  // G
  { ad:"ORSAM", ulke:"Türkiye", tur:"kurum", url:"https://news.google.com/rss/search?q=site:orsam.org.tr+when:120d&hl=tr&gl=TR&ceid=TR:tr" },                               // G
  // Site Aralık 2026'da researchcenter.trt.net.tr adresine taşındı; eski besleme şimdilik yönlendirmeyle çalışıyor, kesilirse Google yedekte
  { ad:"TRT World Rapor", ulke:"Türkiye", tur:"kurum", url:"https://researchcentre.trtworld.com/feed/", yedek:"https://news.google.com/rss/search?q=site:researchcenter.trt.net.tr+when:60d&hl=en-US&gl=US&ceid=US:en" },

  // -- Rusya ve Avrasya --
  { ad:"RIAC", ulke:"Rusya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:russiancouncil.ru+when:120d&hl=en-US&gl=US&ceid=US:en" },                                // G
  { ad:"Valdai", ulke:"Rusya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:valdaiclub.com+when:120d&hl=en-US&gl=US&ceid=US:en" },                                   // G

  // -- Asya --
  { ad:"ORF Hindistan", ulke:"Hindistan", tur:"kurum", url:"https://news.google.com/rss/search?q=site:orfonline.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                                    // G
  { ad:"East Asia Forum", ulke:"Avustralya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:eastasiaforum.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                                // G

  // -- Ortadoğu --
  { ad:"El Cezire Etüd", ulke:"Katar", tur:"kurum", url:"https://studies.aljazeera.net/en/rss.xml" },

  // -- Afrika --
  // 19 Aralık 2026: konu beslemesi bir taramada boş döndü, yedeği yoktu; Google yedeği eklendi
  { ad:"SAIIA Güney Afrika", ulke:"Güney Afrika", tur:"kurum", url:"https://saiia.org.za/thematic-area/foreign-policy/feed/", yedek:"https://news.google.com/rss/search?q=site:saiia.org.za+when:30d&hl=en-US&gl=US&ceid=US:en" },  // ✓
  { ad:"ISS Afrika", ulke:"Güney Afrika", tur:"kurum", url:"https://news.google.com/rss/search?q=site:issafrica.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                                    // G

  // -- Küresel --
  { ad:"Dünya Ekonomik Forumu", ulke:"İsviçre", tur:"kurum", url:"https://news.google.com/rss/search?q=site:weforum.org+when:120d&hl=en-US&gl=US&ceid=US:en" },                                   // G

  /* ===================== DERGİLER ===================== */
  { ad:"Der Spiegel", ulke:"Almanya", tur:"dergi", url:"https://www.spiegel.de/international/index.rss" },           // ✓
  { ad:"The Nation", ulke:"ABD", tur:"dergi", url:"https://www.thenation.com/subject/foreign-policy/feed/" },   // ✓
  { ad:"Rest of World", ulke:"ABD", tur:"dergi", url:"https://restofworld.org/feed/latest/" },                     // ✓
  { ad:"Yale E360", ulke:"ABD", tur:"dergi", url:"https://e360.yale.edu/feed.xml" },                           // ✓
  { ad:"Americas Quarterly", ulke:"ABD", tur:"dergi", url:"https://news.google.com/rss/search?q=site:americasquarterly.org+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },                  // ✓
  { ad:"Asia Times", ulke:"Hong Kong", tur:"dergi", url:"https://asiatimes.com/category/world/feed/" },               // ✓
  { ad:"Jacobin", ulke:"ABD", tur:"dergi", url:"https://jacobin.com/feed" },
  { ad:"+972 Magazine", ulke:"Yafa", tur:"dergi", url:"https://news.google.com/rss/search?q=site:972mag.com+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },
  // --- Dergiler, G20 genişlemesi (24 Ekim 2026): ücretsiz, ciddi ve düzenli yayın yapan dergiler; yoksa The Conversation'ın o ülke baskısı ---
  { ad:"Aeon", ulke:"İngiltere", tur:"dergi", url:"https://aeon.co/feed.rss", yedek:"https://news.google.com/rss/search?q=site:aeon.co+when:30d&hl=en-US&gl=US&ceid=US:en" },
  // ---- Bilim, tarih, psikoloji ve fikir dergileri (Kasım 2026) ----
  { ad:"Quanta Magazine", ulke:"ABD", tur:"dergi", url:"https://www.quantamagazine.org/feed/", yedek:"https://news.google.com/rss/search?q=site:quantamagazine.org+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: matematik, fizik, biyoloji; Simons Vakfı
  { ad:"Nautilus", ulke:"ABD", tur:"dergi", url:"https://nautil.us/feed/", yedek:"https://news.google.com/rss/search?q=site:nautil.us+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: bilim ve düşünce
  { ad:"Noema", ulke:"ABD", tur:"dergi", url:"https://www.noemamag.com/feed/", yedek:"https://news.google.com/rss/search?q=site:noemamag.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: fikir dergisi; Berggruen Enstitüsü
  { ad:"Knowable Magazine", ulke:"ABD", tur:"dergi", url:"https://knowablemagazine.org/rss", yedek:"https://news.google.com/rss/search?q=site:knowablemagazine.org+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: Annual Reviews; bilim insanlarının alanlarını anlattığı dergi
  { ad:"Undark", ulke:"ABD", tur:"dergi", url:"https://undark.org/feed/", yedek:"https://news.google.com/rss/search?q=site:undark.org+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: bilim ve toplum; MIT Knight Science Journalism
  { ad:"JSTOR Daily", ulke:"ABD", tur:"dergi", url:"https://daily.jstor.org/feed/", yedek:"https://news.google.com/rss/search?q=site:daily.jstor.org+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: tarih, düşünce; akademik araştırmanın geniş okura anlatımı
  { ad:"Smithsonian Magazine", ulke:"ABD", tur:"dergi", url:"https://www.smithsonianmag.com/rss/latest_articles/", yedek:"https://news.google.com/rss/search?q=site:smithsonianmag.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: tarih, bilim, kültür
  { ad:"Greater Good", ulke:"ABD", tur:"dergi", url:"https://greatergood.berkeley.edu/site/rss/articles", yedek:"https://news.google.com/rss/search?q=site:greatergood.berkeley.edu+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: psikoloji; UC Berkeley
  { ad:"Psyche", ulke:"İngiltere", tur:"dergi", url:"https://psyche.co/feed.rss", yedek:"https://news.google.com/rss/search?q=site:psyche.co+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: psikoloji, felsefe; Aeon'un kardeşi
  { ad:"Public Domain Review", ulke:"İngiltere", tur:"kitap", url:"https://publicdomainreview.org/rss.xml", yedek:"https://news.google.com/rss/search?q=site:publicdomainreview.org+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: tarih, sanat, eski metinler
  { ad:"bioGraphic", ulke:"ABD", tur:"dergi", url:"https://news.google.com/rss/search?q=site:biographic.com+when:60d&hl=en-US&gl=US&ceid=US:en", kesfet:true },   // Hakai Magazine Aralık 2024'te kapandı, ekibi Ocak 2025'te bioGraphic'le birleşti: doğa ve deniz bilimi
  { ad:"Pesquisa FAPESP", ulke:"Brezilya", tur:"dergi", url:"https://revistapesquisa.fapesp.br/feed/", yedek:"https://news.google.com/rss/search?q=site:revistapesquisa.fapesp.br+when:30d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },   // yeni: São Paulo Araştırma Vakfı'nın bilim dergisi
  { ad:"SciDev.Net", ulke:"Uluslararası", tur:"dergi", url:"https://www.scidev.net/global/feed/", yedek:"https://news.google.com/rss/search?q=site:scidev.net+when:30d&hl=en-US&gl=US&ceid=US:en" },   // yeni: Küresel Güney'de bilim ve kalkınma
  { ad:"Sarkaç", ulke:"Türkiye", tur:"dergi", url:"https://sarkac.org/feed/", yedek:"https://news.google.com/rss/search?q=site:sarkac.org+when:30d&hl=tr&gl=TR&ceid=TR:tr" },   // yeni: bilim, felsefe, tarih
  { ad:"Le Grand Continent", ulke:"Fransa", tur:"dergi", url:"https://legrandcontinent.eu/fr/feed/", yedek:"https://news.google.com/rss/search?q=site:legrandcontinent.eu+when:30d&hl=fr&gl=FR&ceid=FR:fr" },
  { ad:"IPG Journal", ulke:"Almanya", tur:"dergi", url:"https://www.ips-journal.eu/articles.rss", yedek:"https://news.google.com/rss/search?q=site:ips-journal.eu+when:60d&hl=en-US&gl=US&ceid=US:en" },   // ✓ 29 Ekim 2026: .io Rusça baskıydı ve Google Haberler'de neredeyse yoktu; Friedrich-Ebert-Stiftung'un İngilizce baskısının kendi beslemesine geçildi
  { ad:"Decode39", ulke:"İtalya", tur:"dergi", url:"https://decode39.com/feed/", yedek:"https://news.google.com/rss/search?q=site:decode39.com+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Social Europe", ulke:"Avrupa Birliği", tur:"dergi", url:"https://www.socialeurope.eu/feed", yedek:"https://news.google.com/rss/search?q=site:socialeurope.eu+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Russia in Global Affairs", ulke:"Rusya", tur:"dergi", url:"https://eng.globalaffairs.ru/feed/", yedek:"https://news.google.com/rss/search?q=site:eng.globalaffairs.ru+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Insight Turkey", ulke:"Türkiye", tur:"dergi", url:"https://news.google.com/rss/search?q=site:insightturkey.com+when:90d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Perspektif", ulke:"Türkiye", tur:"dergi", url:"https://news.google.com/rss/search?q=site:perspektif.online+when:30d&hl=tr&gl=TR&ceid=TR:tr", coz:true },
  { ad:"Daktilo1984", ulke:"Türkiye", tur:"dergi", url:"https://daktilo1984.com/feed/", yedek:"https://news.google.com/rss/search?q=site:daktilo1984.com+when:30d&hl=tr&gl=TR&ceid=TR:tr" },
  // 2 Ocak 2027: davranışsal ekonomi yazıları; sitenin İngilizce ve Korece kopyaları (en., ko.) alınmaz
  { ad:"Cemre Yoldaş", ulke:"Türkiye", tur:"dergi", dil:"tr", url:"https://www.cemreyoldas.com/blog-feed.xml", yasakAlan:/^(?!www\.)[a-z]{2}\.cemreyoldas\.com$/i, yedek:"https://news.google.com/rss/search?q=site:cemreyoldas.com+when:365d&hl=tr&gl=TR&ceid=TR:tr" },
  { ad:"Al Majalla", ulke:"Suudi Arabistan", tur:"dergi", url:"https://news.google.com/rss/search?q=site:en.majalla.com+when:30d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"China-US Focus", ulke:"Çin", tur:"dergi", url:"https://news.google.com/rss/search?q=site:chinausfocus.com+when:30d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Sixth Tone", ulke:"Çin", tur:"dergi", url:"https://news.google.com/rss/search?q=site:sixthtone.com+when:14d&hl=en-US&gl=US&ceid=US:en", coz:true },
  // 4 Aralık 2026: Çin Komünist Partisi'nin kuramsal dergisi; İngilizce baskısı China Daily'nin alt sitesinde yayımlanıyor
  { ad:"Qiushi", alan:"qstheory.cn", ulke:"Çin", tur:"dergi", url:"https://news.google.com/rss/search?q=site:regional.chinadaily.com.cn/Qiushi+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Nippon.com", ulke:"Japonya", tur:"dergi", url:"https://www.nippon.com/en/rss-all/", yedek:"https://news.google.com/rss/search?q=site:nippon.com+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Global Asia", ulke:"Güney Kore", tur:"dergi", url:"https://news.google.com/rss/search?q=site:globalasia.org+when:90d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"The India Forum", ulke:"Hindistan", tur:"dergi", url:"https://news.google.com/rss/search?q=site:theindiaforum.in+when:60d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"The Conversation Endonezya", ulke:"Endonezya", tur:"dergi", url:"https://theconversation.com/id/articles.atom", yedek:"https://news.google.com/rss/search?q=site:theconversation.com/id+when:14d&hl=id&gl=ID&ceid=ID:id" },
  { ad:"The Walrus", ulke:"Kanada", tur:"dergi", url:"https://thewalrus.ca/feed/", yedek:"https://news.google.com/rss/search?q=site:thewalrus.ca+when:30d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Policy Options", ulke:"Kanada", tur:"dergi", url:"https://policyoptions.irpp.org/feed/", yedek:"https://news.google.com/rss/search?q=site:policyoptions.irpp.org+when:90d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Nueva Sociedad", ulke:"Arjantin", tur:"dergi", url:"https://news.google.com/rss/search?q=site:nuso.org+when:30d&hl=es-419&gl=MX&ceid=MX:es-419", coz:true },
  { ad:"Revista Anfibia", ulke:"Arjantin", tur:"dergi", url:"https://www.revistaanfibia.com/feed/", yedek:"https://news.google.com/rss/search?q=site:revistaanfibia.com+when:30d&hl=es-419&gl=MX&ceid=MX:es-419" },
  { ad:"Letras Libres", ulke:"Meksika", tur:"dergi", url:"https://letraslibres.com/feed/", yedek:"https://news.google.com/rss/search?q=site:letraslibres.com+when:30d&hl=es-419&gl=MX&ceid=MX:es-419" },
  { ad:"The Conversation Brezilya", ulke:"Brezilya", tur:"dergi", url:"https://theconversation.com/br/articles.atom", yedek:"https://news.google.com/rss/search?q=site:theconversation.com/br+when:14d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
  { ad:"Inside Story", ulke:"Avustralya", tur:"dergi", url:"https://insidestory.org.au/feed/", yedek:"https://news.google.com/rss/search?q=site:insidestory.org.au+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"The Conversation Afrika", ulke:"Güney Afrika", tur:"dergi", url:"https://theconversation.com/africa/articles.atom", yedek:"https://news.google.com/rss/search?q=site:theconversation.com/africa+when:14d&hl=en-US&gl=US&ceid=US:en" },

  /* ===================== HABER AJANSLARI ===================== */
  // 15 Kasım 2026: okurun isteğiyle El Cezire'nin kendisi, özgün adıyla; uzun dosyalar "El Cezire Dosya"da kaldığı için burada yinelenmez
  { ad:"Al Jazeera", ulke:"Katar", tur:"ajans", url:"https://www.aljazeera.com/xml/rss/all.xml", yolHaric:"/features/", yedek:"https://news.google.com/rss/search?q=site:aljazeera.com/news+when:7d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"El Cezire Dosya", ulke:"Katar", tur:"ajans", url:"https://www.aljazeera.com/xml/rss/all.xml", yolIcerir:"/features/", yedek:"https://news.google.com/rss/search?q=site:aljazeera.com/features+when:120d&hl=en-US&gl=US&ceid=US:en" },                // ✓
  { ad:"BBC Dünya", ulke:"İngiltere", alan:"bbc.com", tur:"ajans", url:"https://feeds.bbci.co.uk/news/world/rss.xml" },              // ✓
  { ad:"Deutsche Welle", ulke:"Almanya", tur:"ajans", url:"https://rss.dw.com/rdf/rss-en-top" },                        // ✓
  { ad:"France 24", ulke:"Fransa", tur:"ajans", url:"https://www.france24.com/en/rss" },                          // ✓
  { ad:"Euronews", ulke:"Avrupa Birliği", tur:"ajans", url:"https://www.euronews.com/rss", yedek:"https://news.google.com/rss/search?q=site:euronews.com+when:7d&hl=en-US&gl=US&ceid=US:en" },   // 15 Kasım 2026: okurun isteğiyle; 1993'te on Avrupa kamu yayıncısınca kuruldu, AB fonlu, merkezi Brüksel
  // 4 Aralık 2026: Guardian'ın beslemeleri 23 Kasım'dan beri tarayıcının sunucusuna 403 veriyor; o zaman Google Haberler yedeği
  { ad:"The Guardian", ulke:"İngiltere", tur:"ajans", url:"https://www.theguardian.com/world/rss", yedek:"https://news.google.com/rss/search?q=site:theguardian.com/world+when:7d&hl=en-GB&gl=GB&ceid=GB:en" },
  { ad:"IPS Küresel Güney", ulke:"Uluslararası", tur:"ajans", url:"https://www.ipsnews.net/news/regional-categories/global/feed/" }, // ✓
  { ad:"Telesur", ulke:"Venezuela", tur:"ajans", url:"https://www.telesurenglish.net/feed/", yedek:"https://news.google.com/rss/search?q=site:telesurenglish.net+when:120d&hl=en-US&gl=US&ceid=US:en" },                       // ✓
  { ad:"MercoPress", ulke:"Uruguay", tur:"ajans", url:"https://en.mercopress.com/rss/", yedek:"https://news.google.com/rss/search?q=site:en.mercopress.com+when:30d&hl=en-US&gl=US&ceid=US:en" },                           // ✓
  { ad:"Colombia Reports", ulke:"Kolombiya", tur:"ajans", url:"https://colombiareports.com/feed/" },                        // ✓
  { ad:"Daily Maverick", ulke:"Güney Afrika", tur:"ajans", url:"https://www.dailymaverick.co.za/rss", saatDuzelt:-120 },   // saatleri Güney Afrika saatiyle (UTC+2) yazıp "GMT" diyor                      // ✓
  { ad:"Morocco World News", ulke:"Fas", tur:"ajans", url:"https://news.google.com/rss/search?q=site:moroccoworldnews.com+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },     // ✓
  { ad:"Arab News", ulke:"Suudi Arabistan", tur:"ajans", url:"https://www.arabnews.com/rss.xml" },   // ✓
  { ad:"Asharq Al-Awsat", ulke:"Suudi Arabistan", tur:"ajans", url:"https://aawsat.com/feed", yedek:"https://news.google.com/rss/search?q=site:aawsat.com+when:7d&hl=ar&gl=SA&ceid=SA:ar", arapcaEleme:true, ucSaat:6 },   // 23 Aralık 2026: Şarku'l-Avsat, 1978'den beri Londra merkezli pan-Arap gazetesi; Arapça asıl baskı (akışta Arapça yazan ikinci kaynak)
  { ad:"ThePrint", ulke:"Hindistan", tur:"ajans", url:"https://theprint.in/category/world/feed/", yedek:"https://news.google.com/rss/search?q=site:theprint.in/world+when:3d&hl=en-US&gl=US&ceid=US:en" },                 // ✓
  { ad:"Balkan Insight", ulke:"Balkanlar", tur:"ajans", url:"https://balkaninsight.com/feed/" },                          // ✓
  { ad:"Euractiv", ulke:"Belçika", tur:"ajans", url:"https://www.euractiv.com/?feed=mcfeed", yedek:"https://news.google.com/rss/search?q=site:euractiv.com+when:120d&hl=en-US&gl=US&ceid=US:en" },                            // ✓
  { ad:"Kommersant", ulke:"Rusya", tur:"ajans", url:"https://www.kommersant.ru/RSS/main.xml", yedek:"https://news.google.com/rss/search?q=site:kommersant.ru+when:7d&hl=ru&gl=RU&ceid=RU:ru" },
  { ad:"ProPublica", ulke:"ABD", tur:"ajans", url:"https://www.propublica.org/feeds/propublica/main" },         // ✓
  { ad:"Mongabay", ulke:"ABD", tur:"ajans", url:"https://news.mongabay.com/feed" },                           // ✓
  { ad:"Gazete Oksijen", ulke:"Türkiye", tur:"ajans", url:"https://news.google.com/rss/search?q=site:gazeteoksijen.com+when:120d&hl=tr&gl=TR&ceid=TR:tr", coz:true, numara:/-(\d{5,})\/?$/, bsky:"gazeteoksijen.com" },
  // 12 Ekim 2026: yeni kaynaklar (besleme adresleri yayincilarin guncel adresleriyle dogrulandi)
  { ad:"EDAM", ulke:"Türkiye", tur:"kurum", url:"https://edam.org.tr/feed/", yedek:"https://news.google.com/rss/search?q=site:edam.org.tr+when:120d&hl=tr&gl=TR&ceid=TR:tr" },
  // 15 Kasım 2026: okurun isteğiyle; Mavi Vatan doktrininin kurucusu E. Koramiral Cem Gürdeniz'in yayını. İdrak'taki ilk tek kişilik ses
  { ad:"Mavi Vatan Geopolitics", ulke:"Türkiye", tur:"kurum", url:"https://mavivatan.substack.com/feed", yedek:"https://news.google.com/rss/search?q=site:mavivatan.substack.com+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Cem Gürdeniz", ulke:"Türkiye", tur:"kurum", dil:"tr", ...ytKanal("UCmMpujTO6BSWTAicQFdXdOg") },   // Mavi Vatan'ın yazılı yayınının yanında kendi kanalı
  { ad:"Fehim Taştekin", ulke:"Türkiye", tur:"kurum", dil:"tr", ...ytKanal("UCOWQEzp21AMWY1J-6Gf33CQ") },   // dış politika, Orta Doğu, Kafkasya
  { ad:"Hediye Levent", ulke:"Türkiye", tur:"kurum", dil:"tr", ...ytKanal("UCkPEaoS5O3E8fMFqI1K7Brw") },   // Orta Doğu ve Arap coğrafyası
  { ad:"Boğaziçi Türk Araştırmaları", ulke:"Türkiye", tur:"kurum", dil:"tr", ...ytKanal("UCyl3ywUmhpq3ppQSXC3tegg") },   // üniversite kulübünün konferansları
  { ad:"Politico", ulke:"ABD", tur:"ajans", url:"https://rss.politico.com/politics-news.xml", yedek:"https://news.google.com/rss/search?q=site:politico.com+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Middle East Eye", ulke:"İngiltere", tur:"ajans", url:"https://www.middleeasteye.net/rss", yedek:"https://news.google.com/rss/search?q=site:middleeasteye.net+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Haaretz", ulke:"Yafa", tur:"ajans", ucretli:true, url:"https://www.haaretz.com/srv/haaretz-latest-headlines", yedek:"https://news.google.com/rss/search?q=site:haaretz.com+when:120d&hl=en-US&gl=US&ceid=US:en" },   // 27 Ekim 2026: okurun isteğiyle geri alındı (23 Ekim'de ücretliler arasında çıkarılmıştı)
  // 14 Kasım 2026: Google Haberler araması Haaretz'ten günde ancak 20 kadar haber getiriyordu, okurun aradığı haham haberi akışta yoktu; artık kendi beslemesinden
  { ad:"Tehran Times", ulke:"İran", tur:"ajans", url:"https://www.tehrantimes.com/rss", yedek:"https://news.google.com/rss/search?q=site:tehrantimes.com+when:7d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Prensa Latina", ulke:"Küba", tur:"ajans", url:"https://news.google.com/rss/search?q=site:plenglish.com+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Mexico News Daily", ulke:"Meksika", tur:"ajans", url:"https://mexiconewsdaily.com/feed/", yedek:"https://news.google.com/rss/search?q=site:mexiconewsdaily.com+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Premium Times", ulke:"Nijerya", tur:"ajans", url:"https://www.premiumtimesng.com/feed", yedek:"https://news.google.com/rss/search?q=site:premiumtimesng.com+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Ahram Online", ulke:"Mısır", tur:"ajans", url:"https://news.google.com/rss/search?q=site:english.ahram.org.eg+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"Dawn", ulke:"Pakistan", tur:"ajans", url:"https://www.dawn.com/feeds/home", yedek:"https://news.google.com/rss/search?q=site:dawn.com+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Yonhap", ulke:"Güney Kore", tur:"ajans", url:"https://en.yna.co.kr/RSS/news.xml", yedek:"https://news.google.com/rss/search?q=site:en.yna.co.kr+when:120d&hl=en-US&gl=US&ceid=US:en" },
  // 4 Aralık 2026: Çin'in ağırlığı — dünya ekonomisinin altıda biri, nüfusun yüzde 17'si, düşünce kuruluşlarında ikinci ülke; Türkan'da
  // hiç Çin ajansı yoktu. Xinhua, Global Times ve China Daily'nin kendi beslemesi yok: Google Haberler'den, kendi beslemesi
  // çıkarsa tarayıcı kendiliğinden ona geçer. CGTN'in kendi beslemesi var.
  // 5 Aralık 2026: The Paper (澎湃) çıkarıldı. Günde 130'u aşkın yazısının çoğu Çin'in yerel haberleriydi (il il hava durumu,
  // trafik kazaları, sağlık tavsiyeleri, dizi reyting listeleri); akışı kirletiyordu. Çin'i öbür beş ajans karşılıyor.
  { ad:"Xinhua", ulke:"Çin", tur:"ajans", url:"https://news.google.com/rss/search?q=site:english.news.cn+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true, kesfet:true },
  { ad:"CGTN", ulke:"Çin", tur:"ajans", url:"https://www.cgtn.com/subscribe/rss/section/world.xml", yedek:"https://news.google.com/rss/search?q=site:cgtn.com+when:7d&hl=en-US&gl=US&ceid=US:en" },
  // 15 Aralık 2026: Global Times'ın yazılarının yarısı Google Haberler'den 15-17 saat geç geliyordu; artık kendi haber site haritasından (Google yedekte)
  { ad:"Global Times", ulke:"Çin", tur:"ajans", url:"https://www.globaltimes.cn/sitemap.xml", harita:true, yedek:"https://news.google.com/rss/search?q=site:globaltimes.cn+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true },
  { ad:"China Daily", ulke:"Çin", tur:"ajans", url:"https://news.google.com/rss/search?q=site:chinadaily.com.cn+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true, kesfet:true },
  { ad:"Kyiv Independent", ulke:"Ukrayna", tur:"ajans", url:"https://kyivindependent.com/news-archive/rss/", yedek:"https://news.google.com/rss/search?q=site:kyivindependent.com+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"The Young Turks", ulke:"ABD", tur:"ajans", url:"https://www.youtube.com/feeds/videos.xml?channel_id=UC1yBKRuGpC1tSM73A0ZjYjQ" },   // Cenk Uygur; yazılı yayını ve açık beslemesi yok, YouTube kanalının kendi beslemesi
  // 2 Ocak 2027: Kırım Türkü gazeteci Gülsüm Halilova'nın kurduğu, Kiev merkezli Türk dünyası yayını; yazılı yayını yok, YouTube kanalının kendi beslemesi
  { ad:"Tercüman", ulke:"Ukrayna", tur:"ajans", dil:"tr", ...ytKanal("UCk7oJ2gFRZhW1oQEV1b2QCA") },
  // 2 Ocak 2027: kurucunun seçtiği YouTube kanalları; her biri içeriğinin bölümünde (ajans: bunlar, kurum, dergi ve kitap aşağıda)
  { ad:"Oksijen TV", ulke:"Türkiye", tur:"ajans", dil:"tr", ...ytKanal("UCPKFFLAjURTjAq4pdE3cRTg") },
  { ad:"Politico Europe", ulke:"Belçika", tur:"ajans", url:"https://www.politico.eu/feed/", yedek:"https://news.google.com/rss/search?q=site:politico.eu+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"AA Analiz", ulke:"Türkiye", tur:"ajans", url:"https://www.aa.com.tr/tr/rss/default?cat=analiz" },
  // 29 Aralık 2026: kurucunun isteğiyle Anadolu Ajansı'nın, TRT World'ün ve Cumhuriyet'in haberleri. Üçü de günde yüzü aşkın haber geçtiği
  // için üç saatlik pay (ucSaat) var; şirket bülteni, galeri, video, resmî ilan gibi haber olmayan bölümler yasakYol ile dışarıda kalır.
  { ad:"Anadolu Ajansı", ulke:"Türkiye", tur:"ajans", alan:"aa.com.tr", url:"https://www.aa.com.tr/tr/rss/default?cat=guncel", yedek:"https://news.google.com/rss/search?q=site:aa.com.tr/tr+when:1d&hl=tr&gl=TR&ceid=TR:tr", yalnizTurkce:true, ucSaat:6,
    yasakYol:/^\/(?:(?!tr\/)[a-z]{2,3}\/|tr\/(?:analiz|sirkethaberleri|info|pg|vg|foto-?galeri|video-?galeri|spor|yasam|saglik|yesilhat|teyithatti|ayrimcilikhatti|gunun-basliklari)(?:\/|$))/i },
  { ad:"TRT World", ulke:"Türkiye", tur:"ajans", url:"https://news.google.com/rss/search?q=site:trtworld.com+when:7d&hl=en-US&gl=US&ceid=US:en", kesfet:true, ucSaat:6,
    yasakAlan:/^(?:research\w*|www\.research\w*)\./i, yasakYol:/^\/(?:video|listen|podcasts?|live|sport|lifestyle|topics?|author)(?:\/|$)/i },
  { ad:"Cumhuriyet", ulke:"Türkiye", tur:"ajans", url:"https://www.cumhuriyet.com.tr/rss", yedek:"https://news.google.com/rss/search?q=site:cumhuriyet.com.tr+when:1d&hl=tr&gl=TR&ceid=TR:tr", yalnizTurkce:true, ucSaat:6,
    yasakYol:/^\/(?:foto-?galeri|galeri|video|cumhuriyet-tv|astroloji|gurme|moda|otomotiv|oyun|yasam|spor|magazin|resmi-ilan\w*|hava-durumu|namaz-vakitleri|e-?gazete|haberleri|haber-kaynagi|is-dunyasi|kesfet|tv-rehberi)(?:\/|$)/i,
    yasakBaslik:/deprem mi oldu|son dakika deprem|doluluk oran|yüzde kaç oldu|saat kaçta|hangi kanalda|ne zaman,? nerede|nerede,? ne zaman|masterchef|survivor|cesedi bulundu|burç yorum|çekiliş sonuç|şans topu|sayısal loto|milli piyango sonuç|on numara|yeni bölüm|fragman/iu },
  { ad:"BirGün", ulke:"Türkiye", tur:"ajans", url:"https://www.birgun.net/rss/home", yalnizTurkce:true, yedek:"https://news.google.com/rss/search?q=site:birgun.net+when:1d&hl=tr&gl=TR&ceid=TR:tr" },
  // 15 Aralık 2026: Google Haberler soL'un haberlerinin bir kısmını hiç getirmiyordu (13 bin ton kayıp buğday haberi gibi) ve saatleri
  // üç saat erken veriyordu (sayfanın kendi yayın etiketi de üç saat erken). Kendi beslemesi yok; artık sitenin kendi haritasından:
  // haritada her haberin adresi ve doğru saati (+03:00) var, başlık ve fotoğraf yazının kendi sayfasından okunur. Google yedekte.
  // İlk gerçek taramada harita GitHub'ın sunucusuna 403 verdi; yazılar yine Google'dan geldi. O yoldan gelen ve yazının
  // sayfasından saat alınan haberlerde (/haber/ ile başlayan adresler) saat 74 haberin 74'ünde tam üç saat erkendi; köşe yazısı,
  // Ortaklaşa, infografik ve fotoğraf galerisi sayfalarının saati doğruydu. sayfaSaati yalnız o haber sayfalarını üç saat ileri alır.
  { ad:"soL Haber", ulke:"Türkiye", tur:"ajans", alan:"sol.org.tr", url:"https://haber.sol.org.tr/sitemap-news.xml", harita:true, haritaSaati:"lastmod", haritaGun:3, sayfaSaati:{ yol:"/haber/", dakika:180 }, yedek:"https://news.google.com/rss/search?q=site:sol.org.tr+when:3d&hl=tr&gl=TR&ceid=TR:tr", coz:true },
  // Raporlar ve endeksler (16 Ekim 2026)
  { ad:"Heritage", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:heritage.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  // --- G20 genişlemesi (24 Ekim 2026): Suudi Arabistan dahil bütün G20 ülkelerinden düşünce kuruluşu ---
  { ad:"IFRI", ulke:"Fransa", tur:"kurum", url:"https://news.google.com/rss/search?q=site:ifri.org+when:30d&hl=fr&gl=FR&ceid=FR:fr" },
  { ad:"IRIS", ulke:"Fransa", tur:"kurum", url:"https://www.iris-france.org/feed/", yedek:"https://news.google.com/rss/search?q=site:iris-france.org+when:30d&hl=fr&gl=FR&ceid=FR:fr" },
  { ad:"Institut Montaigne", ulke:"Fransa", tur:"kurum", url:"https://news.google.com/rss/search?q=site:institutmontaigne.org+when:30d&hl=fr&gl=FR&ceid=FR:fr" },
  { ad:"IAI", ulke:"İtalya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:iai.it+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"JIIA", ulke:"Japonya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:jiia.or.jp+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Sasakawa Peace Foundation", ulke:"Japonya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:spf.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Tokyo Foundation", ulke:"Japonya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:tokyofoundation.org+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Asan Institute", ulke:"Güney Kore", tur:"kurum", url:"https://en.asaninst.org/feed/", yedek:"https://news.google.com/rss/search?q=site:asaninst.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CCG", ulke:"Çin", tur:"kurum", url:"https://news.google.com/rss/search?q=site:ccg.org.cn+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CIIS", ulke:"Çin", tur:"kurum", url:"https://news.google.com/rss/search?q=site:ciis.org.cn+when:90d&hl=en-US&gl=US&ceid=US:en" },
  // 4 Aralık 2026: Tsinghua Üniversitesi Uluslararası Güvenlik ve Strateji Merkezi eklenmişti (aynı gün eklenen SIIS de çıkarılmıştı:
  // beslemesi yok, Google Haberler dizinlemiyordu). 15 Aralık 2026: CISS Tsinghua da çıkarıldı; üç ayda gelen üç kaydı "People",
  // "Young Talent Programs" gibi sayfalardı, tek yazı yoktu.
  { ad:"CSIS Endonezya", ulke:"Endonezya", tur:"kurum", url:"https://www.csis.or.id/feed/", yedek:"https://news.google.com/rss/search?q=site:csis.or.id+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CEBRI", ulke:"Brezilya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:cebri.org+when:60d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
  { ad:"Instituto Igarapé", ulke:"Brezilya", tur:"kurum", url:"https://igarape.org.br/en/feed/", yedek:"https://news.google.com/rss/search?q=site:igarape.org.br+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CIPPEC", ulke:"Arjantin", tur:"kurum", url:"https://www.cippec.org/feed/", yedek:"https://news.google.com/rss/search?q=site:cippec.org+when:60d&hl=es-419&gl=MX&ceid=MX:es-419" },
  { ad:"Ember", ulke:"İngiltere", tur:"kurum", url:"https://ember-energy.org/feed/", yedek:"https://news.google.com/rss/search?q=site:ember-energy.org+when:60d&hl=en-US&gl=US&ceid=US:en" },   // On Think Tanks, İzlenecek 55 Düşünce Kuruluşu 2026
  { ad:"Dejusticia", ulke:"Kolombiya", tur:"kurum", url:"https://www.dejusticia.org/feed/", yedek:"https://news.google.com/rss/search?q=site:dejusticia.org+when:60d&hl=es-419&gl=CO&ceid=CO:es-419" },   // On Think Tanks, İzlenecek 55 Düşünce Kuruluşu 2026
  // On Think Tanks, İzlenecek 55 Düşünce Kuruluşu 2026 listesinden (kendi beslemesi yoksa Google Haberler yolu devreye girer)
  { ad:"CGD", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:cgdev.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"ODI Global", ulke:"İngiltere", tur:"kurum", url:"https://news.google.com/rss/search?q=site:odi.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Stimson", ulke:"ABD", tur:"kurum", url:"https://stimson.org/feed/", yedek:"https://news.google.com/rss/search?q=site:stimson.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"WCPP", ulke:"İngiltere", tur:"kurum", url:"https://wcpp.org.uk/feed/", yedek:"https://news.google.com/rss/search?q=site:wcpp.org.uk+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CIPS Indonesia", ulke:"Endonezya", tur:"kurum", url:"https://cips-indonesia.org/feed/", yedek:"https://news.google.com/rss/search?q=site:cips-indonesia.org+when:60d&hl=id&gl=ID&ceid=ID:id" },
  { ad:"CISDI", ulke:"Endonezya", tur:"kurum", url:"https://cisdi.org/feed/", yedek:"https://news.google.com/rss/search?q=site:cisdi.org+when:60d&hl=id&gl=ID&ceid=ID:id" },
  { ad:"LPEM FEB UI", ulke:"Endonezya", tur:"kurum", url:"https://lpem.org/feed/", yedek:"https://news.google.com/rss/search?q=site:lpem.org+when:60d&hl=id&gl=ID&ceid=ID:id" },
  { ad:"PSHK", ulke:"Endonezya", tur:"kurum", url:"https://pshk.or.id/feed/", yedek:"https://news.google.com/rss/search?q=site:pshk.or.id+when:60d&hl=id&gl=ID&ceid=ID:id" },
  { ad:"oiip", ulke:"Avusturya", tur:"kurum", url:"https://oiip.ac.at/feed/", yedek:"https://news.google.com/rss/search?q=site:oiip.ac.at+when:60d&hl=de&gl=DE&ceid=DE:de" },
  { ad:"ECDPM", ulke:"Hollanda", tur:"kurum", url:"https://news.google.com/rss/search?q=site:ecdpm.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"GCSP", ulke:"İsviçre", tur:"kurum", url:"https://news.google.com/rss/search?q=site:gcsp.ch+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Juan de Mariana", ulke:"İspanya", tur:"kurum", url:"https://juandemariana.org/feed/", yedek:"https://news.google.com/rss/search?q=site:juandemariana.org+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Polis180", ulke:"Almanya", tur:"kurum", url:"https://polis180.org/feed/", yedek:"https://news.google.com/rss/search?q=site:polis180.org+when:60d&hl=de&gl=DE&ceid=DE:de" },
  { ad:"PSSI", ulke:"Çekya", tur:"kurum", url:"https://pssi.cz/feed/", yedek:"https://news.google.com/rss/search?q=site:pssi.cz+when:60d&hl=cs&gl=CZ&ceid=CZ:cs" },
  { ad:"CEP Chile", ulke:"Şili", tur:"kurum", url:"https://cepchile.cl/feed/", yedek:"https://news.google.com/rss/search?q=site:cepchile.cl+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"FCD Ecuador", ulke:"Ekvador", tur:"kurum", url:"https://ciudadaniaydesarrollo.org/feed/", yedek:"https://news.google.com/rss/search?q=site:ciudadaniaydesarrollo.org+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Datalat", ulke:"Ekvador", tur:"kurum", url:"https://datalat.org/feed/", yedek:"https://news.google.com/rss/search?q=site:datalat.org+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"IEP Perú", ulke:"Peru", tur:"kurum", url:"https://iep.org.pe/feed/", yedek:"https://news.google.com/rss/search?q=site:iep.org.pe+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Instituto E+", ulke:"Brezilya", tur:"kurum", url:"https://emaisenergia.org/feed/", yedek:"https://news.google.com/rss/search?q=site:emaisenergia.org+when:60d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
  { ad:"Instituto Millenium", ulke:"Brezilya", tur:"kurum", url:"https://institutomillenium.org.br/feed/", yedek:"https://news.google.com/rss/search?q=site:institutomillenium.org.br+when:60d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
  { ad:"Libertank", ulke:"Kolombiya", tur:"kurum", url:"https://libertank.co/feed/", yedek:"https://news.google.com/rss/search?q=site:libertank.co+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"ME Council", ulke:"Katar", tur:"kurum", url:"https://mecouncil.org/feed/", yedek:"https://news.google.com/rss/search?q=site:mecouncil.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"GLPS", ulke:"Kosova", tur:"kurum", url:"https://legalpoliticalstudies.org/feed/", yedek:"https://news.google.com/rss/search?q=site:legalpoliticalstudies.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Aapti", ulke:"Hindistan", tur:"kurum", url:"https://aapti.in/feed/", yedek:"https://news.google.com/rss/search?q=site:aapti.in+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Martin Chautari", ulke:"Nepal", tur:"kurum", url:"https://martinchautari.org.np/feed/", yedek:"https://news.google.com/rss/search?q=site:martinchautari.org.np+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Sustainable Futures", ulke:"Hindistan", tur:"kurum", url:"https://sustainablefutures.org/feed/", yedek:"https://news.google.com/rss/search?q=site:sustainablefutures.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"ACET", ulke:"Gana", tur:"kurum", url:"https://acetforafrica.org/feed/", yedek:"https://news.google.com/rss/search?q=site:acetforafrica.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Afrobarometer", ulke:"Gana", tur:"kurum", url:"https://afrobarometer.org/feed/", yedek:"https://news.google.com/rss/search?q=site:afrobarometer.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"APHRC", ulke:"Kenya", tur:"kurum", url:"https://aphrc.org/feed/", yedek:"https://news.google.com/rss/search?q=site:aphrc.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CDD West Africa", ulke:"Nijerya", tur:"kurum", url:"https://cddwestafrica.org/feed/", yedek:"https://news.google.com/rss/search?q=site:cddwestafrica.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CODE", ulke:"Nijerya", tur:"kurum", url:"https://connecteddevelopment.org/feed/", yedek:"https://news.google.com/rss/search?q=site:connecteddevelopment.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CSEA", ulke:"Nijerya", tur:"kurum", url:"https://cseaafrica.org/feed/", yedek:"https://news.google.com/rss/search?q=site:cseaafrica.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"GCRO", ulke:"Güney Afrika", tur:"kurum", url:"https://gcro.ac.za/feed/", yedek:"https://news.google.com/rss/search?q=site:gcro.ac.za+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"IEA Kenya", ulke:"Kenya", tur:"kurum", url:"https://ieakenya.or.ke/feed/", yedek:"https://news.google.com/rss/search?q=site:ieakenya.or.ke+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"IPAR", ulke:"Senegal", tur:"kurum", url:"https://ipar.sn/feed/", yedek:"https://news.google.com/rss/search?q=site:ipar.sn+when:60d&hl=fr&gl=FR&ceid=FR:fr" },
  { ad:"PARI", ulke:"Güney Afrika", tur:"kurum", url:"https://pari.org.za/feed/", yedek:"https://news.google.com/rss/search?q=site:pari.org.za+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"ZIPAR", ulke:"Zambiya", tur:"kurum", url:"https://zipar.org.zm/feed/", yedek:"https://news.google.com/rss/search?q=site:zipar.org.zm+when:60d&hl=en-US&gl=US&ceid=US:en" },
  // On Think Tanks, İzlenecek 100 Düşünce Kuruluşu 2025 listesinden
  { ad:"A New Approach", ulke:"Avustralya", tur:"kurum", url:"https://newapproach.org.au/feed/", yedek:"https://news.google.com/rss/search?q=site:newapproach.org.au+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Carnegie Council", ulke:"ABD", tur:"kurum", url:"https://carnegiecouncil.org/feed/", yedek:"https://news.google.com/rss/search?q=site:carnegiecouncil.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"E3G", ulke:"İngiltere", tur:"kurum", url:"https://e3g.org/feed/", yedek:"https://news.google.com/rss/search?q=site:e3g.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Grattan Institute", ulke:"Avustralya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:grattan.edu.au+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"IFS", ulke:"İngiltere", tur:"kurum", url:"https://news.google.com/rss/search?q=site:ifs.org.uk+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Jamestown Foundation", ulke:"ABD", tur:"kurum", url:"https://jamestown.org/feed/", yedek:"https://news.google.com/rss/search?q=site:jamestown.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"More in Common", ulke:"İngiltere", tur:"kurum", url:"https://moreincommon.org.uk/feed/", yedek:"https://news.google.com/rss/search?q=site:moreincommon.org.uk+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Quincy Institute", ulke:"ABD", tur:"kurum", url:"https://quincyinst.org/feed/", yedek:"https://news.google.com/rss/search?q=site:quincyinst.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Vera Institute", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:vera.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CAPS Unlock", ulke:"Kazakistan", tur:"kurum", url:"https://capsunlock.org/feed/", yedek:"https://news.google.com/rss/search?q=site:capsunlock.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"IDEAS Malaysia", ulke:"Malezya", tur:"kurum", url:"https://ideas.org.my/feed/", yedek:"https://news.google.com/rss/search?q=site:ideas.org.my+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Khazanah Research Institute", ulke:"Malezya", tur:"kurum", url:"https://krinstitute.org/feed/", yedek:"https://news.google.com/rss/search?q=site:krinstitute.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"SMERU", ulke:"Endonezya", tur:"kurum", url:"https://smeru.or.id/feed/", yedek:"https://news.google.com/rss/search?q=site:smeru.or.id+when:60d&hl=id&gl=ID&ceid=ID:id" },
  { ad:"TDRI", ulke:"Tayland", tur:"kurum", url:"https://news.google.com/rss/search?q=site:tdri.or.th+when:60d&hl=th&gl=TH&ceid=TH:th" },
  { ad:"Centre for Future Generations", ulke:"Belçika", tur:"kurum", url:"https://cfg.eu/feed/", yedek:"https://news.google.com/rss/search?q=site:cfg.eu+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CIDOB", ulke:"İspanya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:cidob.org+when:60d&hl=es&gl=ES&ceid=ES:es" },
  { ad:"EPC", ulke:"Belçika", tur:"kurum", url:"https://news.google.com/rss/search?q=site:epc.eu+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"foraus", ulke:"İsviçre", tur:"kurum", url:"https://foraus.ch/feed/", yedek:"https://news.google.com/rss/search?q=site:foraus.ch+when:60d&hl=de&gl=DE&ceid=DE:de" },
  { ad:"Forum Energii", ulke:"Polonya", tur:"kurum", url:"https://forum-energii.eu/feed/", yedek:"https://news.google.com/rss/search?q=site:forum-energii.eu+when:60d&hl=pl&gl=PL&ceid=PL:pl" },
  { ad:"GPPi", ulke:"Almanya", tur:"kurum", url:"https://gppi.net/feed/", yedek:"https://news.google.com/rss/search?q=site:gppi.net+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"ELIAMEP", ulke:"Yunanistan", tur:"kurum", url:"https://eliamep.gr/feed/", yedek:"https://news.google.com/rss/search?q=site:eliamep.gr+when:60d&hl=el&gl=GR&ceid=GR:el" },
  { ad:"Kultura Liberalna", ulke:"Polonya", tur:"dergi", url:"https://kulturaliberalna.pl/feed/", yedek:"https://news.google.com/rss/search?q=site:kulturaliberalna.pl+when:60d&hl=pl&gl=PL&ceid=PL:pl" },
  { ad:"SIPRI", ulke:"İsveç", tur:"kurum", url:"https://news.google.com/rss/search?q=site:sipri.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"U4", ulke:"Norveç", tur:"kurum", url:"https://news.google.com/rss/search?q=site:u4.no+when:60d&hl=en-US&gl=US&ceid=US:en" },
  // 4 Aralık 2026: FUSADES çıkarıldı — sitesi beslemesi olmayan ve yazılarına tarih koymayan yeni bir sisteme geçti, Google Haberler de dizinlemiyor
  { ad:"CEDICE Libertad", ulke:"Venezuela", tur:"kurum", url:"https://cedice.org.ve/feed/", yedek:"https://news.google.com/rss/search?q=site:cedice.org.ve+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Espacio Público", ulke:"Şili", tur:"kurum", url:"https://espaciopublico.cl/feed/", yedek:"https://news.google.com/rss/search?q=site:espaciopublico.cl+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Ethos", ulke:"Meksika", tur:"kurum", url:"https://ethos.org.mx/feed/", yedek:"https://news.google.com/rss/search?q=site:ethos.org.mx+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"FGV", ulke:"Brezilya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:portal.fgv.br+when:60d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
  { ad:"Ideas para la Paz", ulke:"Kolombiya", tur:"kurum", url:"https://ideaspaz.org/feed/", yedek:"https://news.google.com/rss/search?q=site:ideaspaz.org+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Fundar Argentina", ulke:"Arjantin", tur:"kurum", url:"https://fund.ar/feed/", yedek:"https://news.google.com/rss/search?q=site:fund.ar+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Fundar México", ulke:"Meksika", tur:"kurum", url:"https://fundar.org.mx/feed/", yedek:"https://news.google.com/rss/search?q=site:fundar.org.mx+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"GRADE", ulke:"Peru", tur:"kurum", url:"https://grade.org.pe/feed/", yedek:"https://news.google.com/rss/search?q=site:grade.org.pe+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"INESAD", ulke:"Bolivya", tur:"kurum", url:"https://inesad.edu.bo/feed/", yedek:"https://news.google.com/rss/search?q=site:inesad.edu.bo+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"IPEA", ulke:"Brezilya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:ipea.gov.br+when:60d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
  { ad:"IPE Perú", ulke:"Peru", tur:"kurum", url:"https://ipe.org.pe/feed/", yedek:"https://news.google.com/rss/search?q=site:ipe.org.pe+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Plataforma CIPÓ", ulke:"Brezilya", tur:"kurum", url:"https://plataformacipo.org/feed/", yedek:"https://news.google.com/rss/search?q=site:plataformacipo.org+when:60d&hl=pt-BR&gl=BR&ceid=BR:pt-419" },
  // 4 Aralık 2026: REDES'in araştırmaları sitede ayrı "publicacion" türünde; genel besleme yalnız yıllardır güncellenmeyen yazıları veriyordu
  { ad:"REDES Perú", ulke:"Peru", tur:"kurum", url:"https://www.redesarrollo.pe/feed/?post_type=publicacion", yedek:"https://news.google.com/rss/search?q=site:redesarrollo.pe+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"SPDA", ulke:"Peru", tur:"kurum", url:"https://spda.org.pe/feed/", yedek:"https://news.google.com/rss/search?q=site:spda.org.pe+when:60d&hl=es-419&gl=US&ceid=US:es-419" },
  { ad:"Al-Shabaka", ulke:"Filistin", tur:"kurum", url:"https://al-shabaka.org/feed/", yedek:"https://news.google.com/rss/search?q=site:al-shabaka.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Arab Reform Initiative", ulke:"Fransa", tur:"kurum", url:"https://arab-reform.net/feed/", yedek:"https://news.google.com/rss/search?q=site:arab-reform.net+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Pal-Think", ulke:"Filistin", tur:"kurum", url:"https://palthink.org/feed/", yedek:"https://news.google.com/rss/search?q=site:palthink.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Policy Center for the New South", ulke:"Fas", tur:"kurum", url:"https://policycenter.ma/feed/", yedek:"https://news.google.com/rss/search?q=site:policycenter.ma+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"APRI Armenia", ulke:"Ermenistan", tur:"kurum", url:"https://apri.institute/feed/", yedek:"https://news.google.com/rss/search?q=site:apri.institute+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"BCSP", ulke:"Sırbistan", tur:"kurum", url:"https://bezbednost.org/feed/", yedek:"https://news.google.com/rss/search?q=site:bezbednost.org+when:60d&hl=sr&gl=RS&ceid=RS:sr" },
  { ad:"EPI Skopje", ulke:"Kuzey Makedonya", tur:"kurum", url:"https://epi.org.mk/feed/", yedek:"https://news.google.com/rss/search?q=site:epi.org.mk+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"GAP Institute", ulke:"Kosova", tur:"kurum", url:"https://institutigap.org/feed/", yedek:"https://news.google.com/rss/search?q=site:institutigap.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"IDSCS", ulke:"Kuzey Makedonya", tur:"kurum", url:"https://idscs.org.mk/feed/", yedek:"https://news.google.com/rss/search?q=site:idscs.org.mk+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Accountability Lab", ulke:"Pakistan", tur:"kurum", url:"https://accountabilitylab.org/feed/", yedek:"https://news.google.com/rss/search?q=site:accountabilitylab.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CSTEP", ulke:"Hindistan", tur:"kurum", url:"https://cstep.in/feed/", yedek:"https://news.google.com/rss/search?q=site:cstep.in+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Centre for Civil Society", ulke:"Hindistan", tur:"kurum", url:"https://ccs.in/feed/", yedek:"https://news.google.com/rss/search?q=site:ccs.in+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Samriddhi", ulke:"Nepal", tur:"kurum", url:"https://samriddhi.org/feed/", yedek:"https://news.google.com/rss/search?q=site:samriddhi.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"SDPI", ulke:"Pakistan", tur:"kurum", url:"https://sdpi.org/feed/", yedek:"https://news.google.com/rss/search?q=site:sdpi.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  /* 15 Aralık 2026 — ölü ve boş kaynaklar ayıklandı ("niteliksiz nicelik istemem"). Son 60 günde gerçek bir yazı
     getirmeyen, gelen kayıtları iş ilanı, ihale, kayıt sayfası olan kaynaklar çıkarıldı:
     Bajeti Hub (Kenya; beslemesi de Google'daki karşılığı da boş, son kaydı bir konferans kayıt sayfası),
     CAPRI (Jamaika; sitesi robotu reddediyor, Google'dan gelenler "Graphic Design Intern" gibi sayfalar),
     CPDI ve PRIME (Pakistan; "Procurement", "Invitation for Bid", "Articles"), Grupo FARO (Ekvador; tek kaydı "CC01"),
     Institut Concorde (Gabon; eylülden beri yazı yok), STEAR (Belçika; 65 günde tek yazı), The Wire Science (Hindistan;
     beslemesi 90 gündür boş), Kaleka (Endonezya; düşünce kuruluşu değil, saha kuruluşu), CISS Tsinghua (yukarıda).
     Pakistan'ın iki kaynağının yerine ISSI geldi: haftada bir-iki "Issue Brief" yayımlıyor (Bangladeş, Hindistan-ABD, İndus suları,
     COP31); WordPress kategorisinin kendi beslemesinden, açılmazsa Google Haberler'de yalnız "Issue Brief" başlıklı yazıları. */
  { ad:"ISSI", ulke:"Pakistan", tur:"kurum", url:"https://issi.org.pk/category/issi-publications/issi-publications-articles/brief/feed/", yedek:"https://news.google.com/rss/search?q=site:issi.org.pk+%22Issue+Brief%22+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Takshashila", ulke:"Hindistan", tur:"kurum", url:"https://takshashila.org.in/feed/", yedek:"https://news.google.com/rss/search?q=site:takshashila.org.in+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"ACED", ulke:"Benin", tur:"kurum", url:"https://acedafrica.org/feed/", yedek:"https://news.google.com/rss/search?q=site:acedafrica.org+when:60d&hl=fr&gl=FR&ceid=FR:fr" },
  { ad:"Africa Policy Research Institute", ulke:"Nijerya", tur:"kurum", url:"https://afripoli.org/feed/", yedek:"https://news.google.com/rss/search?q=site:afripoli.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"BudgIT", ulke:"Nijerya", tur:"kurum", url:"https://budgit.org/feed/", yedek:"https://news.google.com/rss/search?q=site:budgit.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Busara", ulke:"Kenya", tur:"kurum", url:"https://busara.global/feed/", yedek:"https://news.google.com/rss/search?q=site:busara.global+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"HIPS", ulke:"Somali", tur:"kurum", url:"https://heritageinstitute.org/feed/", yedek:"https://news.google.com/rss/search?q=site:heritageinstitute.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"JCTR", ulke:"Zambiya", tur:"kurum", url:"https://jctr.org.zm/feed/", yedek:"https://news.google.com/rss/search?q=site:jctr.org.zm+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"KIPPRA", ulke:"Kenya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:kippra.or.ke+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"New South Institute", ulke:"Güney Afrika", tur:"kurum", url:"https://nsi.org.za/feed/", yedek:"https://news.google.com/rss/search?q=site:nsi.org.za+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Nkafu Policy Institute", ulke:"Kamerun", tur:"kurum", url:"https://nkafu.org/feed/", yedek:"https://news.google.com/rss/search?q=site:nkafu.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"WATHI", ulke:"Senegal", tur:"kurum", url:"https://wathi.org/feed/", yedek:"https://news.google.com/rss/search?q=site:wathi.org+when:60d&hl=fr&gl=FR&ceid=FR:fr" },
  { ad:"ZeniZeni", ulke:"Güney Afrika", tur:"kurum", url:"https://zenizeni.com/feed/", yedek:"https://news.google.com/rss/search?q=site:zenizeni.com+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"COMEXI", ulke:"Meksika", tur:"kurum", url:"https://news.google.com/rss/search?q=site:consejomexicano.org+when:90d&hl=es-419&gl=MX&ceid=MX:es-419" },
  { ad:"IMCO", ulke:"Meksika", tur:"kurum", url:"https://imco.org.mx/feed/", yedek:"https://news.google.com/rss/search?q=site:imco.org.mx+when:60d&hl=es-419&gl=MX&ceid=MX:es-419" },
  { ad:"Lowy Institute", ulke:"Avustralya", tur:"kurum", url:"https://www.lowyinstitute.org/the-interpreter/rss.xml", yedek:"https://news.google.com/rss/search?q=site:lowyinstitute.org+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"ASPI", ulke:"Avustralya", tur:"kurum", url:"https://www.aspistrategist.org.au/feed/", yedek:"https://news.google.com/rss/search?q=site:aspistrategist.org.au+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"CIGI", ulke:"Kanada", tur:"kurum", url:"https://news.google.com/rss/search?q=site:cigionline.org+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"DGAP", ulke:"Almanya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:dgap.org+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"GIGA", ulke:"Almanya", tur:"kurum", url:"https://news.google.com/rss/search?q=site:giga-hamburg.de+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Gateway House", ulke:"Hindistan", tur:"kurum", url:"https://www.gatewayhouse.in/feed/", yedek:"https://news.google.com/rss/search?q=site:gatewayhouse.in+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"MP-IDSA", ulke:"Hindistan", tur:"kurum", url:"https://news.google.com/rss/search?q=site:idsa.in+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"RUSI", ulke:"İngiltere", tur:"kurum", url:"https://news.google.com/rss/search?q=site:rusi.org+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"IISS", ulke:"İngiltere", tur:"kurum", url:"https://news.google.com/rss/search?q=site:iiss.org+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Cato", ulke:"ABD", tur:"kurum", url:"https://news.google.com/rss/search?q=site:cato.org+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"KAPSARC", ulke:"Suudi Arabistan", tur:"kurum", url:"https://news.google.com/rss/search?q=site:kapsarc.org+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"King Faisal Center", ulke:"Suudi Arabistan", tur:"kurum", url:"https://news.google.com/rss/search?q=site:kfcris.com+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"World Justice Project", ulke:"ABD", tur:"rapor", url:"https://news.google.com/rss/search?q=site:worldjusticeproject.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Freedom House", ulke:"ABD", tur:"rapor", url:"https://news.google.com/rss/search?q=site:freedomhouse.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"RSF", ulke:"Fransa", tur:"rapor", url:"https://news.google.com/rss/search?q=site:rsf.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Transparency International", ulke:"Almanya", tur:"rapor", url:"https://news.google.com/rss/search?q=site:transparency.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Human Rights Watch", ulke:"ABD", tur:"rapor", url:"https://news.google.com/rss/search?q=site:hrw.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Af Örgütü", ulke:"İngiltere", tur:"rapor", url:"https://www.amnesty.org/en/feed/", yedek:"https://news.google.com/rss/search?q=site:amnesty.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  // --- Kültür Sanat / kitap: eleştiri dergileri, yayın dünyası, dünya edebiyatı ve çeviri, bölgelerden sesler ---
  { ad:"Los Angeles Review of Books", ulke:"ABD", tur:"kitap", url:"https://lareviewofbooks.org/feed/", yedek:"https://news.google.com/rss/search?q=site:lareviewofbooks.org+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"The Paris Review", ulke:"ABD", tur:"kitap", url:"https://www.theparisreview.org/blog/feed/", yedek:"https://news.google.com/rss/search?q=site:theparisreview.org+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Publishers Weekly", ulke:"ABD", tur:"kitap", url:"https://www.publishersweekly.com/pw/feeds/recent/index.xml", yedek:"https://news.google.com/rss/search?q=site:publishersweekly.com+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Kirkus Reviews", ulke:"ABD", tur:"kitap", url:"https://news.google.com/rss/search?q=site:kirkusreviews.com+when:30d&hl=en-US&gl=US&ceid=US:en", kesfet:true },
  { ad:"The Guardian Books", ulke:"İngiltere", tur:"kitap", url:"https://www.theguardian.com/books/rss", yedek:"https://news.google.com/rss/search?q=site:theguardian.com/books+when:14d&hl=en-GB&gl=GB&ceid=GB:en" },   // 4 Aralık: 403'e karşı yedek
  { ad:"Words Without Borders", ulke:"ABD", tur:"kitap", url:"https://wordswithoutborders.org/feed/", yedek:"https://news.google.com/rss/search?q=site:wordswithoutborders.org+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Asymptote", ulke:"Uluslararası", tur:"kitap", url:"https://www.asymptotejournal.com/blog/feed/", yedek:"https://news.google.com/rss/search?q=site:asymptotejournal.com+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Literary Hub", ulke:"ABD", tur:"kitap", url:"https://lithub.com/feed/", yedek:"https://news.google.com/rss/search?q=site:lithub.com+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Perlentaucher", ulke:"Almanya", tur:"kitap", url:"https://news.google.com/rss/search?q=site:perlentaucher.de+when:30d&hl=de&gl=DE&ceid=DE:de" },
  { ad:"Gorky", ulke:"Rusya", tur:"kitap", url:"https://gorky.media/feed/", yedek:"https://news.google.com/rss/search?q=site:gorky.media+when:30d&hl=ru&gl=RU&ceid=RU:ru" },
  { ad:"ArabLit", ulke:"Fas", tur:"kitap", url:"https://arablit.org/feed/", yedek:"https://news.google.com/rss/search?q=site:arablit.org+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Brittle Paper", ulke:"Nijerya", tur:"kitap", url:"https://brittlepaper.com/feed/", yedek:"https://news.google.com/rss/search?q=site:brittlepaper.com+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Asian Review of Books", ulke:"Hong Kong", tur:"kitap", url:"https://asianreviewofbooks.com/feed/", yedek:"https://news.google.com/rss/search?q=site:asianreviewofbooks.com+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"K24", ulke:"Türkiye", tur:"kitap", url:"https://www.k24kitap.org/rss", yedek:"https://news.google.com/rss/search?q=site:k24kitap.org+when:60d&hl=tr&gl=TR&ceid=TR:tr" },
  { ad:"TRT 2", ulke:"Türkiye", tur:"kitap", dil:"tr", ...ytKanal("UC2r8FIjCvkYbcbxVe5koa_g") },
  { ad:"İş Sanat", ulke:"Türkiye", tur:"kitap", dil:"tr", ...ytKanal("UCBVs-53x7CRhmHpdfEqABwg") },
  { ad:"Ayhan Sicimoğlu", ulke:"Türkiye", tur:"kitap", dil:"tr", ...ytKanal("UCND8226Fwoc5OJJRhpeHOSw") },   // gezi, müzik, kültür
  { ad:"Pelin Dilara Çolak", ulke:"Türkiye", tur:"kitap", dil:"tr", ...ytKanal("UCLUyXhgymG9MRSV56yPUQ2g") },   // felsefe
  { ad:"Ayşe Eser", ulke:"Almanya", tur:"kitap", dil:"tr", ...ytKanal("UCQazR7nSTkGcSUY4gKgVvbw") },   // felsefe, psikoloji, popüler kültür; ülke kanalın kendi kaydından
  { ad:"Asri Tarih", ulke:"Türkiye", tur:"kitap", dil:"tr", ...ytKanal("UCU71VgPWpl_qhGpyA2zyv2Q") },   // tarih belgeselleri
  { ad:"Bir Aile Meselesi", ulke:"Türkiye", tur:"kitap", dil:"tr", ...ytKanal("UCA2kUCHP4uaqjW_tiVzjWFQ") },   // aile, psikoloji; sitesindeki blogun son yazısı 2019'dan, alınmadı
  { ad:"İris ile GökRuh", ulke:"Türkiye", tur:"kitap", dil:"tr", ...ytKanal("UClE9oytrkHiNvQra0fEwriw") },   // gökbilgi (astroloji); Otağ'a aday olmaz (OTAG_DISI)
  // --- Kültür Sanat / sinema ve dizi eleştirisi: yalnızca eleştiri ağırlıklı, ciddi yayınlar (magazin ve gişe siteleri bilerek dışarıda) ---
  { ad:"Sight and Sound", ulke:"İngiltere", tur:"kitap", url:"https://news.google.com/rss/search?q=%22Sight+and+Sound%22+site:bfi.org.uk+when:60d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Film Comment", ulke:"ABD", tur:"kitap", url:"https://www.filmcomment.com/feed/", yedek:"https://news.google.com/rss/search?q=site:filmcomment.com+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Senses of Cinema", ulke:"Avustralya", tur:"kitap", url:"https://www.sensesofcinema.com/feed/", yedek:"https://news.google.com/rss/search?q=site:sensesofcinema.com+when:90d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"MUBI Notebook", ulke:"Uluslararası", tur:"kitap", url:"https://news.google.com/rss/search?q=site:mubi.com+notebook+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Altyazı", ulke:"Türkiye", tur:"kitap", url:"https://altyazi.net/feed/", yedek:"https://news.google.com/rss/search?q=site:altyazi.net+when:60d&hl=tr&gl=TR&ceid=TR:tr" },
  { ad:"RogerEbert.com", ulke:"ABD", tur:"kitap", url:"https://www.rogerebert.com/feed", yedek:"https://news.google.com/rss/search?q=site:rogerebert.com+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"The Guardian Film", ulke:"İngiltere", tur:"kitap", url:"https://www.theguardian.com/film+tone/reviews/rss", yedek:"https://news.google.com/rss/search?q=site:theguardian.com+film+review+when:14d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Little White Lies", ulke:"İngiltere", tur:"kitap", url:"https://lwlies.com/feed/", yedek:"https://news.google.com/rss/search?q=site:lwlies.com+when:30d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Otros Cines", ulke:"Arjantin", tur:"kitap", url:"https://www.otroscines.com/feed/", yedek:"https://news.google.com/rss/search?q=site:otroscines.com+when:30d&hl=es-419&gl=AR&ceid=AR:es-419" },
  { ad:"BM Haber", ulke:"Uluslararası", tur:"rapor", url:"https://news.un.org/feed/subscribe/en/news/all/rss.xml", yedek:"https://news.google.com/rss/search?q=site:news.un.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"BM İnsan Hakları", ulke:"Uluslararası", tur:"rapor", url:"https://news.google.com/rss/search?q=site:ohchr.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"UNDP", ulke:"Uluslararası", tur:"rapor", url:"https://news.google.com/rss/search?q=site:undp.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"Dünya Bankası", ulke:"Uluslararası", tur:"rapor", url:"https://news.google.com/rss/search?q=site:worldbank.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"IMF", ulke:"Uluslararası", tur:"rapor", url:"https://news.google.com/rss/search?q=site:imf.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"OECD", ulke:"Uluslararası", tur:"rapor", url:"https://news.google.com/rss/search?q=site:oecd.org+when:120d&hl=en-US&gl=US&ceid=US:en" },
  { ad:"McKinsey Global Institute", ulke:"ABD", tur:"rapor", url:"https://news.google.com/rss/search?q=site:mckinsey.com+%22McKinsey+Global+Institute%22+when:120d&hl=en-US&gl=US&ceid=US:en" },

  /* ===================== ABONELİKLİ KÖKLÜ KAYNAKLAR =====================
     7 Kasım 2026: 23 Ekim kararı geri alındı. Yazısını açınca abonelik isteyen köklü ve yön verici kaynaklar
     yeniden listede; okur en azından başlığı ve özeti görür. ucretli:true bu kaynakları işaretler.          */
  { ad:"The New York Times", ulke:"ABD", tur:"ajans", ucretli:true, url:"https://rss.nytimes.com/services/xml/rss/nyt/World.xml", yedek:"https://news.google.com/rss/search?q=site:nytimes.com+when:7d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"The Wall Street Journal", ulke:"ABD", tur:"ajans", ucretli:true, url:"https://feeds.content.dowjones.io/public/rss/RSSWorldNews", yedek:"https://news.google.com/rss/search?q=site:wsj.com+when:7d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Financial Times", ulke:"İngiltere", tur:"ajans", ucretli:true, url:"https://www.ft.com/world?format=rss", yedek:"https://news.google.com/rss/search?q=site:ft.com+when:7d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Reuters", ulke:"İngiltere", tur:"ajans", ucretli:true, url:"https://news.google.com/rss/search?q=site:reuters.com+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true },   // geri alındı
  { ad:"Le Monde", ulke:"Fransa", tur:"ajans", ucretli:true, url:"https://www.lemonde.fr/en/international/rss_full.xml", yedek:"https://news.google.com/rss/search?q=site:lemonde.fr/en+when:7d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"SCMP", ulke:"Hong Kong", tur:"ajans", ucretli:true, url:"https://www.scmp.com/rss/91/feed/", yedek:"https://news.google.com/rss/search?q=site:scmp.com+when:7d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"The Hindu", ulke:"Hindistan", tur:"ajans", ucretli:true, url:"https://www.thehindu.com/news/international/feeder/default.rss", yedek:"https://news.google.com/rss/search?q=site:thehindu.com+when:7d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Japan Times", ulke:"Japonya", tur:"ajans", ucretli:true, url:"https://www.japantimes.co.jp/feed/", yedek:"https://news.google.com/rss/search?q=site:japantimes.co.jp+when:7d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Christian Sci. Monitor", ulke:"ABD", tur:"ajans", ucretli:true, url:"https://rss.csmonitor.com/feeds/world", yedek:"https://news.google.com/rss/search?q=site:csmonitor.com+when:14d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"The Brazilian Report", ulke:"Brezilya", tur:"ajans", ucretli:true, url:"https://rss.beehiiv.com/feeds/EPWB5hzRfW.xml", yedek:"https://news.google.com/rss/search?q=site:newsletters.brazilian.report+when:30d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"The East African", ulke:"Kenya", tur:"ajans", ucretli:true, url:"https://news.google.com/rss/search?q=site:theeastafrican.co.ke+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true },   // geri alındı
  // 15 Aralık 2026: Google Haberler yazıları yarım saatle üç saat arası geç getiriyordu; artık kendi haber site haritasından (Google yedekte)
  { ad:"The Jakarta Post", ulke:"Endonezya", tur:"ajans", ucretli:true, url:"https://www.thejakartapost.com/sitemap_news.xml", harita:true, yedek:"https://news.google.com/rss/search?q=site:thejakartapost.com+when:7d&hl=en-US&gl=US&ceid=US:en", coz:true },   // geri alındı
  { ad:"Foreign Affairs", ulke:"ABD", tur:"dergi", ucretli:true, url:"https://www.foreignaffairs.com/rss.xml", yedek:"https://news.google.com/rss/search?q=site:foreignaffairs.com+when:120d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Foreign Policy", ulke:"ABD", tur:"dergi", ucretli:true, url:"https://foreignpolicy.com/feed/", yedek:"https://news.google.com/rss/search?q=site:foreignpolicy.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"World Politics Review", ulke:"ABD", tur:"dergi", ucretli:true, url:"https://www.worldpoliticsreview.com/feed/", yedek:"https://news.google.com/rss/search?q=site:worldpoliticsreview.com+when:60d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"MIT Teknoloji", ulke:"ABD", tur:"dergi", ucretli:true, url:"https://www.technologyreview.com/feed", yedek:"https://news.google.com/rss/search?q=site:technologyreview.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"The Diplomat", ulke:"ABD", tur:"dergi", ucretli:true, url:"https://thediplomat.com/feed/", yedek:"https://news.google.com/rss/search?q=site:thediplomat.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"The Economist", ulke:"İngiltere", tur:"dergi", ucretli:true, url:"https://www.economist.com/latest/rss.xml", yedek:"https://news.google.com/rss/search?q=site:economist.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // ✓ son 300 yazı; geri alındı
  { ad:"Le Monde Diplomatique", ulke:"Fransa", tur:"dergi", ucretli:true, url:"https://news.google.com/rss/search?q=site:mondediplo.com+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },   // geri alındı
  // 15 Aralık 2026: 14 Aralık'ta Caixin'in yayımladığı 20 yazının 9'u Google Haberler'den hiç gelmedi; artık kendi haber site haritasından (Google yedekte)
  { ad:"Caixin", ulke:"Çin", tur:"dergi", ucretli:true, url:"https://www.caixinglobal.com/sitemap_news.xml", harita:true, yedek:"https://news.google.com/rss/search?q=site:caixinglobal.com+when:120d&hl=en-US&gl=US&ceid=US:en", coz:true },   // geri alındı
  { ad:"Nikkei Asia", ulke:"Japonya", tur:"dergi", ucretli:true, ilkGorulme:true, url:"https://asia.nikkei.com/rss/feed/nar", yedek:"https://news.google.com/rss/search?q=site:asia.nikkei.com+when:120d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Bloomberg Opinion", ulke:"ABD", tur:"dergi", ucretli:true, url:"https://www.bloomberg.com/feeds/bview/news.rss", yedek:"https://news.google.com/rss/search?q=site:bloomberg.com/opinion+when:120d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Project Syndicate", ulke:"Çekya", tur:"dergi", ucretli:true, url:"https://www.project-syndicate.org/rss", yedek:"https://news.google.com/rss/search?q=site:project-syndicate.org+when:120d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"London Review of Books", ulke:"İngiltere", tur:"kitap", ucretli:true, url:"https://www.lrb.co.uk/feeds/rss", yedek:"https://news.google.com/rss/search?q=site:lrb.co.uk+when:60d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Times Literary Supplement", ulke:"İngiltere", tur:"kitap", ucretli:true, url:"https://www.the-tls.com/feed/", yedek:"https://news.google.com/rss/search?q=site:the-tls.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"New York Review of Books", ulke:"ABD", tur:"kitap", ucretli:true, url:"https://www.nybooks.com/feed/", yedek:"https://news.google.com/rss/search?q=site:nybooks.com+when:30d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"The Bookseller", ulke:"İngiltere", tur:"kitap", ucretli:true, url:"https://www.thebookseller.com/rss/news", yedek:"https://news.google.com/rss/search?q=site:thebookseller.com+when:14d&hl=en-US&gl=US&ceid=US:en" },   // geri alındı
  { ad:"Le Monde des Livres", ulke:"Fransa", tur:"kitap", ucretli:true, url:"https://www.lemonde.fr/livres/rss_full.xml", yedek:"https://news.google.com/rss/search?q=site:lemonde.fr+livres+when:14d&hl=fr&gl=FR&ceid=FR:fr" },   // geri alındı
  { ad:"El País Babelia", ulke:"İspanya", tur:"kitap", ucretli:true, url:"https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/babelia/portada", yedek:"https://news.google.com/rss/search?q=site:elpais.com+Babelia+when:30d&hl=es&gl=ES&ceid=ES:es" },   // geri alındı
  { ad:"Cahiers du Cinéma", ulke:"Fransa", tur:"kitap", ucretli:true, url:"https://www.cahiersducinema.com/feed/", yedek:"https://news.google.com/rss/search?q=site:cahiersducinema.com+when:60d&hl=fr&gl=FR&ceid=FR:fr" },   // geri alındı
  { ad:"Time", ulke:"ABD", tur:"dergi", ucretli:true, url:"https://time.com/feed/", yedek:"https://news.google.com/rss/search?q=site:time.com+when:14d&hl=en-US&gl=US&ceid=US:en" },   // yeni; kendi beslemesi açılmazsa yedek yol
  { ad:"Bloomberg", ulke:"ABD", tur:"ajans", ucretli:true, url:"https://feeds.bloomberg.com/politics/news.rss", yedek:"https://news.google.com/rss/search?q=site:bloomberg.com/news+when:7d&hl=en-US&gl=US&ceid=US:en" },   // ✓ yeni; siyaset beslemesi
  { ad:"Fayn", ulke:"Türkiye", tur:"dergi", ucretli:true, url:"https://www.fayn.press/rss/", yedek:"https://news.google.com/rss/search?q=site:fayn.press+when:30d&hl=tr&gl=TR&ceid=TR:tr" },   // ✓ yeni; Ghost beslemesi, yazıların bir kısmı abonelere özel
  // Aposto 29 Aralık 2026'da eklendi, aynı gün kurucunun kararıyla çıkarıldı: Google Haberler yazıyla kısa notu ayırt ettirmiyor.

  // -- Türkiye'den kültür ve edebiyat dergileri (7 Kasım 2026) --
];

const ARSIV_SINIRI = 70;
/* Haber ajansları ve gazeteler günde onlarca haber yayımlar; 70 yazı onlarda ancak iki-üç günü tutuyordu,
   aramada kaybolan haberler oluyordu. Ajanslarda son 72 saatin tamamı tutulur: en az 70, en çok 150 yazı. */
const AJANS_ARSIV_SAAT = 72, AJANS_ARSIV_TAVAN = 150;
function arsivKes(liste, tur, ucSaat) {
  if (tur !== "ajans") return liste.slice(0, ARSIV_SINIRI);
  liste = ajansSeyrelt(liste, ucSaat);                                   // günde en çok 40 yazı (yukarıda, "Ajans gürültüsü")
  const z = y => { const d = tarihOku(y.tarih); return d ? d.getTime() : 0; };
  const sirali = liste.map((y, i) => [z(y), i, y]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(x => x[2]);
  const sinir = Date.now() - AJANS_ARSIV_SAAT * 3600e3;
  const taze = sirali.filter(y => z(y) >= sinir).length;
  return sirali.slice(0, Math.min(AJANS_ARSIV_TAVAN, Math.max(ARSIV_SINIRI, taze)));
}
/* Özet: tamamlanmış son cümlede kesilir; ilk cümle uzunsa onu bitirecek kadar ileri gidilir. Yarım cümle bırakılmaz. */
/* Kısaltmanın noktası cümle bitirmez (30 Aralık 2026): "Ms. Lee searched…" özeti "Ms." diye kesiliyordu. Unvanlar ve tek harfli
   adlar (J. Mohammed) hiçbir zaman, "No. 18", "Dec. 29" gibi kısaltmalar rakam gelince, "U.S. Department", "Inc. Magazine" gibi
   ikili olanlar arkasından yeni cümle başlatan bir kelime (The, It, But…) gelmedikçe cümle sonu sayılmaz.
   index.html ile tara.js'te aynıdır (birinde değişirse ötekinde de değişmeli). */
const KS_UNVAN = new Set(("Mr Mrs Ms Mx Dr Prof St Ste Sen Rep Gov Gen Lt Col Maj Capt Cpt Sgt Cpl Brig Adm Cmdr Rev Hon Pres Supt Insp Msgr Mt Messrs vs Vs " +
  "Doç Yrd Öğr Gör Av Sn Hz Op Uzm Alb Org Korg Tümg Tuğg Yzb Bşk Dra Sra Srta Lic Ing Dña Gral Exmo Mgr Hr Nr Sig Dott św проф акад им св ул ген Св Проф Dz Hj").split(" "));
const KS_RAKAM = new Set("No Nos Art Arts Vol Fig Sec Ch pp p art vol núm No Jan Feb Mar Apr Jun Jul Aug Sep Sept Oct Nov Dec ст стр".split(" "));
const KS_IKILI = new Set("Jr Sr Inc Ltd Co Corp Bros Int Ave Blvd".split(" "));
const KS_BASLAR = /^["'“‘«(\[]*(The|A|An|In|On|At|It|Its|He|She|His|Her|They|Their|We|Our|You|I|But|And|So|Yet|As|If|For|This|That|These|Those|There|What|When|Where|Why|How|Who|While|With|After|Before|Since|Not|No|Now|One|Many|Some|Most|From|By|To|Is|Are|Was|Can|Will|Despite|Although|However|Instead|Meanwhile|According)(?![\p{L}\p{N}])/u;
function kisaltmaNoktasi(once, sonra){     // once: noktaya kadar olan metin (nokta hariç); sonra: noktadan sonrası
  const m = /(?:^|[\s"'“”‘’«»(\[\u2010-\u2015-])((?:\p{L}{1,3}\.)*\p{L}{1,6})$/u.exec(String(once).slice(-24));
  if (!m) return false;
  const k = m[1], s = String(sonra).trimStart();
  if (KS_UNVAN.has(k)) return true;
  if (KS_RAKAM.has(k) && /^\d/.test(s)) return true;
  if (KS_IKILI.has(k)) return !KS_BASLAR.test(s);
  if (k.includes(".")) return !KS_BASLAR.test(s);                    // U.S., J.P., L.A., a.m.
  return /^\p{Lu}$/u.test(k) && k !== "I" && !KS_BASLAR.test(s);     // tek büyük harf: Tracy L. Barnett
}
function kisalt(o, sinir = 320){
  if (!o || o.length <= sinir) return o;
  const re = /[.!?…؟।]+["'”’»)\]]*(?=\s+\S)|[。！？]+/gu; let x, son = -1, ilk = -1;
  while ((x = re.exec(o))) { if (x[0] === "." && kisaltmaNoktasi(o.slice(0, x.index), o.slice(x.index + 1))) continue; const e = x.index + x[0].length; if (ilk < 0) ilk = e; if (e <= sinir) son = e; else break; }
  if (son >= 80) return o.slice(0, son).trim();
  if (ilk > 0 && ilk <= 600) return o.slice(0, ilk).trim();
  return o.slice(0, sinir).replace(/\s+\S*$/, "") + "…";
}
const TARAYICI = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

/* ---------- site adresi ----------
   Özel alan adı bağlanınca GitHub depoya CNAME dosyası koyar. O andan
   itibaren bütün paylaşım bağlantıları kendiliğinden yeni adrese geçer. */
const PAGES_ADRESI = "https://zgrcsknkmngl.github.io/turkan-idrak/";
function tabanAdres() {
  try {
    const c = fs.readFileSync("CNAME", "utf8").trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
    if (c) return "https://" + c + "/";
  } catch (e) { /* CNAME yok: GitHub adresi */ }
  return PAGES_ADRESI;
}
const TABAN = tabanAdres();
const AD = "Türkan İdrak Tefekkür";

/* Paylaşım kodu: yazının bağlantısından türetilen 12 haneli sabit kod.
   Aynı yazı her taramada aynı kodu alır; paylaşılan bağlantı hiç değişmez. */
function payKodu(y) {
  return crypto.createHash("sha1").update(String(y.link || y.baslik || y.id)).digest("hex").slice(0, 12);
}
const zaman = y => { const d = tarihOku(y.tarih); return d ? d.getTime() : 0; };
const EN_ESKI_GUN  = 90;    // Google Play haber politikasi: uc aydan eski yazi alinmaz, arsivde de tutulmaz
const tazeMi = y => { const d = tarihOku(y.tarih); return !d || (Date.now() - d.getTime()) / 86400000 <= EN_ESKI_GUN; };

/* RSS tarihleri "Mon, 15 Mar 2010 10:00:00 +0000" (RFC 822) ya da
   "2026-10-11T08:00:00Z" (ISO) olabilir; ikisini de dogru oku. */
function tarihOku(x) {
  if (!x) return null;
  let d = new Date(x);
  if (!isNaN(d)) return d;
  d = new Date(String(x).trim().replace(" ", "T"));
  return isNaN(d) ? null : d;
}
/* 29 Aralık 2026: Crisis Group beslemesi tarihi "Friday, December 18, 2026 - 17:40" diye, Arapça yazılarda "الجمعة, ديسمبر 18, 2026 - 17:42"
   diye yazıyor. Okunamadığı için kaynağın 70 yazısının hepsi akışın en dibinde kalıyordu. Bu biçim standart tarihe çevrilir (Brüksel saati). */
const AY_ADLARI = { january:1, february:2, march:3, april:4, may:5, june:6, july:7, august:8, september:9, october:10, november:11, december:12,
  "يناير":1, "فبراير":2, "مارس":3, "أبريل":4, "ابريل":4, "إبريل":4, "مايو":5, "يونيو":6, "يوليو":7, "أغسطس":8, "اغسطس":8, "سبتمبر":9, "أكتوبر":10, "اكتوبر":10, "نوفمبر":11, "ديسمبر":12,
  // aynı beslemede Fransızca ("Vendredi, décembre 18, 2026 - 14:29"), Çince ("星期二, 十二月 22, 2026 - 11:11") ve öbür dillerin yazıları
  janvier:1, "février":2, mars:3, avril:4, mai:5, juin:6, juillet:7, "août":8, septembre:9, octobre:10, novembre:11, "décembre":12,
  enero:1, febrero:2, marzo:3, abril:4, mayo:5, junio:6, julio:7, agosto:8, septiembre:9, setiembre:9, octubre:10, noviembre:11, diciembre:12,
  janeiro:1, fevereiro:2, "março":3, maio:5, junho:6, julho:7, setembro:9, outubro:10, novembro:11, dezembro:12,
  "январь":1, "февраль":2, "март":3, "апрель":4, "май":5, "июнь":6, "июль":7, "август":8, "сентябрь":9, "октябрь":10, "ноябрь":11, "декабрь":12,
  "января":1, "февраля":2, "марта":3, "апреля":4, "мая":5, "июня":6, "июля":7, "августа":8, "сентября":9, "октября":10, "ноября":11, "декабря":12,
  "січня":1, "лютого":2, "березня":3, "квітня":4, "травня":5, "червня":6, "липня":7, "серпня":8, "вересня":9, "жовтня":10, "листопада":11, "грудня":12,
  "一月":1, "二月":2, "三月":3, "四月":4, "五月":5, "六月":6, "七月":7, "八月":8, "九月":9, "十月":10, "十一月":11, "十二月":12 };
function tarihDuzle(x) {
  if (!x || tarihOku(x)) return x;
  const m = /^[^,،]+[,،]\s*([\p{L}\p{M}]+)\s+(\d{1,2})[,،]\s*(\d{4})\s*-\s*(\d{1,2}):(\d{2})$/u.exec(String(x).trim());
  const ay = m && AY_ADLARI[m[1].toLowerCase()];
  if (!ay) return x;
  const yaz = +ay > 3 && +ay < 11 ? 2 : 1;
  return new Date(Date.UTC(+m[3], ay - 1, +m[2], +m[4] - yaz, +m[5])).toUTCString();
}
/* Kaynağa özel eleme (29 Aralık 2026): yasakAlan ve yasakYol'a uyan, yalnizYol'a uymayan adres; başlıkta yasakBaslik. Google Haberler
   bağlantısı çözülene kadar adrese bakılamaz, o yazı kalır; çözülünce son elemede yeniden bakılır. */
function kaynakElemesi(y, k) {
  if (!k || !(k.yasakYol || k.yalnizYol || k.yasakBaslik || k.yasakAlan)) return false;
  if (k.yasakBaslik && k.yasakBaslik.test(String(y.baslik || ""))) return true;
  let u = null; try { u = new URL(y.link); } catch (e) { return false; }
  if (/(^|\.)news\.google\.com$/.test(u.hostname)) return false;
  return !!((k.yasakAlan && k.yasakAlan.test(u.hostname)) || (k.yasakYol && k.yasakYol.test(u.pathname)) || (k.yalnizYol && !k.yalnizYol.test(u.pathname)));
}
/* Bazı beslemeler yerel saati "GMT" diye yazıyor: Daily Maverick'te yazılar 2 saat ileride görünüp akışın en üstüne
   "az önce" diye çıkıyordu. Kaynağın saatDuzelt değeri (dakika) kadar kaydırılır. Düzeltilen yazı "sd" ile işaretlenir:
   arşivden gelen yazı ikinci kez kaydırılmaz. Yedek yoldan (Google Haberler) gelen saat zaten doğrudur, ona dokunulmaz. */
function saatiDuzelt(y, dakika) {
  const d = tarihOku(y.tarih);
  if (d) y.tarih = new Date(d.getTime() + dakika * 60000).toUTCString();
  y.sd = 1;
}

/* ---------- yardımcılar ---------- */

const VARLIKLAR = {
  "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"',
  "&apos;": "'", "&#39;": "'", "&nbsp;": " ", "&#8217;": "’",
  "&#8216;": "‘", "&#8220;": "“", "&#8221;": "”", "&#8211;": "–", "&#8212;": "—",
  "&hellip;": "…", "&rsquo;": "’", "&lsquo;": "‘", "&ldquo;": "“", "&rdquo;": "”", "&ndash;": "–", "&mdash;": "—",
  "&laquo;": "«", "&raquo;": "»", "&middot;": "·", "&bull;": "•", "&deg;": "°", "&euro;": "€", "&pound;": "£",
  "&copy;": "©", "&reg;": "®", "&trade;": "™", "&iexcl;": "¡", "&iquest;": "¿",
  "&aacute;": "á", "&eacute;": "é", "&iacute;": "í", "&oacute;": "ó", "&uacute;": "ú", "&agrave;": "à", "&egrave;": "è",
  "&ograve;": "ò", "&acirc;": "â", "&ecirc;": "ê", "&icirc;": "î", "&ocirc;": "ô", "&ucirc;": "û", "&ntilde;": "ñ",
  "&ccedil;": "ç", "&auml;": "ä", "&euml;": "ë", "&iuml;": "ï", "&ouml;": "ö", "&uuml;": "ü", "&szlig;": "ß"
};

/* 30 Kasım 2026: "&#x27;", "&#xe9;" gibi on altılık kodlar da çözülür (Haaretz, WSJ, Nikkei, COMEXI başlık ve özetlerinde
   kesme işareti ve aksanlı harfler kod olarak kalıp uygulamada harf harf görünüyordu). Üç kat kodlananlar için üç tur. */
const harf = n => { try { return String.fromCodePoint(n); } catch (e) { return " "; } };
function coz(x) {
  let s = String(x || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  for (let i = 0; i < 3; i++) {          // "&amp;nbsp;" gibi kat kat kodlananlar icin birkaç tur
    const y = s.replace(/&#x([0-9a-f]+);/gi, (_, h) => harf(parseInt(h, 16)))
               .replace(/&#(\d+);/g, (_, n) => harf(+n))
               .replace(/&[a-z]+;/gi, m => {
                 if (VARLIKLAR[m]) return VARLIKLAR[m];
                 const v = VARLIKLAR[m.toLowerCase()];
                 return !v ? " " : /^&[A-Z]/.test(m) ? v.toUpperCase() : v;      // &Eacute; → É
               });
    if (y === s) break;
    s = y;
  }
  return s;
}
// Önceki taramalardan arşive kodlu kalmış başlık, özet ve yazar adları da bir kez çözülür
const VARLIK_IZI = /&(?:#x?[0-9a-f]+|[a-z]+);/i;
function varlikTemizle(y) {
  for (const a of ["baslik", "ozet", "yazar"]) if (y[a] && VARLIK_IZI.test(y[a])) y[a] = coz(y[a]).replace(/\s+/g, " ").trim();
}

/* ---------- Ajansın iç notları (30 Aralık 2026) ----------
   Ajanslar başlığın başına kendi haber merkezleri için not koyuyor: Yonhap "(LEAD)", "(2nd LD)", "(URGENT)"; Xinhua "1st LD Writethru:",
   "Urgent:"; Reuters "UPDATE 2-". Haberin kaçıncı kez yazıldığını ya da o an acele geçildiğini söyler, okura bir şey anlatmaz ve
   çeviriyi de bozar. Başlığın başından atılır; başlığın kendisine dokunulmaz.
   "Son dakika:", "BREAKING:" gibi acele sözleri yalnız ajanslardan atılır: başka yayında başlığın, bazen şakanın parçasıdır (Fayn). "LIVE", "Interview", "Explainer",
   "(EDITORIAL …)" gibi yazının türünü söyleyen sözler kalır. Not atılınca aynı kaynaktan aynı başlıkla kalan yazıların yenisi tutulur. */
const AN_PARANTEZ = /^[(\[]\s*(?:URGENT|LEAD|\d+(?:st|nd|rd|th)\s+LD|UPDATED?|CORRECTED|CORRECTION|REFILE|RECAST|WRAPUP|FLASH|ALERT)\s*[)\]]\s*[-:–—]?\s*/i;
const AN_LD = /^\d+(?:st|nd|rd|th)\s+LD(?:[\s-]*Writethru)?\s*[-:–—]?\s*|^Writethru\s*[-:–—]\s*/;
const AN_ACELE = new RegExp("^(?:URGENT|Urgent|UPDATED?(?: \\d+)?|Updated?|WRAPUP(?: \\d+)?|RPT|REFILE|CORRECTED|BREAKING(?: NEWS)?|Breaking(?: [Nn]ews)?|FLASH|" +
  "SON DAKİKA|Son [Dd]akika|EILMELDUNG|Eilmeldung|URGENTE|Urgente|ÚLTIMA HORA|Última hora|ULTIM['’]ORA|Ultim['’]ora|СРОЧНО|Срочно|МОЛНИЯ|Молния|عاجل|突发|速報)" +
  "\\s*(?:[:：|]|\\s[-–—]\\s|-(?=[A-Z]))\\s*");
function ajansNotuAt(b, ajans) {
  let x = String(b || "").trim();
  for (let i = 0; i < 4; i++) {
    let y = x.replace(AN_PARANTEZ, "").replace(AN_LD, "");
    if (ajans) y = y.replace(AN_ACELE, "");
    if (y === x) break;
    x = y;
  }
  if (x.length < 8 || !/\p{L}/u.test(x)) return b;             // geriye başlık kalmıyorsa dokunulmaz
  return x === String(b || "").trim() ? b : x.replace(/^[a-z](?=[a-z])/, h => h.toUpperCase());
}
function ajansNotlariniAt(yazilar, k) {
  const anahtar = y => String(y.baslik).toLocaleLowerCase("tr").replace(/\s+/g, " ").trim(), degisen = new Set(), enYeni = new Map();
  for (const y of yazilar) { const t = ajansNotuAt(y.baslik, k.tur === "ajans"); if (t !== y.baslik) { y.baslik = t; degisen.add(anahtar(y)); } }
  if (!degisen.size) return yazilar;
  for (const y of yazilar) { const e = enYeni.get(anahtar(y)); if (!e || zaman(y) > zaman(e)) enYeni.set(anahtar(y), y); }
  return yazilar.filter(y => !degisen.has(anahtar(y)) || enYeni.get(anahtar(y)) === y);
}

/* Google Haberler yoluyla gelen yazilarda "ozet", basligin tekrari ve kaynak
   adindan ibaret. Ozet basligi tekrar ediyorsa bos sayilir. */
/* Bazı kurumların beslemesi özete künye koyar: "Expert comment jon.wallace 5 November 2026 …" (Chatham House).
   Künye özetten çıkarılır; içindeki kullanıcı adı yazarın adı olur (jon.wallace → Jon Wallace). */
const AYLAR_EN = "January|February|March|April|May|June|July|August|September|October|November|December";
const ONEK_KALIBI = new RegExp("^[\\s?•·-]*(?:[A-Z][a-z]+(?:\\s+[a-z]+){0,2})\\s+([a-z][a-z0-9]*[._-][a-z0-9._-]*…?)\\s+\\d{1,2}\\s+(?:" + AYLAR_EN + ")\\s+\\d{4}\\s+");
function onEkYazar(ozet) {   // yalnızca "ad.soyad" biçimi ada çevrilir; "sfarrell" gibi tek parçalı kullanıcı adı ad sayılmaz
  const m = String(ozet || "").match(ONEK_KALIBI);
  if (!m) return "";
  const p = m[1].replace(/…$/, "").replace(/[._-]drupa\w*$/i, "").split(/[._-]+/).filter(x => x && !/^\d+$/.test(x));
  return p.length >= 2 ? p.map(x => x[0].toUpperCase() + x.slice(1)).join(" ") : "";
}
function ozetDuzelt(ozet, baslik, yazar) {
  let o = String(ozet || "").replace(/&nbsp;|\u00a0/gi, " ").replace(/\s+/g, " ").trim();
  const sade = x => String(x || "").normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const b = sade(baslik);
  // 0) WordPress dipnotu: "The post <başlık> appeared first on <site>." (arşivde kırpılmış hâli dahil)
  const wp = o.search(/\bThe post\s/);
  if (wp >= 0) {
    const kalan = o.slice(wp + 9), kb = sade(kalan.replace(/…$/, ""));
    if (/appeared first on/i.test(kalan) || (kb.length >= 3 && b.startsWith(kb.slice(0, 24)))) o = o.slice(0, wp).trim();
  }
  // 0b) Bülten kalıpları: "Welcome to X." / "Every two weeks, we…" / "Read more below." ve *** ayraçları
  o = o.replace(/\*{3,}/g, " ").replace(/\s{2,}/g, " ").trim()
       .replace(/^Welcome to [^.!?]{2,160}[.!?]\s*/i, "")
       .replace(/^(?:Every|Each) (?:day|week|two weeks|other week|fortnight|month)\b[^.!?]{0,240}[.!?]\s*/i, "")
       .replace(/^(?:Read (?:more|on) below|Read on)[.!:]?\s*/i, "").trim();
  // 1) Özet başlığı tekrar ederek başlıyorsa başlığı özetten çıkar
  if (b && sade(o).startsWith(b)) {
    const hedef = b.replace(/ /g, "").length;
    let say = 0, i = 0;
    for (; i < o.length && say < hedef; i++) if (/[\p{L}\p{N}]/u.test(o[i])) say++;
    o = o.slice(i).replace(/^[\s:|·•,.\-–—]+/, "").trim();
  }
  // 2) Künye kalıpları: "Expert comment jon.wallace 5 November 2026", "Submitted by X on Thu, 10/22/2026 - 06:57", "By X", "Published ... 06:57"
  o = o.replace(ONEK_KALIBI, "");
  o = o.replace(/^(?:submitted\s+)?by\s+[^,.]{2,80}?\s+on\s+\w{3,9},?\s+\d{1,2}\/\d{1,2}\/\d{2,4}\s*-\s*\d{1,2}:\d{2}\s*/i, "");
  const ya = String(yazar || "").trim();
  if (ya) {
    if (o.toLowerCase().startsWith(("by " + ya).toLowerCase())) o = o.slice(ya.length + 3).replace(/^[\s,.\-–—:|]+/, "").trim();
    else if (o.startsWith(ya + " ")) o = o.slice(ya.length).replace(/^[\s,.\-–—:|]+/, "").trim();
  }
  o = o.replace(/^(?:published|posted|updated)(?:\s+(?:on|date))?:?\s+[^.]{0,60}?\d{1,2}:\d{2}(?:\s*(?:am|pm|utc|gmt))?\s*/i, "");
  // 3) Geriye başlığın kendisi ya da birkaç kelime kaldıysa özet hiç gösterilmesin
  const so = sade(o);
  if (!so || so === b || so.length < 25 || so.split(" ").length < 6) return "";   // altı kelimeden kısa "özet" bilgi vermez (ör. yalnızca kurumun adı)
  return o;
}

function temiz(x) {
  return coz(x).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function etiket(blok, ad) {
  const m = blok.match(new RegExp("<" + ad + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + ad + ">", "i"));
  return m ? m[1] : "";
}

function baglanti(blok) {
  const duz = temiz(etiket(blok, "link"));
  if (duz && /^https?:/i.test(duz)) return duz;
  const m = blok.match(/<link[^>]*\shref=["']([^"']+)["']/i);
  return m ? m[1] : "";
}

function kimlik(u) {
  let h = 0;
  for (const c of String(u || "")) h = ((h << 5) - h + c.charCodeAt(0)) | 0;
  return "a" + Math.abs(h).toString(36);
}

/* Kisa haber, canli blog, video, galeri gibi icerikler akisa girmesin;
   bize makale ve arastirma dosyasi lazim. */
const ELENEN_YOLLAR = /\/(liveblog|live-?updates?|live|videos?|galler(y|ies)|in-pictures|pictures|podcasts?|programme?s?|audio|sports?|weather|news-?feed|briefing|minute-by-minute)(\/|$|\?)/i;

function yolElendi(link){
  if(!link) return false;
  try { return ELENEN_YOLLAR.test(new URL(link).pathname); }
  catch(e){ return ELENEN_YOLLAR.test(link); }
}

/* Haber ajanslarında spor, magazin ve yaşam bölümleri akışa girmesin.
   Yalnız "ajans" türündeki kaynaklara uygulanır; düşünce kuruluşu, dergi ve kültür-sanat kaynaklarına dokunmaz.
   Üç işarete bakar: bağlantının yolu, beslemedeki kategori etiketi, başlığın sonundaki bölüm adı (" - Sports"). */
const AJANS_YOL = /\/(sports?|spor|football|soccer|cricket|tennis|golf|rugby|formula-?(?:1|one)|motorsports?|basketball|boxing|athletics|olympics|entertainment|lifestyle|life-?style|showbiz|celebrit(?:y|ies)|fashion|horoscopes?|magazin|yasam|eglence)(?=\/|$|\?|-|_)/i;
const AJANS_KATEGORI = /^(sports?|spor|football|soccer|cricket|tennis|golf|rugby|formula ?(?:1|one)|motorsports?|basketball|boxing|athletics|olympics|entertainment|lifestyle|life ?(?:&|and) ?style|showbiz|celebrit(?:y|ies)|fashion|horoscopes?|magazin|eğlence|yaşam)\b/i;
const AJANS_BASLIK = /(?:\s[-–—|]\s*(?:sports?|spor|entertainment|lifestyle)\s*$)|(?:^(?:sports?|spor)\s*[:|]\s)/i;
function ajansElenir(blok, link, baslik) {
  let yol = ""; try { yol = new URL(link).pathname; } catch (e) { yol = String(link || ""); }
  if (AJANS_YOL.test(yol) || AJANS_BASLIK.test(baslik || "")) return true;
  const cdata = s => String(s).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const kat = [...blok.matchAll(/<category(?:\s[^>]*)?>([\s\S]*?)<\/category>/gi)].map(m => temiz(cdata(m[1])))
    .concat([...blok.matchAll(/<category[^>]*\sterm=["']([^"']+)["']/gi)].map(m => m[1]));
  return kat.some(c => AJANS_KATEGORI.test(c.trim()));
}

/* ---------- Ajans gürültüsü (5 Aralık 2026) ----------
   Kurucunun isteği: haber ajanslarından akışa umursanmayacak yerel ve gündelik haber girmesin. Akışın son 24 saatindeki
   2.509 yazının 1.982'si ajanslardandı; düşünce kuruluşlarının 187 yazısı bu selin altında kalıyordu. Yalnız "ajans"
   türüne uygulanır; düşünce kuruluşu, dergi ve kültür-sanat kaynaklarına dokunmaz. Dört eleme:
   1. Spor: bağlantının yolu (Google Haberler bağlantısı çözüldükten sonra da bakılır) ve başlıktaki lig, turnuva, kulüp adları.
   2. Türkiye kaynaklarında tüketici ve gündelik haber: altın fiyatları, araç kampanyaları, akaryakıt indirimi, hava durumu,
      maaş ödemeleri, sağlık önerileri, borsa açılışı; ilin adıyla başlayan kaza, yangın, kavga haberleri (on ve daha çok
      can kaybı olan, terör ve deprem haberleri kalır).
   3. Yazı olmayan kayıtlar: Euronews'un etiket ve yazar sayfaları ("Page 35 Qatar | Euronews"), The Guardian'ın bölüm sayfaları
      ("Religion", "Gaza + Israel"), başlık yerine bölüm adı gelen kayıtlar ("Omni sports", "International"), canlı yayın
      özetleri ve günlük haber bültenleri.
   4. Günlük sınır: bir ajanstan son 24 saatte en çok 40 yazı (15 Aralık 2026'ya kadar 30). Sınırı geçmeyen ajanslara dokunulmaz. Geçerse boş yer kadar yazı
      seçilir: her seferinde akıştakilere zamanca en uzak olan, eşitlikte en yenisi. İlk taramada 40 yazı güne eşit yayılır,
      sonra her boşalan yere en yeni haber girer. Akışa giren yazı "sy" ile işaretlenir, sonraki taramalar onu yerinden etmez;
      okurun gördüğü yazı kaybolmaz. Sınıra takılan eski yazı (24 saati geçmiş, işaretsiz) arşive alınmaz. */
const SINIR_ON = "(?<![\\p{L}\\p{N}])", SINIR_SON = "(?![\\p{L}\\p{N}])";
const kalip = s => new RegExp(SINIR_ON + "(?:" + s + ")" + SINIR_SON, "iu");
const SPOR_BASLIK = kalip([
  "AFCON", "Premier League", "La ?Liga", "Serie A", "Bundesliga", "Ligue 1", "Champions League", "Europa League",
  "Conference League", "World Cup qualif\\p{L}*", "Ballon d'Or", "Player of the Month", "Grand Prix", "Formula (?:1|One)",
  "NBA(?:['’]\\p{L}+|:)", "NFL", "MLB", "NHL", "IPL", "Wimbledon", "Roland[- ]Garros", "hat-?trick", "soccer", "footballers?",
  "goalkeepers?", "midfielders?", "EuroLeague", "Süper Lig\\p{L}*", "futbolcu\\p{L}*", "teknik direktör\\p{L}*",
  "milli takım\\p{L}*", "basketbol\\p{L}*", "voleybol\\p{L}*", "derbi\\p{L}*", "maç(?:ta|ı|ın|tan|a|lar\\p{L}*)?", "gollü",
  "Trabzonspor\\p{L}*", "Rizespor\\p{L}*", "Samsunspor\\p{L}*", "Konyaspor\\p{L}*", "Antalyaspor\\p{L}*", "Alanyaspor\\p{L}*",
  "Sivasspor\\p{L}*", "Kayserispor\\p{L}*", "Eyüpspor\\p{L}*", "Kocaelispor\\p{L}*", "Gaziantep FK", "Bodrum FK"
].join("|"));
// Üç büyük kulübün adı semt ve okul adı da olduğu için ancak yanında spor sözcüğü varsa
const BUYUK_KULUP = kalip("Galatasaray\\p{L}*|Fenerbahçe\\p{L}*|Beşiktaş\\p{L}*");
const SPOR_BAGLAM = kalip("maç\\p{L}*|gol\\p{L}*|lig\\p{L}*|derbi\\p{L}*|teknik direktör\\p{L}*|futbolcu\\p{L}*|transfer\\p{L}*|yıldız\\p{L}*|" +
  "taraftar\\p{L}*|hakem\\p{L}*|penaltı\\p{L}*|kupa\\p{L}*|şampiyon\\p{L}*|puan\\p{L}*|sezon\\p{L}*|kadro\\p{L}*|forvet\\p{L}*|" +
  "kaleci\\p{L}*|antrenman\\p{L}*|stad\\p{L}*");
const GUNDELIK = kalip([
  "güncel altın fiyat\\p{L}*", "altın fiyatları", "gram altın", "çeyrek altın", "akaryakıt fiyat\\p{L}*",
  "(?:benzin|motorin)\\p{L}* (?:zam|indirim)\\p{L}*", "motorinde .{0,30}indirim\\p{L}*", "sıfır araç", "kampanyası açıklandı",
  "(?:indirim|kredi kartı|bayram) kampanya\\p{L}*", "burç yorum\\p{L}*", "hava durumu", "meteoroloji\\p{L}*",
  "kuvvetli (?:sağanak|yağış|rüzgar|kar)\\p{L}*", "hesaplara yatırıl\\p{L}*",
  "KPSS", "şans topu", "sayısal loto", "milli piyango", "nöbetçi eczane\\p{L}*", "uzmanlar (?:sıraladı|uyardı|açıkladı)",
  "(?:sağlığa|vücuda) faydaları", "faydaları nelerdir", "tarif(?:i|leri)", "nasıl yapılır", "günde \\d+ (?:adım|basamak|bardak|dakika)", "borsa güne"
].join("|"));
const ILLER = "Adana|Adıyaman|Afyonkarahisar|Afyon|Ağrı|Aksaray|Amasya|Ankara|Antalya|Ardahan|Artvin|Aydın|Balıkesir|Bartın|Batman|" +
  "Bayburt|Bilecik|Bingöl|Bitlis|Bolu|Burdur|Bursa|Çanakkale|Çankırı|Çorum|Denizli|Diyarbakır|Düzce|Edirne|Elazığ|Erzincan|Erzurum|" +
  "Eskişehir|Gaziantep|Giresun|Gümüşhane|Hakkari|Hatay|Iğdır|Isparta|İstanbul|İzmir|Kahramanmaraş|Maraş|Karabük|Karaman|Kars|" +
  "Kastamonu|Kayseri|Kırıkkale|Kırklareli|Kırşehir|Kilis|Kocaeli|İzmit|Konya|Kütahya|Malatya|Manisa|Mardin|Mersin|Muğla|Muş|" +
  "Nevşehir|Niğde|Ordu|Osmaniye|Rize|Sakarya|Adapazarı|Samsun|Siirt|Sinop|Sivas|Şanlıurfa|Urfa|Şırnak|Tekirdağ|Tokat|Trabzon|" +
  "Tunceli|Uşak|Van|Yalova|Yozgat|Zonguldak";
const YEREL_OLAY_BAS = new RegExp("^(?:" + ILLER + ")['’](?:da|de|ta|te)" + SINIR_SON, "u");
const YEREL_OLAY = kalip("kaza\\p{L}*|patlama\\p{L}*|patladı|yangın\\p{L}*|kavga\\p{L}*|bıçak\\p{L}*|silahlı|cinayet\\p{L}*|ceset\\p{L}*|" +
  "cesedi|boğuldu|düştü|devrildi|çarpıştı|çöktü|öldü|öldürüldü|yaralandı|hayatını kaybetti|yaşamını yitirdi|can aldı|göçük\\p{L}*");
const AGIR_OLAY = /(?:\d{2,}\s*(?:kişi|ölü|yaralı|can))|terör|bombalı|deprem/iu;
// gözaltında ölüm, iş cinayeti, kamu görevlisinin karıştığı olay yerel kaza sayılmaz
const HESAP_SORULUR = /gözaltı|cezaevi|tutuklu|polis|jandarma|asker|gazeteci|belediye|vali|bakan|milletvekili|iş cinayet|işçi/iu;
const BOLUM_ADI = /^(?:International|Africa|World|Egypt|Business|Opinion|Sports?|Omni sports|Arts (?:&|and) Culture|Life (?:&|and) Style|Politics|Religion|Race|Americas|Asia|Europe|Middle East|Gaza|Ukraine|Science|Health|Technology|Environment|Culture|Economy|Videos?|Soundbites|Photos?|Multimedia|Main news|Главные новости|African Media Digest(?:\s*-\s*[\p{L} ]+)?)$/iu;
const BULTEN = /^(?:(?:morning|afternoon|evening|midday|night) recap|xinhua (?:world news summary|china news advisory)\b.*|video\.\s*latest news bulletin\b.*)$/i;
const YAZI_DISI = /^(?:page|sayfa)\s+\d+\b|\|\s*euronews\s*$/i;
const UZAKDOGU = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
/* 5. Yayının kendi reklamı (6 Aralık 2026): akışa Gazete Oksijen'in "Oksijen dijital abonelikle tanışma fırsatı yüzde 50
   indirimli" duyurusu girmişti. Başlıkta hem abonelik hem indirim ya da fırsat sözcüğü hem de yayının kendi adı geçiyorsa
   haber değil reklamdır. Üçü birden aranır: "Netflix aboneliğine yüzde 20 zam" gibi bir haber yayının kendi adını taşımaz.
   Akıştaki bütün başlıklarda denendi; yalnızca o duyuruya takıldı. */
const TANITIM = kalip("abone\\p{L}*|abonelik\\p{L}*|üyelik\\p{L}*|subscri\\p{L}*");
const FIRSAT = kalip("indirim\\p{L}*|fırsat\\p{L}*|kampanya\\p{L}*|yüzde \\d+|%\\s?\\d+|\\d+\\s?%|discount\\p{L}*|offer\\p{L}*|deals?|trial|free|ücretsiz|deneme\\p{L}*");
const ADI_GENEL = new Set(["gazete", "gazetesi", "haber", "haberleri", "news", "daily", "agency", "ajans", "ajansı", "press",
  "times", "post", "world", "international", "global", "online", "today"]);
const kendiAdi = k => String((k && k.ad) || "").split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4 && !ADI_GENEL.has(w.toLocaleLowerCase("tr")));
function kendiReklami(b, k) {
  if (!TANITIM.test(b) || !FIRSAT.test(b)) return false;
  const kucuk = b.toLocaleLowerCase("tr");
  return kendiAdi(k).some(a => kucuk.includes(a.toLocaleLowerCase("tr")));
}
/* Arapça spor ve mutfak haberi (25 Aralık 2026). Şarku'l-Avsat'ın bağlantıları yalnız numaradır (/node/5356548), bölümü
   göstermez; eleme başlığa ve özete bakar. Yalnız listede arapcaEleme işareti olan kaynağa uygulanır. Tek başına spora
   işaret etmeyen sözcükler (muntahab: millî takım ama "seçilmiş başkan" da; muhacim: forvet ama "saldırgan" da; müderrib:
   antrenör ama "eğitmen" de) ancak yanında spor sözcüğü varsa sayılır. Sporun siyasete değdiği haber kalır. */
const AR_ON = "(?<![\\p{L}\\p{N}])[وفبلك]?(?:ال|لل)?", AR_SON = "(?![\\p{L}\\p{N}])";
const arKalip = m => new RegExp(AR_ON + "(?:" + m + ")" + AR_SON, "u");
const arDuz = s => String(s || "").normalize("NFC").replace(/[\u064B-\u0652\u0670\u0640\u200B-\u200F\u202A-\u202E\u2060-\u2069]/g, "").replace(/\s+/g, " ");
const AR_SPOR = arKalip("كرة (?:ال)?(?:قدم|سلة|يد|طائرة)|كرة المضرب|دوري (?:ال)?(?:إنجليزي|إسباني|إيطالي|ألماني|فرنسي|سعودي|تركي|مصري|أميركي|ممتاز|أبطال|روشن|أوروبي|مؤتمر)|" +
  "انتقالات (?:ال)?(?:شتوية|صيفية)|سوق الانتقالات|حارس مرمى|حراسة المرمى|بلياردو|سباقات? (?:ال)?(?:خيل|هجن|سيارات)|كأس (?:ال)?(?:سعودية|عالم|آسيا|خليج|ملك|سوبر|أمم أفريقيا|أمم أوروبا)|" +
  "مونديال|يويفا|فيفا|فورمولا ?(?:1|واحد)|بطولة (?:ويمبلدون|رولان غاروس)|غراند سلام|ملاكمة|مصارعة|شوط (?:الأول|الثاني)|ركلات? (?:ال)?(?:ترجيح|جزاء)|" +
  "نادي (?:ال)?(?:نصر|هلال|اتحاد|أهلي|شباب|فيصلي|زمالك|ليفربول|برشلونة|ريال مدريد|تشيلسي|آرسنال|يوفنتوس|ميلان|بنفيكا)|" +
  "ليفربول|برشلونة يتوصل|ريال مدريد|مانشستر (?:سيتي|يونايتد)|تشيلسي|آرسنال|توتنهام|يوفنتوس|بايرن ميونيخ|باريس سان جيرمان|إنتر ميلان|أتلتيكو مدريد");
const AR_SPOR_ZAYIF = arKalip("لاعبة?|لاعبي|لاعبه|لاعبين|لاعبون|مدربة?|مدير الفني|مهاجمه?|مدافع|منتخب|مباراة|مباريات|ميدالي\\p{L}*|هدافه?|شرط جزائي");
const AR_SPOR_BAGLAM = arKalip("ناديه?|فريقه?|فريق|إعارة|تعاقد|تعاقده|عقده?|بطولة|رياضي|رياضية|ملعب|موسمه?|تتويج\\p{L}*");
const AR_SPOR_KALIR = arKalip("روسيا|روسية|إسرائيل|إسرائيلي|إسرائيلية|غزة|فلسطين|إيران|أوكرانيا|حرب|عقوبات|فساد|مقاطعة|تقاطع|حقوق الإنسان");
const AR_MUTFAK_BASLIK = arKalip("مطابخ|مطبخ (?:ال)?(?!سياسي)\\p{L}+|وصفات|طهي|طبخ|حلويات|أطباق|وجبات");
const AR_MUTFAK_OZET = arKalip("وصفة لطبق|وصفة لتحضير|وصفات|طريقة تحضير|مقادير");
function arapcaGundelik(y) {
  const b = arDuz(y.baslik), o = arDuz(y.ozet), hepsi = b + " | " + o;
  if ((AR_SPOR.test(hepsi) || (AR_SPOR_ZAYIF.test(hepsi) && AR_SPOR_BAGLAM.test(hepsi))) && !AR_SPOR_KALIR.test(b)) return true;
  return AR_MUTFAK_BASLIK.test(b) || AR_MUTFAK_OZET.test(o);
}
function ajansGurultusu(y, k) {
  if (!k || k.tur !== "ajans") return false;
  if (k.arapcaEleme && arapcaGundelik(y)) return true;
  const b = String(y.baslik || "").trim(), duz = b.replace(/^[\s\/|\-–—:·•]+/, "").trim();
  let u = null; try { u = new URL(y.link); } catch (e) {}
  const gn = !!u && /(^|\.)news\.google\.com$/.test(u.hostname);
  // spor ve magazin: çözülmüş bağlantının yolu
  if (u && !gn && AJANS_YOL.test(u.pathname)) return true;
  // spor: başlık
  if (SPOR_BASLIK.test(b) || (BUYUK_KULUP.test(b) && SPOR_BAGLAM.test(b))) return true;
  // yazı olmayan kayıtlar
  if (!duz || YAZI_DISI.test(b) || BOLUM_ADI.test(duz) || BULTEN.test(duz)) return true;
  if (u && /(^|\.)theguardian\.com$/.test(u.hostname) && !/\/\d{4}\/[a-z]{3}\/\d{2}\//.test(u.pathname)) return true;   // bölüm sayfası
  if (/^[^+]{2,40}\s\+\s[^+]{2,40}$/.test(duz) && /guardian/i.test(k.ad)) return true;                                   // "Gaza + Israel"
  if (gn && !y.ozet && !UZAKDOGU.test(duz) && duz.split(/\s+/).length === 1 && !/\d/.test(duz)) return true;             // "Gaza", "Religion"
  // Türkiye kaynaklarında gündelik ve yerel haber
  if (k.ulke === "Türkiye") {
    if (GUNDELIK.test(b)) return true;
    if (YEREL_OLAY_BAS.test(b) && YEREL_OLAY.test(b) && !AGIR_OLAY.test(b) && !HESAP_SORULUR.test(b)) return true;
  }
  // yayının kendi reklamı
  if (kendiReklami(b, k)) return true;
  return false;
}
// 15 Aralık 2026: 30'dan 40'a çıkarıldı (kurucunun kararı). soL günde 40 kadar haber yayımlıyor; 30'luk kota her gün doluyor,
// sonradan gelen önemli haber (13 bin ton kayıp buğday) eskisi 24 saati doldurup yer açana kadar akışa giremiyordu.
const AJANS_GUNLUK = 40;
/* Üç saatlik pay (25 Aralık 2026): Şarku'l-Avsat yarım saatte 20'den çok haber geçiyor; 40'lık yer üç saatte doluyor, yer ancak
   ertesi gün aynı saatte açıldığı için günün kalanında kaynaktan yeni haber gelmiyordu (25 Aralık öğlen en yeni yazısı 20 saat
   önceydi). Listede ucSaat yazan kaynakta herhangi üç saatlik dilime en çok o kadar yazı girer. Diğer ajanslara dokunulmaz. */
function ajansSeyrelt(liste, ucSaat = 0) {
  const z = y => { const d = tarihOku(y.tarih); return d ? d.getTime() : null; };
  const simdi = Date.now(), gun = 86400e3;
  const pencere = liste.filter(y => { const t = z(y); return t !== null && simdi - t < gun; });
  if (!ucSaat && pencere.length <= AJANS_GUNLUK) { for (const y of liste) if (z(y) !== null) y.sy = 1; return liste; }
  const secilen = pencere.filter(y => y.sy).map(z);
  const adaylar = pencere.filter(y => !y.sy);
  let bos = AJANS_GUNLUK - secilen.length;
  const dolu = t => { const c = secilen.filter(x => Math.abs(x - t) < 3*3600e3).concat(t).sort((a, b) => a - b);
    return c.some((x, i) => i + ucSaat < c.length && c[i + ucSaat] - x < 3*3600e3); };
  while (bos > 0 && adaylar.length) {
    if (ucSaat) { for (let i = adaylar.length - 1; i >= 0; i--) if (dolu(z(adaylar[i]))) adaylar.splice(i, 1); if (!adaylar.length) break; }
    let en = -1, enUzak = -1, enYeni = -1;
    adaylar.forEach((y, i) => {
      const t = z(y), uzak = secilen.length ? Math.min(...secilen.map(x => Math.abs(x - t))) : Infinity;
      if (uzak > enUzak || (uzak === enUzak && t > enYeni)) { en = i; enUzak = uzak; enYeni = t; }
    });
    const [y] = adaylar.splice(en, 1);
    y.sy = 1; secilen.push(z(y)); bos--;
  }
  return liste.filter(y => y.sy || z(y) === null);
}

function gorselBul(b) {
  const aday = [
    /<media:content[^>]+url=["']([^"']+)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image/i,
    /<enclosure[^>]+type=["']image[^>]*url=["']([^"']+)["']/i,
    /<image[^>]*>\s*<url>([^<]+)<\/url>/i
  ];
  for (const r of aday) {
    const m = b.match(r);
    if (m && m[1]) { const u = temizUrl(m[1]); if (u) return u; }
  }
  const icerik = coz(etiket(b, "content:encoded") || etiket(b, "description") || etiket(b, "summary"));
  const img = icerik.match(/<img[^>]+src=["']([^"']+)["']/i);
  return img ? temizUrl(img[1]) : "";
}

function temizUrl(u) {
  u = coz(u).trim();
  if (!/^https:\/\//i.test(u)) return "";                  // karisik icerik olmasin
  if (/1x1|pixel|tracking|spacer|blank\.(gif|png)/i.test(u)) return "";
  if (!/\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(u)
      && !/image|img|photo|media|cdn|thumb|asset|upload|static/i.test(u)) return "";
  return u.length > 400 ? "" : u;
}

/* YouTube: açıklamanın yalnızca ilk paragrafı; altındaki abonelik, bağış ve bağlantı satırları alınmaz */
function ytAciklama(b) {
  const m = b.match(/<media:description[^>]*>([\s\S]*?)<\/media:description>/i); if (!m) return "";
  const ilk = m[1].split(/\r?\n/).map(s => s.trim()).find(s => s && !/https?:\/\//i.test(s)) || "";
  return /^(subscribe|join|follow|watch|support|help support|become a member|abone ol|kat[ıi]l[ıi]n|bizi (?:takip|destekle)|destek ol|takip et|kanal[ıi]m[ıi]za|\*{3}|☞)/i.test(ilk) ? "" : ilk;
}
/* Google Haberler araması sonuçları yeniliğe göre değil ilgiye göre dizer; ilk 20'yi almak günde onlarca haber
   yayımlayan kaynakta yeni haberlerin çoğunu dışarıda bırakıyordu. Orada sonuçlar en yeniden başlayarak dizilir
   ve 40 tanesi alınır. Kendi beslemesi olan kaynaklar zaten en yeniden başlar. */
const GN_DILIM = 40;
function ayikla(xml, kaynakAd) {
  let bloklar = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  if (!bloklar.length) bloklar = xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  if (!bloklar.length) throw new Error("beslemede yazı yok");
  const ajans = ((KAYNAKLAR.find(k => k.ad === kaynakAd) || {}).tur === "ajans");
  const gnBesleme = /news\.google\.com/i.test(xml.slice(0, 3000));
  if (gnBesleme) {
    const z = b => Date.parse(temiz(etiket(b, "pubDate"))) || 0;
    bloklar = bloklar.map((b, i) => [z(b), i, b]).sort((a, c) => c[0] - a[0] || a[1] - c[1]).map(x => x[2]);
  }

  return bloklar.slice(0, gnBesleme ? GN_DILIM : 20).map(b => {
    const baslik = temiz(etiket(b, "title"));
    const link = baglanti(b);
    if (ajans && ajansElenir(b, link, baslik)) return null;     // spor, magazin, yaşam
    const ozetHam = temiz(
      etiket(b, "description") || etiket(b, "summary") || etiket(b, "content") || ytAciklama(b)
    );
    let yazar = temiz(etiket(b, "dc:creator") || etiket(b, "author") || etiket(b, "creator")
                   || etiket(b, "itunes:author") || etiket(b, "media:credit"));
    const ad = yazar.match(/<name[^>]*>([\s\S]*?)<\/name>/i);   // Atom
    if (ad) yazar = temiz(ad[1]);
    yazar = yazar.replace(/\s*\([^)]*\)\s*$/, "").replace(/^[^@\s]+@[^\s]+\s*/, "").trim();
    if (yazar.length > 70) yazar = "";
    if (!yazar) yazar = onEkYazar(ozetHam);
    if (yazar && normAd(yazar) === normAd(kaynakAd)) yazar = "";      // kişisel sitede kaynağın adı zaten yazarın adı
    // Google Haberler basliga " - Yayin Adi" ekler; kaynak zaten gosterildigi icin temizle
    const kaynakEt = temiz(etiket(b, "source"));
    let bas = baslik;
    if (kaynakEt && bas.endsWith(" - " + kaynakEt)) bas = bas.slice(0, -(kaynakEt.length + 3)).trim();
    else if (/youtube\.com\//i.test(link)) bas = bas.replace(/(?:\s*[|–-]?\s*(?:@[\p{L}\p{N}_.]+|#\p{L}[\p{L}\p{N}_]*))+\s*$/u, "").trim() || baslik;   // "Konuk - Konu" başlığının konusu kesilmesin; sondaki @kanal ve #etiket atılır
    else bas = bas.replace(/\s+-\s+[^-]{2,40}$/, (m) => (/\d/.test(m) ? m : "")).replace(/^[\s\-–—|:·•]+/, "").trim() || baslik;

    return {
      id: kimlik(link || bas),
      kaynak: kaynakAd,
      baslik: bas,
      ozet: kisalt(ozetDuzelt(ozetHam, bas, yazar)),
      yazar,
      gorsel: gorselBul(b),
      link,
      tarih: tarihDuzle(temiz(etiket(b, "pubDate") || etiket(b, "published") || etiket(b, "updated") || etiket(b, "dc:date")))
    };
  }).filter(Boolean).filter(y => {
    if (!y.baslik) return false;
    if (yolElendi(y.link)) return false;              // kisa haber / canli / video
    if (!y.tarih) return true;                       // tarihi yoksa eleme
    const d = tarihOku(y.tarih);
    if (!d) return true;
    const gun = (Date.now() - d.getTime()) / 86400000;
    return gun <= EN_ESKI_GUN && gun > -2;            // gelecek tarihli de alma
  });
}

/* Yazı olmayan sayfalar akışa girmesin: yazar ve uzman profilleri, etkinlik duyuruları, arama sayfaları,
   kurumun ana sayfası ya da kendi adını taşıyan boş kayıtlar ("Pham Quang Vinh", "4 NOV - GALA DINNER",
   "Recherche publications", "Asan Institute for Policy Studies, Inc."). */
const COP_YOL = /\/(?:author|authors|autor|autores|auteur|auteurs|autori|contributor|contributors|expert|experts|experte|experten|people|person|persons|staff|team|profile|profiles|bio|biography|scholars?|fellows?|researchers?|investigador(?:es|as?)?|chercheur(?:s|es)?|ricercator[ei]|members?|speakers?|events?|evento|eventos|evenements?|événements?|veranstaltung(?:en)?|webinars?|search|recherche|busqueda|buscar|suche|ricerca|users?|tags?|categor(?:y|ies))(?:\/|$|\?)/i;
const COP_BASLIK = /^(?:\d{1,2}\s*[A-Za-zÇĞİÖŞÜçğıöşüéÉ]{3,9}\.?\s*[-–—]\s|(?:search|recherche|rechercher|buscar)\s+(?:publications?|articles?|the site|site)$|(?:events?|événements?|eventos?|publications?|newsletter|home|accueil|inicio|test)$)/i;
const normAd = x => String(x).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
// Ülke adları birkaç dilde, tarayıcının kendi bölge adı listesinden ("Mexico", "Meksika", "México", "Mexique"…)
const ULKE_ADLARI = (() => {
  const set = new Set(["russian federation", "united states of america", "republic of korea"]);
  for (const dil of ["en", "es", "fr", "de", "pt", "tr", "it", "ru"]) {
    let r; try { r = new Intl.DisplayNames([dil], { type: "region" }); } catch (e) { continue; }
    for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) {
      const c = String.fromCharCode(a, b);
      try { const n = r.of(c); if (n && n !== c) set.add(normAd(n)); } catch (e) {}
    }
  }
  return set;
})();
// Arşivdeki yazar adlarının ilk adları: kişi profili sayfalarını tanımak için
const VERILI_ADLAR = new Set();
function adlariTopla(veri) {
  for (const k of Object.values((veri && veri.kaynaklar) || {})) for (const y of k.yazilar || []) if (y.yazar)
    for (const p of String(y.yazar).split(/,|;|&|\band\b|\bve\b|\bund\b|\bet\b|\by\b/)) {
      const t = p.trim().split(/\s+/).filter(w => w && !/^(?:dr|prof|mr|ms|mrs)\.?$/i.test(w));
      if (t.length >= 2 && /^\p{Lu}\p{Ll}+$/u.test(t[0])) VERILI_ADLAR.add(normAd(t[0]));
    }
}
const LISTE_BASLIK = /^(?:all publications|todas (?:as|las) publica(?:ções|coes|ciones)|toutes les publications|alle publikationen|publications?|publicaciones|publicações|round tables?\s*\/\s*workshops|fellow'?s seminar|events?|eventos|agenda|search|registration|careers?|jobs|archives?|videos?|untitled|subscription|subscribe|methodology|reports|news|essays|podcasts?|newsletters?|donate|contact|about|home|login|media|multimedia|press|data|dashboard)$/i;
const YEREL_KURUM = new Set(["上海国际问题研究院", "재단법인 아산정책연구원", "아산정책연구원", "eai 동아시아연구원", "동아시아연구원"]);
// Tehran Times her akşam ertesi günün basılı nüshasını "photo" bölümüne koyar; beslemedeki başlık yalnızca sayı numarasıdır ("15477")
function sayiBasligi(y) {
  const b = String(y.baslik || "").trim();
  if (!/^\d{3,6}$/.test(b)) return;
  let u = null; try { u = new URL(y.link); } catch (e) { return; }
  if (/(^|\.)tehrantimes\.com$/.test(u.hostname) && /\/photo\/\d+\/\d+\/?$/.test(u.pathname)) y.baslik = `Front page of the print edition, issue ${b}`;
}

// Ahram Online başlıkların sonuna bölüm adlarını ekler ("… - International - World", "… - World - Sports"); bunları atar
const AHRAM_UST = /^(?:World|Egypt|Sports|Business|Opinion|Arts & Culture|Life & Style|Heritage|Multimedia|Al-Ahram Weekly|African Media Digest)$/;
function ahramKuyrugu(y, kaynakAd) {
  let u = null; try { u = new URL(y.link); } catch (e) { return; }
  if (kaynakAd !== "Ahram Online" && !/(^|\.)ahram\.org\.eg$/.test(u.hostname)) return;   // Google News bağlantısı henüz çözülmemiş olabilir
  const p = String(y.baslik || "").split(" - ");
  if (p.length < 2 || !AHRAM_UST.test(p[p.length - 1].trim())) return;
  p.pop();
  if (p.length >= 2 && p[p.length - 1].trim().split(/\s+/).length <= 4) p.pop();
  y.baslik = p.join(" - ").trim();
}

/* The Guardian'ın bölüm ve etiket sayfaları (13 Aralık 2026): kurucu tablette akışın başında başlığı "Books + Culture" olan,
   özetsiz, resimsiz bir kart gördü. Yazı değil, kitap bölümünün sayfasıydı. Aynı gün akışta 22 tane daha vardı: "Books + Reviews",
   "Book of the day", "Books | Page 2 of 6873", "Jane Austen", "Reviews" (kendi adreslerinde), Google Haberler'den çözülmeden kalan
   "Middle East and north Africa", "Gadi Eisenkot", "G20", "Europe live", "The far right", "Maggie O'Farrell". Ajanslar için
   bu kuralların bir kısmı vardı; kitap ve film kaynaklarına uygulanmıyordu. Şimdi bütün Guardian kaynaklarında:
   1. Guardian'ın her yazısının adresinde tarihi vardır (/2026/dec/13/); tarihsiz adres bölüm, etiket ya da dizi sayfasıdır.
   2. "Books + Culture", "Gaza + Israel" gibi artılı başlık etiket birleşimidir.
   3. "Page 2 of 6873" sayfa numarasıdır.
   4. Google Haberler bağlantısı çözülemeyip özetsiz kalan, beş ya da daha az sözcüklü, cümle işareti, yıl ve yazı türü
      (anma, eleştiri, söyleşi...) taşımayan başlık bölüm ya da etiket adıdır. "Klaus Flugge obituary", "The best poetry books
      of 2026" kalır. Akıştaki 210 Guardian yazısında denendi: yalnız bu 23 kayıt elendi, başka kaynaktan hiçbir yazıya dokunmadı. */
const GUARDIAN_YAZI_TURU = /\b(?:obituar(?:y|ies)|reviews?|interview|letters?|explainer|cartoon|quiz|podcast|video|recipes?|poems?|briefing|crossword)\b/i;
function guardianBolumu(y, kaynakAd) {
  let u = null; try { u = new URL(y.link); } catch (e) {}
  const guardianAdresi = !!u && /(^|\.)theguardian\.com$/.test(u.hostname);
  if (!guardianAdresi && !/guardian/i.test(String(kaynakAd || ""))) return false;
  const b = String(y.baslik || "").trim();
  if (guardianAdresi && !/\/\d{4}\/[a-z]{3}\/\d{1,2}\//.test(u.pathname)) return true;                     // 1. tarihsiz adres
  if (/^[^+]{2,40}\s\+\s[^+]{2,40}$/.test(b)) return true;                                                  // 2. "Books + Culture"
  if (/\bpage\s+\d+\s+of\s+\d+\s*$/i.test(b)) return true;                                                 // 3. "Page 2 of 6873"
  const gn = !!u && /(^|\.)news\.google\.com$/.test(u.hostname);
  if (gn && !y.ozet && b.split(/\s+/).length <= 5 && !/[:;?!,–—|"“”‘]|\s-\s|['’]\s|\s['’]/.test(b) &&
      !/\b(?:1[89]|20)\d{2}\b/.test(b) && !GUARDIAN_YAZI_TURU.test(b)) return true;                         // 4. "Middle East and north Africa"
  return false;
}

/* İş ilanı, ihale, kayıt ve arşiv sayfaları (15 Aralık 2026): kendi beslemesi açılmayan düşünce kuruluşlarında Google Haberler
   yazı yerine kurumun idari sayfalarını getiriyordu: "Vacancy: Graphic Designer", "Procurement Intern", "Careers at APHRC",
   "Invitation for Bid (IFB)", "Tender Document for Arboriculture Services", "Call for Applications: …", "Articles Archives -
   Page 190 of 473", "Public Finance Conference Registration Page". Akıştaki 17.262 kayıtta denendi: 28 kayıt yakalandı, hepsi
   yazı dışı sayfaydı; "People to watch in 2027", "Tender Loving Care" gibi gerçek yazılar yakalanmıyor.
   Giriş, dizin ve bot sınama sayfaları (19 Aralık 2026): Google Haberler yazı yerine "Log in - The Walrus Store", "Sign In | APHRC
   Job Portal", "Login required", "Index of /wp-includes/IXR/", "Please wait while your request is being verified..." ve EAI'nin
   "ROK-US Alliance · Focus Issues" gibi bölüm sayfalarını da getiriyordu. Akıştaki 18.143 kayıtta 26 kayıt yakalandı, hepsi yazı
   dışıydı; "CAPTCHA jadi modus penipuan baru" gibi gerçek yazılar yakalanmıyor. */
const YAZI_DEGIL = new RegExp("^(?:people|articles|procurement(?: details)?|careers?|jobs?|young talent programs?)$" +
  "|^careers?\\b|^vacanc(?:y|ies)\\b|^call for applications?\\b|^job description\\b|^invitation for bids?\\b|^tender (?:document|notice)s?\\b" +
  "|\\bregistration page$|(?:^|\\s)(?:graphic design|research|procurement(?: finance)?)\\s+intern$|_position_description|^articles archives\\b" +
  "|\\s-\\s+search results$" +
  "|^(?:log ?in|log ?out|sign ?in)\\b|^login required$|^index of \\/|^please wait while your request is being verified|^just a moment\\.*$" +
  "|^attention required!?(?: \\| cloudflare)?$|^access denied$|\\s·\\s(?:focus issues|notices)$", "i");
/* Arşiv ve etiket sayfaları (19 Aralık 2026): beslemeler yazı yerine sitenin etiket, yazar ve ay dizinlerini de getiriyordu:
   "Healthcare costs Archives | Page 23 of 23", "Lauren J. Joseph Archives", "kürtler Archives - Sayfa 3 / 3", "bullying Archivos",
   "Archives des CRISP", "Prensa Archives | Página 267 de 367", "Monthly Archives: November 2026", "News Archives for World - 2026-12-18",
   "Tag/Fact: December-3". Perspektif'in son 25 kaydının 25'i buydu. Sayfa numaralısı her zaman, numarasızı yalnız özeti yoksa düşer.
   Akıştaki 18.017 kayıtta denendi: 162 kayıt (29 kaynaktan) yakalandı, hepsi dizin sayfasıydı; "U.S. Democrats Demand Declassification of Hidden
   Epstein Archives" (özetli), "From the archive: …", "Inside the Archive #80", "… archives reveal", "Building Santali Digital Archives
   in India and Bangladesh: Reclaiming Our Past" gibi gerçek yazılar yakalanmıyor. */
const ARSIV_SAYFA = /\barchiv(?:e|es|o|os)\b.{0,60}\b(?:page|página|pagina|sayfa|seite)\s*\d+|^page \d+\s*\|\s*archive$/i;
const ARSIV_ETIKET = /^(?:[^\s:|]+\s+){0,10}archiv(?:es|os)(?:\s*[-–|]\s*[^-–|]{1,40})?$|^archives (?:des?|du|de la|de l['’])\s?\S|^(?:monthly |daily |yearly )?archives?:\s|^news archives for\b|^tag\/\w+:/i;
const arsivSayfasi = y => { const b = String(y.baslik || "").trim(); return ARSIV_SAYFA.test(b) || (ARSIV_ETIKET.test(b) && String(y.ozet || "").length < 60); };

/* ---------- Yazı olmayan sayfalar ve kurum logoları (30 Aralık 2026) ----------
   Google Haberler kurum sitelerinin arama sonucu, etiket, yazar, bölüm, dosya ve kaynak gösterme sayfalarını da haber diye veriyor
   ("working groups - Center For Global Development", "Ecology - Knowable Magazine", "values.php", "Tag: Axios", "APA - Ipea").
   Yalnız adresinden ya da başlığının biçiminden kesin anlaşılanlar elenir; kısa ama gerçek başlıklara dokunulmaz. */
const SAYFA_YOLU = new RegExp("/citationstylelanguage/|/(?:site-)?search(?:-jobs)?(?:/|$)|/(?:buscar|like|latest_more|values|export_values|forgot_password)\\.php|/login(?:/|$)|/test-impact-page|" +
  "/(?:authors?|contributors?|yazar|etiket(?:ler)?|tags?|tagged|keywords|our-experts|experts?|personas?|person|people|staff|mots-cles-thematiques|download-category|category)/[^/]+/?$|" +
  "/yazarlar/[^/]+\\.html$|/page/\\d{1,4}/?$|\\.(?:xlsx?|csv|docx?|pptx?|zip)$", "i");
const SAYFA_BASLIGI = new RegExp("(?:^|[-–—|]\\s*)Page:?\\s\\d+$|^Page: \\d+|\\s\\d+ Page$|^Laman \\d+$|^(?:Tag|Etiqueta|Author|Autor|Etiket): |^Palavras-chave |[-–] (?:Language|Place|Genre|Author|Translator)\\(s\\)$|" +
  "• (?:Personen|Veranstaltungsorte)$|\\[Biblioteca Lima ?\\]$|\\.(?:csv|xlsx?|docx?|pptx?|php)(?: - .{2,60})?$|^[0-9a-f]{24,}$|^image-[0-9a-f]{6,}$|^PptxGenJS Presentation$|^Presentación de PowerPoint$|^PowerPoint Presentation$|" +
  "^(?:www\\.)?[a-z0-9-]+(?:\\.[a-z]{2,4}){1,2}$|^Forgotten password$|^Inicio de sesión$", "i");
const BOLUM_BASLIGI = new Set(("home news events event publications publication podcast podcasts topics contributors newsroom statistics gallery noticias prensa pdf xls csv research posts headlines encuesta testimonies " +
  "publikationen actividades revista comunicado society audio authors investigaciones news-information events-events news-events").split(" "));
/* Başlığın sonundaki kurum adı: "… - Knowable Magazine", "… – SAIIA", "… - Center For Global Development" (CGD). Varsa [başlık, ek] döner. */
function kurumEki(baslik, kaynakAd) {
  const m = String(baslik || "").trim().match(/^(.+?)\s+[|–—-]\s+([^|–—]{2,60})$/);
  if (!m) return null;
  const son = m[2].replace(/^.*\s-\s/, ""), bas = m[2] === son ? m[1] : String(baslik).trim().slice(0, -son.length).replace(/\s+-\s+$/, "");
  const sade = x => baslikAnahtari(x).replace(/^the /, "").trim(), ek = sade(son), ad = sade(kaynakAd);
  if (!ek || !ad || !bas.trim()) return null;
  const basHarf = ek.split(" ").map(w => w[0]).join(""), basHarfB = ek.split(" ").filter(w => !/^(for|of|the|and|on|in|de|del|la)$/.test(w)).map(w => w[0]).join("");
  const kelime = (a, b) => (" " + a + " ").includes(" " + b + " ");
  const uyar = ek === ad || (ad.length >= 3 && kelime(ek, ad) && ek.split(" ").length <= ad.split(" ").length + 4) || (ek.length >= 4 && kelime(ad, ek)) ||
    (ad.length >= 3 && ad.indexOf(" ") < 0 && ek.indexOf(" ") > 0 && (basHarf === ad || basHarfB === ad));
  return uyar ? [bas.trim(), son] : null;
}
function sayfaMi(y, kaynakAd) {
  const b = String(y.baslik || "").trim();
  let u = null; try { u = new URL(y.link); } catch (e) {}
  if (u && !/(^|\.)news\.google\.com$/.test(u.hostname)) {
    if (SAYFA_YOLU.test(u.pathname)) return true;
    if (/[?&]f(?:%5B|\[)\d+(?:%5D|\])=/i.test(u.search)) return true;                    // süzgeçli liste
  }
  const e = kurumEki(b, kaynakAd), bas = e ? e[0] : b;
  if (SAYFA_BASLIGI.test(b) || SAYFA_BASLIGI.test(bas) || /\\u00[0-9a-f]{2}/i.test(b)) return true;    // sayfa kodu başlığa karışmış
  if (y.ozet) return false;
  if (BOLUM_BASLIGI.has(bas.toLowerCase())) return true;
  return !!e && !/[\d?!:]/.test(bas) && bas.split(/\s+/).length <= 3;                     // "Ecology - Knowable Magazine", "Virginie Efira – Notebook"
}
/* Fotoğraf yerine gelen kurum logosu ve genel paylaşım resmi: kart boş logo göstermesin, ankalar uçsun. Adından anlaşılanlar (yeni yüklenmiş haber görselleri hariç);
   ayrıca bir kaynağın sekiz ve daha çok yazısında aynı duran, son ayların yüklemesi olmayan resim. Bulunanlar kaynağın kaydında (genelResim) saklanır. */
const LOGO_RESMI = new RegExp("(?:^|[_.-])logo(?:[_.-]?[a-z0-9@]+)*\\.(?:png|jpe?g|svg|webp)$|^logo[^/]*$|^no-?image|placeholder|^(?:opengraph|og-image|og-card[\\w-]*|og-logo|social|social-share|social-image|default|default-meta-image|default_image|imagen-default[\\w-]*|metaimage)\\.|" +
  "_default_image|facebook-default|identificador_vertical", "i");
const resimAnahtari = g => String(g || "").split("?")[0];
function genelResimleriAyikla(sonuc, onceki) {
  let silinen = 0;
  const yil = t => new Date(t).getFullYear(), taze = new RegExp("/(?:" + yil(Date.now()) + "|" + yil(Date.now() - 120 * 864e5) + ")(?:[-/_]|\\d{2}/)");
  for (const [ad, k] of Object.entries(sonuc.kaynaklar)) {
    const bilinen = new Set([...((onceki.kaynaklar[ad] || {}).genelResim || []), ...(k.genelResim || [])]), say = new Map();
    for (const y of k.yazilar || []) if (y.gorsel) { const g = resimAnahtari(y.gorsel); say.set(g, (say.get(g) || 0) + 1); }
    for (const [g, n] of say) if (n >= 8 && !taze.test(g)) bilinen.add(g);
    for (const y of k.yazilar || []) {
      if (!y.gorsel) continue;
      const g = resimAnahtari(y.gorsel);
      if (bilinen.has(g) || (!taze.test(g) && LOGO_RESMI.test(g.slice(g.lastIndexOf("/") + 1)))) { y.gorsel = ""; delete y.gb; silinen++; }
    }
    if (bilinen.size) k.genelResim = [...bilinen].slice(-20);
  }
  return silinen;
}

function copMu(y, kaynakAd) {
  if (sayfaMi(y, kaynakAd)) return true;                                                      // liste, etiket, dosya ve bölüm sayfaları
  let yol = null; try { yol = new URL(y.link).pathname; } catch (e) {}
  if (YAZI_DEGIL.test(String(y.baslik || "").trim())) return true;                          // iş ilanı, ihale, kayıt, arşiv sayfası
  if (arsivSayfasi(y)) return true;                                                           // etiket, yazar ve ay dizini
  if (guardianBolumu(y, kaynakAd)) return true;                                               // Guardian'ın bölüm ve etiket sayfaları
  if (yol !== null && /\/register(?:-|\/|$)/i.test(yol)) return true;                       // etkinlik kayıt sayfası
  if (yol !== null && (yol === "/" || /^\/(?:[a-z]{2}(?:-[a-z]{2})?)\/?$/i.test(yol) || COP_YOL.test(yol))) return true;
  const b = String(y.baslik || "").trim();
  if (COP_BASLIK.test(b)) return true;
  const s = x => String(x).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const sb = s(b), sk = s(kaynakAd);
  if (!sb) return true;                                                     // başlık boş ya da yalnız işaretten ibaret
  if (LISTE_BASLIK.test(b) || /^(?:register to (?:watch|attend)|save the date)\b/i.test(b)) return true;   // liste, bölüm ya da kayıt sayfası
  if (YEREL_KURUM.has(sb)) return true;                                     // kurumun kendi dilindeki adı
  const kelimeler = b.split(/\s+/).filter(Boolean);
  let gn = false; try { gn = /(^|\.)news\.google\.com$/.test(new URL(y.link).hostname); } catch (e) {}
  const ozetsiz = !y.ozet;
  if (ozetsiz && ULKE_ADLARI.has(sb)) return true;                                                  // ülke sayfası ("Mexico", "Costa Rica")
  const tur = ((typeof KAYNAKLAR !== "undefined" && KAYNAKLAR.find(x => x.ad === kaynakAd)) || {}).tur;
  if (tur !== "kitap") {   // kültür-sanatta kısa başlık çoğu zaman eserin adıdır ("Reds", "Rabid Dogs"): orada tahmin yürütme
    if (/^[\p{L}\p{N}]+_[\p{L}\p{N}_]+$/u.test(b)) return true;                                       // dosya adı gibi ("WP_GFA")
    if (gn && ozetsiz && kelimeler.length <= 3 && b === b.toUpperCase() && /\p{Lu}/u.test(b) && !/\d/.test(b)) return true;  // "UNITED STATES"
    const unvansiz = kelimeler.filter(w => !/^(?:dr|prof|mr|ms|mrs)\.?$/i.test(w));
    if (gn && ozetsiz && !/\d/.test(b) && unvansiz.length >= 2 && unvansiz.length <= 3 &&
        unvansiz.every(w => /^\p{Lu}\p{Ll}[\p{L}'’\-]*$/u.test(w)) &&
        (unvansiz.length < kelimeler.length || VERILI_ADLAR.has(normAd(unvansiz[0])))) return true;   // kişi profili ("Koji Murata", "Dr. Lukas Schaupp")
  }
  // başlık yalnızca kurumun adından ibaretse ("- Real Instituto Elcano", "Asan Institute for Policy Studies, Inc.")
  const genel = new Set("real royal instituto institute institut istituto institucion the of for de del la le el and y e et policy policies studies study inc ltd foundation fundacion fondation stiftung center centre centro council consejo forum kraliyet enstitusu vakfi merkezi pdf www io com org net eu info".split(" "));
  const kurum = new Set(sk.split(" "));
  if (sb.split(" ").every(w => kurum.has(w) || genel.has(w))) return true;
  return false;
}

/* Bir kaynağın onlarca yazısında aynı özet duruyorsa o özet yazının değil sitenin tanıtım cümlesidir
   ("Prensa Latina - Latin American News Agency", "The International Institute for Strategic Studies"): boşalt.
   Uzun ve aynı özet 2-4 kez geçiyorsa aynı haberin güncellemeleridir: en yenisi kalsın. Patreon duvarı yazısı da özet sayılmaz. */
function profilKumesiniAyikla(liste, kaynakAd) {
  const tur = ((typeof KAYNAKLAR !== "undefined" && KAYNAKLAR.find(x => x.ad === kaynakAd)) || {}).tur;
  if (tur !== "kurum") return liste;
  const BAGLAC = /^(?:the|of|on|in|and|for|to|with|at|a|an|from|by|after|how|why|what|is|are|new|el|la|los|las|le|les|der|die|das|und|ve|ile|bir)$/i;
  const aday = y => {
    if (y.ozet) return false;
    let gn = false; try { gn = /(^|\.)news\.google\.com$/.test(new URL(y.link).hostname); } catch (e) {}
    const w = String(y.baslik || "").trim().split(/\s+/).filter(x => x && !/^(?:dr|prof)\.?$/i.test(x));
    return gn && !/\d/.test(y.baslik) && w.length >= 2 && w.length <= 3 &&
      w.every(x => /^\p{Lu}\p{Ll}[\p{L}'’\-]*$/u.test(x) && !BAGLAC.test(x));
  };
  const adaylar = liste.filter(aday);
  return adaylar.length >= 3 ? liste.filter(y => !adaylar.includes(y)) : liste;
}

function ortakOzetleriAyikla(liste) {
  const say = new Map();
  for (const y of liste) if (y.ozet) say.set(y.ozet, (say.get(y.ozet) || 0) + 1);
  const gorulen = new Set();
  return liste.filter(y => {
    if (!y.ozet) return true;
    if (/must be a member of .{0,60}patreon/i.test(y.ozet)) { y.ozet = ""; return true; }
    const n = say.get(y.ozet);
    if (n >= 5 || (n >= 3 && y.ozet.length < 80)) { y.ozet = ""; return true; }
    if (n >= 2 && y.ozet.length >= 80) { if (gorulen.has(y.ozet)) return false; gorulen.add(y.ozet); }
    return true;
  });
}

/* Bluesky'ın bağlantı kartları gibi: beslemede özet ya da görsel yoksa yazının kendi sayfasının
   paylaşım etiketlerinden (og:description, og:image) tamamla. */
function sayfaMetasi(bas, url) {
  const meta = ad => {
    const etiket = bas.match(new RegExp("<meta[^>]+(?:property|name|itemprop)=[\"']" + ad + "[\"'][^>]*>", "i"));
    if (!etiket) return "";
    const c = etiket[0].match(/content=["']([^"']*)["']/i);
    return c ? c[1] : "";
  };
  let aciklama = temiz(coz(meta("og:description") || meta("twitter:description") || meta("description")));
  // paylaşım etiketinde açıklama yoksa yazının ilk dolgun paragrafı (çerez, abonelik ve telif satırları sayılmaz)
  if (!aciklama) {
    const govde = (bas.match(/<article[\s\S]*?<\/article>/i) || bas.match(/<main[\s\S]*?<\/main>/i) || [bas])[0];
    for (const p of govde.match(/<p[^>]*>[\s\S]*?<\/p>/gi) || []) {
      const metin = temiz(coz(p.replace(/<[^>]+>/g, " ")));
      if (metin.length >= 120 && metin.length <= 1500 &&
          !/cookie|çerez|javascript|subscribe|abone ol|newsletter|bülten|©|all rights reserved|tüm hakları/i.test(metin)) { aciklama = metin; break; }
    }
  }
  let gorsel = meta("og:image") || meta("og:image:url") || meta("twitter:image") || meta("twitter:image:src");
  if (!gorsel) { const l = bas.match(/<link[^>]+rel=["']image_src["'][^>]*href=["']([^"']+)["']/i); if (l) gorsel = l[1]; }
  if (gorsel) { try { gorsel = temizUrl(new URL(coz(gorsel), url).href) || ""; } catch (e) { gorsel = ""; } }
  // yayıncının kendi yazdığı yayın zamanı (Google Haberler'in verdiği saat, haberi dizine aldığı an olabiliyor)
  const ham = meta("article:published_time") || meta("og:article:published_time") || meta("datePublished") ||
              meta("parsely-pub-date") || meta("sailthru.date") || meta("publish-date") || meta("pubdate") ||
              ((bas.match(/"datePublished"\s*:\s*"([^"]+)"/) || [])[1]) || "";
  // yazının başlığı (yalnız kendi site haritasından okunan kaynaklarda kullanılır; haritada başlık yoksa)
  const baslik = temiz(coz(meta("og:title") || meta("twitter:title") || ((bas.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]) || ""));
  return { aciklama, gorsel, yayin: yayinZamani(ham), baslik };
}
// geçerli ve makul bir yayın zamanıysa UTC biçiminde döndürür (gelecekten ya da 2000 öncesinden gelen değer sayılmaz)
function yayinZamani(ham) {
  const t = Date.parse(String(ham || "").trim());
  return t && t > 946684800000 && t < Date.now() + 36e5 ? new Date(t).toUTCString() : "";
}
// Google Haberler'den gelen yazıda saati yayıncının verdiğiyle düzelt; sonraki taramalar bu düzeltmeyi korur (ytarih)
function yayinciSaati(y, yayin) {
  if (!yayin) return false;
  y.tarih = yayin; y.ytarih = yayin;
  return true;
}
async function sayfaBilgisi(url) {
  if (!url) return null;
  try {
    const c = await fetch(url, {
      signal: AbortSignal.timeout(9000),
      redirect: "follow",
      headers: { "user-agent": TARAYICI, "accept": "text/html,application/xhtml+xml" }
    });
    if (!c.ok) return null;
    return sayfaMetasi((await c.text()).slice(0, 120000), c.url || url);
  } catch (e) { return null; }
}

async function sayfadanGorsel(url) {
  if (!url) return "";
  try {
    const c = await fetch(url, {
      signal: AbortSignal.timeout(9000),
      redirect: "follow",
      headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "accept": "text/html,application/xhtml+xml"
      }
    });
    if (!c.ok) return "";
    const bas = (await c.text()).slice(0, 80000);      // head bolumu yeter
    const kaliplar = [
      /<meta[^>]+property=["']og:image(?::url)?["'][^>]*content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image(?::url)?["']/i,
      /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]*content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]*name=["']twitter:image/i,
      /<link[^>]+rel=["']image_src["'][^>]*href=["']([^"']+)["']/i
    ];
    for (const r of kaliplar) {
      const m = bas.match(r);
      if (m && m[1]) { const u = temizUrl(m[1]); if (u) return u; }
    }
    return "";
  } catch (e) { return ""; }
}

/* Google Haberler, art arda gelen isteklerde bir noktadan sonra kapıyı kapatıyor (HTTP 429/503 ya da boş sayfa).
   Ona giden istekler sıraya girer, aralarında 2 saniye bırakılır; geri çevrilirse 8 saniye sonra bir kez daha denenir. */
const GN_ARA = 2000;
let gnSonraki = 0;
const uyu = ms => new Promise(r => setTimeout(r, ms));
async function gnSirasi() {
  const simdi = Date.now(), bekle = Math.max(0, gnSonraki - simdi);
  gnSonraki = Math.max(simdi, gnSonraki) + GN_ARA;
  if (bekle) await uyu(bekle);
}

async function cek(kaynak, deneme = 0) {
  const gn = kaynak.url.includes("news.google.com");
  if (gn) await gnSirasi();
  const dur = AbortSignal.timeout(kaynak.yedek ? 15000 : 25000);
  const c = await fetch(kaynak.url, {
    signal: dur,
    redirect: "follow",
    headers: {
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      "accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.9, text/html;q=0.8, */*;q=0.7",
      "accept-language": "en-US,en;q=0.9,tr;q=0.8",
      "accept-encoding": "gzip, deflate, br",
      "cache-control": "no-cache",
      "sec-ch-ua": '"Chromium";v="131", "Not_A Brand";v="24"',
      "sec-ch-ua-mobile": "?0",
      "sec-ch-ua-platform": '"Windows"',
      "sec-fetch-dest": "document",
      "sec-fetch-mode": "navigate",
      "sec-fetch-site": "none",
      "upgrade-insecure-requests": "1"
    }
  });
  if (!c.ok) {
    if (gn && (c.status === 429 || c.status === 503) && deneme < 1) { await uyu(8000); return cek(kaynak, deneme + 1); }
    throw new Error("HTTP " + c.status);
  }
  const metin = await c.text();
  // kaynağın kendi site haritası (15 Aralık 2026); harita yerine başka bir şey döndüyse aşağıda besleme gibi okunmaya çalışılır,
  // o da olmazsa yedek yola (Google Haberler) geçilir
  if (kaynak.harita && !gn && /<(urlset|sitemapindex)[\s>]/i.test(metin)) return haritaYazilari(kaynak, metin);
  try {
    const yazilar = ayikla(metin, kaynak.ad);
    yazilar.dil = ((metin.match(/<language>\s*([^<\s]+)\s*<\/language>/i) || [])[1] || kaynak.dil || "").toLowerCase();   // YouTube beslemesi dilini söylemez
    return yazilar;
  } catch (e) {
    // Google Haberler besleme yerine "olağandışı trafik" sayfası döndürdüyse bir kez daha dene
    if (gn && deneme < 1 && !/<rss[\s>]/i.test(metin)) { await uyu(8000); return cek(kaynak, deneme + 1); }
    throw e;
  }
}

/* Google Haberler'den gelen yazıların bağlantısı news.google.com'a gider; okur o sayfayı kendi diline çeviremez.
   Her taramada sınırlı sayıda bağlantı yayıncının kendi adresine çevrilir (Google'ın kendi sayfasının kullandığı yol).
   Olmazsa bağlantı olduğu gibi kalır; hiçbir şey bozulmaz. */
const GN_COZ_SINIRI = 30;  // bir taramada en çok bu kadar bağlantı (Google'ı yormamak için); en yeni yazılar önce
let gnCozulen = 0;
const gnMi = u => /(^|\/\/|\.)news\.google\.com\//i.test(String(u || ""));
async function gnCoz(url) {
  const m = String(url).match(/news\.google\.com\/(?:rss\/)?articles\/([^?#/]+)/);
  if (!m || gnCozulen >= GN_COZ_SINIRI) return null;
  gnCozulen++;
  const kod = m[1];
  const ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  try {
    await gnSirasi();
    const s = await fetch("https://news.google.com/articles/" + kod, { headers: { "user-agent": ua }, signal: AbortSignal.timeout(15000) });
    if (!s.ok) return null;
    const html = await s.text();
    const imza = (html.match(/data-n-a-sg="([^"]+)"/) || [])[1];
    const zmn = (html.match(/data-n-a-ts="([^"]+)"/) || [])[1];
    if (!imza || !zmn) return null;
    const istek = [[["Fbv4je",
      `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],"${kod}",${zmn},"${imza}"]`]]];
    await gnSirasi();
    const r = await fetch("https://news.google.com/_/DotsSplashUi/data/batchexecute", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8", "user-agent": ua },
      body: "f.req=" + encodeURIComponent(JSON.stringify(istek)),
      signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) return null;
    // yanıt ")]}'" ile başlar; asıl veri '[["wrb.fr",...' ile başlayan satırdadır
    const satir = (await r.text()).split("\n").find(l => l.trim().startsWith('[["wrb.fr"'));
    if (!satir) return null;
    const adres = JSON.parse(JSON.parse(satir)[0][2])[1];
    return /^https?:\/\//i.test(adres) && !gnMi(adres) ? adres : null;
  } catch (e) {
    return null;
  }
}

/* Kaynağın kendi adresi düşerse (403 vb.) yedek adresi dene */
/* Besleme keşfi: kendi adresi de yedek yolu da sonuç vermeyen kaynağın ana sayfasındaki
   <link rel="alternate" type="application/rss+xml"> etiketinden asıl besleme bulunur.
   Bulunan adres kesifler.json'a yazılır, sonraki taramalarda önce o denenir; bulunamayan bir hafta yeniden yoklanmaz. */
const KESIF_DOSYA = "kesifler.json";
const BESLEME_DURUMU = {};   // bu taramanın yol ve hata kaydı (besleme-durumu.json)
/* Geçici hatada sabır (22 Aralık 2026): robot her yarım saatte GitHub'ın başka bir makinesinde çalışıyor; bazı siteler o makinelerin
   bir kısmını kapıdan çeviriyor (HTTP 415, 403, bağlantı kurulamadı), bir sonraki taramada kaynak yine açılıyor. Eskiden tek
   başarısız taramada kaynak uygulamada "ulaşılamadı" görünüyor, yarım saat sonra düzeliyordu; okur kaynakları sönüp yanıyor sanıyordu.
   Şimdi kaynak üst üste HATA_SABRI taramada (bir buçuk saat) açılmazsa "ulaşılamadı" görünür. Arada eski yazıları zaten duruyor,
   okurun önünden bir şey eksilmiyor. Eldeki yazısı hiç olmayan kaynakta beklenmez: ilk hatada gösterilir.
   besleme-durumu.json her taramanın gerçek durumunu yine yazar; "ust" kaçıncı başarısız tarama olduğunu söyler. */
const HATA_SABRI = 3;
function hataSabri(eskiKayit, mesaj, yaziSayisi){
  // bu değişiklikten önce hata yazılmış kayıtta sayı yok: okura zaten gösteriliyordu, gösterilmeye devam eder
  const once = !eskiKayit ? 0 : eskiKayit.ust > 0 ? eskiKayit.ust : /^hata/.test(eskiKayit.durum || "") ? HATA_SABRI - 1 : 0;
  const ust = once + 1;
  if (ust < HATA_SABRI && yaziSayisi > 0) return { ust, durum: "tamam", bekleyen: "hata: " + mesaj };
  return { ust, durum: "hata: " + mesaj };
}
let KESIFLER = {};
try { KESIFLER = JSON.parse(fs.readFileSync(KESIF_DOSYA, "utf8")) || {}; } catch (e) { KESIFLER = {}; }
let KESIF_HAKKI = 25;   // bir taramada en çok bu kadar ana sayfa yoklanır
async function beslemeKesfet(alan) {
  const kayit = KESIFLER[alan], haftaOnce = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  if (kayit && kayit.tarih > haftaOnce) return kayit.url || "";
  if (KESIF_HAKKI <= 0) return "";
  KESIF_HAKKI--;
  let bulunan = "";
  for (const kok of [`https://${alan}/`, `https://www.${alan}/`]) {
    try {
      const c = await fetch(kok, { redirect: "follow", signal: AbortSignal.timeout(15000), headers: {
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8", "accept-language": "en-US,en;q=0.9" } });
      if (!c.ok) continue;
      const html = (await c.text()).slice(0, 250000);
      for (const l of html.match(/<link\b[^>]*>/gi) || []) {
        if (!/rel\s*=\s*["']?alternate/i.test(l) || !/type\s*=\s*["']?application\/(rss|atom)\+xml/i.test(l)) continue;
        const h = (l.match(/href\s*=\s*["']([^"']+)["']/i) || [])[1];
        if (!h || /comments?\/feed|\/comments\b|wp-json/i.test(h)) continue;
        bulunan = new URL(coz(h), c.url || kok).href; break;
      }
      if (bulunan) break;
    } catch (e) { /* bu kök açılmadı, sıradakini dene */ }
  }
  KESIFLER[alan] = { url: bulunan, tarih: new Date().toISOString().slice(0, 10) };
  return bulunan;
}
/* Google Haberler araması en fazla 100 sonuç döndürür ve bunları yeniliğe göre değil ilgiye göre seçer.
   Günde onlarca haber yayımlayan bir kaynakta "son 120 gün" araması en yeni haberleri dışarıda bırakabiliyor
   (ör. BirGün, Gazete Oksijen). Bu yüzden önce dar bir pencere sorulur: haber ajanslarında son 1 gün,
   diğerlerinde son 30 gün. O pencere boş dönerse asıl (geniş) adres kullanılır. Eski yazılar zaten arşivde. */
function tazePencere(url, tur) {
  if (!/news\.google\.com\/rss\/search/.test(url || "")) return null;
  const m = /when:(\d+)d/.exec(url);
  if (!m) return null;
  const hedef = tur === "ajans" ? 1 : 30;
  return +m[1] > hedef ? url.replace(/when:\d+d/, "when:" + hedef + "d") : null;
}
async function tazeCek(k, url) {
  const taze = tazePencere(url, k.tur);
  if (taze) {
    try { const y = await cek({ ...k, url: taze }); if (y.length) return y; } catch (e) { /* geniş pencereye dön */ }
  }
  return cek({ ...k, url });
}

async function cekYedekli(k) {
  const alan = alanBul(k).replace(/^(?:.+\.)?youtube\.com$/, ""), kesif = alan && KESIFLER[alan] && KESIFLER[alan].url;
  // Daha önce keşfedilmiş besleme yalnızca Google Haberler'in yerine geçer. Kaynağın elle seçilmiş kendi beslemesi varsa
  // (ör. The Hindu'nun yalnız dünya haberleri) önce o denenir; keşif ancak o açılmazsa devreye girer. 19 Kasım'da bir
  // aksaklıkta bulunan ana sayfa beslemesi, The Hindu'nun seçilmiş beslemesinin yerine kalıcı olarak geçmişti.
  if (kesif && kesif !== k.url && gnMi(k.url)) {
    try { const y = await cek({ ...k, url: kesif, yedek: k.yedek || "kesif" }); if (y.length) return { yazilar: y, yol: "keşif", dil: y.dil }; } catch (e) { /* asıl yola dön */ }
  }
  // kesfet: Google Haberler'den başlatılan kaynakta sitenin kendi beslemesi ana sayfasından aranır (bulunamazsa haftada bir
  // yeniden). Bulunur ve son üç aydan yazı verirse o kullanılır; sonraki taramalar doğrudan onu dener.
  if (k.kesfet && alan && !kesif && gnMi(k.url)) {
    const u = await beslemeKesfet(alan);
    if (u && !gnMi(u)) {
      try { const y = await tazeCek(k, u); if (y.length) return { yazilar: y, yol: "keşif", dil: y.dil }; } catch (e) { /* Google Haberler yoluna dön */ }
    }
  }
  try {
    try {
      const y = await tazeCek(k, k.url);
      // Adres açılıyor ama son üç aydan hiç yazı gelmiyorsa besleme bayatlamıştır (site yenilenmiş olabilir): yedek yolu dene
      if (!y.length && k.yedek) throw new Error("beslemede son " + EN_ESKI_GUN + " günden yazı yok");
      return { yazilar: y, yol: "asıl", dil: y.dil };
    } catch (e) {
      if (!k.yedek) throw e;
      // Asıl besleme açılmadı: adresi değişmiş olabilir. Yedeğe (çoğu zaman Google Haberler) düşmeden önce sitenin
      // ana sayfasında ilan ettiği besleme aranır; bulunursa kesifler.json'a yazılır, sonraki taramalar doğrudan onu dener.
      if (alan && !gnMi(k.url)) {
        const u = (kesif && kesif !== k.url) ? kesif : await beslemeKesfet(alan);   // önce kayıtlı keşif, yoksa ana sayfada ara
        if (u && u !== k.url && !gnMi(u)) {
          try { const y = await tazeCek(k, u); if (y.length) return { yazilar: y, yol: "keşif", dil: y.dil, asilHata: e.message }; } catch (e3) { /* yedeğe geç */ }
        }
      }
      try {
        const y = await tazeCek(k, k.yedek); return { yazilar: y, yol: "yedek", dil: y.dil, asilHata: e.message };
      } catch (e2) {
        throw new Error(e.message + " · yedek yol: " + e2.message);
      }
    }
  } catch (son) {
    if (alan && !kesif) {   // son çare: sitenin ana sayfasından beslemeyi keşfet
      const u = await beslemeKesfet(alan);
      if (u && u !== k.url && u !== k.yedek) {
        try { const y = await cek({ ...k, url: u, yedek: "kesif" }); if (y.length) return { yazilar: y, yol: "keşif", dil: y.dil }; } catch (e3) { /* keşif de olmadı */ }
      }
    }
    throw son;
  }
}

/* ---------- paylaşım sayfaları ----------
   Bluesky, WhatsApp, X, Telegram gibi uygulamalar bir bağlantının önizleme
   kartını çıkarırken sayfadaki uygulamayı çalıştırmaz, sadece sayfanın
   başındaki etiketleri okur. Bu yüzden her yazının kendine ait küçük bir
   sayfası var: etiketler kartı bizim adımızla doldurur, sayfaya gelen insan
   ise anında İdrak'a, o yazının üstüne yönlenir. Sayfalar silinmez; yazı
   akıştan düşse de paylaşılmış bağlantı çalışmaya devam eder. */
function kacis(x) {
  return String(x || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function kirp(x, n) {
  x = String(x || "").replace(/\s+/g, " ").trim();
  if (x.length <= n) return x;
  return x.slice(0, n - 1).replace(/\s+\S*$/, "") + "…";
}

/* ---------- küçük görselleri büyüt ----------
   Bazı beslemeler fotoğrafı küçücük gönderiyor: Haaretz 108, The Guardian 140, BBC 240, MercoPress 100 piksel,
   WordPress siteleri 300 piksellik kopya. Bu küçük resim hem uygulamada hem paylaşım önizlemesinde (WhatsApp, Bluesky)
   bulanık görünüyordu. Aynı fotoğrafın büyük kopyası denenir; gerçekten açılıp resim döndürüyorsa yazının görseli onunla
   değiştirilir. Denenen yazı işaretlenir (gb: 1 büyütüldü, 2 büyük kopyası yok) ve bir daha denenmez. */
function buyukAdaylar(u) {
  u = String(u || "").trim();
  const a = [];
  try {
    const url = new URL(u), h = url.hostname.toLowerCase(), q = url.searchParams;
    const ayarla = p => { const y = new URL(u); for (const k in p) y.searchParams.set(k, p[k]); return y.href; };
    let m;
    if (/(^|\.)haarets\.co\.il$/.test(h) && +q.get("width") > 0 && +q.get("width") < 900) {
      const p = { width: 1200 };
      if (+q.get("height") > 0) p.height = Math.round(+q.get("height") * 1200 / +q.get("width"));
      a.push(ayarla(p));
    } else if (h === "i.guim.co.uk" && (m = url.pathname.match(/^\/img\/media\/([0-9a-f]{20,})\/(\d+_\d+_\d+_\d+)\//i)) && !(+q.get("width") >= 900)) {
      a.push(`https://media.guim.co.uk/${m[1]}/${m[2]}/1000.jpg`, `https://media.guim.co.uk/${m[1]}/${m[2]}/500.jpg`);
    } else if (h === "ichef.bbci.co.uk" && (m = url.pathname.match(/^\/(ace\/(?:standard|ws)|news)\/(\d{2,4})\//)) && +m[2] < 800) {
      for (const b of [976, 800]) a.push(url.origin + url.pathname.replace(`/${m[1]}/${m[2]}/`, `/${m[1]}/${b}/`) + url.search);
    } else if (/(^|\.)mercopress\.com$/.test(h) && (m = url.pathname.match(/^(\/data\/cache\/noticias\/\d+\/)(\d+)x(\d+)(\/.+)$/)) && +m[2] < 700) {
      a.push(url.origin + m[1] + "760x480" + m[4], url.origin + m[1] + "0x0" + m[4]);
    } else if (/(^|\.)cdn-si-edu\.com$/.test(h) && (m = u.match(/\/(https:\/\/[^/]*smithsonianmag[^/]*\.s3\.amazonaws\.com\/.+)$/i))) {
      a.push(m[1]);
    } else if (/(^|\.)nautil\.us$/.test(h) && +q.get("w") > 0 && +q.get("w") < 1000) {
      a.push(ayarla({ w: 1200 }));
    } else if (/^i\d?\.ytimg\.com$/.test(h) && (m = url.pathname.match(/^\/vi\/([\w-]{11})\/hqdefault\.jpg$/))) {
      // YouTube'un beslemedeki resmi 4:3, üstünde ve altında siyah şerit var; şeritsiz 16:9 kopyası alınır (sonuncusu her filmde bulunur)
      for (const b of ["maxresdefault", "hq720", "mqdefault"]) a.push(`https://i.ytimg.com/vi/${m[1]}/${b}.jpg`);
    } else if ((m = url.pathname.match(/^(.+)-(\d{2,4})x(\d{2,4})(\.(?:jpe?g|png|webp))$/i)) && +m[2] < 600 && +m[3] < 600) {
      a.push(url.origin + m[1] + m[4] + url.search);      // WordPress: boyut ekini atınca özgün resim
    }
  } catch (e) {}
  return a.filter(x => x && x !== u);
}

async function resimMi(u) {
  const ayar = method => ({ method, redirect: "follow", signal: AbortSignal.timeout(7000),
    headers: { "user-agent": TARAYICI, "accept": "image/avif,image/webp,image/*,*/*;q=0.8", ...(method === "GET" ? { range: "bytes=0-2047" } : {}) } });
  try {
    let c = await fetch(u, ayar("HEAD"));
    if (!c.ok) c = await fetch(u, ayar("GET"));          // HEAD'i kabul etmeyen sunucular için
    if (!c.ok) return false;
    try { if (c.body) await c.body.cancel(); } catch (e) {}
    if (!/^image\//i.test(c.headers.get("content-type") || "")) return false;
    const n = +(c.headers.get("content-length") || 0);
    if (c.status === 200 && n > 5e6) return false;         // 5 MB'tan büyük özgün resim telefonu yorar
    return true;
  } catch (e) { return false; }
}

async function gorselleriBuyut(sonuc) {
  const SINIR = 300, ES = 8;
  const sira = [];
  let emoji = 0;
  for (const k of Object.values(sonuc.kaynaklar)) for (const y of (k.yazilar || [])) {
    if (!y.gorsel) continue;
    if (/\/\/s\.w\.org\/images\/core\/emoji\//i.test(y.gorsel)) { y.gorsel = ""; emoji++; continue; }   // WordPress emoji simgesi haber fotoğrafı değil
    if (!y.gb && buyukAdaylar(y.gorsel).length) sira.push(y);
  }
  sira.sort((a, b) => zaman(b) - zaman(a));
  const is = sira.slice(0, SINIR);
  let i = 0, buyudu = 0, yok = 0;
  async function isci() {
    while (i < is.length) {
      const y = is[i++];
      let bulunan = "";
      for (const a of buyukAdaylar(y.gorsel)) if (await resimMi(a)) { bulunan = a; break; }
      if (bulunan) { y.gorsel = bulunan; y.gb = 1; buyudu++; } else { y.gb = 2; yok++; }
    }
  }
  await Promise.all(Array.from({ length: ES }, isci));
  console.log(`Küçük görseller: ${buyudu} büyütüldü, ${yok} büyük kopyası yok${emoji ? `, ${emoji} emoji simgesi kaldırıldı` : ""}${sira.length > is.length ? `, ${sira.length - is.length} sonraki taramalara kaldı` : ""}`);
}

/* ---------- paylaşım önizlemesi için hafif görsel ----------
   WhatsApp ağır görseli (büyük ihtimalle ~300 KB üstü; NYT'nin 1800×1800 kare fotoğrafı, bazı sitelerin özgün
   kopyaları gibi) önizlemeye almıyor, yerine sitenin simgesini koyuyordu. Cloudflare'in kendi görsel dönüştürmesi
   (turkanidrak.com/cdn-cgi/image/…) açıksa paylaşım sayfasının og:image'ı aynı fotoğrafın 1200×630, hafif bir
   JPEG kopyası olur; WhatsApp, Bluesky ve diğerleri fotoğrafı büyük kartla gösterir. Uygulamadaki görsel değişmez.
   Dönüştürme her taramada bir kez denenir; bir kez çalıştığı görülünce açık kabul edilir (paylasim-gorsel.json),
   ara sıra yaşanan bir bağlantı hatası yüzünden binlerce sayfa gidip gelmesin diye. */
let DONUSTURME = false;
const DONUSTURME_AYAR = "width=1200,height=630,fit=cover,gravity=auto,quality=80,format=jpeg";

/* ---------- Mühür (4 Aralık 2026) ----------
   Fotoğraflı yazının paylaşım görseli: en üstte Türkan'ın lacivert bandı (amblem, "Türkan İdrak Tefekkür", slogan), altında üç
   renkli ince çizgi, onun altında yazının fotoğrafı. Bant fotoğrafın üstüne binmez: fotoğraf 1200×486'ya kırpılır, üstüne 144
   piksellik lacivert pay eklenir, bant (paylas-bant4.png; 30 Aralık 2026'dan beri yuvarlak ankalı ve kısa, önceden 154 pikseldi. WhatsApp görselin üstünden ve altından ~10'ar piksel kırpıyor: ankanın üstünde 14 piksel pay bu yüzden var, daha da kısaltılmaz) o paya çizilir. Hepsini Cloudflare'in görsel dönüştürmesi yapar; dosya
   üretilmez, depo büyümez.
   Kaynağın adı görsele yazılmaz: Cloudflare'in yazı katmanı bağlantıyla verilen yazı boyutunu kabul etmiyor (hata 9401, Aralık
   2026), WhatsApp'ın küçülttüğü görselde zaten okunmaz; ad önizlemenin yazısında ve paylaşım mesajında var.
   Tarayıcı her taramada gerçek bir deneme yapar: Türkan'ın kendi deneme görseli (paylas-deneme.png, düz gri), sayfalara giden
   adresin harfi harfine aynısıyla dönüştürülür (kurucu bu adresi 4 Aralık'ta telefonda açıp doğru görseli gördü). Çıkan JPEG'in
   ölçüsü 1200×630 mı, boyutu bandı taşıyacak kadar büyük mü diye bakılır: bant çizilmezse düz gri ve lacivert bir görsel ~6 KB
   tutar, bantlı görsel ~25 KB. Cloudflare bir hata bildirirse (cf-resized başlığında err=) deneme tutmamış sayılır.
   (4 Aralık'taki ilk iki deneme piksel okumak için PNG istiyordu ve ikisi de tutmadı; Cloudflare'in belgelerinde PNG çıkış
   biçimleri arasında yok. Bu deneme sayfaların kullandığı JPEG'in kendisine bakar.)
   Tutmazsa paylaşım görseli bugünkü gibi kalır; bozuk ya da yanlış görsel çıkmaz.
   Kırpma (5 Aralık 2026): fotoğraf ilk günlerde "en dikkat çekici yere" göre kırpılıyordu (gravity=auto). Warren Buffett'ın
   vefatından sonra paylaşılan WSJ yazısında algoritma turuncu kravatı seçti, yüz kadrajın dışında kaldı. Artık fotoğraf yüze
   göre kırpılır (gravity=face; Cloudflare'de Ağustos 2025'ten beri herkese açık), yüz kadrajın ortasına gelir. Yüz bulunmayan
   fotoğrafta da çalıştığı yüzsüz deneme görseliyle her taramada denenir. Tutmazsa fotoğrafın üstten üçte birine göre kırpılır
   (çoğu haber fotoğrafında yüzler orada), o da tutmazsa eskisi gibi. Bir kez tutan yol paylasim-gorsel.json'a yazılır. */
let MUHUR = false;
let KIRPMA = "auto";
const KIRPMA_SIRASI = ["face", "(x=0.5,y=0.33)"];          // önce yüz, sonra üstten üçte bir
function muhurAyar(kirpma = KIRPMA) {
  return "width=1200,height=486,fit=cover,gravity=" + kirpma + ",border=(color=%230A1628,top=144,right=0,bottom=0,left=0)," +
    "draw=((url=/paylas-bant4.png,top=0,left=0)),quality=82,format=jpeg";
}
// JPEG'in ölçüsünü başlığından okur (SOF bölümü; düz ve aşamalı JPEG)
function jpegOlcu(b) {
  if (!b || b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const k = b[i + 1];
    if (k === 0xff) { i++; continue; }
    if (k === 0xd8 || k === 0x01 || (k >= 0xd0 && k <= 0xd7)) { i += 2; continue; }
    if (k === 0xda || k === 0xd9) return null;
    if ((k >= 0xc0 && k <= 0xcf) && k !== 0xc4 && k !== 0xc8 && k !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
async function muhurDene(kirpma = KIRPMA) {
  try {
    const r = await fetch(TABAN + "cdn-cgi/image/" + muhurAyar(kirpma) + "/" + TABAN + "paylas-deneme.png",
      { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": TARAYICI } });
    if (!r.ok || !/^image\/jpe?g/i.test(r.headers.get("content-type") || "")) return false;
    if (/err=/i.test(r.headers.get("cf-resized") || "")) return false;
    const b = Buffer.from(await r.arrayBuffer()), o = jpegOlcu(b);
    return !!o && o.w === 1200 && o.h === 630 && b.length >= 12000;
  } catch (e) { return false; }
}

async function donusturmeDurumu() {
  if (!/^https:\/\/(www\.)?turkanidrak\.com\//.test(TABAN)) return false;
  let onceki = false;
  try { onceki = JSON.parse(fs.readFileSync("paylasim-gorsel.json", "utf8")).acik === true; } catch (e) {}
  const deneme = TABAN + "cdn-cgi/image/width=40,format=jpeg/https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png";
  let calisti = false;
  try {
    const c = await fetch(deneme, { redirect: "follow", signal: AbortSignal.timeout(12000), headers: { "user-agent": TARAYICI } });
    calisti = c.ok && /^image\/jpe?g/i.test(c.headers.get("content-type") || "");
    try { if (c.body) await c.body.cancel(); } catch (e) {}
  } catch (e) {}
  if (calisti && !onceki) {
    try { fs.writeFileSync("paylasim-gorsel.json", JSON.stringify({ acik: true, tarih: new Date().toISOString() }, null, 1) + "\n"); } catch (e) {}
  }
  console.log(`Paylaşım görseli dönüştürme: ${calisti ? "çalışıyor" : "denemede yanıt yok"}${onceki ? " (daha önce açık bulunmuştu)" : ""}`);
  // Mühür: dönüştürme açıksa bant da denenir; bir kez doğru çalıştığı görülünce açık kabul edilir (dönüştürmenin kendisi gibi)
  if (calisti || onceki) {
    let kayit = {};
    try { kayit = JSON.parse(fs.readFileSync("paylasim-gorsel.json", "utf8")) || {}; } catch (e) {}
    let kirpma = null;
    for (const g of KIRPMA_SIRASI) if (await muhurDene(g)) { kirpma = g; break; }
    const bant = kirpma ? true : await muhurDene("auto");
    MUHUR = bant || kayit.muhur === true;
    // Bugün tutan yol öncelikliyse o; tutmadıysa daha önce tutmuş olan; hiçbiri yoksa eskisi gibi
    const kayitli = KIRPMA_SIRASI.includes(kayit.kirpma) ? kayit.kirpma : null;
    KIRPMA = kirpma && (!kayitli || KIRPMA_SIRASI.indexOf(kirpma) <= KIRPMA_SIRASI.indexOf(kayitli)) ? kirpma : (kayitli || "auto");
    if ((bant && kayit.muhur !== true) || (KIRPMA !== "auto" && kayit.kirpma !== KIRPMA)) {
      try { fs.writeFileSync("paylasim-gorsel.json", JSON.stringify({ ...kayit, acik: true, muhur: MUHUR, muhurTarih: kayit.muhurTarih || new Date().toISOString(),
        ...(KIRPMA !== "auto" ? { kirpma: KIRPMA, kirpmaTarih: new Date().toISOString() } : {}) }, null, 1) + "\n"); } catch (e) {}
    }
    console.log(`Mühür (paylaşım görselinde Türkan bandı): ${bant ? "çalışıyor" : "denemede tutmadı"}${!bant && MUHUR ? " (daha önce çalışmıştı)" : ""}` +
      `; kırpma: ${KIRPMA === "face" ? "yüze göre" : KIRPMA === "auto" ? "dikkat çekici yere göre" : "üstten üçte bire göre"}${kirpma ? "" : " (bugünkü denemede tutmadı)"}`);
  }
  return calisti || onceki;
}

/* ---------- resmini vermeyen siteler (1 Ocak 2027) ----------
   Mührü Cloudflare basar; bunun için haberin fotoğrafını kendisi alır. Bazı siteler onu kapıdan çeviriyor (Euractiv'in resimleri
   rapporteur.com'da: "ERROR 9408 … 403 Forbidden"); fotoğraf uygulamada görünüyor ama WhatsApp kartı resimsiz, mühürsüz çıkıyordu.
   Her resim sitesi, en yeni yazısının paylaşım sayfasındaki adresin aynısıyla denenir. İki ayrı resmi de alınamayan site kapalı
   sayılır: o sitenin yazıları mühürlü, ankalı kendi resmimizle (paylas-anka.jpg) paylaşılır. Uygulamadaki fotoğrafa dokunulmaz.
   Kapalı site günde bir, açık site on günde bir yeniden denenir; kapısını açan ya da kapatan kendiliğinden anlaşılır. Cloudflare'in
   aylık ücretsiz dönüştürme hakkı boşa gitmesin diye daha sık denenmez. Bağlantı kopması, süre aşımı, Cloudflare'in kendi hatası
   ya da hakkın dolması siteyi kapalı saydırmaz; o durumda eski kayıt geçerli kalır. Kayıt: muhur-siteler.json */
const SITE_DOSYASI = "muhur-siteler.json", KAPALI_ARA = 864e5, ACIK_ARA = 10 * 864e5;
let RESIM_SITELERI = { "www.rapporteur.com": { acik: false, hata: "9408", tarih: "2027-01-01T20:02:00.000Z" } };   // kurucu telefonda gördü
const siteAdi = u => { try { return new URL(u).hostname.toLowerCase(); } catch (e) { return ""; } };
function resimSitesiKapali(u) { const k = RESIM_SITELERI[siteAdi(u)]; return !!k && k.acik === false; }
// "acik": mühürlü resim geldi; "94xx": kaynak resmi vermedi; "": belli değil (bizim ya da Cloudflare'in aksaması)
async function resimDene(u) {
  try {
    const r = await fetch(TABAN + "cdn-cgi/image/" + (MUHUR ? muhurAyar() : DONUSTURME_AYAR) + "/" + u,
      { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": TARAYICI } });
    const tur = r.headers.get("content-type") || "";
    let hata = ((r.headers.get("cf-resized") || "").match(/err=(\d{4})/i) || [])[1] || "";
    if (r.ok && !hata && /^image\//i.test(tur)) { try { if (r.body) await r.body.cancel(); } catch (e) {} return "acik"; }
    if (!hata && !/^image\//i.test(tur)) hata = ((await r.text()).slice(0, 400).match(/ERROR (\d{4})/i) || [])[1] || "";
    return /^(9402|9404|9406|9407|9408|9412|9413|9419|9420|9421|9509|9520|9522|9523|9529)$/.test(hata) ? hata : "";
  } catch (e) { return ""; }
}
async function resimSiteleriniDene(sonuc) {
  try {
    const k = JSON.parse(fs.readFileSync(SITE_DOSYASI, "utf8"));
    if (k && typeof k === "object" && !Array.isArray(k)) RESIM_SITELERI = k;
  } catch (e) { /* ilk tarama */ }
  if (!DONUSTURME) return;
  const siteler = new Map();                       // site → en yeni yazıların resimleri
  for (const k of Object.values(sonuc.kaynaklar))
    for (const y of (k.yazilar || [])) {
      const ad = /^https?:\/\//.test(y.gorsel || "") && !bskyMi(y.gorsel) ? siteAdi(y.gorsel) : "";
      if (!ad) continue;
      if (!siteler.has(ad)) siteler.set(ad, []);
      siteler.get(ad).push([Date.parse(y.tarih) || 0, y.gorsel]);
    }
  const simdi = Date.now();
  const sira = [...siteler.keys()].filter(ad => {
    const k = RESIM_SITELERI[ad];
    return !k || simdi - (Date.parse(k.tarih) || 0) > (k.acik === false ? KAPALI_ARA : ACIK_ARA);
  }).sort((a, b) => !!RESIM_SITELERI[a] - !!RESIM_SITELERI[b]);      // hiç denenmemişler önce
  const son = simdi + 150000;                      // taramayı uzatmasın; yetişmeyen site sonraki taramada
  let denenen = 0, belirsiz = 0;
  const kapanan = [], acilan = [], eskiKayit = { ...RESIM_SITELERI };
  const isci = async () => {
    while (sira.length && Date.now() < son) {
      const ad = sira.shift();
      const resimler = [...new Set(siteler.get(ad).sort((a, b) => b[0] - a[0]).map(x => x[1]))].slice(0, 2);
      let durum = "";
      for (const u of resimler) { durum = await resimDene(u); if (durum === "acik" || durum === "") break; }
      denenen++;
      if (!durum) { belirsiz++; continue; }
      const once = RESIM_SITELERI[ad], tarih = new Date().toISOString();
      if (durum === "acik") { if (once && once.acik === false) acilan.push(ad); RESIM_SITELERI[ad] = { acik: true, tarih }; }
      else { if (!once || once.acik !== false) kapanan.push(ad); RESIM_SITELERI[ad] = { acik: false, hata: durum, tarih }; }
    }
  };
  await Promise.all(Array.from({ length: 8 }, isci));
  if (kapanan.length >= 10 && kapanan.length > denenen / 2) {      // yarısı birden kapanmaz: aksayan site değil, dönüştürmenin kendisidir
    RESIM_SITELERI = eskiKayit;
    console.log(`Mühür denetimi: ${denenen} sitenin ${kapanan.length} tanesi birden tutmadı, sonuç sayılmadı; eski kayıt geçerli`);
    return;
  }
  // Artık hiçbir yazının resmi olmayan siteler kayıttan düşer
  const duzenli = Object.fromEntries(Object.keys(RESIM_SITELERI).filter(ad => siteler.has(ad)).sort().map(ad => [ad, RESIM_SITELERI[ad]]));
  degistiyseYaz(SITE_DOSYASI, JSON.stringify(duzenli, null, 1) + "\n");
  const kapali = Object.keys(duzenli).filter(ad => duzenli[ad].acik === false);
  console.log(`Mühür denetimi: ${denenen} resim sitesi denendi${belirsiz ? `, ${belirsiz} belirsiz` : ""}${sira.length ? `, ${sira.length} sonraki taramaya kaldı` : ""}; ` +
    `resmini vermeyen ${kapali.length}${kapali.length ? ": " + kapali.map(ad => ad + " (" + duzenli[ad].hata + ")").join(", ") : ""}` +
    `${kapanan.length ? "; yeni kapanan: " + kapanan.join(", ") : ""}${acilan.length ? "; yeniden açılan: " + acilan.join(", ") : ""}`);
}
function paylasimGorseli(u) {
  if (!DONUSTURME || !/^https?:\/\//.test(u || "")) return u;
  if (bskyMi(u) && !BSKY_DONUSUR) return u;
  if (resimSitesiKapali(u)) return TABAN + "paylas-anka.jpg";      // resmini vermeyen site: mühürlü, ankalı kendi resmimiz
  if (MUHUR) return TABAN + "cdn-cgi/image/" + muhurAyar() + "/" + u;
  return TABAN + "cdn-cgi/image/" + DONUSTURME_AYAR + "/" + u;
}

function paylasimSayfasi(y, bilgi) {
  const baslik = y.baslik;
  const ozet = y.ozet || "";
  const adres = TABAN + "y/" + y.pay + "/";
  const kimlikSatiri = bilgi.ulke || "";
  const ozetKisa = ozet ? kisalt(ozet, 180) : "";
  const aciklama = kirp(y.kaynak + " · " + AD + (ozetKisa && !/^[\s.…]*$/.test(ozetKisa) ? " — " + ozetKisa : ""), 300);
  const ozgunResim = /^https?:\/\//.test(y.gorsel || "") ? y.gorsel : "";
  const resim = ozgunResim ? paylasimGorseli(ozgunResim) : "";
  const olculu = !resim || resim !== ozgunResim;      // paylas2.jpg ve dönüştürülmüş görsel 1200×630
  // Yazi akistan dustugunde de uygulamanin gosterebilmesi icin kisa kopya
  const kopya = { id: y.id, pay: y.pay, kaynak: y.kaynak, baslik: y.baslik, ozet: ozet, yazar: y.yazar || "",
                  gorsel: y.gorsel || "", link: y.link, tarih: y.tarih || "", kb: bilgi };
  const veri = JSON.stringify(kopya).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${kacis(baslik)} · ${kacis(y.kaynak)} · ${AD}</title>
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="${adres}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${AD}">
<meta property="og:title" content="${kacis(baslik)}">
<meta property="og:description" content="${kacis(aciklama)}">
<meta property="og:url" content="${adres}">
<meta property="og:image" content="${kacis(resim || TABAN + "paylas2.jpg")}">${olculu ? `
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B1420">
<link rel="icon" type="image/png" sizes="192x192" href="${TABAN}anka-192.png?v=20261129">
<link rel="apple-touch-icon" href="${TABAN}anka-192.png?v=20261129">
<style>body{margin:0;background:#0B1420;color:#E9E1D0;font:17px/1.5 Georgia,serif}main{max-width:640px;margin:0 auto;padding:44px 22px}p{margin:0 0 12px}.k{font:600 12px sans-serif;letter-spacing:.06em;color:#E0343A}h1{font-weight:500;font-size:24px;line-height:1.3;margin:0 0 20px}a{color:#3F91E4}</style>
</head><body><main>
<p class="k">${kacis(y.kaynak)}${kimlikSatiri ? " · " + kacis(kimlikSatiri) : ""}</p>
<h1>${kacis(baslik)}</h1>
<p><a href="../../?y=${y.pay}">${AD} ↗</a> &nbsp; <a href="${kacis(y.link)}" rel="noopener">${kacis(y.kaynak)} ↗</a></p>
</main>
<script type="application/json" id="veri">${veri}</script>
<script>try{sessionStorage.setItem("ti.paylasilan",document.getElementById("veri").textContent)}catch(e){}location.replace("../../?y=${y.pay}")</script>
</body></html>
`;
}

// Görsel değişince sayfalar en yeniden başlayarak taramada 100'er yenilenir; buradakiler sıra beklemeden önce yenilenir
// (kurucunun silip yeniden paylaşacağı yazılar). 5 Aralık 2026: Warren Buffett'ın vefatı üzerine paylaşılan WSJ yazısı.
const ONCE_YENILE = new Set(["ca78aadd6019"]);
function paylasimSayfalariniYaz(sonuc) {
  let yeni = 0, guncel = 0, ertelenen = 0, eskiKaldi = 0;
  // Tasarım değişince binlerce sayfa birden değişir; GitHub böyle büyük bir gönderiyi reddediyor.
  // Bu yüzden: yeni sayfalar her zaman yazılır; var olan sayfalar en yeniden başlayarak her taramada
  // en fazla GUNCELLEME_SINIRI kadar yenilenir. Yarım saatte bir taramayla arşivin tamamı yaklaşık bir günde yenilenir.
  // Yeni kaynak eklenince binlerce yeni sayfa birden doğar; GitHub büyük gönderiyi reddettiği için yeni sayfalar da
  // en yeniden başlayarak her taramada en fazla YENI_SINIRI kadar yazılır (tek gönderide en çok ~300 dosya).
  const GUNCELLEME_SINIRI = 100, YENI_SINIRI = 200, YENILEME_GUNU = Infinity, simdi = Date.now();
  const hepsi = [];
  for (const k of Object.values(sonuc.kaynaklar)) {
    const bilgi = { ulke: k.ulke || "", tur: k.tur || "" };
    for (const y of k.yazilar) if (y.pay && y.link) hepsi.push([y, bilgi]);
  }
  hepsi.sort((a, b) => (ONCE_YENILE.has(b[0].pay) - ONCE_YENILE.has(a[0].pay)) || (Date.parse(b[0].tarih) || 0) - (Date.parse(a[0].tarih) || 0));
  for (const [y, bilgi] of hepsi) {
    const klasor = "y/" + y.pay;
    const dosya = klasor + "/index.html";
    const icerik = paylasimSayfasi(y, bilgi);
    let eski = null;
    try { eski = fs.readFileSync(dosya, "utf8"); } catch (e) { /* yeni */ }
    if (eski === icerik) continue;
    if (eski !== null) {
      if (simdi - (Date.parse(y.tarih) || 0) > YENILEME_GUNU) { eskiKaldi++; continue; }
      if (guncel >= GUNCELLEME_SINIRI) { ertelenen++; continue; }
    } else if (yeni >= YENI_SINIRI) { ertelenen++; continue; }
    fs.mkdirSync(klasor, { recursive: true });
    fs.writeFileSync(dosya, icerik);
    if (eski === null) yeni++; else guncel++;
  }
  console.log(`paylaşım sayfaları: ${yeni} yeni, ${guncel} güncellendi${ertelenen ? `, ${ertelenen} sonraki taramalara kaldı` : ""}${eskiKaldi ? `, ${eskiKaldi} eski sayfa olduğu gibi bırakıldı` : ""}`);
}

/* ---------- Tefekkür paylaşım kartları (30 Aralık 2026) ----------
   Tefekkür yazısının paylaşım kartı İdrak'taki haberin kartıyla aynıdır: başlık; "yazar · Türkan İdrak Tefekkür — özet"; üstte
   Türkan bandı, altında yazının kapak resmi. Bilgiler tefekkur.json'dan alınır, elle ayar gerekmez: listedeki eski ve yeni bütün
   yazılar her taramada denetlenir, yalnız eksik ya da farklı olan etiketler düzeltilir. Yazının kendisine dokunulmaz.
   Kapağı olmayan yazı, görselsiz haberdeki gibi paylas2.jpg ile çıkar. Bantlı görsel sayfaya yazılmadan önce gerçekten açılıp
   ölçüsüne bakılır; tutmazsa eski görsel kalır, sonraki taramada yeniden denenir. */
async function bantliGorselSaglam(u) {
  try {
    const r = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": TARAYICI } });
    if (!r.ok || !/^image\/jpe?g/i.test(r.headers.get("content-type") || "") || /err=/i.test(r.headers.get("cf-resized") || "")) return false;
    const o = jpegOlcu(Buffer.from(await r.arrayBuffer()));
    return !!o && o.w === 1200 && o.h === 630;
  } catch (e) { return false; }
}
function ogEtiketi(sayfa, ad, deger) {
  const yeni = `<meta property="${ad}" content="${kacis(deger)}">`;
  const eski = new RegExp(`<meta property="${ad}" content="[^"]*">`);
  if (eski.test(sayfa)) return sayfa.replace(eski, () => yeni);
  return sayfa.replace("</head>", () => yeni + "\n</head>");
}
/* Yazının kendi sayfasında da metin seçilip kopyalanmaz (30 Aralık 2026); bağlantılar, çeviri ve ekran okuyucu etkilenmez.
   Eski ve yeni bütün yazılara robot ekler; burası değişirse sayfalardaki bölüm de kendiliğinden yenilenir. */
const TEF_KORUMA = `<!--tef-koruma--><style>article,article *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}</style>` +
  `<script>["copy","cut","dragstart","selectstart","contextmenu"].forEach(function(ad){document.addEventListener(ad,function(e){` +
  `var el=e.target&&(e.target.nodeType===1?e.target:e.target.parentElement);` +
  `if(el&&el.closest("article")&&!(ad==="contextmenu"&&el.closest("a")))e.preventDefault()},true)})</script><!--/tef-koruma-->`;
function korumaEkle(ust) {
  const var_ = /<!--tef-koruma-->[\s\S]*?<!--\/tef-koruma-->/;
  if (var_.test(ust)) return ust.replace(var_, () => TEF_KORUMA);
  return ust.replace("</head>", () => TEF_KORUMA + "\n</head>");
}
async function tefekkurKartlari() {
  let liste = [];
  try { liste = JSON.parse(fs.readFileSync("tefekkur.json", "utf8")); } catch (e) { return; }
  let duzelen = 0, bekleyen = 0;
  for (const t of Array.isArray(liste) ? liste : []) {
    try {
      const dosya = String((t && t.yol) || "");
      if (!/^tefekkur-[\w-]+\.html$/.test(dosya) || !t.baslik || !fs.existsSync(dosya)) continue;
      const eski = fs.readFileSync(dosya, "utf8");
      const kafa = eski.indexOf("</head>");
      if (kafa < 0) continue;
      let ust = korumaEkle(eski.slice(0, kafa + 7));
      ust = ogEtiketi(ust, "og:title", t.baslik);
      ust = ogEtiketi(ust, "og:description", [t.yazar, AD].filter(Boolean).join(" · ") + (t.ozet ? " — " + t.ozet : ""));
      let resim = "";
      if (!t.gorsel) resim = TABAN + "paylas2.jpg";
      else if (DONUSTURME && MUHUR) {
        const kapak = /^https?:\/\//.test(t.gorsel) ? t.gorsel : TABAN + String(t.gorsel).replace(/^\/+/, "");
        resim = TABAN + "cdn-cgi/image/" + muhurAyar() + "/" + kapak;
        if (!ust.includes(`content="${kacis(resim)}"`) && !(await bantliGorselSaglam(resim))) { resim = ""; bekleyen++; }
      }
      if (resim) {
        ust = ogEtiketi(ust, "og:image", resim);
        ust = ogEtiketi(ust, "og:image:width", "1200");
        ust = ogEtiketi(ust, "og:image:height", "630");
      }
      if (degistiyseYaz(dosya, ust + eski.slice(kafa + 7))) duzelen++;
    } catch (e) { console.log(`Tefekkür kartı atlandı: ${(t && t.yol) || "?"} (${e.message})`); }
  }
  console.log(`Tefekkür paylaşım kartları: ${duzelen} düzeltildi${bekleyen ? `, ${bekleyen} yazının bantlı görseli henüz açılmadı, sonraki taramada denenecek` : ""}`);
}

/* ---------- site dosyaları ---------- */
function degistiyseYaz(dosya, icerik) {
  let eski = null;
  try { eski = fs.readFileSync(dosya, "utf8"); } catch (e) { /* yok */ }
  if (eski !== icerik) { fs.writeFileSync(dosya, icerik); return true; }
  return false;
}

function siteDosyalari(oncekiTaban) {
  // GitHub Pages dosyaları olduğu gibi yayımlasın (.well-known klasörü için de şart)
  if (!fs.existsSync(".nojekyll")) fs.writeFileSync(".nojekyll", "");
  if (!fs.existsSync("tefekkur.json")) fs.writeFileSync("tefekkur.json", "[]\n");

  // Adres değiştiyse sayfalardaki tam adresleri yeni adrese çevir
  for (const dosya of ["index.html", "hakkinda.html", "gizlilik.html"]) {
    let m;
    try { m = fs.readFileSync(dosya, "utf8"); } catch (e) { continue; }
    let y = m;
    for (const eski of new Set([oncekiTaban, PAGES_ADRESI])) {
      if (eski && eski !== TABAN) y = y.split(eski).join(TABAN);
    }
    if (y !== m) { fs.writeFileSync(dosya, y); console.log(`${dosya}: adresler ${TABAN} olarak güncellendi`); }
  }

  // Site haritası: ana sayfa, Hakkında, Gizlilik, İletişim (13 Aralık 2026), Tefekkür Yayın İlkeleri ve Tefekkür yazıları
  let tef = [];
  try { tef = JSON.parse(fs.readFileSync("tefekkur.json", "utf8")); } catch (e) { tef = []; }
  const bugun = new Date().toISOString().slice(0, 10);
  const adresler = [[TABAN, bugun], [TABAN + "hakkinda.html", ""], [TABAN + "gizlilik.html", ""], [TABAN + "iletisim.html", ""], [TABAN + "tefekkur-ilkeleri.html", ""]]
    .concat((Array.isArray(tef) ? tef : []).filter(t => t && t.yol)
      .map(t => [TABAN + String(t.yol).replace(/^\/+/, ""), String(t.tarih || "").slice(0, 10)]));
  degistiyseYaz("sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + adresler.map(([u, l]) => `  <url><loc>${kacis(u)}</loc>${l ? `<lastmod>${l}</lastmod>` : ""}</url>`).join("\n")
    + "\n</urlset>\n");
  degistiyseYaz("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${TABAN}sitemap.xml\n`);
}

// Bir taramada yazı sayfalarına en fazla bu kadar gidilir; yeni kaynak eklenince ilk tarama saatler sürmesin
let SAYFA_HAKKI = 150;

/* ---------- haber site haritaları: görsel, yayıncı adresi ve yayın saati ----------
   Bazı yayıncılar (The Economist, Financial Times, Reuters…) yazı sayfalarını sunucudan gelen isteklere kapatıyor,
   beslemelerine de görsel koymuyor. Kendi beslemesi olmayan kaynaklar da Google Haberler'den geliyor; Google'ın
   verdiği saat, haberi dizine aldığı an olabiliyor ve saatlerce geç kalabiliyor. Arama motorları için yayıncının kendi
   yayımladığı haber site haritası (Google News sitemap) ise yazının adresini, başlığını, görselini ve yayın saatini
   birlikte veriyor. Görseli eksik yazılar oradan tamamlanır; Google Haberler'den gelen yazının bağlantısı yayıncının
   adresine, saati de yayıncının saatine çevrilir.
   Tahmin edilen adres yoktur: yalnızca sitenin robots.txt dosyasında kendisinin ilan ettiği haritalar okunur.
   Her sitenin yoklama ve okuma sonucu site-haritalari.json'a yazılır (ne ilan edilmiş, okunabildi mi, kaç eşleşme). */
const HARITA_DOSYA = "site-haritalari.json";
const HARITA_SURUM = 2;
let HARITALAR = {};
try { HARITALAR = JSON.parse(fs.readFileSync(HARITA_DOSYA, "utf8")) || {}; } catch (e) { HARITALAR = {}; }
const HARITA_PENCERE_GUN = 4;   // haber haritaları son iki günü tutar; biraz pay bırakılır
let HARITA_KESIF_HAKKI = 40;    // bir taramada robots.txt'i yoklanacak en çok site; kalanlar sonraki taramalara

async function haritaMetni(url, sinir = 4e6, sure = 12000) {
  const c = await fetch(url, {
    signal: AbortSignal.timeout(sure), redirect: "follow",
    headers: { "user-agent": TARAYICI, "accept": "application/xml,text/xml,text/plain;q=0.9,*/*;q=0.5", "accept-language": "en-US,en;q=0.9" }
  });
  if (!c.ok) throw new Error("HTTP " + c.status);
  let veri = Buffer.from(await c.arrayBuffer());
  if (veri[0] === 0x1f && veri[1] === 0x8b) veri = require("zlib").gunzipSync(veri);   // .xml.gz
  return veri.toString("utf8").slice(0, sinir);
}
const xmlDeger = (b, ad) => {
  const m = b.match(new RegExp("<" + ad + "[^>]*>\\s*(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?\\s*</" + ad + ">", "i"));
  return m ? coz(m[1]).trim() : "";
};
const haritaKonumlari = x => [...x.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/gi)].map(m => xmlDeger(m[1], "loc")).filter(Boolean);
function haritaOku(x) {
  const out = [];
  for (const m of x.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const b = m[1], loc = xmlDeger(b, "loc");
    if (!/^https?:\/\//i.test(loc)) continue;
    let gorsel = xmlDeger(b, "image:loc");
    if (gorsel) { try { gorsel = temizUrl(new URL(gorsel, loc).href) || ""; } catch (e) { gorsel = ""; } }
    out.push({ loc, gorsel, baslik: temiz(xmlDeger(b, "news:title")), yayin: yayinZamani(xmlDeger(b, "news:publication_date")) });
  }
  return out;
}

/* Sitenin robots.txt'te ilan ettiği haber haritaları: adında "news" geçenler; yoksa ilan edilen dizinlerin içindeki
   "news" haritaları ya da doğrudan haber etiketi (news:news) taşıyan haritalar. */
async function haberHaritalari(alan, hostlar) {
  const k = HARITALAR[alan];
  if (k && k.surum === HARITA_SURUM && k.denendi && Date.now() - Date.parse(k.denendi) < 7 * 864e5) return k.haritalar || [];
  if (HARITA_KESIF_HAKKI <= 0) return (k && k.haritalar) || [];
  HARITA_KESIF_HAKKI--;
  const kayit = { surum: HARITA_SURUM, denendi: new Date().toISOString().slice(0, 10), haritalar: [], robots: "", ilan: [] };
  for (const host of hostlar) {
    let robots;
    try { robots = await haritaMetni(`https://${host}/robots.txt`, 300000, 6000); }
    catch (e) { kayit.robots = `${host}: ${e.message}`; continue; }
    if (!/user-agent|sitemap:/i.test(robots) || /<html/i.test(robots)) { kayit.robots = `${host}: robots.txt değil`; continue; }
    kayit.robots = `${host}: okundu`;
    const ilan = [...robots.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1].trim()).filter(u => /^https?:\/\//i.test(u));
    kayit.ilan = ilan.slice(0, 10);
    let haber = ilan.filter(u => /news/i.test(u));
    if (!haber.length) {
      for (const u of ilan.slice(0, 4)) {
        try {
          const x = await haritaMetni(u, 2e6, 8000);
          if (/<sitemapindex/i.test(x)) haber.push(...haritaKonumlari(x).filter(v => /news/i.test(v)).slice(0, 2));
          else if (/<news:news/i.test(x)) haber.push(u);
        } catch (e) {}
        if (haber.length) break;
      }
    }
    kayit.haritalar = [...new Set(haber)].slice(0, 3);
    if (kayit.haritalar.length) break;
  }
  if (k && k.son) kayit.son = k.son;
  HARITALAR[alan] = kayit;
  return kayit.haritalar;
}

const adresAnahtari = u => {
  try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + decodeURIComponent(x.pathname).replace(/\/+$/, "")).toLowerCase(); }
  catch (e) { return ""; }
};
const baslikAnahtari = s => String(s || "").toLocaleLowerCase("en").normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/* ---------- Kaynağın kendi site haritasından okuma (15 Aralık 2026) ----------
   Kendi beslemesi olmayan kaynaklar Google Haberler'den geliyor. Google bazı kaynakların haberlerinin bir kısmını hiç
   getirmiyor (soL'un 15 Aralık'taki 13 bin ton kayıp buğday haberi; Caixin'in 14 Aralık'taki 20 yazısından 9'u), bazılarını
   saatlerce geç getiriyor (Global Times'ın yazılarının yarısı 15-17 saat sonra), bazılarının saatini yanlış veriyor (soL'da
   üç saat erken). Bu kaynaklar "harita: true" ile kendi site haritalarından okunur; Google Haberler yedek yolda kalır.
   - Haritadaki yayın saati kullanılır: haber haritasında news:publication_date, soL gibi düz haritada lastmod
     ("haritaSaati"). Saati olmayan girdi alınmaz. Saat yazının ilk görüldüğü taramada sabitlenir (hz): yazı sonradan
     güncellenip haritadaki saati değişse de akıştaki yeri kaymaz. Haritada yalnız gün varsa saat yazının sayfasından alınır.
   - Başlık haritada yoksa yazının kendi sayfasından okunur (og:title, sitenin adını taşıyan son ek atılır); bir taramada
     kaynak başına en çok 30 sayfaya gidilir, kalan yazılar sonraki taramalarda gelir.
   - Daha önce Google'dan gelmiş aynı yazı (aynı yayıncı adresi) kimliğini, paylaşım kodunu, görselini ve özetini korur;
     yalnız saati haritadakiyle düzelir.
   - Ajanslarda spor, magazin ve yaşam bölümleri, her kaynakta video ve canlı yayın yolları beslemedeki gibi elenir. */
const ESKI_ADRESLER = new Map();   // önceki akıştaki yazılar, yayıncı adresine göre (taramanın başında doldurulur)
const HARITA_SAYFA_HAKKI = 30;
function siteEkiniAt(baslik, k) {
  const b = String(baslik || "").trim(), m = b.match(/^(.{12,}?)\s+[|–—-]\s+([^|–—]{2,40})$/);
  if (!m) return b;
  const ek = baslikAnahtari(m[2]), ad = baslikAnahtari(k.ad), alan = String(alanBul(k) || "").split(".")[0];
  return (ad.includes(ek) || ek.includes(ad) || (alan.length >= 3 && ek.replace(/ /g, "").includes(alan))) ? m[1].trim() : b;
}
async function haritaYazilari(k, metin) {
  if (/<sitemapindex[\s>]/i.test(metin)) {          // dizin döndüyse ilk (en yeni) harita
    const ilk = haritaKonumlari(metin)[0];
    metin = ilk ? await haritaMetni(ilk) : "";
  }
  const simdi = Date.now(), sinir = simdi - (k.haritaGun || 3) * 864e5;
  const girdiler = [];
  let dil = "";
  for (const m of metin.matchAll(/<url>([\s\S]*?)<\/url>/gi)) {
    const b = m[1], loc = xmlDeger(b, "loc");
    if (!/^https?:\/\//i.test(loc)) continue;
    const ham = (k.haritaSaati === "lastmod" ? xmlDeger(b, "lastmod") : xmlDeger(b, "news:publication_date")).trim();
    const t = Date.parse(ham);
    if (!t || t < sinir || t > simdi + 36e5) continue;
    if (!dil) dil = xmlDeger(b, "news:language").toLowerCase();
    let gorsel = xmlDeger(b, "image:loc");
    if (gorsel) { try { gorsel = temizUrl(new URL(gorsel, loc).href) || ""; } catch (e) { gorsel = ""; } }
    girdiler.push({ loc, t, gunluk: /^\d{4}-\d{2}-\d{2}$/.test(ham), baslik: temiz(xmlDeger(b, "news:title")), gorsel });
  }
  girdiler.sort((a, b) => b.t - a.t);
  const yazilar = [];
  let sayfa = 0;
  for (const g of girdiler.slice(0, k.haritaSiniri || 120)) {
    if (yolElendi(g.loc)) continue;
    let eski = ESKI_ADRESLER.get(adresAnahtari(g.loc));
    if (eski && eski.kaynak !== k.ad) eski = null;
    let baslik = g.baslik || (eski && eski.baslik) || "";
    const sabit = eski && eski.hz && eski.ytarih;        // saati önceki taramada haritadan sabitlenmiş
    let tarih = sabit || new Date(g.t).toUTCString(), saatli = !!sabit || !g.gunluk;
    // haritada yalnız gün var ve yazı daha önce gelmişse önceki saati korunur (sayfasına yeniden gidilmez)
    if (!saatli && eski && (eski.ytarih || eski.tarih)) { tarih = eski.ytarih || eski.tarih; saatli = true; }
    const y = { id: eski ? eski.id : kimlik(g.loc), kaynak: k.ad, baslik, ozet: (eski && eski.ozet) || "",
                yazar: (eski && eski.yazar) || "", gorsel: g.gorsel || (eski && eski.gorsel) || "", link: g.loc, tarih };
    if (eski && eski.pay) y.pay = eski.pay;
    if (!baslik || !saatli) {
      if (sayfa < HARITA_SAYFA_HAKKI && SAYFA_HAKKI > 0) {
        sayfa++; SAYFA_HAKKI--;
        const s = await sayfaBilgisi(g.loc);
        if (s) {
          if (!baslik && s.baslik) baslik = siteEkiniAt(s.baslik, k);
          if (!y.gorsel && s.gorsel) y.gorsel = s.gorsel;
          if (!y.ozet && s.aciklama) {
            const o = ozetDuzelt(s.aciklama, baslik, y.yazar), oa = baslikAnahtari(o);
            // "Başlık | soL haber" gibi açıklamadan geriye yalnız sitenin adı kalıyorsa özet sayılmaz
            if (oa.length >= 25 && !baslikAnahtari(k.ad).includes(oa) && oa !== baslikAnahtari(baslik)) y.ozet = kisalt(o);
          }
          if (!saatli && s.yayin) { tarih = s.yayin; saatli = true; }   // haritada yalnız gün vardı
        }
        y.zng = 1; y.zng2 = 1;
      }
      if (!baslik) continue;                              // sayfasına bu taramada gidilemedi: sonraki taramada
    }
    if (k.tur === "ajans" && ajansElenir("", g.loc, baslik)) continue;
    y.baslik = baslik; y.tarih = tarih;
    if (saatli) { y.ytarih = tarih; y.hz = 1; }
    yazilar.push(y);
  }
  yazilar.dil = dil;
  return yazilar;
}

async function haritaGorselleri(sonuc) {
  const sinir = Date.now() - HARITA_PENCERE_GUN * 864e5;
  const isler = [];
  for (const k of KAYNAKLAR) {
    const kayit = sonuc.kaynaklar[k.ad];
    if (!kayit || !kayit.yazilar) continue;
    const gn = gnMi(k.url);   // Google Haberler'den gelen kaynakta saat ve bağlantı da düzeltilecek
    const eksik = kayit.yazilar.filter(y => zaman(y) >= sinir && (!y.gorsel || (gn && (!y.ytarih || gnMi(y.link)))));
    if (!eksik.length) continue;
    const alan = alanBul(k);
    if (!alan || /(^|\.)(google|youtube|substack|medium|wordpress|blogspot|patreon|bsky)\./.test(alan)) continue;
    // robots.txt önce yazıların geldiği gerçek adresten (ör. english.ahram.org.eg), sonra www'lü ve yalın alan adından
    const sayac = new Map();
    for (const y of kayit.yazilar) if (!gnMi(y.link)) { try { const h = new URL(y.link).hostname; sayac.set(h, (sayac.get(h) || 0) + 1); } catch (e) {} }
    const hostlar = [...new Set([...[...sayac].sort((a, b) => b[1] - a[1]).map(([h]) => h).filter(h => h.endsWith(alan)).slice(0, 1),
                                 "www." + alan, alan])];
    isler.push({ alan, hostlar, eksik, gn });
  }
  // en çok eksiği olan kaynaklar önce yoklanır (yoklama hakkı sınırlı)
  isler.sort((a, b) => b.eksik.length - a.eksik.length);
  const okunan = new Map();   // aynı alan adını paylaşan kaynaklar (Bloomberg ve Bloomberg Opinion gibi) haritayı bir kez okur
  let siteSayisi = 0, gorsel = 0, baglanti = 0, saat = 0, sira = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (sira < isler.length) {
      const { alan, hostlar, eksik, gn } = isler[sira++];
      if (!okunan.has(alan)) okunan.set(alan, (async () => {
        const haritalar = await haberHaritalari(alan, hostlar);
        const girdiler = [], hatalar = [];
        for (const h of haritalar) {
          try {
            let x = await haritaMetni(h);
            if (/<sitemapindex/i.test(x)) { const ilk = haritaKonumlari(x)[0]; x = ilk ? await haritaMetni(ilk) : ""; }
            girdiler.push(...haritaOku(x));
          } catch (e) { hatalar.push(e.message); }
        }
        if (haritalar.length && HARITALAR[alan]) HARITALAR[alan].son = {
          tarih: new Date().toISOString().slice(0, 16), girdi: girdiler.length,
          gorselli: girdiler.filter(g => g.gorsel).length, saatli: girdiler.filter(g => g.yayin).length,
          eslesen: 0, hata: hatalar.join("; ").slice(0, 200)
        };
        if (girdiler.some(g => g.gorsel)) siteSayisi++;
        return girdiler;
      })());
      const girdiler = await okunan.get(alan);
      if (!girdiler.length) continue;
      const adresle = new Map(), baslikla = new Map();
      for (const g of girdiler) {
        adresle.set(adresAnahtari(g.loc), g);
        if (g.baslik) baslikla.set(baslikAnahtari(g.baslik), g);
      }
      let eslesen = 0;
      for (const y of eksik) {
        const ak = gnMi(y.link) ? "" : adresAnahtari(y.link);
        let g = ak ? adresle.get(ak) : null;
        // beslemedeki adres kısaltılmışsa (ör. kesik kısa ad) haritadaki tam adresin başıyla eşleşir
        if (!g && ak.length >= 30) for (const [a, v] of adresle) if (a.startsWith(ak)) { g = v; break; }
        if (!g) g = baslikla.get(baslikAnahtari(y.baslik)) || null;
        if (!g) continue;
        eslesen++;
        if (!y.gorsel && g.gorsel) { y.gorsel = g.gorsel; gorsel++; }
        if (gn && gnMi(y.link) && adresAnahtari(g.loc).split("/")[0].endsWith(alan)) {
          if (!y.pay) y.pay = payKodu(y);
          y.link = g.loc; baglanti++;
        }
        if (gn && !y.ytarih && yayinciSaati(y, g.yayin)) saat++;
      }
      if (HARITALAR[alan] && HARITALAR[alan].son) HARITALAR[alan].son.eslesen += eslesen;
    }
  }));
  try { fs.writeFileSync(HARITA_DOSYA, JSON.stringify(HARITALAR, null, 1)); } catch (e) {}
  console.log(`Haber site haritaları: ${isler.length} kaynak, ${siteSayisi} sitenin haritasında görsel var; ${gorsel} görsel, ${baglanti} bağlantı, ${saat} yayın saati düzeltildi`);
}

/* ---------- Bluesky'dan görsel (6 Aralık 2026) ----------
   Gazete Oksijen sitesini sunucudan gelen isteklere kapatıyor (yazı sayfaları da robots.txt de HTTP 403); beslemesi
   Google Haberler'den geliyor, fotoğraf göndermiyor. Akıştaki 65 Oksijen haberinin hiçbirinde görsel yoktu; paylaşımlar
   haber fotoğrafı yerine genel Türkan afişiyle çıkıyordu. Oksijen haberlerini kendi Bluesky hesabında bağlantı kartıyla
   paylaşıyor. Kartın fotoğrafı Bluesky'ın herkese açık arayüzünden okunur (giriş, anahtar gerekmez) ve görseli eksik
   yazıya konur. Eşleşme sırası: haber numarası (…-298420), adres, başlık. Yalnızca KAYNAKLAR'da "bsky" alanı olan
   kaynaklarda ve yalnızca görseli olmayan yazılarda çalışır; başka hiçbir şeye dokunmaz. Bluesky'a ulaşılamazsa
   hiçbir şey değişmez, yazılar bugünkü gibi kalır. */
const BSKY_SAYFA = 4;   // kaynak başına bir taramada en çok 4 × 100 gönderi okunur
function bskyKart(p) {
  const e = p && p.embed;
  if (!e) return null;
  const x = e.external || (e.media && e.media.external) || null;     // bağlantı kartı; fotoğraflı alıntıda media altında
  if (!x || !/^https?:\/\//.test(x.uri || "") || !/^https:\/\//.test(x.thumb || "")) return null;
  return { uri: x.uri, baslik: String(x.title || ""), gorsel: x.thumb };
}
async function blueskyGorselleri(sonuc) {
  for (const k of KAYNAKLAR) {
    if (!k.bsky) continue;
    const kayit = sonuc.kaynaklar[k.ad];
    const eksik = kayit && kayit.yazilar ? kayit.yazilar.filter(y => !y.gorsel) : [];
    if (!eksik.length) continue;
    const zamanlar = eksik.map(zaman).filter(t => t > 0);
    const enEski = zamanlar.length ? Math.min(...zamanlar) : 0;
    const kartlar = [];
    let imlec = "", okunan = 0, hata = "";
    for (let s = 0; s < BSKY_SAYFA; s++) {
      try {
        const c = await fetch("https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=" + encodeURIComponent(k.bsky) +
          "&limit=100&filter=posts_no_replies" + (imlec ? "&cursor=" + encodeURIComponent(imlec) : ""),
          { signal: AbortSignal.timeout(15000), headers: { "accept": "application/json", "user-agent": TARAYICI } });
        if (!c.ok) { hata = "HTTP " + c.status; break; }
        const v = await c.json();
        const akis = Array.isArray(v && v.feed) ? v.feed : [];
        okunan += akis.length;
        let enEskiGonderi = Infinity;
        for (const f of akis) {
          if (!f || f.reason) continue;            // başkasının yeniden paylaşılan gönderisi ya da sabitlenmiş eski gönderi
          const p = f.post || {};
          const kart = bskyKart(p);
          if (kart) kartlar.push(kart);
          const t = Date.parse((p.record && p.record.createdAt) || p.indexedAt || "");
          if (t) enEskiGonderi = Math.min(enEskiGonderi, t);
        }
        imlec = (v && v.cursor) || "";
        if (!imlec || !akis.length || enEskiGonderi < enEski - 6 * 3600e3) break;   // eksik yazıların en eskisinden de geriye gidildi
      } catch (e) { hata = e.message; break; }
    }
    const alan = alanBul(k);
    const adlar = kendiAdi(k).map(a => a.toLocaleLowerCase("tr"));
    // kart başlığının sonundaki " | Gazete Oksijen" gibi yayın adı atılır
    const sade = t => String(t || "").replace(/\s+[|\-–—]\s+[^|\-–—]*$/, s => adlar.some(a => s.toLocaleLowerCase("tr").includes(a)) ? "" : s);
    const numarayla = new Map(), adresle = new Map(), baslikla = new Map();
    for (const g of kartlar) {
      const ak = adresAnahtari(g.uri);
      if (!ak || (alan && !ak.split("/")[0].endsWith(alan))) continue;     // yalnızca yayının kendi adresine giden kartlar
      const n = k.numara ? (ak.match(k.numara) || [])[1] : "";
      if (n && !numarayla.has(n)) numarayla.set(n, g);
      if (!adresle.has(ak)) adresle.set(ak, g);
      const bk = baslikAnahtari(sade(g.baslik));
      if (bk && !baslikla.has(bk)) baslikla.set(bk, g);
    }
    let bulunan = 0;
    for (const y of eksik) {
      const ak = gnMi(y.link) ? "" : adresAnahtari(y.link);
      const n = ak && k.numara ? (ak.match(k.numara) || [])[1] : "";
      const g = (n && numarayla.get(n)) || (ak && adresle.get(ak)) || baslikla.get(baslikAnahtari(y.baslik)) || null;
      if (g) { y.gorsel = g.gorsel; bulunan++; }
    }
    console.log(`Bluesky görselleri: ${k.ad} — ${eksik.length} görselsiz yazının ${bulunan} tanesine bulundu (${okunan} gönderi, ${kartlar.length} kart okundu)${hata ? "; hata: " + hata : ""}`);
  }
}
// Bluesky kartından gelen fotoğrafın Cloudflare dönüştürmesinden (bant, yüze göre kırpma) geçtiği her taramada bir kez
// gerçek bir fotoğrafla denenir. Geçmezse paylaşım sayfası o fotoğrafı dönüştürmeden, olduğu gibi kullanır; bozuk görsel çıkmaz.
let BSKY_DONUSUR = true;
const bskyMi = u => /^https:\/\/cdn\.bsky\.app\//i.test(String(u || ""));
async function bskyDonusumDene(sonuc) {
  if (!DONUSTURME) return;
  let u = "";
  for (const k of Object.values(sonuc.kaynaklar)) {
    for (const y of (k.yazilar || [])) if (bskyMi(y.gorsel)) { u = y.gorsel; break; }
    if (u) break;
  }
  if (!u) return;
  try {
    const r = await fetch(TABAN + "cdn-cgi/image/" + (MUHUR ? muhurAyar() : DONUSTURME_AYAR) + "/" + u,
      { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "user-agent": TARAYICI } });
    const b = r.ok && /^image\/jpe?g/i.test(r.headers.get("content-type") || "") && !/err=/i.test(r.headers.get("cf-resized") || "")
      ? Buffer.from(await r.arrayBuffer()) : null;
    const o = b ? jpegOlcu(b) : null;
    BSKY_DONUSUR = !!o && o.w === 1200 && o.h === 630;
  } catch (e) { BSKY_DONUSUR = false; }
  console.log(`Bluesky fotoğrafı paylaşım görselinde: ${BSKY_DONUSUR ? "dönüştürülerek (Türkan bandıyla)" : "dönüştürme tutmadı, fotoğraf olduğu gibi kullanılıyor"}`);
}

/* ---------- numara sırası ----------
   Bazı yayıncılar haber adresinin sonuna artan bir numara koyar (Gazete Oksijen: …-296251); numarası büyük olan haber
   sonra yayımlanmıştır. Bu kaynaklar sunucumuza kapalı olduğu için Google Haberler'den geliyor ve Google'ın saati
   haberi dizine aldığı an olup bir gün kadar geç kalabiliyor. Bir haber, kendisinden sonra yayımlanmış bir haberden
   daha yeni olamaz: saati, daha büyük numaralı haberlerin en erken saatine çekilir. Böylece gösterilen saat, haberin
   en geç yayımlanmış olabileceği saattir (Oksijen'in iki haberinde sayfadaki saatle farkı yarım saat çıktı). */
function numaraSirasi(sonuc) {
  let duzelen = 0;
  for (const k of KAYNAKLAR) {
    if (!k.numara) continue;
    const kayit = sonuc.kaynaklar[k.ad];
    if (!kayit || !kayit.yazilar) continue;
    const sirali = kayit.yazilar
      .map(y => { const m = String(y.link || "").match(k.numara); return m ? [Number(m[1]), y] : null; })
      .filter(Boolean).sort((a, b) => b[0] - a[0]);   // en büyük numara (en son yayımlanan) önce
    let enErken = Infinity;
    for (const [, y] of sirali) {
      const t = zaman(y);
      if (!t) continue;
      if (t > enErken + 60e3) { y.tarih = new Date(enErken).toUTCString(); duzelen++; }
      else enErken = Math.min(enErken, t);
    }
  }
  console.log(`Numara sırası: ${duzelen} yazının saati yayın sırasına göre düzeltildi`);
}

/* ---------- kaynak simgeleri ---------- */
const SIMGE_KLASORU = "simge";
function alanBul(k) {
  if (k.alan) return k.alan;
  const m = String(k.url || "").match(/site:([^+&"]+)/);
  let h = m ? m[1] : (() => { try { return new URL(k.url).hostname; } catch (e) { return ""; } })();
  return h.split("/")[0].toLowerCase().replace(/^(www|rss|feeds?|news|en|english)\./, "");
}
async function simgeIndir(adres) {
  try {
    const c = await fetch(adres, { headers: { "user-agent": "Mozilla/5.0 (TurkanIdrak simge)" }, redirect: "follow", signal: AbortSignal.timeout(6000) });
    const tip = (c.headers.get("content-type") || "").toLowerCase();
    if (!c.ok || !/^image\/(png|x-icon|vnd\.microsoft\.icon|jpeg|webp)/.test(tip)) return null;
    const veri = Buffer.from(await c.arrayBuffer());
    return veri.length > 300 ? veri : null;
  } catch (e) { return null; }
}
async function simgeleriHazirla() {
  if (!fs.existsSync(SIMGE_KLASORU)) fs.mkdirSync(SIMGE_KLASORU);
  const sonuc = {};
  let yeni = 0;
  const YOK_DOSYA = `${SIMGE_KLASORU}/bulunamayan.json`, bugun = new Date().toISOString().slice(0, 10);
  let yok = {}; try { yok = JSON.parse(fs.readFileSync(YOK_DOSYA, "utf8")); } catch (e) { yok = {}; }
  const haftaOnce = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const denenecek = [];
  for (const k of KAYNAKLAR) {
    const alan = alanBul(k);
    if (!alan) continue;
    const dosya = `${SIMGE_KLASORU}/${alan}.png`;
    if (!fs.existsSync(dosya) && !(yok[alan] && yok[alan] > haftaOnce) && !denenecek.some(d => d.alan === alan)) denenecek.push({ alan, dosya });
  }
  const liste = denenecek.slice(0, 40);
  let sira = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (sira < liste.length) {
      const { alan, dosya } = liste[sira++];
      const veri = await simgeIndir(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(alan)}&sz=128`)
                || await simgeIndir(`https://${alan}/apple-touch-icon.png`)
                || await simgeIndir(`https://icons.duckduckgo.com/ip3/${alan}.ico`);
      if (veri) { fs.writeFileSync(dosya, veri); yeni++; delete yok[alan]; } else yok[alan] = bugun;
    }
  }));
  try { fs.writeFileSync(YOK_DOSYA, JSON.stringify(yok, null, 1)); } catch (e) {}
  for (const k of KAYNAKLAR) { const dosya = `${SIMGE_KLASORU}/${alanBul(k)}.png`; if (fs.existsSync(dosya)) sonuc[k.ad] = dosya; }
  const eksik = KAYNAKLAR.filter(k => !sonuc[k.ad]).map(k => `${k.ad} (${alanBul(k)})`);
  console.log(`Kaynak simgeleri: ${Object.keys(sonuc).length} hazır${yeni ? `, ${yeni} yeni indirildi` : ""}${eksik.length ? ` · bulunamayan: ${eksik.join(", ")}` : ""}`);
  return sonuc;
}

/* ---------- Türkçe arama karşılığı ----------
   Yazılar okura özgün dilinde gelir; bu alan yalnız arama içindir, ekranda görünmez.
   Türkçe arayan okur ("haham") İngilizce ya da başka dildeki başlığı ("Chabad rabbi …") da bulabilsin diye
   her başlık bir kez Türkçeye çevrilip "ara" alanında saklanır. Okurun yazdığı arama sözcüğü hiçbir yere
   gönderilmez; eşleştirme telefonda yapılır. Türkçe kaynaklara dokunulmaz. Çeviri kapısı yanıt vermezse
   akış eskisi gibi yazılır, kalan başlıklar sonraki taramaya kalır. */
const ARA_HAKKI = 1500;          // bir taramada en çok bu kadar başlık (ilk günlerde arşiv sırayla dolar)
const araSade = x => String(x || "").toLocaleLowerCase("tr").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
async function ceviriIste(metin) {
  const c = await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=tr&dt=t&q=" + encodeURIComponent(metin),
    { headers: { "user-agent": TARAYICI }, signal: AbortSignal.timeout(15000) });
  if (c.status === 429 || c.status === 503) { const e = new Error("çeviri kapısı sınır koydu (HTTP " + c.status + ")"); e.dur = true; throw e; }
  if (!c.ok) throw new Error("çeviri HTTP " + c.status);
  const j = await c.json();
  return { metin: (j[0] || []).map(p => (p && p[0]) || "").join(""), dil: String(j[2] || "") };
}
async function partiCevir(liste) {          // aynı dilde başlıklar; satır satır
  const farkliysa = (t, b) => (t && araSade(t) !== araSade(b) ? t : "");
  const { metin, dil } = await ceviriIste(liste.map(y => anlamAyir(String(y.baslik).replace(/\s+/g, " ").trim(), y.ozet)).join("\n"));
  if (/^tr/i.test(dil)) { for (const y of liste) y.ara = ""; return; }
  const satir = metin.split("\n").map(x => x.trim());
  if (satir.length === liste.length) { liste.forEach((y, i) => { y.ara = farkliysa(satir[i], y.baslik); }); return; }
  if (liste.length === 1) { liste[0].ara = farkliysa(metin.replace(/\s*\n\s*/g, " ").trim(), liste[0].baslik); return; }
  const yari = Math.ceil(liste.length / 2);   // satırlar kaydıysa ikiye bölüp yeniden dene
  await partiCevir(liste.slice(0, yari));
  await partiCevir(liste.slice(yari));
}
async function aramaKarsiliklari(sonuc) {
  const bekleyen = [];
  for (const [ad, k] of Object.entries(sonuc.kaynaklar)) {
    if (/^tr(\b|-|_|$)/i.test(k.dil || "")) continue;
    // aynı dildeki başlıklar birlikte gönderilir (daha az istek); dili bilinmeyen kaynak kendi başına
    const grup = (k.dil || "").split(/[-_]/)[0].toLowerCase() || "kaynak:" + ad;
    // anlam ayırıcıdan önce "grev" diye çevrilmiş saldırı başlıkları (13 Aralık 2026) bir kez yeniden çevrilir
    for (const y of (k.yazilar || [])) if (y.baslik && (y.ara === undefined || (/grev/i.test(y.ara) && aaDegisir(y)))) bekleyen.push([grup, y]);
  }
  const z = y => { const d = tarihOku(y.tarih); return d ? d.getTime() : 0; };
  bekleyen.sort((a, b) => z(b[1]) - z(a[1]));
  const secilen = bekleyen.slice(0, ARA_HAKKI), gruplar = new Map();
  for (const [g, y] of secilen) { if (!gruplar.has(g)) gruplar.set(g, []); gruplar.get(g).push(y); }
  const partiler = [];
  for (const liste of gruplar.values()) {
    let p = [], boy = 0;
    for (const y of liste) {
      const u = encodeURIComponent(String(y.baslik)).length + 3;
      if (p.length && (p.length >= 40 || boy + u > 3500)) { partiler.push(p); p = []; boy = 0; }
      p.push(y); boy += u;
    }
    if (p.length) partiler.push(p);
  }
  let biten = 0, hata = "";
  for (const p of partiler) {
    try { await partiCevir(p); biten += p.length; }
    catch (e) { hata = e.message; if (e.dur) break; }
    await uyu(250);
  }
  console.log(`Türkçe arama karşılığı: ${biten} başlık hazırlandı, ${bekleyen.length - biten} kaldı${hata ? " · " + hata : ""}`);
}

/* ---------- Hazır Türkçe çeviri (30 Kasım 2026) ----------
   Son üç günün yabancı dildeki yazılarının başlığı ve özeti burada bir kez Türkçeye çevrilir: "tr" alanı [başlık, özet].
   Uygulamada dil Türkçeyken "Çevir" bunu anında gösterir, telefon çeviri kapısına hiç gitmez. Böylece kapı bir telefona
   sınır koyduğunda okur "yanıt vermiyor" uyarısıyla karşılaşmaz, okurun telefonundan dışarı veri de gitmez.
   Başlık, uygulamadaki gibi önce cümle düzenine alınır ve özetiyle yan yana gönderilir. Yazının metni değişirse
   ("trk" imzası tutmazsa) yeniden çevrilir. Üç günden eski yazılarda alan silinir, akış dosyası şişmesin: eski bir yazıyı
   çevirmek isteyen okura uygulama eskisi gibi canlı çevirir. Türkçe kaynaklara dokunulmaz. */
const TR_SAAT = 72;       // bu kadar saatten yeni yazılar
const TR_HAKKI = 400;     // bir taramada en çok bu kadar yazı, en yeniden başlayarak (ilk taramalarda üç günlük birikim birkaç taramada dolar)
// Cümle düzeni: index.html'deki cumleDuzeni ile aynı (orada değişirse burada da değişmeli)
const CD_BAGLAC = new Set("a an the of in on at to for from by with as and or but nor into onto over under after before amid among against about than via vs per is are was were be been being has have had will would can could might must should do does did not no its it this that these those his her their our your my we you they he she them us".split(" "));
let CD_SIK_KELIME = null;
const CD_SIK_KELIME_METNI = "the of and to in on for is that with has as from by an its at are was it have their his new be will after said more this but over about not or than into one who against they how been years people could were first he two what which government out war can between year had you world up while security our military political her no most de three them public leaders countries through global would all time take across power other also when summit climate week says during economic some policy we next meeting country forces energy former should trade only major news still under according including growing say before being data recent latest where like work now support change million around just make attacks last part since many talks us discuss reported made among must announced even elections own there following set la whether health intelligence life attack down amid back police future report end infrastructure leader both help officials do book history killed election called past deal media daily nuclear found free him without think conflict long used local system control th become human technology agreement least regional series home show if region use efforts so five top comes she months way industry companies need concerns four key held case why much authorities defense second dan children behind face rights access ties left social members capital remains strikes oil company any food potential crisis role my ruling strategic those these market legal xf financial another right experts below questions told administration family ahead agree several billion chief genocide violence reading such well coalition weapons operations far does systems peace law story students despite official women midterm campaign needs increasingly industrial alleged diplomatic order weeks challenges together risk likely met strike come came comments services relationship fire critical already largest list decades proposed email little plans meet beyond groups drone remain plan final en living early investment xe supply influence might did opposition taking took place working published launched man action often ago powers once expected look then artificial growth threats community economy suspected institutions reports days keep push warned your yang podcast turn near southern drones hours yet today visit member care study water program risks information investigation nearly making negotiations return never question same thousands presidential edition began trilateral strengthen communities targeting pressure every less open historic too committed novel within tensions brought very funding protect away released app hit event costs build rising further missiles agreed area want number shows conference known workers spending six won budget failed find decision live annual each different challenge accused armed politics faces tech cost debate biggest business possible protests third going again longer domestic address issues relations offer leadership along cases late call saying sanctions stop give led breaking draft using examines facing demand space fight leading others victory race real attention interview see capabilities senior building based threat ongoing head ever month special midterms died seen reach go operation due allies border missile important earlier position clear response close governments problem move rules prison survey network seven best model strategy approach project reform damage voters death money rather turned built until old bring markets process makes investors whose towards del aid partners share test renewed toward nation price prices leave fossil tax author better men significant gas closer carried targeted full great decade know youth current outside cannot capacity deals offers put vote talk wanted issued di destroyed private sector record release small original good lives opportunity form large production cultural trying unprecedented deep because stories though authors mean territory civilian year-old seeking lawmakers criminal means asked inside geopolitical child economies result point later finance education signed calling ways launch wants publication rates safety strong reduce models focus arrested involving areas continued almost continues analysts itself rise spent progress hold recently something value issue discusses became here things citizens figures struck greater age centers needed culture conditions raised governance claims incident wars northern responsible fuel interest democracy coming increase measures lower turning seek term matter uncertainty received bloc joint medical drug bridge civil land bid main millions body landmark maritime evidence game emergency policies shape residents fighting speech deadly dead forward develop episode largely ground modern language involved looks exports powerful serious sign chains diplomacy stock higher statement me shared newsletter woman technologies base goes create knowledge finds provides effort reportedly families short few competition start moment warning calls gathered complex lost percent opportunities writes mass offering urged damaged eight researchers impact sovereignty expanding themselves line reached described experience delivered run stage deliver helped pay rule accountability interests forced boost homes struggle writer common commitment decisions moving staff step traditional protest majority station suggests cut trading corruption deaths fuels framework advanced sales tell partnership emerging partner arrest parties total protection soldiers ballistic single separate century enough prevent defeat guilty abroad commitments agenda having half proposal rapid night trip leaving firms wave reveal play ensure music que per love finding cancer broader commercial provide ability housing population science society oversight designed coast bringing seeks name taken businesses ship really text account alone shares becomes marks difficult pushing giant hope soon long-term message environment looking particularly wealth natural town sidelines allow tells occupied debut trial learning cities citing career online vehicle strengthening allegedly host officers shift given reporting got worth confidence products win hundreds essential journalist enforcement went injured vehicles balance starting immigration road room decline lead writing illegal district sentenced xed changes options innovation video caused worldwide explores initiative organizations respond reducing agents engagement raising loss networks presence fall claimed hosted ministers demanding confirmed winter marked invasion job billions laws sources supplies investments always exposed protecting gave seems ruled scandal art currently fresh table settlement sexual named learn thought freedom expand getting sectors caught crimes approval scientists reality far-right follows legislation remained details films activities improve discussions causing parents escalating activity increased identity effective argues student travel stability parliamentary regime resistance bilateral facility approved becoming worst detained success charges massive ordered familiar scale raises attempt opened internal fired warn airspace translation gives technological jobs reveals debt himself benefits problems appeared sentence developing terms priorities sense amp healthcare attempts sent struggling three-way kind threatened promises agreements rare winners mental hospital nationwide followed restrictions naval repeatedly adding mounting sparked dispute heavy closed financing killing dollars sustainable hand vital done firm movement assets offered humanitarian trillion candidates established outages gains carry limits expansion understand emerged side results treatment leaves fear affected creating rejected allegations numbers inflation focused highly showed environmental father thing untuk una las marking tariffs village detention remarks consider paper understanding existing gaps planning surveillance shaping raise concern demands platform destruction preparing aimed linked wounded divisions dialogue stronger deeper happens carrying created concluded born holding words courts link season aims source produce victims failing try pursue available appears previous join finally journey visited approaches sides requires landscape running trust ends wider true previously setting places electricity morning kept lies soil analysis politicians nature losses species above personal period shot cent judgment various vowed activists prospects organized individuals lessons design explains implications labor experiences delivery status field course brings matters document historical ethical tool content schools determine expanded seized joined religious assault denied deployed troops planned target sought reflects remaining plot displaced investigating grow ending kill overnight discussed autonomous safe friend cargo standards sustain scientific disaster claim prepare changing lack reshaping decide cuts halt view chance wrote opening authority achieve ambitions spoke consequences ended abuse worked require paid track injuries works promised backed elected activist carbon collection suffered concrete person fees cyber minority dalam para charge con judicial attacked recorded situation impose journalists gathering titles governor participation compared highlights equipment frontier identified tourism affecting resilience dangerous increasing alternative determined highlight threaten arms dozens province deepen payments intercepted criticism civilians failure car accelerate tank placed prepared bases battle lot aircraft dominance nothing hopes especially destroy secure appeal export outcome violent include developments fears buy imposed widespread conflicts scrutiny alongside training saw declaration explore chips however parts follow search changed electoral presidents memory seem asset captured simply feels stand welcomed required publicly ini vulnerable producer takes documentary property pollution tour picture casualties readers surge physical impacts practices revenue advance patients depends initiatives rate limit present developed selection delegation supporters potentially transport personnel targets hard capture rebuild direct agent heard quiet architecture block gap blockade banking able let agencies effect son confrontation consumers huge era meetings seriously winner written although crucial first-ever lawyer faced knew solutions facilities spread depend speaks points weakened boom mobility choose speak begin pushed sweeping includes ones tradition independence class integration birth bodies missing passed weekend newly editor publisher judges importance joins urging please word dari commit negotiating records girls declared diplomat quarter choice fiscal policymakers remote disruption institutional assessment testing linking uses competitiveness solar constraints nine raid round claiming continuing assassination gone session unlikely started moves ask actually range answer quickly users evening fake flight fully autonomy image break suggested pass insights rally cause fundamental possibility idea learned warnings appear request lasting beginning winning seats allowing controls moved watched deepening suffering benefit striking admitted survive voted congressional regarding traffic consensus am tried candidate necessary farmers actions path rescue seat ease revealed animals transparency phone th-century mother supported weather buildings communications violations reject corporate judge tidak direction train fourth entre bn initial convicted served welcome electric anniversary flights recognition everything publishing weekday dose examined associated implementation programs encounter proposals experienced examine operational establishing significantly disease coordination theory measure structure drawing comprehensive maintain promote urgent logistics smuggling militia fought adaptation arrests incidents terrorist sites conducted standing whom offensive operating disrupted sending completed momentum brand reason immediate driven generation screen organisations speed decided views continent blocked presidency figure truth positive doing rest generations keeping fugitives highest ceremony exhibition closely avoid resolution external elsewhere gain material academic fast advantage lose escalation ceasefire draw legacy skills barriers tasks removed structural stands shaped unity attempted dollar backlash rush losing remarkable mining highlighting putting considering verdict permission relevant construction sat conspiracy complicated included gets establishment rich phase heads performance emissions falling warming debates eyes product inspired sold fishing outbreak moral agricultural write inquiry globally silence solution added prominent regions stay performances expressed masih masyarakat pada holds minerals nearby toll fled houses streets sets refugees releases stations urban earthquake level se evolution replace chain intended quality integrated treat reforms households industries fraud primary materials coverage pathways sex controlled map connections hosting positions disputes divided strain neither nor prosecutors cross-border prepares chemical stopped warfare spend humans mind fell vessel extreme anything seize cars defend accounts aggression documents consecutive sale mention threatens regulations cyberattacks upon gender via comment ballot restore polls sees ordinary extend dominate rivalry meant migration strength costly counterparts crises features explain sustained net tribute remove promoting driving da actors premier secret unique regulation chip worker rivals coal waters feel widely deeply arrived feature lawmaker sports progressive unions migrants connection exploitation critics marriage easy goals giving related ancient establish aim effects limited citation dying centuries prompting como showing zones scholars voice insecurity negara publik probe actor resolve reporters imports stolen gang forcing spokesperson gangs beating exam star permanent grew defended receive rose danger providing sovereign suspects protesters germ older assess recommendations provided pursuing affect severe hospitals teaching monitoring navigate participants ecosystem professional assistance civic investigate evaluation emerge reliance commander defending miles crackdown designated charged dedicated blame threatening shipping demanded withdrawal operate shifting departure extradition reliable either serving reshape valuable cover fighter contracts ambition puts whole priority resilient spy curb broke grassroots ethnic capability alerts easily intent sseth drupal shifts underway desire recognized damaging manufacturing celebrating expectations referendum panel suggest stake peaceful hybrid flood dismissed hoping instead revealing signal exploring exercise weapon believe wrong integrity deadlock expert competing unrest adoption entered serve economics simple believes prove membership responsibility tension obstacles core dependence vast warns founder mandate helping lawyers smaller river covering front bomb website theme selling sell household adopted mostly attend capitalism easier st promise speaking increases turns player talking votes writers conservation unusual intense researcher blood mountain hear tackle database rival dark causes collective alive por measles objects images praised felt friends photo renewable highlighted declining pp discussing overseas meets fewer joining tahun begins waiting satu resulted affordable levels banks finances wild stocks boat provocation legally racism banned drugs detail hearing ban employees reset gold entrance cheating expects skyscraper refugee breach add reaffirmed occurred presented delay illicit bonds offset plays belonging objectives vulnerabilities trends interventions units accessible processes multiple presents relationships employment improved residential proceedings findings workshop considered well-being funds influential stronghold intervention heightened plotting closure longtime munitions zone vessels fighters citizen bombing outlined scheduled combat display lived elect robots tactics headquarters wins sure tankers brain recognize protected teams movements vulnerability terrorism combined aggressive weak preserve handling affair harder task standard improving summits connectivity upcoming compete voter discontent speculation additional voting accept survival shocks undermining steps consequential bad recovery insurance acquisition worried bear cloud battlefield dependent suppliers ambitious mainland orders handed sixth provinces entire observers announcement partnerships centres heavily coup devastating quite consumer average settlers milestone links organised settler ideological solidarity exclusion reflected pressures signs historian taxes profits bills forests peoples wildfires incoming convened engage rd grants light meals fights enormous defeated dominated fact conversation childhood poor transform forms discovered inequality remember tale fix reputation governing emotional sometimes regulators string wildlife invention waste references celebrated collections computer challenging posts stable reaching loved referred checks reads focusing sister trafficking innovative advancing resource realities reflect failures anger filmmaker drawn dengan resignation tapi poverty shortages warm directly reasons complete pace com mobilisation farming invited collaboration count entertainment blaze jail demonstrations trapped franchise high-stakes pleaded educational tens camera outrage controversial minutes everyone critic computing veteran killings longstanding aged watchdog recognised visa ensuring meaningful officially spokesman stages so-called espionage administrative secured category swept poetry universities shipments racist districts camps immediately produced example featured fantasy title publishers screening overall outcomes identify profound deterrence compare cycle leverage pragmatic guidance reduced participated sharing adapt collecting neighborhood purpose signals frameworks regulatory engaged anxiety affordability tonnes maps transactions dealt blow symbol routes extremism detailed version focuses begun stockpiles apartment representation double airstrikes defenses assassinate suspect acquired violated traces hour tasked buying playing considerable internet contract wisdom racing practical suspicious summer radical humanity pages imprisonment walked democracies catastrophic exploit shock campaigns invite split useful entry viewed fundamentally stark instability decides exposes die argument applications professionals preparedness arguing pieces ran branch deployment submarine items define application obvious heading lethal globe accurate relying troubled weaken worsening talent unresolved defined individual institution removal involvement pose decisive sight asylum navigating discussion re-election fallout channels attempting pointing directed behalf mistake context adopt platforms fail fish wide mineral contrast wake legislative enter insisting probably wrapped page returns fleet gather box doubt unveiled ready classified express pays billionaires working-class expose particular engine absence portrait slow save believed grief gained stars husband compromise amount communication famous clues tests treatments cognitive symptoms survivors disruptions mystery played differences consent prolonged uncertain favor painting ten featuring phenomenon artists daughter certain truly style expect advice astonishing disasters favorite everyday appointment score safeguards sobre est overtime owners lands burden portfolio satellite sparking strengthened contributions visits emphasized addressing managed section weigh deficit pledged carries mixed subject torture threshold eligible store complaint participating tougher southwestern charm ranked serta warga sebagai shrinking lay lahan ruang lebih menjadi perlu ranging throughout ideas su babies wind tanker mine displacement acknowledged investigations hailed appearance pulled bridges apply filed condemned livelihoods keen novelist cyberattack neighboring der rapper acclaimed confidential distance marched certainly describing hidden floors cards retailer shelves abuses luxury reverse rain pain full-scale backing pact murder farmer tents biodiversity broken factory crude railway isolation falls elite photos conviction door girl poet cinema closing volume accident biography drama pangan xa finalists degrees fields scenarios topic patterns drought implementing extended posed destinations allows retail concerning shifted prospect clinical comparing guide commanders pressing achievement recycling trials length wages disrupt disarmament conduct doubled explosives owner deteriorating spots documented compensation govern suspended confront sabotage restoration helps cast enterprise newspaper unit estimated experimental soft skies correspondent notice someone sitting hundred alliances opinion escalated uncomfortable prosperity timing deserve weaker charity formal quest nobody gun rethink burning incumbent happened structures preserving setbacks persecution awarded frequent hackers interference footprint guests perhaps row beneath painted responsibilities respect flows contained encourage intellectual opposed sound disappeared offices trend keeps goal lines retain budgets rises contain returning hostilities races studying heart maintained notorious turmoil transformed necessarily truce argue delegates petroleum holiday credit buildout stood asking escaped extending fashion runs welcomes grounds objective requiring overcome fragile arrangements multilateral reflecting unknown systemic stretch obtained brands pair teachers chaos shadow concerned mobile innovations literacy batteries heat underwater murdered traditions planet binding strongly sensitive poll telling ousted hate venture tied staged investigative cash colonial supposed insists exactly ultimate painful practice greatest rallying broad developer headed chapter imagination teacher routine psychological stressed vaccination tiny hosts dropped diagnosis check drive entirely cells temporary feeling similar optimism friendship embrace extinction fatal optimistic artistic lifted collapsed renowned recovered profit usually dignity archive baby knows meaning regular generative diversify anticipated spot hands subsidies pledge provisional cybersecurity storage low participate stance foundations suggesting compliance opens high-level adequate formed distant audience starts succeed inadequate generate located blockbuster eighth female tourists leaked five-year tengah atau kembali menunjukkan juga karhutla tantangan terhadap attorney purchase anyone rebels appetite pricing definition heritage donor coastal false celebrate accuses bars listing letter faster goods shelter underground waves edge aerial bail producers right-wing delaying jury cross distinguished formally traveling counterpart witnesses predecessor ignored seemingly boy registered contributed travelled divide parent bigger kingpin abdominal towns helicopter politically criticised tenure holidays hospitalized automakers mid- neighbors acting character sharp candidacy kilometers tuition announce policing searching sharply unlock impossible justify shooting violating jet landing internationally successful equipped nationals welfare overhaul manufacturers replacement resume attended asks mosque hitting ultimately fueling showcased selected startup cohort answers reuni xfa xico horror editors dynasty diplomatique demographic evaluate suicide describes beneficiaries treated robust requirements dynamics identifies operators pandemic extent pursued aligned rebuilding spring therapy comfort methods perceived chatbot identifying excessive relief resident years-long extremist interim factions cruise territorial villages militias forming prosecutor emergence";
function cumleDuzeni(baslik, ozet){
  const b = String(baslik || "");
  if (!/^[\x00-\x7F‘’“”—–…]+$/.test(b)) return b;                    // yalnız Latin harfli (İngilizce) başlıklar
  const uzun = (b.match(/[A-Za-z][A-Za-z'’-]*/g) || []).filter(w => w.length > 3);
  if (uzun.length < 3 || uzun.filter(w => /^[A-Z]/.test(w)).length / uzun.length < 0.75) return b;   // zaten cümle düzeninde
  if (!CD_SIK_KELIME) CD_SIK_KELIME = new Set(CD_SIK_KELIME_METNI.split(" "));
  const oz = " " + String(ozet || "") + " ";
  const gecer = (w, buyuk) => new RegExp((buyuk ? "[a-z,;]\\s+" : "(^|[^A-Za-z])") + w.replace(/[.*+?^${}()|[\]\\'’-]/g, "\\$&") + "(?![A-Za-z])").test(oz);
  const parcalar = []; let son = 0, m; const re = /[A-Za-z][A-Za-z'’-]*/g;
  while ((m = re.exec(b))) { parcalar.push({w: m[0], i: m.index, ara: b.slice(son, m.index)}); son = m.index + m[0].length; }
  parcalar.forEach((p, n) => {
    p.k = p.w;
    if (n === 0 || !/^[A-Z][a-z'’-]+$/.test(p.w)) return;              // ilk kelime, kısaltma, "I", karışık yazım
    if (/[:?!.“"‘]\s*$/.test(b.slice(0, p.i))) return;                 // iki nokta ya da tırnaktan sonra yeni cümle
    const k = p.w.toLowerCase();
    if (gecer(k, false)) { p.k = k; p.kanit = true; return; }          // özette küçük harfle geçiyor
    if (gecer(p.w, true)) return;                                       // özette cümle ortasında büyük harfle: özel ad
    if (CD_BAGLAC.has(k)) { p.k = k; p.kanit = true; return; }
    if (CD_SIK_KELIME.has(k)) p.k = k;                                     // sık kelime: küçülür (aşağıda özel ad önündeyse geri alınır)
  });
  for (let n = parcalar.length - 2; n >= 0; n--) {                      // "New York", "North Korea": özel adın önündeki kelime büyük kalır
    const p = parcalar[n], s = parcalar[n + 1];
    if (!p.kanit && p.k !== p.w && s.k === s.w && /^[A-Z][a-z]/.test(s.w) && /^\s+$/.test(s.ara)) p.k = p.w;
  }
  return parcalar.map(p => p.ara + p.k).join("") + b.slice(son);
}

/* ---------- Anlam ayırıcı (13 Aralık 2026) ----------
   İngilizcede "strike" hem grev hem saldırı demek. Özeti olmayan kısa başlıkta çeviri motoru bağlamı göremeyip grevi
   seçebiliyor ("Russian strike on bus" → "otobüse yaptığı grev"). Düzeltme çıktıda değil, çeviriye giden metinde yapılır;
   böylece 95 dilin hepsine birden gider. Başlıkta ya da özette savaş izi (öldü, yaralı, ölü sayısı, savaş, insansız hava
   aracı, füze, bomba, hasar…) varsa ve grev izi (genel grev, ulusal grev, açlık grevi, işçi, sendika, ücret…) ya da doğa
   olayı yoksa kelime "attack" olur; "strike back", "strike a deal", "strike down" gibi deyimler yerinde kalır.
   Ekranda görünen özgün metin değişmez, yalnız çeviriye giden metin. index.html'deki anlamAyir ile aynı
   (birinde değişirse ötekinde de değişmeli). */
const AA_STRIKE = /\bstrikes?\b/i;
const AA_GREV = new RegExp([
  "\\b(hunger|lightning|bird|general|national|nationwide|rail|labou?r|transport|warning|sympathy|wildcat)\\s+strikes?\\b",
  "\\b(workers?|staff|employees|drivers|nurses|doctors|teachers|pilots|miners|dockers|dockworkers|truckers|unions?|students|farmers|lawyers|writers|actors)['’]?\\s+((to|will|would|plan|plans|threaten|threatens|vote|votes|go|goes|went|are|were|on|begin|begins|launch|launched|call|called|stage|staged|continue|end|announce)\\s+){0,2}(a\\s+)?(\\w+\\s+)?strik",
  "\\bstrikes?\\s+by\\s+(\\w+\\s+)?(workers|staff|employees|drivers|nurses|doctors|teachers|pilots|miners|dockers|truckers|unions?|students|farmers|lawyers)",
  "\\b(on|go on|went on|call a|called a|end the|ended the)\\s+strike\\b", "\\bstrikers\\b", "\\bstrike\\s+(over|action|ballot|vote|pay|fund|price|zone)\\b",
  "\\btrade unions?\\b|\\blabou?r unions?\\b|\\bwalk-?outs?\\b|\\bpicket", "\\bwages?\\b|\\bsalar(y|ies)\\b|\\bpensions?\\b",
  "\\b(tragedy|disasters?|lightning|earthquakes?|quakes?|storms?|floods?|famine|crisis|cholera|disease|illness|catastrophe|misfortune|recession|cold|heatwaves?|tornado(e)?s?|cyclones?|typhoons?|hurricanes?)\\s+((could|may|can|might|to|will|would)\\s+)?strikes?\\b"
].join("|"), "i");
const AA_SAVAS = /\b(kill(s|ed|ing)?|dead|deaths?|toll|injur\w*|wound\w*|casualt\w*|wars?|shelling|damag\w*|destroy\w*|drones?|missiles?|rockets?|artillery|bomb\w*|airstrikes?|invasion|military|army|troops|attack(s|ed)?|ceasefire|truce)\b/i;
const AA_KELIME = /\b(strike|Strike|STRIKE)(s|S)?\b(?!\s+(back|a|an|deals?|balance|chord|tone|out|down|off|up|gold|fear|accord|agreement|bargain|compromise)\b)/g;
function anlamAyir(metin, baglam) {
  const s = String(metin || "");
  if (!AA_STRIKE.test(s)) return s;
  const b = s + "\n" + String(baglam || "");
  if (AA_GREV.test(b) || !AA_SAVAS.test(b)) return s;
  return s.replace(AA_KELIME, (t, w, c) => (w === "STRIKE" ? "ATTACK" : w === "Strike" ? "Attack" : "attack") + (c || ""));
}
// Kural bu yazının başlığına ya da özetine dokunuyor mu
const aaDegisir = y => anlamAyir(y.baslik, y.ozet) !== String(y.baslik || "") || anlamAyir(y.ozet, y.baslik) !== String(y.ozet || "");

const trTek = x => String(x || "").replace(/\s*\n+\s*/g, " ").trim();
// Türkçe bir kaynağa karışmış İngilizce yazı ("Statement from the university in Belgium where Ekrem İmamoğlu …"):
// İngilizce bağlaç/edat sayılır; başlıkta Türkçe harf varsa (özel adlardan) daha çok kanıt istenir
function trIngilizceMi(b) {
  const t = String(b || "");
  const ing = new Set(["the","of","and","to","in","for","with","on","is","are","as","at","by","from","against","its","their","that","this","after","over","how","why","what","new","says","his","her","where","who","will","was","were","has","have"]);
  const n = t.toLowerCase().split(/[\s,:;.!?()\[\]"“”«»|\-–—]+/).filter(w => ing.has(w)).length;   // yalnız bütün kelime: "Çin’in", "için" sayılmaz
  return /[çğıöşüÇĞİÖŞÜ]/.test(t) ? n >= 3 : n >= 2;
}
// Anlam ayırıcının dokunduğu yazının imzası "s" ile biter: ondan önce yapılmış çeviri tutmaz, yazı yeniden çevrilir.
// Uygulama da bu işarete bakar; işaretsiz eski çeviriyi kullanmaz, canlı çevirir.
const trImza = y => crypto.createHash("sha1").update(String(y.baslik || "") + "\n" + String(y.ozet || "")).digest("hex").slice(0, 8) + (aaDegisir(y) ? "s" : "");
async function trParti(liste) {           // liste: [yazı, satırlar] — aynı dilde; her yazı 1 (başlık) ya da 2 (başlık, özet) satır
  const satirlar = liste.flatMap(([, s]) => s);
  const { metin, dil } = await ceviriIste(satirlar.join("\n"));
  if (/^tr/i.test(dil)) {
    if (liste.length > 1) {                 // paket bütün olarak Türkçe sanıldı: yazı yazı karar verilsin
      const yari = Math.ceil(liste.length / 2);
      await trParti(liste.slice(0, yari));
      await trParti(liste.slice(yari));
      return;
    }
    const [y] = liste[0]; y.tr = ""; y.trk = trImza(y) + "!";
    return;
  }
  const gelen = metin.split("\n").map(x => x.trim());
  if (gelen.length === satirlar.length && gelen.every(Boolean)) {
    let i = 0;
    for (const [y, s] of liste) { y.tr = [gelen[i], s.length > 1 ? gelen[i + 1] : ""]; y.trk = trImza(y); i += s.length; }
    return;
  }
  if (liste.length === 1) {                // tek yazıda satırlar kaydıysa başlık ve özet ayrı ayrı
    const [y, s] = liste[0];
    const b = await ceviriIste(s[0]);
    const o = s.length > 1 ? await ceviriIste(s[1]) : { metin: "" };
    y.tr = [trTek(b.metin), trTek(o.metin)]; y.trk = trImza(y);
    return;
  }
  const yari = Math.ceil(liste.length / 2);
  await trParti(liste.slice(0, yari));
  await trParti(liste.slice(yari));
}
async function hazirCeviriler(sonuc, onceki) {
  const eski = new Map();
  for (const k of Object.values(onceki.kaynaklar || {})) for (const y of (k.yazilar || [])) if (y.tr !== undefined && y.trk) eski.set(y.id, y);
  const simdi = Date.now(), bekleyen = [];
  let hazir = 0, silinen = 0;
  for (const [ad, k] of Object.entries(sonuc.kaynaklar)) {
    const turkce = /^tr(\b|-|_|$)/i.test(k.dil || "");
    const grup = (k.dil || "").split(/[-_]/)[0].toLowerCase() || "kaynak:" + ad;
    for (const y of (k.yazilar || [])) {
      const d = tarihOku(y.tarih), yas = d ? simdi - d.getTime() : Infinity;
      if (!y.baslik || yas > TR_SAAT * 3600e3) {
        if (y.tr !== undefined || y.trk) { delete y.tr; delete y.trk; silinen++; }
        continue;
      }
      // Türkçe kaynağın Türkçe yazısı: çevrilecek bir şey yok, uygulama da kapıya sormasın diye boş işaret
      if (turkce && !trIngilizceMi(y.baslik)) { y.tr = ""; delete y.trk; continue; }
      const imza = trImza(y);
      // Türkçe olmayan kaynakta eski yöntemle (paket hâlinde) verilmiş "zaten Türkçe" işareti bir kez yeniden sorulur
      const hazirMi = v => v.tr !== undefined && (v.trk === imza + "!" || (v.trk === imza && !(v.tr === "" && !turkce)));
      if (hazirMi(y)) { hazir++; continue; }
      const e = eski.get(y.id);
      if (e && hazirMi(e)) { y.tr = e.tr; y.trk = e.trk; hazir++; continue; }
      delete y.tr; delete y.trk;
      bekleyen.push([turkce ? "en" : grup, y, d ? d.getTime() : 0]);
    }
  }
  bekleyen.sort((a, b) => b[2] - a[2]);
  const gruplar = new Map();
  for (const [g, y] of bekleyen.slice(0, TR_HAKKI)) {
    const ozet = trTek(anlamAyir(y.ozet, y.baslik));
    const s = [trTek(anlamAyir(cumleDuzeni(trTek(y.baslik), y.ozet), y.ozet))].concat(ozet ? [ozet] : []);
    if (!gruplar.has(g)) gruplar.set(g, []);
    gruplar.get(g).push([y, s]);
  }
  const partiler = [];
  for (const liste of gruplar.values()) {
    let p = [], boy = 0;
    for (const x of liste) {
      const u = x[1].reduce((n, t) => n + encodeURIComponent(t).length + 3, 0);
      if (p.length && (p.length >= 16 || boy + u > 3500)) { partiler.push(p); p = []; boy = 0; }
      p.push(x); boy += u;
    }
    if (p.length) partiler.push(p);
  }
  let biten = 0, hata = "";
  for (const p of partiler) {
    try { await trParti(p); biten += p.length; }
    catch (e) { hata = e.message; if (e.dur) break; }
    await uyu(250);
  }
  console.log(`Hazır Türkçe çeviri: ${hazir} hazırdı, ${biten} yeni çevrildi, ${bekleyen.length - biten} kaldı, ${silinen} eski yazıdan silindi${hata ? " · " + hata : ""}`);
}

/* yalnizTurkce: Türkçe bir kaynağın beslemesine karışan İngilizce baskı yazıları (ör. BirGün Daily) ayıklanır.
   Adresleri Türkçe yazılarla aynı yapıda olduğu için başlığa bakılır: Türkçe harf yoksa ve en az iki
   İngilizce bağlaç/edat varsa yazı İngilizce sayılır. */
function ingilizceBaslik(b) {
  const t = String(b || "");
  if (/[çğıöşüÇĞİÖŞÜ]/.test(t)) return false;
  const k = t.toLowerCase().match(/[a-z']+/g) || [];
  const ing = new Set(["the","of","and","to","in","for","with","on","is","are","as","at","by","from","against","its","their","that","this","after","over","how","why","what","new","says"]);
  return k.filter(w => ing.has(w)).length >= 2;
}

/* ---------- ana akış ---------- */

/* ---------- Otağ: Panoya İğnelenenler (10 Aralık 2026) ----------
   Ücretsiz önem puanı, dışarıya hiçbir istek atmadan, yalnızca elimizdeki yazılardan:
     haber          aynı konuyu yazan kaynak ve ülke sayısı (son 36 saatin haber ajansı ve dergi yazıları kümelenir)
     değerlendirme  gündemin en kalabalık konularıyla bağı, başka kurumların da aynı konuyu işlemesi, özetin dolgunluğu
   Büyük haber (2 Ocak 2027): bütün dünyanın yazdığı haber parçalara bölünmez, aynı konunun ya da kaynağın zayıf iğnesi onun yolunu
   kesmez (otagPuanla'da üçüncü geçiş, otagSec'te soker).
   Her taramada:
     otag.json             son 72 saatin puanları {id: [puan, konu, kaynak sayısı, ülke sayısı, haber mi]}; seçimi uygulama yapar
                           (kategori, Gözdeler ve arama süzgeciyle birlikte)
     otag/YYYY-AA.json     her günün (İstanbul saatiyle) seçkisi: Tümü 13 haber + 9 değerlendirme, her bölümün ilk 8'i;
                           yazının kendisi de içinde, ajans arşivinden düşse de kayıt kalır
     otag/dizin.json       hangi ayların kaydı var
   Bugün her taramada yeniden hesaplanır; dün gece yarısından sonraki ilk üç saat içinde son hâlini alır.
   İlk çalışmada son üç günün kaydı geriye dönük çıkarılır. Bu bölümde bir hata olursa akış etkilenmez.
   Sıkılaştırma (10 Aralık 2026 öğleden sonra): konunun temsilcisi kümenin özüne en yakın düz haber (bülten, canlı yayın, piyasa
   notu, röportaj temsilci olmaz); sıra önce kaynak ve ülke genişliği, sonra tazelik; bölüm, yazar ve etiket sayfaları ile hafif
   haber (magazin, açık artırma, spor) Otağ'a girmez; genel yer adları konu belirlemez; haber kalıbındaki yazı ve basın açıklaması
   tahlil sayılmaz; paylar yalnız eşiği geçen tahlille dolar.
   Gözdeler (10 Aralık 2026): Otağ'ın iğneleri yalnız aşağıdaki 62 gözde kaynaktan seçilir. Bir konunun güne ne kadar damga
   vurduğu yine bütün kaynaklardaki yaygınlığıyla ölçülür (kaç kaynak, kaç ülke yazdı); panoya o konuyu yazan gözde çıkar.
   Gözdeler değişirse bu liste güncellenir.
   Nitelik (19 Aralık 2026):
     Süzgeç      değerlendirme bölümüne haber kalıbındaki başlık ("Syria arrests …", "Trump Signs …", "… veto etti", "… gözaltında"),
                 yayın konukluğu ve sesli/görüntülü yayın ("Discussing …: X on CNBC", podcast, video), liste ve hediye seçkisi
                 ("… sélectionnés pour Noël", "Top 10 …") girmez; süper kahraman filmi, sonu anlatan yazı gibi popüler kültür hafif sayılır.
     Dünün tekrarı  son üç günün panosuna çıkmış yazı bugün yeniden çıkmaz. Son üç günün haberleriyle aynı konudaki haber, değerlendirmeleriyle
                 aynı konudaki değerlendirme ancak yeni bir gelişme varsa girer: o konuyu bugün (İstanbul gece yarısından beri)
                 yayımlanmış yazılarıyla en az OTAG_GELISME ve en az panoya çıktığı günkü kadar kaynak yazmışsa (dünkü haberin can
                 kaybı güncellemesi, cenaze haberi gibi devamı girmez; konu bugün yeniden büyüdüyse girer).
                 Bir konunun haberinden sonra ertesi gün değerlendirmesinin gelmesi tekrar sayılmaz.
     İğne        dünden kalan yazının iğnesi gevşek: bugün yayımlanmış bir yazı ondan güçlü olunca yerini alır (bugünün iğnesini
                 yerinden etmek için yine OTAG_SABIT kat güç gerekir). Önceden gece yarısından sonraki ilk tarama dünün akşam haberlerini
                 iğneliyor, pano bütün gün dünde kalıyordu: 18 Aralık panosunun 13 haberinden 7'si, 19 Aralık'ınkinin 8'i bir önceki günün
                 yazısıydı.
     Çeşitlilik  Tümü'nün 9 değerlendirmesinden en çok OTAG_ULKE_TAVAN tanesi aynı ülkeden. Kalan yerler başka ülkelerin, puanı
                 OTAG_CESIT_ESIK'i geçen yazılarına gider (gündemle bağı olmasa da özeti ve yazarı olan bir yazı bu eşiği geçer, özetsiz
                 ve yazarsız kayıt geçmez); öyle yazı yoksa yer boş kalır, pano dokuzdan az değerlendirmeyle çıkar. Birden çok ülkeyi
                 kapsayan kaynaklar (Uluslararası, Avrupa Birliği) sayılmaz. */
const OTAG_GOZDELER = new Set(["AEI", "Al Jazeera", "Asia Times", "BBC Dünya", "Bloomberg", "Bloomberg Opinion", "BM İnsan Hakları",
  "Brookings", "Carnegie", "Carnegie Council", "Cato", "Chatham House", "CIDOB", "Crisis Group", "Daktilo1984", "Deutsche Welle",
  "Dünya Ekonomik Forumu", "El Cezire Dosya", "El Cezire Etüd", "Euronews", "Fayn", "Financial Times", "Foreign Affairs",
  "Foreign Policy", "Foreign Policy Centre", "Foreign Policy In Focus", "France 24", "Gazete Oksijen", "Haaretz", "Japan Times",
  "K24", "Kommersant", "Le Monde", "Le Monde des Livres", "Le Monde Diplomatique", "London Review of Books", "Long War Journal",
  "Mavi Vatan Geopolitics", "Middle East Eye", "National Interest", "Nikkei Asia", "Pal-Think", "Perspektif", "Politico",
  "Politico Europe", "Prensa Latina", "Quanta Magazine", "Reuters", "Russia in Global Affairs", "Sarkaç", "soL Haber",
  "Tehran Times", "The Diplomat", "The Economist", "The Guardian", "The New York Times", "The Wall Street Journal",
  "The Young Turks", "Time", "UNDP", "World Justice Project", "World Politics Review"]);
const OTAG_DISI = new Set(["İris ile GökRuh"]);      // öngörü yayını günün panosuna haber ya da değerlendirme diye iğnelenmez
const OTAG_DUR = new Set(`ve ile bir bu şu o da de ki için gibi daha en çok az ne mi mu mı mü olarak olan oldu olur olacak
değil var yok ama fakat ancak veya ya yani hem kadar sonra önce üzerine üzerinde karşı arasında arasındaki göre
yeni ilk son büyük her bütün tüm diye dedi açıkladı söyledi neden nasıl kim hangi bunu bunun bunlar onun onlar
biz siz ben sen yılı yıl yılında gün günü bugün dün yarın hafta ay saat milyon milyar bin yüzde
the and for with from that this these those into onto over under after before about than then what when where which while
will would could should can may might must have has had been being were was are not but its it's their them they his her
she him our your you who whom whose why how all any some more most also just only even still says said say amid new news
live update updates via per out off one two three first last next year years week day days today yesterday
les des une dans pour avec sur par est sont aux qui que mais plus ses leur leurs cette ces son sans entre après avant comme dont
der die das den dem des und mit von für auf ist sind ein eine einen nicht auch als bei nach aus wie über zum zur vor
los las del por para con una uno sus más como sobre tras sin pero esta este ese esa son fue han ser nos
che della delle degli nel nella sul alla dei gli non più dos das uma pelo pela nas não mais com`.split(/\s+/));
// Genel yer adları: aynı başlıkta geçmeleri iki yazıyı aynı konu yapmaz ("New York"ta açık artırma ile New York metrosu)
const OTAG_GENEL = new Set(["middl", "east", "north", "south", "west", "afric", "europ", "asia", "asian", "pacif", "ameri", "latin",
  "world", "globa", "inter", "arab", "gulf", "york", "londo", "paris", "washi", "orta", "doğu", "batı", "kuzey", "güney", "afrik",
  "avrup", "asya", "dünya", "küres", "ulusl", "bölge", "körfe", "arap"]);
// birden çok ülkeyi kapsayan kaynak etiketleri "ülke" sayılmaz
const OTAG_ULKE_DISI = new Set(["Uluslararası", "Avrupa Birliği", "Avrupa", "Balkanlar"]);
// etkinlik, seminer, yayın duyurusu, bülten gibi değerlendirme olmayan yazılar
const OTAG_DUYURU = new RegExp("(?<![\\p{L}\\p{N}_])(webinar|seminer|semineri|sempozyum|panel|konferans|conference|event|etkinlik|davet|invitation|podcast|episode|bölüm \\d+|newsletter|bülten|vacancy|ilan|call for|başvuru|register|kayıt|livestream|canlı yayın|watch|izle|video|launch|lansman|book talk|in conversation|söyleşi|kısaca|günlük|daily|digest|haftalık|weekly|roundup|the download|indir:|bilmeniz gereken her şey|is looking for|bayilerinizde|bayilerde|raflarda|erişime açıldı|ücretsiz erişime|yayına girdi|now available|out now|media advisory|media advisories)(?![\\p{L}\\p{N}_])", "u");
// tarihli dönemsel derleme: "China & Taiwan Update, December 18, 2026", "Iran Update, 18 December"
const OTAG_TARIHLI = /\b(?:update|brief|digest|recap|roundup|wrap-?up),?\s+(?:\d{1,2}\s+)?(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
const otagIfade = kel => new RegExp("(?<![\\p{L}\\p{N}_])(" + kel + ")(?![\\p{L}\\p{N}_])", "u");
// hafif haber: Otağ'a girmez (akışta kalır); Kültür Sanat kaynaklarında yalnız puanı düşer
const OTAG_HAFIF = otagIfade("auction|auctioned|açık artırma|açık artırmada|müzayede|celebrity|celebrities|ünlü|ünlüler|fashion|moda|dress|elbise|elbisesi|princess|prenses|red carpet|kırmızı halı|box office|gişe|horoscope|burç|recipe|tarifi|football|soccer|futbol|basketball|basketbol|tennis|tenis|golf|cricket|kriket|premier league|süper lig|champions league|şampiyonlar ligi|world cup|dünya kupası|asian cup|asya kupası|nba|nfl|formula 1|formula one|grand prix|olympics|olympic|olimpiyat|olimpiyatları|teknik direktör|striker|forvet|goalkeeper|kaleci|wedding|düğün|divorce|boşanma|pop star|singer|şarkıcı|rapper|grammy|grammys|oscar|oscars|emmy|emmys|golden globe|golden globes|altın küre|eurovision|influencer|influencers|manosphere|manosfer|fenomen|fenomeni|youtuber|tiktoker|film|filmi|filmin|filmine|filmler|filmleri|movie|movies|sinema|cinema|dizi|dizisi|netflix|fragman|trailer|sequel|zoo|hayvanat bahçesi|hayvanat bahçesinden|man-eating|insan yiyen|tiger|kaplan|kaplanın|panda|andrew tate|tate brothers|tate kardeşler|marvel|avengers|superhero|superheroes|süper kahraman|süper kahramanlar|spoiler|spoilers|spoilerlı|ending explained|ending, explained|breaking down the(?: \\p{L}+)? ending|harry potter|hogwarts|star wars");
// haberde temsilci olamayacak biçimler: bülten, canlı yayın, özet, fotoğraf/video derlemesi
const OTAG_BULTEN = otagIfade("briefing|brifing|brifingi|newsletter|bülten|bülteni|morning report|evening report|week in review|haftanın özeti|günün özeti|live|canlı|as it happened|live updates|what we know|what to know|neler biliniyor|explainer|explained|in pictures|in photos|fotoğraflarla|quiz|podcast");
const OTAG_PIYASA = otagIfade("stocks|dollar|yen|euro|yuan|sterling|bonds|yields|treasuries|wall street|dow|nasdaq|nikkei|kospi|futures|crude|markets|borsa|borsalar|hisse|hisseler|dolar|piyasa|piyasalar|tahvil");
const OTAG_BULTEN_BAS = /^[^:]{0,40}\b(news|tonight|today|this week|this morning|daily|weekly|briefing|morning|evening|digest|roundup|recap)\s*:|[-–—]\s*video\s*$|^video\s*:/i;   // "Europe Tonight: ..."
const OTAG_OZEL = /^(how|why|inside|what)\s|turns one|one year (on|after)|a year after|bir yıl sonra|röportaj|interview/i;
const OTAG_YONHAP = /^\((urgent|lead|\d+(st|nd|rd|th) ld|news focus|update \d+)\)/i;
// değerlendirme olmayan: haber kalıbı, basın açıklaması, okuma listesi
/* (19 Aralık 2026) Haber kalıbı artık değerlendirmede puan kırmaz, yazıyı dışarıda bırakır. Fiil listesi dar tutuldu: yalnız haber
   başlığında geçen eylemler ("arrests", "signs", "removed from office", "X and Y sign"); "faces", "raises", "opens", "wins" gibi
   yorum başlıklarında da sık geçenler alınmadı. Soru, "How/Why/What/Is …" ile başlayan ve "but" ile dönen başlık sayılmaz.
   Gözdelerin akıştaki 2.193 tahlil kaydında denendi: 72 kayıt yakalandı (Long War Journal, Nikkei Asia, Time, WPR, Fayn haberleri,
   UNDP ve WEF duyuruları); yorum olup yakalananlar: "Eurasia moves to center of US strategic competition", "İlham perileri suyu
   seviyor: …". */
const OTAG_HABERCE = otagIfade("arrests|arrested|detains|detained|designates|convicts|convicted|indicts|indicted|sentenced|kills|killed|signs|signed|becomes law|became law|removed from office|ousted|agrees to|agreed to|extends|lays out|laid out|draws(?: bipartisan)? fire|appoints|appointed|announces|announced|unveils|unveiled|vetoes|vetoed|overrides|overrode|suspends|expels|expelled|deploys|imposes|launches|resigns|resigned|steps down|stepped down|nominates|nominated|re-elected|sues|sued|denies|urges|urged|warns|warned|threatens to|vows|vowed|pledges|pledged|calls for|says(?! no(?![\\p{L}\\p{N}_])| yes(?![\\p{L}\\p{N}_]))|said|eyes|weighs|mulls|holds talks|held talks|meets with|met with|moves to|approves|blocks|voted|votes to|[\\p{L}]+ and [\\p{L}]+ (?:sign|conduct|announce|agree to|reach|hold talks|meet|launch|swap)");
const OTAG_HABERCE_MUAF = /^(how|why|what|when|where|who|whom|which|is|are|was|were|can|could|should|would|will|does|do|did|has|have|had|inside|beyond|rethinking|understanding|toward|towards|in|the case|lessons?)$/;
// Türkçe haber başlığı küçük harfle biten bir çekimli fiille ya da haber adıyla biter ("… iptal edildi", "… ceza yedi", "… kapanıyor",
// "… gözaltında", "… 35 yıl hapis"); deneme başlıkları büyük harfle yazılır ("Sánchez Yenildi: …", "Meydan Okuyor"), onlar sayılmaz
const OTAG_HABERCE_TR = /^\p{Ll}\p{L}*(?:d[ıiuü]|t[ıiuü]|m[ıiuü]ş(?:lar|ler)?|[ıiuü]yor(?:lar)?|acak(?:lar)?|ecek(?:ler)?)$/u;
const OTAG_HABERCE_TR_AD = new Set(["gözaltında", "hapis", "hapse", "iddianame", "tutuklama"]);
const OTAG_HABERCE_TR_DEGIL = new Set(["şimdi", "kredi", "hindi", "efendi", "kadı", "sanki", "neydi"]);
function otagHaberBicimli(b0, ulke) {
  const b = String(b0 || "").trim(); if (!b) return false;
  const soru = /\?\s*["'”’»]?$/.test(b);
  const kel = otagKelimeler(b);
  if (!soru && kel.length && !OTAG_HABERCE_MUAF.test(kel[0].toLowerCase()) && !/\bbut\b/i.test(b)) {
    const ilk = kel.slice(0, 8).join(" ").toLowerCase(), m = OTAG_HABERCE.exec(ilk);
    if (m && (m.index > 0 || / and /.test(m[1]))) return true;
  }
  if (ulke !== "Türkiye") return false;
  const son = t => { const k = String(t).replace(/[“”"'’‘.!…\s]+$/u, "").split(/\s+/); return (k[k.length - 1] || "").replace(/^[“"'‘(«]+/u, ""); };
  const adaylar = []; if (!soru) adaylar.push(son(b));
  const i = b.indexOf(":"); if (i > 0 && b.slice(0, i).trim().split(/\s+/).length >= 2) adaylar.push(son(b.slice(0, i)));
  for (const w of adaylar) {
    if (!w || [...w].length < 4) continue;
    const lw = w.toLocaleLowerCase("tr"); if (OTAG_HABERCE_TR_DEGIL.has(lw)) continue;
    if ((OTAG_HABERCE_TR_AD.has(lw) && w === lw) || OTAG_HABERCE_TR.test(w)) return true;
  }
  return false;
}
const OTAG_BASIN = /news-releases?|press-releases?|pressemitteilung|basin-bulteni|basin-aciklamasi|\/statements?\/|issued the following statement|aşağıdaki açıklamayı/i;
// televizyon, radyo, yayın konukluğu ve duyuru: tahlil değil
const OTAG_MEDYA = otagIfade("joins|joined|appears on|appeared on|discusses|discussed|discussing|talks with|talks to|speaks to|speaks with|interviewed|fox news|cnn|msnbc|cnbc|npr|tv|radio|erişime açıldı|ücretsiz erişime|yayına girdi|now available|out now");
// yayın konukluğu ve sesli/görüntülü yayın (19 Aralık 2026): değerlendirme sayılmaz, panoya girmez
// ("Discussing the G20 Summit: Continetti on The Wall Street Journal’s …", "Scott Lincicome discusses …", "Thiessen on Fox News’s “…”",
//  Carnegie'nin podcast bölümleri, AEI ve Cato'nun /press/, /multimedia/ sayfaları). Gözdelerin 2.193 tahlil kaydında 24 kayıt
//  yakalandı, hepsi yayın, söyleşi, ifade ya da duyuruydu
const OTAG_YAYIN_YOL = /\/(?:press|multimedia|podcasts?|videos?|media-advisor(?:y|ies)|media-highlights[^/]*|in-the-news|in-the-media|media-appearances?)\//i;
const OTAG_YAYIN_BASLIK = new RegExp(["^[Dd]iscussing\\s",
  "^\\p{Lu}[\\p{L}'’.-]+(?:\\s\\p{Lu}[\\p{L}'’.-]+){0,3}\\s(?:discusses|discussed|joins|joined|appears on|appeared on|talks to|talks with|speaks to|speaks with)\\s",
  "^\\p{Lu}[\\p{L}'’-]+ on \\p{Lu}[\\p{L}'’.-]*(?:\\s\\p{Lu}[\\p{L}'’.-]*)*['’]s\\s[“\"]",
  "\\b[Oo]n (?:Fox News|Fox Business|CNN|MSNBC|CNBC|NPR|BBC Radio|BBC World|Sky News|Newsmax|C-SPAN|PBS NewsHour|Bloomberg TV|Bloomberg Radio)\\b"].join("|"), "u");
const otagYayinMi = (b0, link) => { let yol = ""; try { yol = new URL(link).pathname; } catch (e) {} return OTAG_YAYIN_YOL.test(yol) || OTAG_YAYIN_BASLIK.test(String(b0 || "")); };
const OTAG_LISTE = otagIfade("reading list|okuma listesi|gift guide|hediye rehberi|best books|en iyi kitaplar|pour noël|idées cadeaux|à offrir|gift ideas|books of the year|best of \\d{4}|top \\d+|top ten|yılın en iyi|yılın en iyileri|sélectionnés par|conseillés par|recommandés par|recommended by");
// bölüm sayfası adları: özetsiz bir yazının başlığı yalnız bunlardan oluşuyorsa ("Middle East and north Africa", "Asia Pacific")
const OTAG_BOLUM = new Set("middle east north south west africa asia pacific europe european americas america latin us uk world news global international region regional books culture opinion business politics policy sport sports science environment technology tech economy markets and the of & + orta doğu kuzey güney batı afrika asya pasifik avrupa amerika dünya haber haberler kitap kültür görüş ekonomi siyaset ve".split(" "));
// bölüm, yazar, etiket sayfaları ve Dünya Bankası proje belgeleri: Otağ'a hiç girmez
const OTAG_SAYFA = /\/(yazar|etiket|author|authors|tag|tags|topic|topics|people|person|experts?|category|kategori|section)\//i;
const OTAG_BELGE = /\bP\d{6}\b|[A-Z]{3,}\s*,\s*[A-Z]{3,}/;
const OTAG_KOTA = { kurum: 4, dergi: 2, rapor: 1, kitap: 1 };   // Tümü'nün 9 değerlendirmesi: önce bu paylar, kalan yer en yükseğe
const OTAG_SURUM = 5;   // seçim kuralları değişince son iki günün kaydı bir kez yeniden çıkarılır (7 günlük görünüm de temizlensin)
const OTAG_PAY_ESIK = 3;
const OTAG_GELISME = 5;       // dünkü konu bugün en az bu kadar kaynakta (yalnız bugünkü yazılarla) yazılırsa yeni gelişme sayılır
const OTAG_ULKE_TAVAN = 4;    // Tümü'nün 9 değerlendirmesinden en çok bu kadarı aynı ülkeden
const OTAG_CESIT_ESIK = 0.5;  // başka ülkeye açılan yere girecek değerlendirmenin en az puanı
/* Pano gün içinde durmadan değişmesin (10 Aralık 2026): bugün panoya iğnelenmiş yazı yaşlandı diye düşmez, aynı konunun başka
   yazısı ya da kaynağının başka yazısı onu yerinden etmez. Pano doluyken yeni bir yazı ancak panodaki en zayıf iğneden bu kat
   daha güçlüyse onun yerini alır; o zaman da yalnız o iğne değişir. Gece yarısı yeni gün temiz bir panoyla başlar.
   İşaret (sabit): 1 Tümü panosunda, 2 bölüm panosunda iğneli. */
const OTAG_SABIT = 1.3;   // paya yalnız bu puanı geçen yazı girer: payı dolduracak layık yazı yoksa yer en yükseğe kalır
const OTAG_BOLUMLER = ["ajans", "kurum", "dergi", "rapor", "kitap"];

const otagKucuk = s => String(s || "").toLowerCase().replace(/i̇/g, "i");
const otagKelimeler = s => String(s || "").replace(/[’‘`´]/g, "'").match(/[\p{L}\p{N}_']+/gu) || [];
const otagKes = s => [...s].slice(0, 5).join("");     // Türkçe ekler için kök yaklaşığı: ilk beş harf
const otagBuyuk = w => { const h = w[0]; return h.toLowerCase() !== h; };
function otagJeton(metin) {
  const out = new Set();
  for (const w of otagKelimeler(metin)) {
    const lw = otagKucuk(w.split("'")[0]);
    if ([...lw].length < 3 || OTAG_DUR.has(lw) || /^\d+$/.test(lw)) continue;
    out.add(otagKes(lw));
  }
  return out;
}
// Başlığın içindeki (ilk kelime hariç) kelimelerin kökleri: büyük harfle başlayanlar ve küçük harfle başlayanlar.
// Özel ad, bütün başlıklarda çoğunlukla büyük harfle yazılan köktür ("Kenya" evet; bir başlıkta büyük yazılmış "Sosyal" hayır).
// Her Kelimesi Büyük Yazılmış başlık bu sayıma katılmaz.
function otagHarf(metin) {
  const ic = otagKelimeler(metin).slice(1).filter(w => w.length > 2), buyuk = new Set(), kucuk = new Set();
  if (ic.length >= 4 && ic.filter(otagBuyuk).length / ic.length > 0.6) return { buyuk, kucuk };
  for (const w of ic) {
    const lw = otagKucuk(w.split("'")[0]);
    if ([...lw].length < 2 || /^\d+$/.test(lw)) continue;
    (otagBuyuk(w) ? buyuk : kucuk).add(otagKes(lw));
  }
  return { buyuk, kucuk };
}
const otagOrtak = (a, b) => { let n = 0; for (const t of (a.size <= b.size ? a : b)) if ((a.size <= b.size ? b : a).has(t)) n++; return n; };
function otagEkle(harita, anahtar, deger) { let l = harita.get(anahtar); if (!l) harita.set(anahtar, l = []); l.push(deger); }
// günler arası karşılaştırma için konunun imzası: kümedeki yazıların en sık 10 kökü (tek yazıysa kendi başlığı); * özel ad
function otagImza(x) {
  if (x.kume && x.kume.uyeler.length > 1) {
    const oz = new Set(x.kume.uyeler.flatMap(u => [...u.o]));
    return [...x.kume.jet].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([t]) => oz.has(t) ? t + "*" : t).join(" ");
  }
  return [...new Set([...x.j, ...x.o])].map(t => x.o.has(t) ? t + "*" : t).join(" ");
}
function otagImzaJeton(s) {
  const j = new Set(), o = new Set();
  for (const p of String(s || "").split(" ")) { if (!p) continue; const oz = p.endsWith("*"), k = oz ? p.slice(0, -1) : p; j.add(k); if (oz) o.add(k); }
  return { j, o };
}
// iki günün yazısı aynı konu mu: uygulamanın haftalık panoda günleri birleştirirken kullandığı ölçü (otagGrupla)
function otagAyniKonu(a, b) {
  let ortak = 0, oz = 0;
  for (const t of a.j) if (b.j.has(t)) { ortak++; if (a.o.has(t) && b.o.has(t)) oz++; }
  return (ortak >= 3 && oz >= 2) || (ortak >= 2 && ortak / (a.j.size + b.j.size - ortak) >= 0.3);
}

/* Puanlama: ref anına göre (bugün için şimdi, geçmiş bir gün için o günün son anı). gecmis: ref'ten sonraki yazılar alınmaz.
   dun: son üç günün panoları {ids, h: [{id, s, js}], d: [...]} (tekrar için); yoksa null */
function otagPuanla(sonuc, ref, gecmis, sabitler, dun) {
  const yazilar = [];
  for (const [ad, k] of Object.entries(sonuc.kaynaklar || {})) {
    if (OTAG_DISI.has(ad)) continue;
    for (const y of (k.yazilar || [])) {
      const t = zaman(y); if (!t || !y.id) continue;
      const yas = (ref - t) / 3600000;
      if (yas < (gecmis ? 0 : -2) || yas > 72) continue;
      const bas = (Array.isArray(y.tr) && y.tr[0]) || y.ara || y.baslik || "";
      yazilar.push({ y, id: y.id, ad, tur: k.tur || "kurum", ulke: k.ulke || "", yas, t, bas,
        j: otagJeton(bas), h: otagHarf(bas), ozetUz: String(y.ozet || "").length, yazar: !!y.yazar, kume: null });
    }
  }
  for (const x of yazilar) {
    const b0 = String(x.y.baslik || "");
    x.iki = otagKucuk(b0) + " | " + otagKucuk(x.bas);
    // bölüm, yazar, etiket sayfası ("Orta Doğu ve Kuzey Afrika", bir uzmanın adı), Dünya Bankası proje belgesi
    const kel0 = otagKelimeler(b0);
    x.cop = (kel0.length <= 4 && x.ozetUz < 40) || OTAG_SAYFA.test(String(x.y.link || "")) || OTAG_BELGE.test(b0)
      || (x.ozetUz < 40 && kel0.length <= 7 && kel0.every(w => OTAG_BOLUM.has(w.toLocaleLowerCase("en"))));
    x.hafif = x.tur !== "kitap" && OTAG_HAFIF.test(x.iki);
    x.kitapHafif = x.tur === "kitap" && OTAG_HAFIF.test(x.iki);   // Kültür Sanat'ta kalır ama Tümü'ne çıkmaz
  }
  const bs = new Map(), ks = new Map();
  for (const x of yazilar) { for (const t of x.h.buyuk) bs.set(t, (bs.get(t) || 0) + 1); for (const t of x.h.kucuk) ks.set(t, (ks.get(t) || 0) + 1); }
  const ozelMi = t => { const b = bs.get(t) || 0; return b > 0 && b >= 3 * (ks.get(t) || 0); };
  for (const x of yazilar) { x.o = new Set([...x.h.buyuk, ...x.j].filter(ozelMi)); delete x.h; }   // cümle başındaki özel adlar da sayılır

  // --- Kümeler: son 36 saatin haber ajansı ve dergi yazıları; aynı konuyu yazanlar bir araya ---
  const haber = yazilar.filter(x => x.yas <= 36 && (x.tur === "ajans" || x.tur === "dergi") && !x.cop);
  const ust = haber.map((_, i) => i);
  const bul = i => { while (ust[i] !== i) { ust[i] = ust[ust[i]]; i = ust[i]; } return i; };
  const idx = new Map();
  haber.forEach((x, i) => { for (const t of x.j) otagEkle(idx, t, i); });
  haber.forEach((x, i) => {
    const aday = new Map();
    for (const t of x.j) { const l = idx.get(t); if (l.length > 60) continue;   // çok yaygın kök ayırt etmez
      for (const j of l) if (j > i) aday.set(j, (aday.get(j) || 0) + 1); }
    for (const [j, ortak] of aday) {
      const z = haber[j]; if (z.ad === x.ad) continue;
      const oran = ortak / Math.max(1, Math.min(x.j.size, z.j.size));
      const ozelOrtak = otagOrtak(x.o, z.o);
      // (19 Aralık 2026) iki başlığın da özel adı var ama hiçbiri ortak değilse kalıp benzerliği yetmez: "Hindistan'da maden
      // patlamasında ölü sayısı yükseldi" ile "Sırbistan'da fabrika patlamasında ölü sayısı yükseldi", Japonya ve Myanmar
      // depremleri ayrı konudur. Böyle iki başlık ancak altı kök paylaşırsa birleşir (Lampedusa / İtalya açıklarında gemi kazası)
      const adlarAyri = x.o.size > 0 && z.o.size > 0 && ozelOrtak === 0;
      if ((ortak >= 3 && oran >= 0.45 && ozelOrtak >= 1) || (ortak >= (adlarAyri ? 6 : 4) && oran >= 0.6)) ust[bul(i)] = bul(j);
    }
  });
  // ikinci geçiş: aynı konunun farklı ağızlarla yazılmış kümeleri birleşir (yalnız en iyi eşle, zincirleme yok)
  const df = new Map(); for (const x of haber) for (const t of x.o) df.set(t, (df.get(t) || 0) + 1);
  const gecici = new Map(); haber.forEach((x, i) => otagEkle(gecici, bul(i), i));
  const enSik = (sayac, n) => [...sayac].sort((a, b) => b[1] - a[1]).slice(0, n);
  const koklar = [...gecici].map(([r, uy]) => {
    const c = new Map(); for (const i of uy) for (const t of haber[i].j) c.set(t, (c.get(t) || 0) + 1);
    let secili;
    if (uy.length > 1) { secili = enSik(c, 6).filter(([, n]) => n >= 2).map(([t]) => t); if (!secili.length) secili = enSik(c, 6).map(([t]) => t); }
    else secili = [...c.keys()];
    const o = new Set(); for (const i of uy) for (const t of haber[i].o) o.add(t);
    return { r, j: new Set(secili), o };
  });
  const kidx = new Map(); koklar.forEach((k, a) => { for (const t of k.j) otagEkle(kidx, t, a); });
  const birlestir = [];
  koklar.forEach((ka, a) => {
    const say = new Map(); for (const t of ka.j) for (const b of kidx.get(t)) if (b !== a) say.set(b, (say.get(b) || 0) + 1);
    let enIyi = 0, enK = -1;
    for (const [b, ortak] of say) {
      if (ortak < 3) continue;
      const kb = koklar[b], jac = ortak / (ka.j.size + kb.j.size - ortak);
      let nadir = false; for (const t of ka.o) if (kb.o.has(t) && (df.get(t) || 0) <= 12 && !OTAG_GENEL.has(t)) { nadir = true; break; }
      if (((ortak >= 4 && jac >= 0.45) || (nadir && jac >= 0.3)) && (jac > enIyi || (jac === enIyi && b < enK))) { enIyi = jac; enK = b; }
    }
    if (enK >= 0) birlestir.push([ka.r, koklar[enK].r]);
  });
  for (const [a, b] of birlestir) ust[bul(a)] = bul(b);
  // üçüncü geçiş (2 Ocak 2027): bütün dünyanın yazdığı haberde adlar o kadar çok geçiyor ki "ayırt etmez" diye atlanıyor, en büyük
  // haber parçalara bölünüyordu (ABD ve İsrail'in İran saldırısını 46 kaynak yazdı, kümeler 12-13 kaynakta kaldı). En az üç kaynaklı
  // iki kümenin çekirdekleri (başlıkların en az yarısında geçen kökler) ikisi özel ad olmak üzere üç kök paylaşıyorsa ve bu, küçük
  // çekirdeğin en az yarısıysa aynı haberdir
  {
    const gr = new Map(); haber.forEach((x, i) => otagEkle(gr, bul(i), x));
    const cek = [];
    for (const [r, uy] of gr) {
      const kn = new Set(uy.map(x => x.ad)).size; if (kn < 3) continue;
      const c = new Map(), oz = new Set();
      for (const x of uy) { for (const t of x.j) c.set(t, (c.get(t) || 0) + 1); for (const t of x.o) oz.add(t); }
      cek.push({ r, kn, j: new Set([...c].filter(([, n]) => n * 2 >= uy.length).map(([t]) => t)), oz });
    }
    cek.sort((a, b) => b.kn - a.kn);
    for (let a = 0; a < cek.length; a++) for (let b = a + 1; b < cek.length; b++) {
      const A = cek[a], B = cek[b]; let ortak = 0, ad = 0;
      for (const t of A.j) if (B.j.has(t)) { ortak++; if (A.oz.has(t) && B.oz.has(t) && !OTAG_GENEL.has(t)) ad++; }
      if (ortak >= 3 && ad >= 2 && ortak * 2 >= Math.min(A.j.size, B.j.size)) ust[bul(haber.indexOf(gr.get(B.r)[0]))] = bul(haber.indexOf(gr.get(A.r)[0]));
    }
  }
  const kume = new Map(); haber.forEach((x, i) => otagEkle(kume, bul(i), x));
  const kumeler = [];
  for (const uy of kume.values()) {
    const ulk = new Set(uy.map(x => x.ulke).filter(u => u && !OTAG_ULKE_DISI.has(u)));
    const jet = new Map(); for (const x of uy) for (const t of x.j) jet.set(t, (jet.get(t) || 0) + 1);
    const c = { uyeler: uy, kaynak: new Set(uy.map(x => x.ad)).size, ulke: ulk.size, jet,
      ust8: new Set(enSik(jet, 8).map(([t]) => t)), yasYeni: Math.min(...uy.map(x => x.yas)),
      hafif: uy.filter(x => x.hafif).length * 3 >= uy.length };   // üçte biri hafif haberse bütün konu hafif (Andrew Tate davasını her yazı "fenomen" diye anmıyor)
    kumeler.push(c); for (const x of uy) { x.kume = c; if (c.hafif) x.hafif = true; }
  }
  kumeler.sort((a, b) => b.kaynak - a.kaynak);
  // gündem: en kalabalık 15 konunun imzası (en sık 8 kök + özel adlar)
  const gundem = kumeler.filter(c => c.kaynak >= 3 && !c.hafif).slice(0, 15).map(c => ({
    c, kaynak: c.kaynak, jet: new Set(enSik(c.jet, 8).map(([t]) => t)), jet4: new Set(enSik(c.jet, 4).map(([t]) => t)),
    oz: new Set(c.uyeler.flatMap(x => [...x.o])) }));

  // --- Değerlendirmeler ---
  const ANALIZ = new Set(["kurum", "rapor", "dergi", "kitap"]);
  for (const x of yazilar) x.duyuru = ANALIZ.has(x.tur) && (OTAG_DUYURU.test(otagKucuk(x.y.baslik)) || OTAG_DUYURU.test(otagKucuk(x.bas))
    || /\b(this episode|in this episode|audio|listen to|listen now)\b/i.test(String(x.y.ozet || "").slice(0, 200))   // sesli yayın
    || /\b\d+(st|nd|rd|th)\s+(special\s+|regular\s+)?session\b/i.test(String(x.y.baslik || "")));   // "40th special session …" toplantı duyurusu
  for (const x of yazilar) if (ANALIZ.has(x.tur) && !x.duyuru && (OTAG_TARIHLI.test(String(x.y.baslik || "")) || /^follow (?:the|our|us)\b/i.test(String(x.y.baslik || "")))) x.duyuru = true;   // "China & Taiwan Update, December 18, 2026"
  const analiz = yazilar.filter(x => ANALIZ.has(x.tur) && !x.duyuru);
  const dfa = new Map(); for (const x of analiz) for (const t of x.o) dfa.set(t, (dfa.get(t) || 0) + 1);
  const oidx = new Map(); for (const x of analiz) for (const t of x.o) otagEkle(oidx, t, x);
  for (const x of analiz) {   // yakınsama: başka kurumların da aynı konuyu (nadir bir özel adla) yazması
    const kurumlar = new Set();
    for (const t of x.o) { if (dfa.get(t) > 25 || OTAG_GENEL.has(t)) continue;
      for (const z of oidx.get(t)) if (z.ad !== x.ad && !kurumlar.has(z.ad) && otagOrtak(x.j, z.j) >= 2) kurumlar.add(z.ad); }
    x.yakin = Math.min(kurumlar.size, 4);
  }
  const gundemBagi = x => {
    let en = 0;
    for (const g of gundem) { const ortak = otagOrtak(x.j, g.jet);
      if (ortak >= 2 && otagOrtak(x.o, g.oz) > 0) en = Math.max(en, Math.log2(1 + g.kaynak) * Math.min(ortak, 4) / 4); }
    return en;
  };
  const olayMi = x => x.tur === "ajans" || (x.kume && x.kume.kaynak >= 3);
  for (const x of yazilar) {
    x.n = olayMi(x) ? 1 : 0;
    x.sn = x.kume ? x.kume.kaynak : 1; x.un = x.kume ? x.kume.ulke : (x.ulke && !OTAG_ULKE_DISI.has(x.ulke) ? 1 : 0);
    if (x.duyuru || x.cop || x.hafif || !OTAG_GOZDELER.has(x.ad)) { x.p0 = x.p = 0; continue; }   // gözde olmayan kaynak yalnız konunun yaygınlığına sayılır
    const b0 = String(x.y.baslik || "");
    if (x.n) {
      // Sıra önce genişlik (kaç kaynak, kaç ülke), sonra konunun tazeliği. Konunun içinde temsilci: kümenin en sık köklerini
      // en çok taşıyan, özetli, resimli, taze yazı; bülten, canlı yayın, piyasa notu ve röportaj geri düşer.
      const c = x.kume;
      const genis = c ? Math.log2(1 + c.kaynak) * 2 + 0.6 * Math.log2(1 + c.ulke) : 0;
      const tazelik = 0.7 + 0.3 * Math.exp(-(c ? c.yasYeni : x.yas) / 24);
      const merkez = c && c.uyeler.length > 1 ? otagOrtak(x.j, c.ust8) / Math.max(1, Math.min(c.ust8.size, x.j.size)) : 0;
      const uye = 0.5 * merkez + (x.ozetUz > 120 ? 0.2 : 0) + (x.y.gorsel ? 0.1 : 0) + 0.2 * Math.exp(-x.yas / 12);
      let ceza = 1;
      if (OTAG_BULTEN.test(x.iki) || OTAG_BULTEN_BAS.test(b0)) ceza *= 0.5;
      if (OTAG_PIYASA.test(x.iki)) ceza *= 0.75;
      if (OTAG_OZEL.test(b0) || OTAG_OZEL.test(x.bas)) ceza *= 0.75;
      if (OTAG_YONHAP.test(b0)) ceza *= 0.9;
      x.p0 = genis + uye;
      x.p = (genis * tazelik + uye) * ceza;
    } else {   // değerlendirme daha yavaş eskir
      let ceza = 1;
      if (OTAG_BASIN.test(String(x.y.link || "") + " " + String(x.y.ozet || ""))) { x.p0 = x.p = 0; continue; }   // basın açıklaması tahlil değil
      // haber kalıbı, yayın konukluğu, liste ve hediye seçkisi tahlil değil (19 Aralık 2026)
      if (otagHaberBicimli(b0, x.ulke) || otagYayinMi(b0, x.y.link) || OTAG_LISTE.test(x.iki)) { x.p0 = x.p = 0; continue; }
      if (OTAG_MEDYA.test(x.iki)) ceza *= 0.3;
      if (/\/newsletters?\//i.test(String(x.y.link || ""))) ceza *= 0.5;   // bülten köşesi
      if (x.kitapHafif) ceza *= 0.4;
      x.p0 = 2.2 * gundemBagi(x) + 1.2 * Math.log2(1 + (x.yakin || 0)) + (x.ozetUz > 200 ? 0.7 : x.ozetUz > 100 ? 0.3 : 0) + (x.yazar ? 0.3 : 0);
      x.p = x.p0 * (0.45 + 0.55 * Math.exp(-x.yas / 60)) * ceza;
    }
  }

  // --- Konu: aynı konudaki yazılar tek anahtar alır; seçkide her konudan tek yazı ---
  const dft = new Map(); let n36 = 0;
  for (const x of yazilar) if (x.yas <= 36) { n36++; for (const t of x.o) dft.set(t, (dft.get(t) || 0) + 1); }
  const yaygin = Math.max(30, Math.round(n36 * 0.02));   // son 36 saatin başlıklarının %2'sinden çoğunda geçen ad çok geçen ad
  // Çok geçen ad iki türlü: her konuda geçen (ABD, Trump, Çin) ve tek bir büyük konunun adı (Eisenkot, Husiler).
  // İkincisinin geçtiği başlıkların en az %40'ı aynı kümede: o ad konuyu belirler.
  const kumedeEnCok = new Map();
  for (const c of kumeler) { if (c.uyeler.length < 2) continue; const say = new Map();
    for (const u of c.uyeler) for (const t of u.o) say.set(t, (say.get(t) || 0) + 1);
    for (const [t, n] of say) if (n > (kumedeEnCok.get(t) || 0)) kumedeEnCok.set(t, n); }
  const belirleyici = t => { if (OTAG_GENEL.has(t)) return false; const n = dft.get(t) || 0; return n <= yaygin || (kumedeEnCok.get(t) || 0) >= 0.4 * n; };
  // Aynı konu: ortak bir özel ad (ABD, Trump, Rusya gibi her gün yüzlerce başlıkta geçenler sayılmaz) ve yanında bir ortak
  // ad ya da kök daha; ya da kelimelerin dörtte biri ortak; ya da dört ortak kök. Pano için çeşitlilik önemli: iki ayrı konuyu bir saymak, aynı konuyu iki kez
  // göstermekten daha az zararlı.
  // kümedeki yazının özel adları: kümenin en az iki başlığında geçen adlar da (Saksonya-Anhalt yazan analiz, AfD haberiyle aynı konu)
  const kumeAdlari = new Map();
  const imza = x => {
    if (!(x.kume && x.kume.uyeler.length > 1)) return { j: x.j, o: x.o };
    let o = kumeAdlari.get(x.kume);
    if (!o) { const say = new Map(); for (const u of x.kume.uyeler) for (const t of u.o) say.set(t, (say.get(t) || 0) + 1);
      o = new Set([...x.o, ...[...say].filter(([, n]) => n >= 2).map(([t]) => t)]); kumeAdlari.set(x.kume, o); }
    return { j: x.j, o };
  };
  // tek bir ortak ad yetmez ("Birleşik Krallık" ile "Krallık Kulesi"): ikinci bir ortak ad ya da iki ortak kök de gerekir
  const benzer = (x, z) => {
    const ortak = otagOrtak(x.j, z.j);
    let nadir = false, adlar = 0;
    for (const t of x.o) if (z.o.has(t)) { adlar++; if (belirleyici(t)) nadir = true; }
    if (nadir && (adlar >= 2 || ortak >= 2)) return true;
    return ortak >= 4 || (ortak >= 2 && ortak / (x.j.size + z.j.size - ortak) >= 0.25);
  };
  // Değerlendirmenin bağlı olduğu gündem konusu: kümenin en sık kökleriyle en az iki ortak kök ve konuyu belirleyen ortak bir ad.
  // (10 Aralık 2026) Büyük bir konu birkaç kümeye bölünebiliyor (Eisenkot haberleri); o konuya bağlanan değerlendirmeler, haberle
  // aynı konuyu alır: panoda her büyük konunun yanında tek değerlendirme durur.
  const gundemKonusu = x => {
    let en = null, enO = 0;
    for (const g of gundem) {
      const ortak = otagOrtak(x.j, g.jet); if (ortak < 2) continue;
      let ad = false; for (const t of x.o) if (g.oz.has(t) && belirleyici(t)) { ad = true; break; }
      if (!ad && otagOrtak(x.j, g.jet4) >= 2 && otagOrtak(x.o, g.oz) > 0) ad = true;   // İsrail hükümeti üzerine Lehçe yazı
      if (ad && (!en || g.kaynak > en.kaynak || (g.kaynak === en.kaynak && ortak > enO))) { en = g; enO = ortak; }
    }
    return en ? en.c : null;
  };
  // --- Tekrar (19 Aralık 2026): son üç günün panosuna çıkmış yazı yeniden çıkmaz; o günlerin haberiyle (değerlendirmesiyle) aynı
  // konudaki haber (değerlendirme) ancak konu bugünkü yazılarla yeniden geniş yazılıyorsa girer. Bugünün iğnesine dokunulmaz.
  const SAAT = 3600000, GUN = 24 * SAAT, IST = 3 * SAAT;
  const gunBasi = Math.floor((ref + IST) / GUN) * GUN - IST;   // ref'in İstanbul gününün başı
  if (dun) {
    const tazeKaynak = c => c ? new Set(c.uyeler.filter(u => u.t >= gunBasi).map(u => u.ad)).size : 0;
    for (const x of yazilar) {
      if (!(x.p > 0) || (sabitler && sabitler.has(x.id))) continue;
      if (dun.ids.has(x.id)) { x.p = 0; continue; }
      const liste = x.n ? dun.h : dun.d; if (!liste.length) continue;
      const a = otagImzaJeton(otagImza(x));
      const es = liste.filter(z => otagAyniKonu(a, z.js)); if (!es.length) continue;
      const c = x.kume && (x.n || x.kume.uyeler.length > 1) ? x.kume : gundemKonusu(x);   // değerlendirmede bağlı olduğu gündem konusu
      const gerek = Math.max(OTAG_GELISME, ...es.map(z => z.s || 1));
      if (tazeKaynak(c) < gerek) x.p = 0;
    }
  }
  // Puan iki haneye yuvarlanır: uygulama otag.json'daki yuvarlanmış puanla seçer; eşit puanda yeni yazı önce gelir. Her gözdenin
  // tek iğnesi olduğundan sıranın küçük farkı bile seçimi değiştirir; sunucu ile uygulama aynı sırayı görmeli.
  for (const x of yazilar) { x.p = Math.round(x.p * 100) / 100; x.bugun = x.t >= gunBasi; }
  if (sabitler) for (const x of yazilar) if (x.p > 0 && sabitler.has(x.id)) x.sabit = sabitler.get(x.id);   // bugünün iğneleri
  const puanli = yazilar.filter(x => x.p > 0).sort((a, b) => b.p - a.p || b.t - a.t || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const liderler = [], lidx = new Map(), kumeKonu = new Map();
  for (const x of puanli) {
    const kumeli = x.kume && x.kume.uyeler.length > 1;
    if (kumeli && kumeKonu.has(x.kume)) { x.k = kumeKonu.get(x.kume); continue; }
    if (!x.n && !kumeli) { const g = gundemKonusu(x);
      if (g && kumeKonu.has(g)) { const k = x.k = kumeKonu.get(g);
        if (liderler[k].length < 6) { const i = imza(x); liderler[k].push(i); for (const t of new Set([...i.j, ...i.o])) otagEkle(lidx, t, k); }
        continue; } }
    // konunun ilk yazısıyla ya da ona katılan ilk birkaç yazıdan biriyle benzeşen aynı konudandır
    const i = imza(x);
    const adaylar = new Set(); for (const t of i.j) for (const l of (lidx.get(t) || [])) adaylar.add(l);
    for (const t of i.o) for (const l of (lidx.get(t) || [])) adaylar.add(l);
    let k = -1;
    for (const l of [...adaylar].sort((a, b) => a - b)) if (liderler[l].some(u => benzer(i, u))) { k = l; break; }
    if (k < 0) { k = liderler.length; liderler.push([i]); }
    else if (liderler[k].length < 6) liderler[k].push(i); else { x.k = k; if (kumeli) kumeKonu.set(x.kume, k); continue; }
    for (const t of new Set([...i.j, ...i.o])) otagEkle(lidx, t, k);
    x.k = k;
    if (kumeli) kumeKonu.set(x.kume, k);
  }
  return { puanli, kumeler };
}

/* Seçim (uygulamadaki kopyasıyla aynı): her konudan tek yazı; her gözde panoda tek iğne (10 Aralık 2026: haber ve tahlil
   birlikte, bir kaynak 22 iğneden yalnız birini alır; konunun en iyi yazısının kaynağı doluysa aynı konuyu yazan başka bir
   gözde gelir). Havuzda az kaynak varsa (bir bölüm, tek kaynak süzgeci) pay büyür: tek kaynakta 13'ün hepsi o kaynaktan.
   Kota verilirse önce paylar doldurulur, paya yalnız eşiği geçen yazı girer.
   ulkeTavan verilirse (19 Aralık 2026, Tümü'nün değerlendirmeleri) bir ülkeden en çok o kadar yazı; kalan yerler başka ülkelerin
   OTAG_CESIT_ESIK'i geçen yazılarına; öyle yazı yoksa yer boş kalır (dokuzdan az değerlendirme) */
function otagSec(adaylar, n, kota, kaynak = new Map(), bit = 1, ulkeTavan = 0) {
  const out = [], alinan = new Set(), konu = new Set(), tur = new Map(), ulke = new Map();
  const tavan = Math.max(1, Math.ceil(n / Math.max(1, new Set(adaylar.map(a => a.ad)).size)));
  if (tavan > 1) kaynak = new Map();   // az kaynaklı havuzda haber ile tahlil birbirinin payını yemesin
  const ulkesi = a => ulkeTavan && a.ulke && !OTAG_ULKE_DISI.has(a.ulke) ? a.ulke : "";
  const ulkeDolu = a => { const u = ulkesi(a); return !!u && (ulke.get(u) || 0) >= ulkeTavan; };
  const ekle = a => { out.push(a); alinan.add(a); konu.add(a.k); kaynak.set(a.ad, (kaynak.get(a.ad) || 0) + 1); tur.set(a.tur, (tur.get(a.tur) || 0) + 1);
    const u = ulkesi(a); if (u) ulke.set(u, (ulke.get(u) || 0) + 1); };
  const bos = a => !alinan.has(a) && !konu.has(a.k) && (kaynak.get(a.ad) || 0) < tavan;
  if (adaylar.some(a => (a.sabit || 0) & bit)) {   // bugünün panosu var: iğneler yerinde kalır
    const cikar = a => { out.splice(out.indexOf(a), 1); alinan.delete(a); konu.delete(a.k); kaynak.set(a.ad, kaynak.get(a.ad) - 1);
      tur.set(a.tur, tur.get(a.tur) - 1); const u = ulkesi(a); if (u) ulke.set(u, ulke.get(u) - 1); };
    const uyar = a => bos(a) && !ulkeDolu(a);
    for (const a of adaylar) if ((a.sabit || 0) & bit && out.length < n && uyar(a)) ekle(a);
    const enZayif = l => l.reduce((m, x) => x.p < m.p ? x : m);
    // bugünün yazısı dünden kalan iğneyi ondan güçlü olunca, bugünün iğnesini OTAG_SABIT kat güçlü olunca söker
    const soker = (a, z) => a.p > z.p * (a.bugun && !z.bugun ? 1 : OTAG_SABIT);
    for (let tur2 = 0, degisti = true; degisti && tur2 < 4; tur2++) {
      degisti = false;
      for (const a of adaylar) {
        if (alinan.has(a)) continue;
        // (2 Ocak 2027) Aynı konunun ya da aynı kaynağın zayıf iğnesi güçlü yazının yolunu kesmez: önce onlar sökülür, boşalan yer
        // sıradakiyle dolar. Önceden yolu kapalı yazı bekliyordu: İran saldırısını "Hindistan haberleri" kartı panodan düşürmüştü
        const engel = new Set(out.filter(z => z.k === a.k));
        if ((kaynak.get(a.ad) || 0) >= tavan) { const l = out.filter(z => z.ad === a.ad && !engel.has(z));
          if (l.length) engel.add(enZayif(l)); else if (![...engel].some(z => z.ad === a.ad)) continue; }   // kaynağın hakkı öbür listede kullanılmış
        if (engel.size) {
          if (![...engel].every(z => soker(a, z))) continue;
          const eski = [...engel]; for (const z of eski) cikar(z);
          if (uyar(a) && out.length < n) { ekle(a); degisti = true; } else for (const z of eski) ekle(z);
          continue;
        }
        if (ulkeTavan && a.p < OTAG_CESIT_ESIK) continue;
        if (out.length < n) { if (uyar(a)) { ekle(a); degisti = true; } continue; }
        const dunku = a.bugun ? out.filter(x => !x.bugun) : [];
        let zayif = dunku.length ? enZayif(dunku) : null;
        if (!zayif || a.p <= zayif.p) zayif = enZayif(out);
        if (!soker(a, zayif)) continue;
        cikar(zayif);
        if (uyar(a)) { ekle(a); degisti = true; } else ekle(zayif);   // ülkesi doluysa eski iğne kalır
      }
    }
    return out.sort((a, b) => b.p - a.p);
  }
  for (const asama of (kota ? [1, 2] : [2])) {
    for (const a of adaylar) {
      if (out.length >= n) break;
      if (!bos(a) || ulkeDolu(a)) continue;
      if (asama === 1 && ((tur.get(a.tur) || 0) >= (kota[a.tur] || 0) || a.p < OTAG_PAY_ESIK)) continue;
      if (asama === 2 && ulkeTavan && a.p < OTAG_CESIT_ESIK) continue;
      ekle(a);
    }
  }
  return out.sort((a, b) => b.p - a.p);
}
// adaylar puana göre sıralı; kat "hepsi" ise [13 haber, 9 değerlendirme], bir bölümse [en çok n yazı, []]
function otagSecki(adaylar, kat, n = 13) {
  // bugünün iğnesi yaşlandı diye panodan düşmez
  const pencere = (liste, saat, adet, bit) => { const a = liste.filter(x => x.yas <= saat || (x.sabit || 0) & bit);
    return a.length >= adet * 3 ? a : liste.filter(x => x.yas <= 72 || (x.sabit || 0) & bit); };
  if (kat !== "hepsi") return [otagSec(pencere(adaylar.filter(x => x.tur === kat), 24, n, 2), n, null, new Map(), 2), []];
  const kaynak = new Map();   // haber ve tahlil aynı sayaçla: bir gözde panoda tek iğne
  const h = otagSec(pencere(adaylar.filter(x => x.n === 1), 24, 13, 1), 13, null, kaynak, 1);
  const d = otagSec(pencere(adaylar.filter(x => x.n !== 1), 48, 9, 1), 9, OTAG_KOTA, kaynak, 1, OTAG_ULKE_TAVAN);
  return [h, d];
}

/* Küçük akışta Otağ'ın iğneleri (25 Aralık 2026): uygulama önce akis-son.json'ı (her kaynağın en yeni yazıları), birkaç saniye
   sonra tam arşivi alır. İğnelenen yazıların üçte biri küçük akışta yoktu; arşiv inene kadar Otağ eksik adaylarla kuruluyor,
   arşiv gelince iğnelerin sırası değişip okurun ekranı oynuyordu. Günün iğneleri küçük akışa da konur. */
function kucugeOtagEkle(kucuk, sonuc) {
  const puan = JSON.parse(fs.readFileSync("otag.json", "utf8")), istenen = new Set();
  for (const [id, v] of Object.entries(puan.y || {})) if (v[5]) istenen.add(id);
  const g = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  try { const r = JSON.parse(fs.readFileSync(`otag/${g.slice(0, 7)}.json`, "utf8")).gunler[g];
    for (const id of [...(r.h || []), ...(r.d || []), ...Object.values(r.s || {}).flat()]) istenen.add(id); } catch (e) {}
  let n = 0;
  for (const [ad, k] of Object.entries(kucuk.kaynaklar)) {
    const var_ = new Set(k.yazilar.map(y => y.id));
    const ek = ((sonuc.kaynaklar[ad] || {}).yazilar || []).filter(y => istenen.has(y.id) && !var_.has(y.id)).map(({ ara, ...y }) => y);
    if (ek.length) { k.yazilar = k.yazilar.concat(ek); n += ek.length; }
  }
  if (n) fs.writeFileSync("akis-son.json", JSON.stringify(kucuk));
  console.log(`Küçük akışa ${n} iğne eklendi`);
}
function otagYaz(sonuc) {
  const simdi = Date.now(), SAAT = 3600000, GUN = 24 * SAAT, IST = 3 * SAAT;   // İstanbul: UTC+3, yaz saati yok
  const r2 = v => Math.round(v * 100) / 100;
  const gunu = ms => new Date(ms + IST).toISOString().slice(0, 10);
  const gunSonu = g => Date.parse(g + "T00:00:00Z") - IST + GUN - 1;
  if (!fs.existsSync("otag")) fs.mkdirSync("otag");
  const aylar = new Map();
  const ayi = g => {
    const a = g.slice(0, 7);
    if (!aylar.has(a)) { let v = null; try { v = JSON.parse(fs.readFileSync(`otag/${a}.json`, "utf8")); } catch (e) {}
      aylar.set(a, v && v.gunler && v.y ? v : { gunler: {}, y: {} }); }
    return aylar.get(a);
  };
  // bugünün panosundaki iğneler (1 Tümü, 2 bölüm panosu); kurallar değiştiyse (eski sürüm kaydı) pano temiz başlar
  const bk = ayi(gunu(simdi)).gunler[gunu(simdi)], sabitler = new Map();
  if (bk && (bk.v || 1) >= OTAG_SURUM) {
    for (const id of [...(bk.h || []), ...(bk.d || [])]) sabitler.set(id, 1);
    for (const id of Object.values(bk.s || {}).flat()) sabitler.set(id, (sabitler.get(id) || 0) | 2);
  }
  // son üç günün panoları (tekrar için): kayıtlardaki haber ve değerlendirmeler, imzaları ve kaynak sayılarıyla. Üç gün: değerlendirme
  // 48, gerekirse 72 saat aday kalıyor; dün tekrar diye dışarıda kalan bir konu da ertesi gün dünkü yazılarla geri gelmesin
  const dunu = g => {
    const once = i => gunu(Date.parse(g + "T12:00:00Z") - i * GUN - IST);
    const ids = new Set(), h = [], d = [];
    for (let i = 1; i <= 3; i++) {
      const ay = ayi(once(i)), r = ay.gunler[once(i)]; if (!r) continue;
      const al = l => (l || []).filter(id => ay.y[id]).map(id => ({ id, s: ay.y[id].s || 1, js: otagImzaJeton(ay.y[id].j) }));
      for (const id of [...(r.h || []), ...(r.d || [])]) ids.add(id);
      h.push(...al(r.h)); d.push(...al(r.d));
    }
    return ids.size ? { ids, h, d } : null;
  };
  const isler = [];
  for (let i = 3; i >= 1; i--) {   // eskiden yeniye: her gün bir önceki günün son hâline bakar
    const g = gunu(simdi - i * GUN), son = gunSonu(g);
    const kayit = ayi(g).gunler[g];
    // biten gün gece yarısı mühürlenir: panosu o günün son çalışmasında kaldığı gibidir, sonradan yeniden çıkarılmaz.
    // Yalnız kaydı hiç yoksa ya da kural değiştiyse (son iki gün) yeniden çıkar; daha eski günlerin yazıları akıştan
    // düşmeye başladığı için yeniden çıkarılan pano eskisinden zayıf olur
    if (!kayit || ((kayit.v || 1) < OTAG_SURUM && simdi - son < 48 * SAAT)) isler.push([g, null, son]);
  }
  let yazilan = 0, canli = null;
  // otag.json (2 Ocak 2027): iğne işaretleri bu taramanın seçkisinden yazılır (önceden bir önceki taramanınki yazılıyordu); uygulama
  // sunucunun panosunu olduğu gibi kurar
  const canliYaz = (tumu, bolum) => {
    const y = {};
    for (const x of canli.puanli) { const i = (tumu.has(x.id) ? 1 : 0) | (bolum.has(x.id) ? 2 : 0);
      y[x.id] = i ? [r2(x.p), x.k, x.sn, x.un, x.n, i] : [r2(x.p), x.k, x.sn, x.un, x.n]; }
    fs.writeFileSync("otag.json", JSON.stringify({ t: new Date(simdi).toISOString(), y }));
  };
  for (const [g, hazir, ref] of [...isler, [gunu(simdi), null, simdi]]) {
    let p = hazir;
    if (!p && ref === simdi) {   // bugün: canlı puanlar (otag.json) geçmiş günler yeniden çıkarıldıktan sonra, dünün son hâline göre
      p = canli = otagPuanla(sonuc, simdi, false, sabitler, dunu(g));
    }
    if (!p) p = otagPuanla(sonuc, ref, true, null, dunu(g));
    const [h, d] = otagSecki(p.puanli, "hepsi");
    if (!h.length && !d.length) { if (p === canli) canliYaz(new Set(), new Set()); continue; }
    const s = {};
    for (const b of OTAG_BOLUMLER) { const l = otagSecki(p.puanli, b, 8)[0]; if (l.length) s[b] = l.map(x => x.id); }
    if (p === canli) canliYaz(new Set([...h, ...d].map(x => x.id)), new Set(Object.values(s).flat()));
    const ay = ayi(g);
    const secilen = new Map(); for (const x of [...h, ...d, ...p.puanli.filter(x => Object.values(s).some(l => l.includes(x.id)))]) secilen.set(x.id, x);
    // k: o günün konusu (aynı sayıyı taşıyanlar aynı konuyu yazmış); uygulama günleri birleştirirken her konudan tek yazı alır
    ay.gunler[g] = { t: new Date(simdi).toISOString(), v: OTAG_SURUM, h: h.map(x => x.id), d: d.map(x => x.id), s,
      k: Object.fromEntries([...secilen.values()].map(x => [x.id, x.k])) };
    for (const x of secilen.values()) {
      const v = x.y;
      ay.y[x.id] = Object.assign({ k: x.ad, t: x.tur, b: v.baslik || "", o: v.ozet || "", l: v.link || "", z: v.tarih || "" },
        v.tr !== undefined ? { r: v.tr } : {}, v.gorsel ? { g: v.gorsel } : {}, v.yazar ? { a: v.yazar } : {}, v.pay ? { c: v.pay } : {},
        { p: r2(x.p0), s: x.sn, u: x.un, n: x.n, j: otagImza(x) });
    }
    yazilan++;
  }
  // (19 Aralık 2026) Eski günlerin panosu yeniden kurulmaz (yazılarının çoğu akıştan düşmüştür), ama değerlendirme listelerinden yeni
  // süzgece takılanlar (haber kalıbı, yayın konukluğu, liste, popüler kültür, tarihli derleme, duyuru, arşiv sayfası) çıkarılır;
  // 7 gün, 30 gün ve tümü görünümleri de temiz kalsın. Yalnız bir kez yapılır (sz: süzgeç sürümü).
  for (const f of fs.readdirSync("otag").filter(f => /^\d{4}-\d{2}\.json$/.test(f))) ayi(f.slice(0, 7) + "-01");
  const kaynakUlke = new Map(KAYNAKLAR.map(k => [k.ad, k.ulke || ""]));
  const tahlilDegil = (ay, id) => {
    const v = ay.y[id]; if (!v) return false;
    const b = String(v.b || ""), iki = otagKucuk(b) + " | " + otagKucuk((Array.isArray(v.r) && v.r[0]) || "");
    return arsivSayfasi({ baslik: b, ozet: v.o }) || (v.t !== "kitap" && OTAG_HAFIF.test(iki)) || otagHaberBicimli(b, kaynakUlke.get(v.k))
      || otagYayinMi(b, v.l) || OTAG_LISTE.test(iki) || OTAG_TARIHLI.test(b) || OTAG_DUYURU.test(otagKucuk(b));
  };
  for (const ay of aylar.values()) for (const kayit of Object.values(ay.gunler)) {
    if ((kayit.v || 1) >= OTAG_SURUM || (kayit.sz || 0) >= OTAG_SURUM) continue;
    kayit.d = (kayit.d || []).filter(id => !tahlilDegil(ay, id));
    for (const b of Object.keys(kayit.s || {})) kayit.s[b] = kayit.s[b].filter(id => !(ay.y[id] && !ay.y[id].n && tahlilDegil(ay, id)));
    kayit.sz = OTAG_SURUM;
  }
  // Google Play haber politikası: üç aydan eski yazı arşivde de tutulmaz; o günlerin kaydı silinir
  const sinirGun = gunu(simdi - EN_ESKI_GUN * GUN);
  for (const f of fs.readdirSync("otag").filter(f => /^\d{4}-\d{2}\.json$/.test(f))) {
    const a = f.slice(0, 7);
    if (a < sinirGun.slice(0, 7)) { fs.unlinkSync(`otag/${f}`); aylar.delete(a); continue; }
    if (a === sinirGun.slice(0, 7)) { const v = ayi(a + "-01"); for (const g of Object.keys(v.gunler)) if (g < sinirGun) delete v.gunler[g]; }
  }
  // kayıtta yalnız bir günün listesinde geçen yazılar tutulur
  for (const [a, v] of aylar) {
    if (!Object.keys(v.gunler).length) { if (fs.existsSync(`otag/${a}.json`)) fs.unlinkSync(`otag/${a}.json`); continue; }
    const kullanilan = new Set();
    for (const gn of Object.values(v.gunler)) for (const id of [...(gn.h || []), ...(gn.d || []), ...Object.values(gn.s || {}).flat()]) kullanilan.add(id);
    for (const id of Object.keys(v.y)) if (!kullanilan.has(id)) delete v.y[id];
    if (Object.keys(v.gunler).length) fs.writeFileSync(`otag/${a}.json`, JSON.stringify({ gunler: Object.fromEntries(Object.entries(v.gunler).sort()), y: v.y }));
  }
  const varOlan = fs.readdirSync("otag").filter(f => /^\d{4}-\d{2}\.json$/.test(f)).map(f => f.slice(0, 7)).sort();
  fs.writeFileSync("otag/dizin.json", JSON.stringify({ t: new Date(simdi).toISOString(), aylar: varOlan }));
  console.log(`Otağ: ${canli.puanli.length} yazı puanlandı, ${canli.kumeler.filter(c => c.kaynak >= 3).length} konu üç ve daha çok kaynakta; ${yazilan} günün seçkisi yazıldı`);
}

(async () => {
  let onceki = { kaynaklar: {} };
  try {
    onceki = JSON.parse(fs.readFileSync("akis.json", "utf8"));
    for (const k of Object.values(onceki.kaynaklar || {})) for (const y of (k.yazilar || []))
      if (y.ozet && /^[\s.…]*$/.test(y.ozet)) { y.ozet = ""; delete y.zng; }
    adlariTopla(onceki);
    if (!onceki.kaynaklar) onceki = { kaynaklar: {} };
  } catch (e) { /* ilk çalışma */ }
  // kendi site haritasından okunan kaynaklar için: daha önce gelmiş yazı yayıncı adresinden tanınır
  for (const k of Object.values(onceki.kaynaklar || {})) for (const y of (k.yazilar || []))
    if (y.link && !gnMi(y.link)) ESKI_ADRESLER.set(adresAnahtari(y.link), y);

  // arşivde okunamayan biçimde duran tarihler (Crisis Group) standart biçime çevrilir
  for (const k of Object.values(onceki.kaynaklar || {})) for (const y of (k.yazilar || [])) if (y.tarih) y.tarih = tarihDuzle(y.tarih);

  const sonuc = { guncellendi: new Date().toISOString(), taban: TABAN, kaynaklar: {} };
  const simgeler = await simgeleriHazirla();

  async function tek(k){
    const eskiKayit = onceki.kaynaklar[k.ad] || { yazilar: [] };
    eskiKayit.yazilar = ajansNotlariniAt(eskiKayit.yazilar || [], k);
    const kimlikBilgisi = Object.assign({ tur: k.tur, ulke: k.ulke || "" },
                                        simgeler[k.ad] ? { simge: simgeler[k.ad] } : {},
                                        k.ucretli ? { ucretli: true } : {});
    try {
      const { yazilar: gelenHam, yol, dil, asilHata } = await cekYedekli(k);
      BESLEME_DURUMU[k.ad] = { yol, asil: k.url, hata: asilHata || "" };
      // yolIcerir: genel beslemeden yalnız o bölümün yazıları alınır; yolHaric: o bölüm dışarıda bırakılır
      // (yedek yol zaten o bölüme göre aranıyor)
      const gelen = ajansNotlariniAt((yol === "yedek" ? gelenHam : gelenHam.filter(y => {
        const l = String(y.link || "");
        return (!k.yolIcerir || l.includes(k.yolIcerir)) && (!k.yolHaric || !l.includes(k.yolHaric));
      })).filter(y => !(k.yalnizTurkce && ingilizceBaslik(y.baslik))), k);
      const tekBaslik = new Set();
      const yeni = gelen.filter(y => !copMu(y, k.ad) && !kaynakElemesi(y, k)).filter(y => {
        const t = String(y.baslik).toLocaleLowerCase("tr").replace(/\s+/g, " ").trim();
        return tekBaslik.has(t) ? false : (tekBaslik.add(t), true);
      });

      // onceki taramada bulunan gorseli, cozulmus baglantiyi ve paylasim kodunu tasi
      const eskiler = new Map(eskiKayit.yazilar.map(y => [y.id, y]));
      for (const y of yeni) {
        const e = eskiler.get(y.id);
        if (!e) continue;
        if (!y.gorsel && e.gorsel) y.gorsel = e.gorsel;
        // beslemedeki küçük resim yerine daha önce bulunan büyük kopya kalsın; büyük kopyası olmadığı anlaşılan yeniden denenmesin
        if (e.gb === 1 && y.gorsel !== e.gorsel && buyukAdaylar(y.gorsel).includes(e.gorsel)) { y.gorsel = e.gorsel; y.gb = 1; }
        else if (e.gb && y.gorsel === e.gorsel) y.gb = e.gb;
        if (!y.ozet && e.ozet) y.ozet = e.ozet;
        if (e.zng) y.zng = 1;
        if (e.zng2) y.zng2 = 1;
        if (e.ytarih && !y.hz) { y.tarih = e.ytarih; y.ytarih = e.ytarih; }   // site haritasından gelen saat (hz) kendi kararını verdi
        if (e.ss) y.ss = 1;                                                     // sayfa saati bir kez düzeltildi (sayfaSaati)
        if (gnMi(y.link) && e.link && !gnMi(e.link)) y.link = e.link;
        if (e.czd) y.czd = e.czd;
        if (e.pay && !y.pay) y.pay = e.pay;
        if (e.sy) y.sy = 1;
        if (e.ara !== undefined && e.baslik === y.baslik) y.ara = e.ara;
      }

      // ilkGorulme: beslemesi tarih vermeyen kaynakta (Nikkei Asia) yeni yazı bir önceki taramayla bu tarama arasında çıkmıştır; tarihi o
      // aralığın başı sayılır. Tarama anı yazılınca kaynağın yazıları her seferinde akışın en üstüne oturuyordu. Nikkei aynı yazıyı başka
      // bölümün adresiyle yeniden koyuyor: başlığı arşivde olan yazı yeni sayılmaz, eski kaydının tarihi ve paylaşım kodu sürer.
      // Arşivdeki tarihsiz eski yazılara dokunulmaz.
      if (k.ilkGorulme && eskiler.size) {
        const eskiBas = new Map(eskiKayit.yazilar.map(y => [String(y.baslik).toLocaleLowerCase("tr").trim(), y]));
        const son = Date.parse(onceki.guncellendi || ""), an = new Date(son > Date.now() - 6*3600e3 && son < Date.now() ? son : Date.now()).toUTCString();
        for (const y of yeni) {
          if (y.tarih || eskiler.has(y.id)) continue;
          const e = eskiBas.get(String(y.baslik).toLocaleLowerCase("tr").trim());
          if (!e) { y.tarih = y.ytarih = an; continue; }
          for (const a of ["id", "link", "tarih", "ytarih", "pay", "gorsel", "gb", "ozet", "zng", "zng2", "ara", "yazar"]) if (e[a] !== undefined && e[a] !== "") y[a] = e[a];
        }
      }

      // beslemede özet ya da görsel yoksa yazının kendi sayfasından tamamla (her yazı için bir kez; Google Haberler sayfasını yorma)
      // özeti olmayanlar bir kez daha denenir (zng2): artık sayfanın ilk paragrafına da bakılıyor
      const eksik = yeni.filter(y => ((!y.gorsel && !y.zng) || (!y.ozet && !y.zng2)) && y.link && !gnMi(y.link)).slice(0, Math.max(0, Math.min(12, SAYFA_HAKKI)));
      SAYFA_HAKKI -= eksik.length;
      for (let i = 0; i < eksik.length; i += 4) {
        await Promise.all(eksik.slice(i, i + 4).map(async y => {
          const b = await sayfaBilgisi(y.link);
          if (b) {
            if (!y.gorsel && b.gorsel) y.gorsel = b.gorsel;
            if (!y.ozet && b.aciklama) y._sayfaOzeti = b.aciklama;
            if (gnMi(k.url) && !y.ytarih) yayinciSaati(y, b.yayin);
          }
          y.zng = 1; y.zng2 = 1;
        }));
      }
      // sitenin her sayfada aynı olan genel tanıtım cümlesi yazının özeti sayılmaz
      const sayac = new Map();
      for (const y of eksik) if (y._sayfaOzeti) sayac.set(y._sayfaOzeti, (sayac.get(y._sayfaOzeti) || 0) + 1);
      for (const y of eksik) {
        if (y._sayfaOzeti && sayac.get(y._sayfaOzeti) === 1) {
          const o = ozetDuzelt(y._sayfaOzeti, y.baslik, y.yazar);
          y.ozet = kisalt(o);
        }
        delete y._sayfaOzeti;
      }

      if (k.saatDuzelt && yol === "yedek") for (const y of yeni) y.sd = 1;

      // ayni yazi hem kendi adresinden hem yedek yoldan gelmisse tek kalsin
      const gelenler = new Set(yeni.map(y => y.id));
      const basliklar = new Set(yeni.map(y => y.baslik.toLocaleLowerCase("tr")));
      const birlesik = yeni.concat(eskiKayit.yazilar.filter(y =>
        !gelenler.has(y.id) && !basliklar.has(String(y.baslik).toLocaleLowerCase("tr")) && !copMu(y, k.ad) &&
        !(k.yalnizTurkce && ingilizceBaslik(y.baslik))));
      if (k.saatDuzelt) for (const y of birlesik) if (!y.sd) saatiDuzelt(y, k.saatDuzelt);
      for (const y of birlesik) { sayiBasligi(y); ahramKuyrugu(y, k.ad); { const e = kurumEki(y.baslik, k.ad); if (e && e[0].length >= 12) y.baslik = e[0]; } if (!y.pay) y.pay = payKodu(y); if (!y.yazar) { const a = onEkYazar(y.ozet); if (a) y.yazar = a; } y.ozet = ozetDuzelt(y.ozet, y.baslik, y.yazar); }
      const gorulen = new Set();
      const tekil = birlesik.filter(y => (gorulen.has(y.pay) ? false : (gorulen.add(y.pay), true)) && !ajansGurultusu(y, k));
      birlesik.length = 0; birlesik.push(...tekil);

      sonuc.kaynaklar[k.ad] = Object.assign({
        yazilar: arsivKes(ortakOzetleriAyikla(profilKumesiniAyikla(birlesik, k.ad)), k.tur, k.ucSaat),
        tarandi: new Date().toISOString(),
        durum: "tamam"
      }, yol === "yedek" ? { yol: "yedek" } : {}, (dil || eskiKayit.dil) ? { dil: dil || eskiKayit.dil } : {}, kimlikBilgisi);
      console.log(`✓ ${k.ad} — ${yeni.length} yeni, toplam ${birlesik.length}${yol === "yedek" ? " (yedek yoldan)" : ""}`);
    } catch (e) {
      for (const y of eskiKayit.yazilar) { sayiBasligi(y); ahramKuyrugu(y, k.ad); { const e = kurumEki(y.baslik, k.ad); if (e && e[0].length >= 12) y.baslik = e[0]; } if (!y.pay) y.pay = payKodu(y); if (!y.yazar) { const a = onEkYazar(y.ozet); if (a) y.yazar = a; } y.ozet = ozetDuzelt(y.ozet, y.baslik, y.yazar); }
      const gorulen = new Set();
      const yazilar = ortakOzetleriAyikla(profilKumesiniAyikla(eskiKayit.yazilar, k.ad).filter(y => !copMu(y, k.ad) && !ajansGurultusu(y, k) && (gorulen.has(y.pay) ? false : (gorulen.add(y.pay), true))));
      const h = hataSabri(eskiKayit, e.message, yazilar.length);
      BESLEME_DURUMU[k.ad] = { yol: "yok", asil: k.url, hata: e.message, ust: h.ust };
      sonuc.kaynaklar[k.ad] = Object.assign({
        yazilar,
        tarandi: eskiKayit.tarandi || null,
        durum: h.durum,
        ust: h.ust
      }, h.bekleyen ? { bekleyen: h.bekleyen } : {}, eskiKayit.dil ? { dil: eskiKayit.dil } : {}, kimlikBilgisi);
      console.log(`✗ ${k.ad} — ${e.message} (${eskiKayit.yazilar.length} eski yazi korundu; üst üste ${h.ust}. başarısız tarama${h.bekleyen ? ", okura henüz gösterilmiyor" : ""})`);
    }
  }

  let sira = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (sira < KAYNAKLAR.length) { const k = KAYNAKLAR[sira++]; await tek(k); }
  }));
  try { fs.writeFileSync(KESIF_DOSYA, JSON.stringify(KESIFLER, null, 1)); } catch (e) {}
  // her kaynağın bu taramada hangi yoldan geldiği ve kendi beslemesi açılmadıysa nedeni (asıl / yedek / keşif / yok)
  try { fs.writeFileSync("besleme-durumu.json", JSON.stringify({ tarih: new Date().toISOString(), kaynaklar: BESLEME_DURUMU }, null, 1)); } catch (e) {}
  const kesfedilen = Object.entries(KESIFLER).filter(([, v]) => v && v.url);
  if (kesfedilen.length) console.log(`Besleme keşfi: ${kesfedilen.length} sitenin beslemesi ana sayfasından bulundu`);

  // Uc aydan eski yazilar arsivden de cikar (tarihi olmayanlar kalir)
  let cikan = 0;
  for (const k of Object.values(sonuc.kaynaklar)) {
    const once = k.yazilar.length;
    k.yazilar = k.yazilar.filter(tazeMi);
    cikan += once - k.yazilar.length;
  }
  console.log(`\nUc aydan eski ${cikan} yazi arsivden cikarildi`);

  // Görseli eksik yazılar yayıncının haber site haritasından tamamlanır (Google Haberler çözücüsünden önce:
  // başlıktan eşleşen bağlantılar onun sınırlı hakkını harcamasın)
  try { console.log(`Kurum logosu: ${genelResimleriAyikla(sonuc, onceki)} yazıdan çıkarıldı`); } catch (e) { console.log("Kurum logosu ayıklama atlandı: " + e.message); }
  try { await haritaGorselleri(sonuc); } catch (e) { console.log("Haber site haritaları atlandı: " + e.message); }

  // Google Haberler baglantilarini yayincinin adresine cevir: butun kaynaklardan, en yeni yazilar once.
  // Okurun ilk gordugu yazilar once cozulur; eskiler sonraki taramalarda sirayla gelir.
  // Asıl adres bulununca yazının kendi sayfasından görseli de alınır.
  // Bütün kaynaklar: kendi beslemesi olmayanlar da, kendi beslemesine geçmeden önce Google'dan gelmiş eski yazılar da.
  const bekleyen = [];
  for (const k of Object.values(sonuc.kaynaklar)) for (const y of (k.yazilar || [])) if (gnMi(y.link) && (y.czd || 0) < 3) bekleyen.push(y);
  bekleyen.sort((a, b) => zaman(b) - zaman(a));
  let cozuldu = 0, gorselli = 0;
  for (const y of bekleyen) {
    if (gnCozulen >= GN_COZ_SINIRI) break;
    const a = await gnCoz(y.link);
    if (!a) { y.czd = (y.czd || 0) + 1; continue; }   // Google o an vermediyse sonraki taramalarda yeniden denenir; üç denemeden sonra bırakılır
    if (!y.pay) y.pay = payKodu(y);
    y.link = a; cozuldu++;
    if (!y.gorsel || !y.ytarih) {
      const b = await sayfaBilgisi(a);
      if (b && b.gorsel && !y.gorsel) { y.gorsel = b.gorsel; gorselli++; }
      if (b && !y.ytarih) yayinciSaati(y, b.yayin);
      y.zng = 1;
    }
  }
  console.log(`Google Haberler baglantisi: ${cozuldu} cozuldu (${gorselli} gorsel), ${gnCozulen} denendi, ${bekleyen.length - cozuldu} kaldi`);

  // Sayfasındaki yayın saati şaşan kaynaklar (sayfaSaati, 15 Aralık 2026): yazının kendi sayfasından alınan saat (ytarih) belirtilen
  // yoldaki yazılarda bir kez kaydırılır ve "ss" ile işaretlenir. Site haritasından gelen saat (hz) doğrudur, dokunulmaz.
  // Kaydırma saati ileriye taşıyacaksa sayfadaki saat düzelmiş demektir: kaydırılmaz.
  let sayfaSaatiKaydi = 0;
  for (const k of KAYNAKLAR) {
    const kayit = k.sayfaSaati && sonuc.kaynaklar[k.ad];
    if (!kayit) continue;
    for (const y of kayit.yazilar) {
      if (y.ss || y.hz || !y.ytarih || gnMi(y.link)) continue;
      let yol = ""; try { yol = new URL(y.link).pathname; } catch (e) { continue; }
      if (!yol.startsWith(k.sayfaSaati.yol)) continue;
      const d = tarihOku(y.ytarih);
      if (!d) continue;
      const t = d.getTime() + k.sayfaSaati.dakika * 60000;
      if (t <= Date.now() + 6e5) { y.tarih = y.ytarih = new Date(t).toUTCString(); sayfaSaatiKaydi++; }
      y.ss = 1;
    }
  }
  if (sayfaSaatiKaydi) console.log(`Sayfa saati düzeltildi: ${sayfaSaatiKaydi} yazı`);

  // Ajans gürültüsü: çözülen bağlantının yolu da görüldükten sonra son eleme
  let gurultu = 0, bolum = 0;
  for (const k of KAYNAKLAR) {
    const kayit = sonuc.kaynaklar[k.ad];
    if (!kayit) continue;
    // Guardian'ın bölüm sayfası: çözülen adres tarihsizse bu taramada çıkar (bütün Guardian kaynakları, 13 Aralık 2026)
    const once0 = kayit.yazilar.length;
    kayit.yazilar = kayit.yazilar.filter(y => !guardianBolumu(y, k.ad));
    bolum += once0 - kayit.yazilar.length;
    kayit.yazilar = kayit.yazilar.filter(y => !kaynakElemesi(y, k));
    if (k.tur !== "ajans") continue;
    const once = kayit.yazilar.length;
    kayit.yazilar = kayit.yazilar.filter(y => !ajansGurultusu(y, k));
    gurultu += once - kayit.yazilar.length;
  }
  console.log(`Ajans gürültüsü: ${gurultu} yazı çözülen adresine göre ayıklandı; Guardian bölüm sayfası: ${bolum}`);

  // Sitesi sunucuya kapalı, beslemesi fotoğrafsız kaynaklar: görsel yayının kendi Bluesky kartından
  try { await blueskyGorselleri(sonuc); } catch (e) { console.log("Bluesky görselleri atlandı: " + e.message); }

  try { genelResimleriAyikla(sonuc, onceki); } catch (e) {}      // sonradan bulunan resimler için bir kez daha
  try { await gorselleriBuyut(sonuc); } catch (e) { console.log("Görsel büyütme atlandı: " + e.message); }

  try { numaraSirasi(sonuc); } catch (e) { console.log("Numara sırası atlandı: " + e.message); }

  try { await aramaKarsiliklari(sonuc); } catch (e) { console.log("Türkçe arama karşılığı atlandı: " + e.message); }

  // Yazilar orijinal dilinde kalir; onceki bir surumden kalan ceviri alanlari varsa temizle
  for (const k of Object.values(sonuc.kaynaklar))
    for (const y of k.yazilar) { delete y.baslikTr; delete y.ozetTr; delete y.dil; varlikTemizle(y); y.ozet = ozetDuzelt(y.ozet, y.baslik); }

  try { await hazirCeviriler(sonuc, onceki); } catch (e) { console.log("Hazır Türkçe çeviri atlandı: " + e.message); }

  fs.writeFileSync("akis.json", JSON.stringify(sonuc));
  // Küçük akış: kaynak başına en yeni 8 yazı, arama alanı olmadan (~1 MB). Uygulama önce bunu alır, ekran hemen dolar;
  // tam arşiv (akis.json) arkadan iner.
  const kucuk = { ...sonuc, kaynaklar: Object.fromEntries(Object.entries(sonuc.kaynaklar).map(([ad, k]) =>
    [ad, { ...k, yazilar: (k.yazilar || []).slice().sort((a, b) => zaman(b) - zaman(a)).slice(0, 8).map(({ ara, ...y }) => y) }])) };
  fs.writeFileSync("akis-son.json", JSON.stringify(kucuk));
  const toplam = Object.values(sonuc.kaynaklar).reduce((n, k) => n + k.yazilar.length, 0);
  console.log(`\nakis.json yazıldı — ${toplam} yazı`);
  try { otagYaz(sonuc); } catch (e) { console.log("Otağ atlandı: " + e.message); }
  try { kucugeOtagEkle(kucuk, sonuc); } catch (e) { console.log("Küçük akışa Otağ eklenemedi: " + e.message); }

  try { DONUSTURME = await donusturmeDurumu(); } catch (e) { console.log("Paylaşım görseli denemesi atlandı: " + e.message); }
  try { await bskyDonusumDene(sonuc); } catch (e) { BSKY_DONUSUR = false; }
  try { await resimSiteleriniDene(sonuc); } catch (e) { console.log("Mühür denetimi atlandı: " + e.message); }
  paylasimSayfalariniYaz(sonuc);
  try { await tefekkurKartlari(); } catch (e) { console.log("Tefekkür kartları atlandı: " + e.message); }
  siteDosyalari(onceki.taban || PAGES_ADRESI);
})();

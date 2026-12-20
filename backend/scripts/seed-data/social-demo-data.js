/* Gedikpascha Social — seed data (replace with API responses in production) */
window.GP_DATA = (function () {
  const U = (id, w = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

  const users = [
    { id: "u1", name: "Deniz Kaya", handle: "denizvintage", avatar: "1494790108377-be9c29b29330", verified: true, city: "Kadıköy, İstanbul", bio: "90'lar vintage & denim avcısı 👖 Her gün kargo.", followers: 12400, following: 312, rating: 4.9, sales: 842, top: true, joined: 2023 },
    { id: "u2", name: "Mert Aslan", handle: "mert.sneakers", avatar: "1507003211169-0a1dd7228f2d", verified: true, city: "Beşiktaş, İstanbul", bio: "Orijinal sneaker, faturalı. Takasa açığım 🔁", followers: 28100, following: 190, rating: 4.8, sales: 1290, top: true, joined: 2022 },
    { id: "u3", name: "Zeynep Ak", handle: "zeynepcloset", avatar: "1438761681033-6461ffad8d80", verified: false, city: "Çankaya, Ankara", bio: "Dolabımı sadeleştiriyorum ✨ Az giyilmiş parçalar.", followers: 3200, following: 540, rating: 4.7, sales: 96, top: false, joined: 2024 },
    { id: "u4", name: "Can Demir", handle: "candemirstudio", avatar: "1500648767791-00dcc994a43e", verified: true, city: "Karaköy, İstanbul", bio: "El yapımı deri çanta ve aksesuar atölyesi.", followers: 9800, following: 88, rating: 5.0, sales: 610, top: true, joined: 2023 },
    { id: "u5", followsMe: true, name: "Ayşe Tan", handle: "aysetan", avatar: "1534528741775-53994a69daeb", verified: false, city: "Alsancak, İzmir", bio: "Yazlık elbiseler ve keten koleksiyonu 🌿", followers: 5600, following: 410, rating: 4.6, sales: 204, top: false, joined: 2024 },
    { id: "u6", name: "Emre Güneş", handle: "emregunes", avatar: "1506794778202-cad84cf45f1d", verified: false, city: "Nilüfer, Bursa", bio: "Teknoloji ve saat meraklısı ⌚", followers: 2100, following: 260, rating: 4.5, sales: 58, top: false, joined: 2025 },
    { id: "u7", name: "Selin Arı", handle: "selinari", avatar: "1544005313-94ddf0286df2", verified: true, city: "Bakırköy, İstanbul", bio: "Stil danışmanı • Haftalık canlı drop 🔴 Perşembe 21:00", followers: 41300, following: 620, rating: 4.9, sales: 1530, top: true, joined: 2022 },
    { id: "u8", name: "Ece Yıldız", handle: "eceyildiz", avatar: "1517841905240-472988babdf9", verified: false, city: "Acıbadem, İstanbul", bio: "Ayakkabı koleksiyonum satışta 👠", followers: 1800, following: 330, rating: 4.4, sales: 41, top: false, joined: 2025 },
    // Kişisel (ticari olmayan) hesaplar: satış yapmaz, sadece paylaşır
    { id: "u9", name: "Burak Öz", handle: "burak.oz", avatar: "1522075469751-3a6694fb2f61", verified: false, city: "Kadıköy, İstanbul", bio: "Dağ, kamp, bisiklet. Hafta sonları şehirden kaçıyorum.", followers: 3480, following: 402, rating: 0, sales: 0, top: false, joined: 2023, personal: true },
    { id: "u10", name: "Nazlı Er", handle: "nazli.er", avatar: "1531123897727-8f129e1688ce", verified: false, city: "Moda, İstanbul", bio: "Kahve, kedi, kitap. Bir de pazar sabahları.", followers: 1920, following: 610, rating: 0, sales: 0, top: false, joined: 2024, personal: true },
    { id: "u11", name: "Kerem Aydın", handle: "keremaydin", avatar: null, verified: false, city: "Karşıyaka, İzmir", bio: "Gezdiğim yerler ve yediklerim. Tavsiye sorun, cevaplarım.", followers: 860, following: 290, rating: 0, sales: 0, top: false, joined: 2025, personal: true },
  ];

  // [id, title, brand, category, gender, price, oldPrice, img, alt imgs, source, seller, size, color, condition, flags]
  const P = [
    ["p1", "Vintage denim ceket", "Levi's", "Giyim", "Unisex", 1250, 1600, "1576995853123-5a10305d93c0", ["1541099649105-f69ad21f3246"], "post", "u1", "M", "Mavi", "Çok iyi", { offers: 1, swap: 1, shipsToday: 1 }],
    ["p2", "Air Max kırmızı koşu ayakkabısı", "Nike", "Ayakkabı", "Erkek", 3450, 4200, "1542291026-7eec264c27ff", ["1595950653106-6c9ebd614d3a"], "reel", "u2", "42", "Kırmızı", "Yeni, etiketli", { offers: 1, flash: 1 }],
    ["p3", "Hakiki deri omuz çantası", "Gedik Atölye", "Çanta", "Kadın", 2150, 2600, "1548036328-c9fa89d128fa", ["1591561954557-26941169b49e"], "live", "u4", null, "Camel", "Yeni, etiketli", { shipsToday: 1 }],
    ["p4", "Keten yazlık elbise", "Mango", "Giyim", "Kadın", 890, null, "1594633312681-425c7b97ccd1", ["1515886657613-9f3515b0c78f"], "listing", "u5", "S", "Beyaz", "Çok iyi", { offers: 1 }],
    ["p5", "Kablosuz kulak üstü kulaklık", "Sony", "Teknoloji", "Unisex", 1990, 2490, "1505740420928-5e560c06d30e", [], "listing", "u6", null, "Siyah", "İyi", { offers: 1, swap: 1 }],
    ["p6", "Klasik güneş gözlüğü", "Ray-Ban", "Aksesuar", "Unisex", 1450, null, "1572635196237-14b3f281503f", [], "post", "u7", null, "Siyah", "Yeni, etiketli", { shipsToday: 1 }],
    ["p7", "Minimal kol saati", "Daniel Wellington", "Aksesuar", "Unisex", 2780, 3300, "1523275335684-37898b6baf30", [], "reel", "u6", null, "Altın", "Çok iyi", { swap: 1 }],
    ["p8", "Beyaz-yeşil sneaker", "Nike", "Ayakkabı", "Unisex", 2250, null, "1600185365483-26d7a4cc7519", ["1560769629-975ec94e6a86"], "post", "u2", "41", "Beyaz", "Çok iyi", { offers: 1, swap: 1 }],
    ["p9", "Siyah deri biker ceket", "Zara", "Giyim", "Kadın", 1890, 2400, "1551028719-00167b16eac5", [], "live", "u7", "M", "Siyah", "Çok iyi", { flash: 1, shipsToday: 1 }],
    ["p10", "Pembe mini çanta", "Mango", "Çanta", "Kadın", 690, 850, "1584917865442-de89df76afd3", [], "post", "u3", null, "Pembe", "Yeni, etiketli", { offers: 1 }],
    ["p11", "Straight fit kot pantolon", "Levi's", "Giyim", "Erkek", 980, null, "1542272604-787c3835535d", [], "listing", "u1", "L", "Mavi", "İyi", { swap: 1 }],
    ["p12", "Bomber ceket", "Adidas", "Giyim", "Erkek", 1650, 1990, "1591047139829-d91aecb6caea", [], "reel", "u2", "L", "Yeşil", "Çok iyi", { offers: 1, shipsToday: 1 }],
    ["p13", "Stiletto topuklu ayakkabı", "Vakko", "Ayakkabı", "Kadın", 1750, 2900, "1543163521-1bf539c55dd2", [], "listing", "u8", "38", "Siyah", "Çok iyi", { offers: 1, flash: 1 }],
    ["p14", "Retro basketbol ayakkabısı", "Nike", "Ayakkabı", "Erkek", 4800, null, "1595950653106-6c9ebd614d3a", ["1542291026-7eec264c27ff"], "live", "u2", "43", "Kırmızı", "Yeni, etiketli", { swap: 1 }],
    ["p15", "Oversize hoodie seti", "Adidas", "Giyim", "Unisex", 1190, 1400, "1556905055-8f358a7a47b2", [], "post", "u3", "M", "Gri", "Çok iyi", { offers: 1 }],
    ["p16", "Günlük koşu ayakkabısı", "Adidas", "Ayakkabı", "Unisex", 1350, null, "1560769629-975ec94e6a86", [], "listing", "u8", "39", "Beyaz", "İyi", { shipsToday: 1 }],
    ["p17", "Deri sırt çantası", "Gedik Atölye", "Çanta", "Unisex", 2450, null, "1591561954557-26941169b49e", [], "post", "u4", null, "Camel", "Yeni, etiketli", { offers: 1 }],
    ["p18", "Canvas sneaker", "Converse", "Ayakkabı", "Unisex", 950, 1200, "1525507119028-ed4c629a60a3", [], "reel", "u1", "40", "Beyaz", "Çok iyi", { swap: 1, shipsToday: 1 }],
    // "Bende de var": aynı ürünü başka kişiler de satıyor (sameAs = asıl ürün)
    ["p19", "Retro basketbol ayakkabısı", "Nike", "Ayakkabı", "Erkek", 4200, null, "1542291026-7eec264c27ff", [], "listing", "u6", "43", "Kırmızı", "Çok iyi", { offers: 1, sameAs: "p14" }],
    ["p20", "Retro basketbol ayakkabısı", "Nike", "Ayakkabı", "Erkek", 3900, 4400, "1595950653106-6c9ebd614d3a", [], "listing", "u8", "42", "Kırmızı", "İyi", { offers: 1, swap: 1, sameAs: "p14" }],
    ["p21", "Siyah deri biker ceket", "Zara", "Giyim", "Kadın", 1450, null, "1551028719-00167b16eac5", [], "listing", "u5", "S", "Siyah", "İyi", { offers: 1, sameAs: "p9" }],
    ["p22", "Vintage denim ceket", "Levi's", "Giyim", "Unisex", 1100, null, "1541099649105-f69ad21f3246", [], "listing", "u3", "L", "Mavi", "İyi", { swap: 1, sameAs: "p1" }],
    // v33 · Ayakkabı çeşitliliği: bot, klasik/loafer, sandalet (Tür filtresi zenginleşsin)
    ["p23", "Kahverengi deri bağcıklı bot", "Timberland", "Ayakkabı", "Erkek", 2650, 3200, "1449505278894-297fdb3edbc1", [], "listing", "u1", "43", "Kahverengi", "Çok iyi", { offers: 1, swap: 1 }],
    ["p24", "Siyah combat bot", "Dr. Martens", "Ayakkabı", "Kadın", 2900, null, "1558769132-92e717d613cd", [], "listing", "u7", "38", "Siyah", "Çok iyi", { offers: 1, shipsToday: 1 }],
    ["p25", "Süet chukka bot", "Clarks", "Ayakkabı", "Erkek", 1850, 2300, "1510356466913-16752a2a3639", [], "listing", "u6", "42", "Camel", "İyi", { swap: 1 }],
    ["p26", "Klasik deri loafer", "Hotiç", "Ayakkabı", "Erkek", 1450, null, "1517137931843-463a3930961c", [], "listing", "u4", "42", "Kahverengi", "Yeni, etiketli", { offers: 1 }],
    ["p27", "Deri düz sandalet", "Mango", "Ayakkabı", "Kadın", 650, 890, "1569397693033-30aef347a4cb", [], "listing", "u5", "37", "Siyah", "Çok iyi", { offers: 1, shipsToday: 1 }],
    // v35 · Dış giyimde ceket dışı tür (fotoğraf projede trençkot olarak zaten kullanılıyor)
    ["p28", "Vintage bej trençkot", "Mango", "Giyim", "Kadın", 1350, 1700, "1434389677669-e08b4cac3105", [], "listing", "u1", "M", "Bej", "İyi", { offers: 1, swap: 1 }],
  ];
  const now = Date.now();
  // Bir sonraki belirli gün ve saat (ör. Perşembe 21:00) — canlı yayın planları gece yarısına düşmesin
  const nextAt = (wd, h) => { const d = new Date(now); d.setHours(h, 0, 0, 0); let add = (wd - d.getDay() + 7) % 7; if (add === 0 && d.getTime() <= now) add = 7; d.setDate(d.getDate() + add); return d.getTime(); };
  const AFF = { p2: 6, p3: 8, p9: 7, p14: 5, p17: 8, p12: 6 };
  const products = P.map((r, i) => ({
    id: r[0], title: r[1], brand: r[2], category: r[3], gender: r[4], price: r[5], oldPrice: r[6],
    images: [U(r[7]), ...r[8].map(x => U(x))], thumb: U(r[7], 400), source: r[9], sellerId: r[10],
    size: r[11], color: r[12], condition: r[13],
    offers: !!r[14].offers, swap: !!r[14].swap, flash: !!r[14].flash, shipsToday: !!r[14].shipsToday, sameAs: r[14].sameAs || null,
    flashEnds: r[14].flash ? now + (2 + i % 5) * 3.6e6 + 17 * 6e4 : null, // flash fırsat bitiş zamanı
    aff: AFF[r[0]] || 0, // "Tanıt, kazan" komisyonu (%)
    likes: 30 + ((i * 97) % 900), views: 400 + i * 131, createdAt: now - (4 * 24 + i * 7) * 3.6e6, /* v29: en yeni ilan da 4 gün önce (görüntülenme ve fiyat düşüşüyle tutarlı) */ stock: r[13] === "Yeni, etiketli" ? 1 + (i % 3) : 1,
    description: "Orijinal ürün, fotoğraflar gerçek çekimdir. Kusur yoktur, detaylı ölçü için mesaj atabilirsiniz. Aynı gün kargo seçeneği mevcuttur.",
  }));
  // v24 · Profili gizli satış: Ece bu iki ilanda profilini göstermiyor (alıcı satıcının profiline geçemez)
  products.forEach(p => { if (p.id === "p16" || p.id === "p20") p.hidden = true; });
  // Gizli satışların puanı ayrı tutulur; profildeki satış sayısına karışmaz
  const swapRep = { u3: { rating: 4.8, n: 7, verified: true }, u8: { rating: 4.6, n: 3, verified: true } };
  const anonRep = { u3: { rating: 4.7, n: 9, sales: 14, reviews: [["Ece", 5, "Temiz paketlenmişti, anlatıldığı gibi."], ["Kaan", 4, "Kargo bir gün gecikti ama ürün sorunsuz."]] }, u8: { rating: 4.8, n: 6, sales: 7, reviews: [["Melis", 5, "Ürün anlatıldığı gibi, aynı gün kargoya verdi."], ["Onur", 5, "Kutusuyla geldi, çok temiz."], ["Selin", 4, "Biraz geç cevap verdi ama ürün çok iyi."]] } };

  const posts = [
    { id: "po1", userId: "u1", img: U("1515886657613-9f3515b0c78f", 1000), caption: "Pazar sabahı kombini ☕ Ceket 90'lardan, orijinal Levi's. Beden M, omuz 46 cm. #vintage #denim", productIds: ["p1", "p11"], likes: 312, time: now - 2 * 3.6e6, comments: [["u3", "Bu ceket efsane 😍"], ["u5", "Takas düşünür müsün?"]] },
    { id: "po2", userId: "u2", img: U("1600185365483-26d7a4cc7519", 1000), caption: "Yeni gelenler rafta 👟 Hepsi faturalı ve kutulu. Takas tekliflerine açığım. #sneakers #takas", productIds: ["p8", "p14"], nfsIds: ["n2"], likes: 1204, time: now - 5 * 3.6e6, comments: [["u6", "42 numara var mı?"], ["u8", "Fiyatlar çok iyi"]] },
    { id: "po3", userId: "u7", img: U("1539109136881-3be0616acf4b", 1000), caption: "Perşembe 21:00 canlı drop'ta bu parçalar var 🔴 Hatırlatıcı kurmayı unutmayın! #stil #canlı", productIds: ["p9", "p6"], nfsIds: ["n1"], likes: 2890, time: now - 9 * 3.6e6, comments: [["u1", "Biker ceket 🔥"]] },
    { id: "po4", userId: "u4", img: U("1548036328-c9fa89d128fa", 1000), caption: "Atölyeden yeni çıktı. Bitkisel tabaklanmış deri, el dikişi. Sınırlı sayıda. #elyapımı #deri", productIds: ["p3", "p17"], likes: 640, time: now - 26 * 3.6e6, comments: [] },
    { id: "po5", userId: "u3", img: U("1490481651871-ab68de25d43d", 1000), caption: "Dolap temizliği başladı ✨ Her şey 1.000₺ altında, hepsi az giyildi. #ikinciel #dolaptemizliği", productIds: ["p10", "p15"], likes: 178, time: now - 30 * 3.6e6, comments: [["u7", "Çok tatlı parçalar"]] },
    { id: "pp1", userId: "u9", personal: true, imgs: [U("1506905925346-21bda4d32df4", 1000), U("1469474968028-56623f02e42e", 1000), U("1501785888041-af3ef285b470", 1000)], location: "Kaçkar Dağları, Rize", caption: "3 gün, 42 km, hiç sinyal yok. Kafa dinlemek tam olarak böyle bir şey. Son fotoğraftaki göl için 2 saat tırmandık, değdi. #kamp #doğa #kaçkar", productIds: [], likes: 486, time: now - 1 * 3.6e6, comments: [["u10", "Bu göl gerçek mi 😍"], ["u11", "Rotayı paylaşır mısın?"], ["u9", "@keremaydin mesaj attım"]] },
    { id: "pp2", userId: "u10", personal: true, imgs: [U("1495474472287-4d71bcdd2085", 1000), U("1511920170033-f8396924c348", 1000)], location: "Moda, Kadıköy", caption: "Pazar kahvesi. Sizce hangisi daha güzel, 1 mi 2 mi?", productIds: [], likes: 231, time: now - 3 * 3.6e6, comments: [["u9", "Kesin 2"], ["u3", "1, köpüğüne bak"]] },
    { id: "pp3", userId: "u11", personal: true, text: "Bugün ilk kez ikinci el bir bisiklet aldım. Sahibi bir de tamir çantası hediye etti, üstüne yarım saat nasıl bakım yapacağımı anlattı. İnsanlar hâlâ güzel.", bg: "linear-gradient(135deg,#1f3b73,#5b3a8c)", productIds: [], likes: 1203, time: now - 4 * 3.6e6, comments: [["u10", "Ne güzel bir hikaye"], ["u1", "Bu platformun olayı bu işte"]] },
    { id: "pp4", userId: "u10", personal: true, imgs: [U("1514888286974-6c03e2ca1dba", 1000)], location: "Moda, Kadıköy", caption: "Evin gerçek sahibi, kirayı da o belirliyor.", productIds: [], likes: 612, hideLikes: true, time: now - 7 * 3.6e6, comments: [["u9", "Patron geldi"]] },
    { id: "pp5", userId: "u11", personal: true, imgs: [U("1507525428034-b723cf961d3e", 1000), U("1504674900247-0877df9cc836", 1000)], location: "Kaş, Antalya", caption: "Kaş'tan kalanlar: sabah denizi, akşam balığı. Önerilerinizi bekliyorum, haftaya yine gidiyorum.", productIds: [], likes: 344, time: now - 20 * 3.6e6, comments: [] },
    { id: "pp6", userId: "u9", personal: true, audience: "close", imgs: [U("1517849845537-4d257902454a", 1000)], location: "Caddebostan sahil", caption: "Sabah koşusu partnerim yine benden hızlıydı.", productIds: [], likes: 97, time: now - 28 * 3.6e6, comments: [] },
    { id: "po6", userId: "u5", img: U("1529139574466-a303027c1d8b", 1000), caption: "Keten sezonu kapanmadan 🌿 Beden S, bir kez giyildi. #yazlık #keten", productIds: ["p4"], likes: 421, time: now - 50 * 3.6e6, comments: [] },
  ];

  const reels = [
    { id: "r1", userId: "u2", img: U("1595950653106-6c9ebd614d3a", 900), caption: "Kutu açılışı: Retro basketbol 🔥", productId: "p14", likes: 5400, comments: 212 },
    { id: "r2", userId: "u7", img: U("1515886657613-9f3515b0c78f", 900), caption: "1 ceket, 3 kombin 👀", productId: "p9", likes: 12800, comments: 640 },
    { id: "r3", userId: "u4", img: U("1591561954557-26941169b49e", 900), caption: "Bir çanta nasıl dikilir? Atölyeden 60 saniye", productId: "p17", likes: 3100, comments: 98 },
    { id: "r4", userId: "u6", img: U("1523275335684-37898b6baf30", 900), caption: "Minimal saat, maksimum stil ⌚", productId: "p7", likes: 980, comments: 31 },
    { id: "r5", userId: "u1", img: U("1558769132-cb1aea458c5e", 900), caption: "Vintage rafında bugün ne var?", productId: "p1", likes: 2200, comments: 77 },
    { id: "r6", userId: "u3", img: U("1490481651871-ab68de25d43d", 900), caption: "Dolap temizliği: 5 parça, hepsi 1.000₺ altı", productId: "p15", likes: 640, comments: 22 },
    { id: "r7", userId: "u8", img: U("1543163521-1bf539c55dd2", 900), caption: "Bir kez giydim, kutusunda duruyor", productId: "p13", likes: 410, comments: 18 },
    // Kişisel (ticari olmayan) videolar: ürün kartı yok
    { id: "r9", userId: "u9", img: U("1506905925346-21bda4d32df4", 900), caption: "Zirveye son 200 metre, nefes nefese #kamp", likes: 4100, comments: 188, personal: true },
    { id: "r10", userId: "u10", img: U("1514888286974-6c03e2ca1dba", 900), caption: "Kedim sabah 6'da beni böyle uyandırıyor", likes: 9800, comments: 402, personal: true },
    { id: "r11", userId: "u11", img: U("1507525428034-b723cf961d3e", 900), caption: "Kaş'ta 1 gün: sabah denizi, öğlen dalış, akşam balık", likes: 2600, comments: 97, personal: true },
    { id: "r13", userId: "u10", img: U("1495474472287-4d71bcdd2085", 900), caption: "Evde latte art denemesi, 14. deneme", likes: 3300, comments: 150, personal: true },
    { id: "r14", userId: "u11", img: U("1504674900247-0877df9cc836", 900), caption: "İzmir'de 50 liraya doyduğum 3 yer", likes: 7200, comments: 530, personal: true },
    { id: "r15", userId: "u9", img: U("1501785888041-af3ef285b470", 900), caption: "Göle ilk dalış, su 9 derece", likes: 2900, comments: 120, personal: true },
    { id: "r16", userId: "u10", img: U("1511920170033-f8396924c348", 900), caption: "Moda'da en sevdiğim köşe", likes: 1800, comments: 44, personal: true },
    { id: "r12", userId: "u9", img: U("1517849845537-4d257902454a", 900), caption: "Köpeğimle sabah koşusu, 10 km. Ayakkabılar @mert.sneakers'tan", productId: "p2", collab: true, likes: 1500, comments: 64 },
    { id: "r8", userId: "u2", img: U("1600185365483-26d7a4cc7519", 900), caption: "Orijinal mi değil mi? 4 adımda kontrol", productId: "p8", likes: 8700, comments: 356 },
  ];
  // Videodan satın alanlar (sosyal kanıt) ve video yorumları
  const reelSold = { r1: 38, r2: 112, r3: 21, r4: 9, r5: 44, r6: 12, r7: 3, r8: 57, r12: 14 };
  reels.forEach(r => r.sold = reelSold[r.id] || 0);
  const reelComments = {
    r1: [["u6", "43 var mı?"], ["u8", "Kutusu orijinal mi?"], ["u1", "Bende de aynısı var, 43 numara"]],
    r2: [["u3", "Üçüncü kombin çok iyi"], ["u5", "Ceket bedeni M mi?"], ["u1", "Canlıda tekrar olur mu?"]],
    r3: [["u7", "Emeğine sağlık"], ["u3", "Sipariş üzerine yapıyor musun?"]],
    r4: [["u2", "Kayışı değişiyor mu?"]],
    r5: [["u3", "Denim ceketi aldım, çok memnunum"], ["u5", "Takasa açık mı?"]],
    r6: [["u1", "Hoodie hâlâ var mı?"]],
    r7: [["u5", "Ayak tabanı rahat mı?"]],
    r9: [["u11", "Hangi rota bu?"], ["u10", "Manzara inanılmaz"]],
    r10: [["u9", "Patron uyandı"], ["u3", "Benimki de aynısı"]],
    r11: [["u9", "Dalış okulu önerir misin?"]],
    r12: [["u2", "Teşekkürler, tam 42 numara 👟"], ["u11", "Ayakkabı rahat mı?"]],
    r8: [["u6", "Çok faydalı oldu"], ["u1", "Sırada Jordan olsun"], ["u3", "Kaydettim"]],
  };

  // Satılık olmayan, sadece etiketlenmiş parçalar ("Satışa çıkınca haber ver")
  const nfs = [
    { id: "n1", ownerId: "u7", title: "Bej trençkot", brand: "Burberry", img: U("1434389677669-e08b4cac3105", 600), waiting: 23, offersOpen: true },
    { id: "n2", ownerId: "u2", title: "Jordan 1 (koleksiyon)", brand: "Nike", img: U("1542291026-7eec264c27ff", 600), waiting: 41, offersOpen: false },
  ];

  // Takas kuralları: herkes kendi takas tercihini belirler (varsayılan kapalı)
  const swapPrefs = {
    u1: { open: true, who: "followers", minRatio: 0.7, cats: [] },
    u2: { open: true, who: "all", minRatio: 0.8, cats: ["Ayakkabı"] },
    u3: { open: true, who: "all", minRatio: 0.5, cats: [] },
    u4: { open: false },
    u5: { open: false },
    u6: { open: true, who: "all", minRatio: 0.4, cats: [] },
    u7: { open: false },
    u8: { open: true, who: "all", minRatio: 0.6, cats: ["Ayakkabı", "Çanta"] },
  };

  // Satıcı kuponları (TikTok Shop tarzı "kupon topla")
  const sellerCoupons = {
    u2: { code: "MERT150", amt: 150, min: 2000 },
    u7: { code: "SELIN100", amt: 100, min: 1000 },
    u1: { code: "DENIZ75", amt: 75, min: 750 },
    u4: { code: "ATOLYE200", amt: 200, min: 2500 },
  };

  const lives = [
    { id: "l1", hostId: "u2", title: "Sneaker drop: nadir modeller", img: U("1560769629-975ec94e6a86", 900), viewers: 842, topic: "Sneaker", productIds: ["p14", "p8", "p2"], status: "live", sold: { p14: 2, p2: 1 } },
    { id: "l2", hostId: "u4", title: "Atölye satışı: deri çantalar", img: U("1591561954557-26941169b49e", 900), viewers: 215, topic: "Aksesuar", productIds: ["p3", "p17"], status: "live", sold: { p3: 1 } },
    { id: "l3", hostId: "u7", title: "Perşembe stil drop'u", img: U("1539109136881-3be0616acf4b", 900), startsAt: nextAt(4, 21), topic: "Moda", productIds: ["p9", "p6"], status: "scheduled" },
    { id: "l4", hostId: "u1", title: "Vintage pazar akşamı", img: U("1558769132-cb1aea458c5e", 900), startsAt: nextAt(0, 20), topic: "Vintage", productIds: ["p1", "p11"], status: "scheduled" },
    { id: "l5", hostId: "u5", title: "Keten koleksiyonu tanıtımı", img: U("1594633312681-425c7b97ccd1", 900), views: 3100, topic: "Moda", productIds: ["p4"], status: "replay" },
  ];

  // Takas ilanları: "want" = karşılığında kabul edilen ürün şartı (kategori, tür, beden/numara, değer aralığı, en düşük durum)
  const swaps = [
    { id: "s1", userId: "u3", title: "Zara trençkot", img: U("1434389677669-e08b4cac3105", 600), value: 900, category: "Giyim", type: "Trençkot", size: "S", cond: "Çok iyi", createdAt: now - 3.6e6,
      want: { cats: ["Çanta", "Ayakkabı"], types: [], sizes: [], min: 600, max: 1400, cond: "İyi" } },
    { id: "s2", userId: "u8", title: "Stiletto topuklu", img: U("1543163521-1bf539c55dd2", 600), value: 1750, category: "Ayakkabı", type: "Topuklu", size: "38", cond: "Çok iyi", createdAt: now - 4 * 3.6e6,
      want: { cats: ["Ayakkabı"], types: ["Sneaker"], sizes: ["39"], min: 1200, max: 2500, cond: "Çok iyi" } },
    { id: "s3", userId: "u6", title: "Kablosuz kulaklık", img: U("1505740420928-5e560c06d30e", 600), value: 1990, category: "Elektronik", type: "Kulaklık", size: null, cond: "İyi", createdAt: now - 20 * 3.6e6,
      want: { cats: ["Elektronik", "Aksesuar"], types: ["Akıllı saat", "Saat", "Gözlük"], sizes: [], min: 800, max: 3000, cond: "İyi" } },
    { id: "s4", userId: "u1", title: "Canvas sneaker", img: U("1525507119028-ed4c629a60a3", 600), value: 950, category: "Ayakkabı", type: "Sneaker", size: "40", cond: "Çok iyi", createdAt: now - 30 * 3.6e6,
      want: { cats: ["Giyim"], types: ["Ceket"], sizes: ["S", "M", "L"], min: 700, max: 2000, cond: "İyi" } },
    { id: "s5", userId: "u2", title: "Beyaz-yeşil sneaker", img: U("1600185365483-26d7a4cc7519", 600), value: 2250, category: "Ayakkabı", type: "Sneaker", size: "41", cond: "Çok iyi", createdAt: now - 40 * 3.6e6,
      want: { cats: ["Ayakkabı"], types: ["Sneaker"], sizes: ["43"], min: 1800, max: 4000, cond: "Çok iyi" } },
    { id: "s6", userId: "u6", title: "Minimal kol saati", img: U("1523275335684-37898b6baf30", 600), value: 2780, category: "Aksesuar", type: "Saat", size: null, cond: "Çok iyi", createdAt: now - 60 * 3.6e6,
      want: { cats: ["Elektronik"], types: ["Kulaklık"], sizes: [], min: 1500, max: 3500, cond: "İyi" } },
    { id: "s7", userId: "u3", hidden: true, title: "125cc scooter, 2021", img: U("1558981806-ec527fa84c39", 600), value: 38000, category: "Motosiklet", type: "Scooter", size: null, cond: "İyi", createdAt: now - 2 * 3.6e6,
      want: { cats: ["Bisiklet"], types: [], sizes: [], min: 12000, max: 40000, cond: "İyi" } },
    { id: "s8", userId: "u5", title: "Deri babet", img: U("1543163521-1bf539c55dd2", 600), value: 700, category: "Ayakkabı", type: "Babet", size: "37", cond: "Çok iyi", createdAt: now - 6 * 3.6e6,
      want: { cats: ["Ayakkabı"], types: [], sizes: ["37"], min: 400, max: 1200, cond: "İyi" } },
    { id: "s9", userId: "u1", title: "Naked motosiklet 250cc", img: U("1449426468159-d96dbf08f19f", 600), value: 95000, category: "Motosiklet", type: "Naked", size: null, cond: "Çok iyi", createdAt: now - 26 * 3.6e6,
      want: { cats: ["Motosiklet"], types: ["Enduro"], sizes: [], min: 80000, max: 130000, cond: "Çok iyi" } },
  ];


  const me = { id: "me", name: "Elif Yılmaz", handle: "elifstyle", avatar: "1529139574466-a303027c1d8b", verified: false, city: "Üsküdar, İstanbul", bio: "Vintage & ikinci el moda 🧥 Takasa açığım 🔁", followers: 1208, following: 341, rating: 4.9, sales: 37, joined: 2024 };
  const closet = [
    { id: "c1", hidden: true, cat: "Giyim", type: "Kazak & Hırka", cond: "Çok iyi", title: "Krem triko kazak", img: U("1434389677669-e08b4cac3105", 600), price: 650, size: "M", status: "sale" },
    { id: "c2", cat: "Giyim", type: "Ceket", cond: "Çok iyi", want: { cats: ["Giyim", "Çanta"], types: [], sizes: ["S", "M"], min: 800, max: 2400, cond: "İyi" }, title: "Siyah deri ceket", img: U("1551028719-00167b16eac5", 600), price: 1700, size: "S", status: "swap" },
    { id: "c3", cat: "Çanta", type: "Omuz çantası", cond: "Yeni, etiketli", title: "Pembe mini çanta", img: U("1584917865442-de89df76afd3", 600), price: 800, size: null, status: "private", waiting: 4 },
    { id: "c4", cat: "Ayakkabı", type: "Sneaker", cond: "Çok iyi", title: "Canvas sneaker", img: U("1525507119028-ed4c629a60a3", 600), price: 1250, size: "39", status: "sale" },
    { id: "c5", cat: "Giyim", type: "Elbise", cond: "Çok iyi", title: "Keten elbise", img: U("1594633312681-425c7b97ccd1", 600), price: 720, size: "S", status: "sold" },
    { id: "c6", cat: "Aksesuar", type: "Gözlük", cond: "Çok iyi", want: { cats: [], types: [], sizes: [], min: 600, max: 1500, cond: "İyi" }, title: "Güneş gözlüğü", img: U("1572635196237-14b3f281503f", 600), price: 900, size: null, status: "swap" },
    { id: "c8", cat: "Çanta", type: "Omuz çantası", cond: "Yeni, etiketli", title: "Hakiki deri omuz çantası", brand: products.find(p => p.id === "p3").brand, img: products.find(p => p.id === "p3").thumb, price: 2150, size: null, status: "private", bought: now - 12 * 864e5 },
    { id: "c7", cat: "Bisiklet", type: "Şehir", cond: "Çok iyi", want: { cats: ["Motosiklet"], types: [], sizes: [], min: 15000, max: 45000, cond: "İyi" }, title: "Şehir bisikleti, 28 jant", img: U("1485965120184-e220f721d03e", 600), price: 16500, size: null, status: "swap" },
  ];

  /* v45 · iki tür sohbet: kind "deal" (bir ilana / teklife bağlı alışveriş sohbeti) ve "dm" (kişisel sohbet) */
  const threads = [
    { id: "t1", kind: "deal", side: "buy", subj: "p:p1", userId: "u1", unread: true, productId: "p1", msgs: [["them", "Merhaba! Ceketi sordunuz, hâlâ satılık 🙂", now - 50 * 6e4], ["me", "Omuz ölçüsü kaç acaba?", now - 40 * 6e4], ["them", "46 cm, boy 64 cm. İsterseniz video atayım.", now - 12 * 6e4]] },
    { id: "t2", kind: "deal", side: "buy", subj: "p:p8", userId: "u2", unread: false, productId: "p8", msgs: [["me", "Takas teklifimi gördünüz mü?", now - 26 * 3.6e6], ["them", "Gördüm, akşam dönüş yapacağım 👍", now - 25 * 3.6e6]] },
    { id: "t3", kind: "deal", side: "buy", subj: "p:p3", userId: "u4", unread: false, productId: "p3", msgs: [["me", "Siparişim ne zaman kargoda?", now - 3 * 24 * 3.6e6], ["them", "Yarın sabah çıkıyor, takip kodu mesajla gelecek.", now - 3 * 24 * 3.6e6 + 6e5]] },
    // Senin ilanına gelen soru: ilan sohbetleri mesaj isteğine düşmez; site dışı ödeme isteği gizli görünür
    { id: "t4", kind: "deal", side: "sell", subj: "c:c2", cid: "c2", userId: "u8", unread: true, productId: null, msgs: [["them", "Merhaba, deri ceketi alırım. Uygulama komisyon kesiyor, IBAN'ına havale yapayım 200₺ de üstüne vereyim. WhatsApp 0532 418 77 90", now - 35 * 6e4]] },
    // Adını gizlediğin ilana gelen soru: alıcı seni "Satıcı" olarak görür
    { id: "t8", kind: "deal", side: "sell", subj: "c:c1", cid: "c1", userId: "u9", anonMe: true, unread: true, productId: null, msgs: [["them", "Merhaba, kazak hâlâ satılık mı? Omuz genişliği kaç cm?", now - 80 * 6e4]] },
    // Kişisel sohbetler. Mesaj istekleri: takip etmediğin, daha önce yazışmadığın kişilerden
    { id: "t5", kind: "dm", userId: "u5", unread: true, request: true, productId: null, msgs: [["them", "Selam! Keten elbisenin fotoğrafını çok beğendim, bedeni S mi?", now - 3 * 3.6e6]] },
    { id: "t6", kind: "dm", userId: "u7", unread: true, productId: null, msgs: [["me", "Cumartesi Moda'da kahve? ☕", now - 30 * 3.6e6], ["them", "Olur! Bu arada Canvas sneaker'ın hâlâ duruyor mu? Bana çok yakışır 😍", now - 2 * 3.6e6]] },
    { id: "t7", kind: "dm", userId: "u2", unread: false, productId: null, msgs: [["them", "Selam! Hafta sonu bit pazarına gidiyor muyuz? 😄", now - 5 * 3.6e6], ["me", "Olur, Cumartesi sabah?", now - 4.9 * 3.6e6]] },
  ];

  const notifications = [
    { id: "n1", type: "social", userId: "u2", text: "gönderini beğendi", time: now - 2 * 6e4, unread: true },
    { id: "n2", type: "swap", userId: "u3", text: "Siyah deri ceket için takas teklifi gönderdi", time: now - 3.6e6, unread: true, action: ["Teklifi gör", "exchange.html?tab=offers"] },
    { id: "n3", type: "social", userId: "u4", text: "canlı yayına başladı: Atölye satışı", time: now - 3 * 3.6e6, unread: true, action: ["İzle", "live.html?watch=l2"] },
    { id: "n4", type: "social", userId: "u5", text: "seni takip etmeye başladı", time: now - 24 * 3.6e6, unread: false, action: ["Profili gör", "profile.html?u=u5"] },
    { id: "n5", type: "order", userId: "u4", text: "siparişin kargoya verildi · Kargo takip no KRG-38472911", time: now - 2 * 24 * 3.6e6, unread: false },
    { id: "n7", type: "social", userId: "u3", text: "ve 3 kişi daha Pembe mini çanta parçan için \u201cSatışa çıkınca haber ver\u201d dedi", time: now - 5 * 3.6e6, unread: true, action: ["Satışa çıkar", "account.html?s=closet&sell=c3"], sellFrom: "c3" },
    { id: "n6", type: "social", userId: "u1", text: "fiyatı düşürdü: Vintage denim ceket ₺1.600 → ₺1.250", time: now - 3 * 24 * 3.6e6, unread: false, action: ["Ürüne git", "product.html?id=p1"] },
  ];

  const offers = [
    { id: "o1", dir: "in", fromId: "u3", mine: "c2", theirs: "s1", status: "pending", time: now - 3.6e6 },
    { id: "o2", dir: "out", fromId: "u8", mine: "c4", theirs: "s2", status: "countered", time: now - 26 * 3.6e6, counter: { cash: 300, cashDir: "me", note: "Sneaker temiz görünüyor ama topuklular neredeyse hiç giyilmedi; ₺300 fark eklersen olur." } },
    { id: "o3", dir: "out", fromId: "u6", mine: "c6", theirs: "s3", status: "accepted", time: now - 5 * 24 * 3.6e6, cash: 1000, cashDir: "me" },
    // v27 · "Sen seç": birden fazla parça sunulur, teklifi alan birini seçer
    { id: "o5", dir: "in", fromId: "u1", mine: "c2", theirs: "x5a", status: "pending", time: now - 2 * 3.6e6, theirsList: [
      { id: "x5a", title: "Vintage denim ceket", img: U("1576995853123-5a10305d93c0", 600), value: 1250, category: "Giyim", type: "Ceket", size: "M", cond: "Çok iyi" },
      { id: "x5b", title: "Deri omuz çantası", img: U("1548036328-c9fa89d128fa", 600), value: 1600, category: "Çanta", type: "Omuz çantası", size: "", cond: "İyi" },
      { id: "x5c", title: "Kareli yün ceket", img: U("1434389677669-e08b4cac3105", 600), value: 900, category: "Giyim", type: "Ceket", size: "S", cond: "Çok iyi" }] },
    // Tercihlerine uymayan teklif: "Filtrelenenler" klasörüne düşer
    { id: "o4", dir: "in", fromId: "u8", mine: "c2", theirs: "x1", theirsData: { id: "x1", title: "Kullanılmış terlik", img: U("1560769629-975ec94e6a86", 600), value: 250, category: "Ayakkabı", type: "Terlik", size: "38", cond: "Kullanılmış" }, status: "pending", time: now - 2 * 3.6e6 },
  ];

  // Profil ayrıntıları: kategori etiketi, son aktiflik (dk), ortalama kargolama (gün), yanıt süresi, sabitlenen gönderi
  const profileMeta = {
    u1: { label: "Vintage & denim satıcısı", active: 12, ship: 1, reply: "1 saat", pinned: ["po1"], highlights: ["Yeni gelenler", "Kombinler", "Takas", "Yorumlar"] },
    u2: { label: "Sneaker satıcısı · faturalı ürün", active: 3, ship: 1, reply: "30 dk", pinned: ["po2"], highlights: ["Yeni gelenler", "Canlı tekrarı", "Orijinallik", "Yorumlar"] },
    u3: { label: "Dolap temizliği", active: 180, ship: 2, reply: "3 saat", pinned: [], highlights: ["Yeni gelenler", "Kombinler"], priv: { profile: "private", sales: "followers" } }, // v27 örnek: gizli hesap, satışları yalnız onaylı takipçiler görür
    u4: { label: "El yapımı deri atölyesi", active: 45, ship: 2, reply: "2 saat", pinned: ["po4"], highlights: ["Atölye", "Yeni gelenler", "Yorumlar"] },
    u5: { label: "Keten & yazlık", active: 600, ship: 2, reply: "5 saat", pinned: [], highlights: ["Kombinler"] },
    u6: { label: "Teknoloji & saat", active: 1500, ship: 3, reply: "1 gün", pinned: [], highlights: ["Yeni gelenler"], noDM: true },
    u7: { label: "Stil danışmanı · haftalık canlı drop", active: 8, ship: 1, reply: "1 saat", pinned: ["po3"], highlights: ["Canlı tekrarı", "Kombinler", "Yeni gelenler", "Yorumlar"] },
    u8: { label: "Ayakkabı koleksiyonu", active: 300, ship: 2, reply: "4 saat", pinned: [], highlights: ["Yeni gelenler"] },
    u9: { label: "Doğa & kamp", active: 20, ship: 0, reply: "", pinned: ["pp1"], highlights: ["Kaçkar", "Kamp", "Bisiklet"] },
    u10: { label: "", active: 5, ship: 0, reply: "", pinned: [], highlights: ["Kahve", "Kedi"] },
    u11: { label: "Gezi & yemek", active: 90, ship: 0, reply: "", pinned: [], highlights: ["Kaş", "İzmir"] },
    me: { label: "Kişisel hesap · satıcı", active: 0, ship: 1, reply: "1 saat", pinned: [], highlights: ["Yeni gelenler", "Takas"] },
  };
  // Satılmış ürünler (profilde "Satıldı" olarak görünür: sosyal kanıt)
  const soldItems = {
    u1: [["Levi's 501 jean", 950, "1542272604-787c3835535d"], ["Oversize kot ceket", 1350, "1576995853123-5a10305d93c0"], ["Converse all star", 700, "1525507119028-ed4c629a60a3"]],
    u2: [["Air Max 90", 3900, "1542291026-7eec264c27ff"], ["Jordan retro", 5200, "1595950653106-6c9ebd614d3a"], ["Beyaz deri sneaker", 2400, "1600185365483-26d7a4cc7519"]],
    u4: [["Deri cüzdan", 850, "1591561954557-26941169b49e"], ["Omuz çantası", 2300, "1548036328-c9fa89d128fa"]],
    u7: [["Biker ceket", 1900, "1551028719-00167b16eac5"], ["Güneş gözlüğü", 1200, "1572635196237-14b3f281503f"]],
    u3: [["Hoodie seti", 900, "1556905055-8f358a7a47b2"]],
  };
  // Değerlendirme havuzu (profilde kullanıcıya göre dağıtılır)
  const reviewPool = [
    ["u3", 5, "Ürün anlatıldığı gibiydi, ertesi gün kapımdaydı. Tekrar alırım.", ["Hızlı kargo", "Anlatıldığı gibi"], 1],
    ["u5", 5, "Paketleme çok özenliydi, küçük bir not bile eklemiş. Teşekkürler!", ["İyi paketleme", "İletişim"], 0],
    ["u8", 4, "Ürün güzel ama kargo bir gün gecikti. İletişim iyiydi.", ["İletişim"], 0],
    ["u6", 5, "Fotoğraflardaki gibi, hiç kusuru yok. Fiyat performans çok iyi.", ["Anlatıldığı gibi"], 1],
    ["u1", 5, "Soru sorduğumda hemen video attı, güvenle aldım.", ["İletişim", "Hızlı kargo"], 0],
    ["u2", 3, "Beden biraz dar geldi ama satıcı iade sürecinde çok yardımcı oldu.", ["İletişim"], 0],
    ["u7", 5, "Kombin önerisi bile verdi, çok keyifli bir alışverişti.", ["İletişim", "İyi paketleme"], 1],
    ["u4", 5, "Aynı gün kargoya verdi, ürün yepyeni gibi.", ["Hızlı kargo", "Anlatıldığı gibi"], 0],
  ];
  // v35 · Tek tür ağacı: Mağaza filtresi, ilan formu, Eşyam ve Takas aynı listeyi kullanır. [grup, [türler]]
  // (Önceden üç ayrı liste vardı: mağaza başlıktan tahmin ediyordu, formdaki tür hiç kullanılmıyordu.)
  const typeTree = {
    "Giyim": [
      ["Üst giyim", ["Tişört & atlet", "Gömlek & bluz", "Sweatshirt & hoodie", "Kazak & Hırka"]],
      ["Dış giyim", ["Ceket", "Mont & Kaban", "Trençkot", "Blazer", "Yelek"]],
      ["Alt giyim", ["Jean", "Pantolon", "Şort", "Etek"]],
      ["Elbise & tulum", ["Elbise", "Tulum"]],
      ["Takım", ["Takım"]],
      ["Eşofman", ["Eşofman"]],
      ["Mayo & bikini", ["Mayo & bikini"]],
    ],
    "Ayakkabı": [
      ["Spor ayakkabı", ["Sneaker", "Koşu ayakkabısı", "Basketbol ayakkabısı", "Outdoor & yürüyüş"]],
      ["Bot & çizme", ["Bot", "Çizme"]],
      ["Topuklu", ["Topuklu"]],
      ["Düz ayakkabı", ["Loafer & makosen", "Klasik ayakkabı", "Babet", "Espadril"]],
      ["Sandalet & terlik", ["Sandalet", "Terlik"]],
    ],
  };
  // Takas için kategori ve tür listesi (Giyim ve Ayakkabı türleri ağaçtan gelir)
  const swapCats = {
    "Giyim": typeTree["Giyim"].flatMap(g => g[1]),
    "Ayakkabı": typeTree["Ayakkabı"].flatMap(g => g[1]),
    "Çanta": ["Omuz çantası", "Sırt çantası", "Cüzdan"],
    "Aksesuar": ["Saat", "Gözlük", "Takı", "Kemer & Şapka"],
    "Elektronik": ["Telefon", "Kulaklık", "Akıllı saat", "Konsol & Oyun", "Bilgisayar & Tablet", "Fotoğraf"],
    "Bisiklet": ["Şehir", "Dağ", "Yol", "Elektrikli"],
    "Motosiklet": ["Scooter", "Naked", "Enduro", "Touring"],
    "Ev & Yaşam": ["Mobilya", "Dekorasyon", "Mutfak"],
    "Hobi": ["Kitap", "Müzik aleti", "Kamp & Outdoor", "Koleksiyon"],
  };
  const trending = ["vintage", "takas", "sneakers", "elyapımı", "keten", "ikinciel", "denim", "canlı"];
  const coupons = { HOSGELDIN10: { type: "pct", value: 10, label: "%10 hoş geldin indirimi" }, KARGO0: { type: "ship", value: 0, label: "Ücretsiz kargo" } };


  // Recently sold listings (price reference for the listing assistant)
  const soldSeed = { "Giyim": [650, 790, 890, 950, 1100, 1250, 1400, 1650, 1900], "Ayakkabı": [900, 1200, 1450, 1800, 2100, 2500, 3200, 3900, 4500], "Çanta": [550, 700, 950, 1300, 1700, 2100, 2400], "Aksesuar": [300, 450, 650, 900, 1200, 1500, 2200, 2600], "Teknoloji": [800, 1200, 1500, 1900, 2400, 3100] };
  const sold = [];
  Object.entries(soldSeed).forEach(([cat, arr]) => arr.forEach((price, i) => sold.push({ category: cat, price, daysToSell: 1 + ((i * 5) % 11), condition: ["Yeni, etiketli", "Çok iyi", "İyi"][i % 3] })));
  // v29 · türe göre satılmış örnekler: fiyat önerisi önce kategori + türe bakar (yeterli örnek yoksa kategoriye)
  const soldTyped = { "Çanta|Omuz çantası": [500, 600, 695, 780, 900], "Çanta|Sırt çantası": [1300, 1700, 2100, 2400], "Giyim|Ceket": [950, 1100, 1250, 1400, 1650, 1900], "Giyim|Kazak & Hırka": [450, 550, 650, 790, 890], "Giyim|Elbise": [550, 650, 790, 890, 1100], "Ayakkabı|Sneaker": [900, 1200, 1450, 1800, 2100, 2500], "Ayakkabı|Topuklu": [900, 1200, 1450, 1800, 2400], "Aksesuar|Gözlük": [450, 650, 900, 1200, 1500], "Aksesuar|Saat": [1200, 1500, 2200, 2600, 3200] };
  Object.entries(soldTyped).forEach(([k, arr]) => { const [cat, type] = k.split("|"); arr.forEach((price, i) => sold.push({ category: cat, type, price, daysToSell: 1 + ((i * 3) % 9), condition: "Çok iyi", typed: true })); });

  // v22 · Öğren: hocalar (örnek veri). Ad, unvan ve açıklama kullanıcı içeriğidir, çevrilmez.
  const learnCats = [["akademik", "Akademik", "📐"], ["dil", "Dil", "🗣️"], ["spor", "Spor ve sağlık", "🧘"], ["muzik", "Müzik", "🎸"], ["sanat", "Sanat", "🎨"], ["moda", "Moda ve dikiş", "🧵"], ["gelisim", "Kişisel gelişim", "🌱"], ["yazilim", "Yazılım", "💻"]];
  const T = (id, name, cat, title, topics, price, rating, reviews, city, online, inperson, firstFree, years, resp, hue, bio, revs) => ({ id, name, cat, title, topics, price, rating, reviews, city, online, inperson, firstFree, years, resp, hue, bio, revs, verified: reviews > 40 }); /* v30: ödeme alanı yok; ders ücretini hoca ve öğrenci kendi aralarında belirler */
  const tutors = [
    T("t1", "Ece Kaya", "spor", "Reformer ve mat pilates · fizyoterapist", ["Pilates", "Mat pilates", "Bel ağrısı", "Duruş"], 650, 4.9, 126, "Kadıköy", true, true, true, 9, "1 saat", 330, "9 yıldır pilates eğitmeniyim. Duruş bozukluğu, bel ve boyun ağrısı olanlarla ve yeni başlayanlarla çalışıyorum. İlk derste kısa bir değerlendirme yapıp sana özel bir plan çıkarıyorum.", [["Selin", 5, "Bel ağrım bir ayda belirgin azaldı, çok sabırlı."], ["Melis", 5, "Online ders bile yüz yüze gibi verimli geçiyor."]]),
    T("t2", "Kerem Yıldız", "akademik", "ODTÜ matematik · LGS, TYT ve AYT", ["Matematik", "Geometri", "LGS", "YKS", "TYT", "AYT"], 750, 4.9, 212, "Beşiktaş", true, true, false, 11, "30 dk", 210, "Konuyu ezberletmek yerine mantığını oturtuyorum. Her dersin sonunda kısa bir ödev ve haftalık deneme takibi yapıyoruz.", [["Ayşe (veli)", 5, "Oğlumun netleri 3 ayda 12 arttı."], ["Burak", 5, "Türev konusunu ilk kez gerçekten anladım."]]),
    T("t3", "Anna Miller", "dil", "Native speaker · İngilizce konuşma ve IELTS", ["İngilizce", "Konuşma", "IELTS", "İş İngilizcesi"], 700, 5.0, 88, "Cihangir", true, true, true, 7, "2 saat", 25, "Londra'lıyım, 7 yıldır İstanbul'da yaşıyorum. Konuşma pratiği, telaffuz ve IELTS speaking üzerine çalışıyorum. Derslerimiz tamamen İngilizce.", [["Deniz", 5, "Toplantılarda artık çok daha rahatım."], ["Ozan", 5, "IELTS speaking 6'dan 7.5'e çıktı."]]),
    T("t4", "Zeynep Arslan", "spor", "Yeni başlayanlara pilates ve yoga", ["Pilates", "Yoga", "Esneme", "Nefes"], 450, 5.0, 41, "Online", true, false, true, 4, "1 saat", 150, "Hiç spor yapmamış olanlar için yumuşak bir başlangıç. 4 haftalık temel programla evde, ekipmansız çalışıyoruz. Grup dersi de var.", [["Elif", 5, "Hiç sıkılmadan düzenli spora başladım."]]),
    T("t5", "Murat Demir", "muzik", "Klasik ve akustik gitar", ["Gitar", "Akustik gitar", "Solfej", "Şarkı eşliği"], 550, 4.8, 73, "Moda, Kadıköy", true, true, true, 12, "3 saat", 30, "Sevdiğin şarkılardan başlayarak gitar öğreniyoruz. Nota bilmen gerekmiyor; isteyene solfej ve klasik repertuvar da çalışıyorum.", [["Can", 5, "İlk ayda 5 şarkı çalabilir oldum."]]),
    T("t6", "Selin Aydın", "moda", "Dikiş, tadilat ve kalıp çıkarma", ["Dikiş", "Tadilat", "Kalıp", "Makine dikişi", "Upcycling"], 500, 4.9, 57, "Gedikpaşa", false, true, true, 15, "1 saat", 15, "Gedikpaşa'daki atölyemde makine dikişi, paça-bel tadilatı ve basit kalıp çıkarma öğretiyorum. Dolabındaki eski parçaları yeniden tasarlamayı da birlikte yapıyoruz.", [["Nazlı", 5, "Kendi elbisemi diktim, inanamıyorum!"], ["Emre", 5, "Artık paçalarımı kendim kısaltıyorum."]]),
    T("t7", "Defne Koç", "gelisim", "Diksiyon ve topluluk önünde konuşma", ["Diksiyon", "Sunum", "Topluluk önünde konuşma", "Mülakat"], 800, 4.8, 64, "Şişli", true, true, false, 10, "2 saat", 270, "Tiyatro kökenli bir eğitmenim. Ses, nefes ve beden dili çalışmalarıyla sunumlarda ve mülakatlarda kendini rahat ifade etmeni sağlıyorum.", [["Kaan", 5, "Mülakattan önceki 3 ders çok işe yaradı."]]),
    T("t8", "Barış Öztürk", "yazilim", "Sıfırdan Python ve web geliştirme", ["Python", "Yazılım", "Web", "JavaScript", "Veri analizi"], 900, 4.9, 49, "Online", true, false, false, 8, "1 saat", 200, "Yazılım mühendisiyim. Gerçek projeler üzerinden, ilk dersten itibaren kod yazarak öğreniyoruz. Üniversite öğrencilerine proje desteği de veriyorum.", [["Ece", 5, "İlk web sitemi 4 haftada yayınladım."]]),
    T("t9", "Hande Şahin", "dil", "Almanca A1–B2 · Goethe sınavına hazırlık", ["Almanca", "Goethe", "Gramer"], 600, 4.7, 38, "Üsküdar", true, true, true, 6, "4 saat", 50, "Almanya'da 5 yıl yaşadım. Goethe sınavına hazırlık ve günlük konuşma odaklı dersler veriyorum.", [["Mert", 5, "B1 sınavını ilk denemede geçtim."]]),
    T("t10", "Cem Yalçın", "akademik", "Fizik ve kimya · lise ve üniversite", ["Fizik", "Kimya", "YKS", "AYT"], 700, 4.8, 95, "Ataşehir", true, true, false, 9, "1 saat", 240, "Fizik ve kimyayı günlük hayattan örneklerle anlatıyorum. Soru çözüm teknikleri ve deneme analizi yapıyoruz.", [["Zehra", 5, "Fizikten korkmuyorum artık."]]),
    T("t11", "Nil Erdem", "sanat", "Sulu boya ve çizim", ["Resim", "Sulu boya", "Çizim", "Eskiz"], 450, 4.9, 33, "Kuzguncuk", true, true, true, 5, "2 saat", 15, "Her yaşa uygun, keyifli resim dersleri. Malzeme seçimini de birlikte yapıyoruz.", [["Leyla", 5, "Haftanın en sevdiğim saati."]]),
    T("t12", "Okan Tekin", "spor", "Kişisel antrenör · fitness ve kilo verme", ["Fitness", "Kişisel antrenman", "Kilo verme", "Kuvvet"], 750, 4.7, 52, "Beşiktaş", false, true, false, 8, "1 saat", 0, "Sana özel antrenman programı hazırlıyorum, salonda ya da açık havada birebir çalışıyoruz.", [["Sinan", 5, "3 ayda 9 kilo verdim, hiç sakatlanmadan."]]),
  ];
  // v32 · hocanın ders verdiği yaş grupları (Öğren'de etiket ve filtre)
  const TAGES = { t1: ["Yetişkin"], t2: ["Çocuk", "Genç"], t3: ["Genç", "Yetişkin"], t4: ["Yetişkin"], t5: ["Çocuk", "Genç", "Yetişkin"], t6: ["Genç", "Yetişkin"], t7: ["Genç", "Yetişkin"], t8: ["Genç", "Yetişkin"], t9: ["Genç", "Yetişkin"], t10: ["Genç", "Yetişkin"], t11: ["Çocuk", "Genç", "Yetişkin"], t12: ["Yetişkin"] };
  tutors.forEach(x => { x.ages = TAGES[x.id] || ["Yetişkin"]; });
  const tutorInbox = [
    { id: "ti1", from: "Ayça", topic: "Başlangıç", level: "Yeni", mode: "Online", note: "Merhaba, haftada bir ders almak istiyorum.", time: now - 3 * 3.6e6 },
    { id: "ti2", from: "Tolga", topic: "İleri seviye", level: "Orta", mode: "Yüz yüze", note: "Hafta sonu sabahları uygunum.", time: now - 26 * 3.6e6 },
  ];
  return { typeTree, swapRep, anonRep, learnCats, tutors, tutorInbox, profileMeta, soldItems, reviewPool, swapCats, sold, U, users, products, posts, reels, reelComments, nfs, swapPrefs, sellerCoupons, lives, swaps, me, closet, threads, notifications, offers, trending, coupons };
})();

/* v47 · ürün soruları (herkese açık soru-cevap). m_ ile başlayanlar senin ilanların: cevabını bekliyorlar */
window.GP_DATA.questions = (function () { const h = 3.6e6, n = Date.now(); return [
  { id: "q1", pid: "p1", by: "u8", text: "Kalıbı nasıl, dar mı?", ts: n - 50 * h, answer: { text: "Normal kalıp; M beden rahat olur.", ts: n - 48 * h } },
  { id: "q2", pid: "p1", by: "u3", text: "Yıkayınca çeker mi?", ts: n - 30 * h, answer: { text: "Çekmez, defalarca yıkandı.", ts: n - 29 * h } },
  { id: "q3", pid: "p5", by: "u2", text: "Kutusu ve şarj kablosu duruyor mu?", ts: n - 70 * h, answer: { text: "Kutusu ve kablosu duruyor, faturası yok.", ts: n - 66 * h } },
  { id: "q4", pid: "p5", by: "u9", text: "Gürültü engelleme düzgün çalışıyor mu?", ts: n - 20 * h, answer: { text: "Evet, sorunsuz; pil 20 saat kadar gidiyor.", ts: n - 18 * h } },
  { id: "q5", pid: "p7", by: "u10", text: "Kordon değişiyor mu?", ts: n - 40 * h, answer: { text: "Evet, 20 mm kordonlar uyuyor.", ts: n - 39 * h } },
  { id: "q6", pid: "p16", by: "u5", text: "Tabanda aşınma var mı?", ts: n - 26 * h, answer: { text: "Çok az, fotoğraftaki gibi.", ts: n - 25 * h } },
  { id: "q7", pid: "m_c4", by: "u5", text: "Kalıbı tam mı, yarım numara büyük mü alayım?", ts: n - 5 * h, answer: null },
  { id: "q8", pid: "m_c1", by: "u11", text: "Yün oranı nedir, kaşındırır mı?", ts: n - 2 * h, answer: null }
]; })();

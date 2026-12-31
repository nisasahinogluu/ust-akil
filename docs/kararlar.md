# Kararlar

## Proje sahibinden gelenler

- Nebim tek kaynak değildir; kaynaklardan yalnızca biridir.
- Kullanıcı istediği kaynağı giriş yaparak ya da anahtar girerek bağlar.
- Yapı alttan üste veri, matematik, kurallar ve yapay zekâ katmanlarından oluşur.
- Sistem genişlemeye ve düzenlemeye açık, kod temiz olmalıdır.

## Geliştirme sırasında seçilenler

Bunlar proje sahibinin onayladığı kararlar değil, değiştirilebilir teknik tercihlerdir.

| Tercih | Gerekçe |
|---|---|
| TypeScript, Node.js | Çekirdek ve ileride yapılacak panel aynı dilde olur |
| Tek paket, katmanlı yapı | Bu aşamada ayrı servislerin işletme yükü gereksiz |
| Sayıları kod üretir, yapay zekâ yorumlar | Hesaplar denetlenebilir ve test edilebilir kalır |
| Kod adları İngilizce, metinler ve belgeler Türkçe | Kütüphanelerle uyum, kullanıcıya anadil |
| Varsayılan model `claude-opus-5-6` | `ClaudeReasoner` ikinci parametresiyle değişir |

## Açık sorular

1. **İlk gerçek bağlantı hangisi olacak?** Çekirdek hepsine aynı davranır.
2. **Üst akıl yalnızca önerecek mi, onayla işlem de yapacak mı?** Bugün yalnızca önerir; işlem başlatan kod yoktur.
3. **Aynı ürün farklı kanallarda aynı kodu mu taşıyor?** Çekirdek öyle varsayar. Taşımıyorsa bir eşleştirme tablosu gerekir.

## Bilinen sınırlar

- Veri bellekte durur; program kapanınca silinir.
- Girişle alınan erişim izinlerinin süresi dolunca yenilenmesi henüz yoktur.
- Kaynak bir stok kaydını sıfırlamak yerine listeden çıkarırsa eski adet depoda kalır.
- Aynı lokasyonun stoğu iki kaynaktan gelirse toplanır, yani iki kez sayılır.
- Veri çekilirken kaldırılan bağlantı, çekim bitince geri yazılabilir; veritabanı deposunda önlenmelidir.
- Kural eşikleri başlangıç tahminidir, gerçek veriyle ayarlanmamıştır.
- Claude bağlantısı hazır yanıtlarla test edildi, gerçek API ile henüz denenmedi.

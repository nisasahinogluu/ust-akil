# Üst Akıl

Bir işletmenin bütün satış kanallarını tek merkezden okuyan ve ne yapılması gerektiğini öneren sistemin çekirdeği.

İşletme; pazar yerini, web sitesini, mağaza programını veya arama verisini bağlar. Üst Akıl bu verileri ortak bir formata çevirir, hesaplar, kurallardan geçirir ve yapay zekâ ajanlarına yorumlatır. Sonuç, önem sırasına dizilmiş önerilerdir: "şu stoğu oraya kaydır", "bu modeli üret", "şu sayfanın başlığını yenile".

## Hızlı başlangıç

Node.js 22.18 veya üstü gerekir.

```bash
npm install
npm run demo
```

Demo uydurma verilerle çalışır, hiçbir servise bağlanmaz ve şuna benzer bir sonuç verir:

```text
1. Yün Kaban: Merkez Depo konumundan Kadıköy konumuna 36 adet kaydır
   Neden: Yün Kaban: Kadıköy stoğu 3 gün yeter, Merkez Depo tarafında fazla var
   Dayanak: wholesale:1, retail:1
```

Önerileri Claude'a yorumlatmak için `ANTHROPIC_API_KEY` tanımlayıp `npm run demo -- --claude` çalıştırın. Bu kullanım ücretlidir.

## Nasıl çalışır

```mermaid
flowchart LR
  K[Kaynaklar] --> V[Veri] --> M[Matematik] --> R[Kurallar] --> A[Ajanlar] --> U[Üst akıl]
```

Sayıları matematik ve kural katmanları üretir. Yapay zekâ yalnızca bu bulguları yorumlar; verilmemiş bir bulguya dayanan öneri atılır.

## Durum

| Parça | Durum |
|---|---|
| Anahtarla ve girişle bağlanma altyapısı | Hazır |
| Ortak veri formatı ve veri çekme | Hazır |
| Stok aktarımı, yükselen ürün, düşük tıklanma kuralları | Hazır, eşikler tahmini |
| Toptan, perakende, web ve SEO ajanları, üst akıl | Hazır |
| Gerçek bağlantılar (pazar yeri, Merchant Center, Nebim vb.) | Yok, yalnızca demo kaynaklar var |
| Kalıcı veritabanı | Yok, veri bellekte durur ve program kapanınca silinir |
| Yönetim paneli (arayüz) | Yok |

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run demo` | Uçtan uca örneği çalıştırır |
| `npm test` | Testleri çalıştırır |
| `npm run check` | Tip denetimi, biçim denetimi ve testler |
| `npm run format` | Kodu biçimlendirir |

## Belgeler

- [Mimari](docs/mimari.md): katmanlar, veri akışı, klasörler
- [Genişletme](docs/genisletme.md): yeni bağlantı, ölçüm, kural veya ajan ekleme
- [Kararlar](docs/kararlar.md): verilmiş kararlar, açık sorular, bilinen sınırlar

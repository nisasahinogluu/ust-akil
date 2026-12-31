# Üst Akıl: çalışma kuralları

Önce [docs/mimari.md](docs/mimari.md), parça eklerken [docs/genisletme.md](docs/genisletme.md) okunur. Açık sorular [docs/kararlar.md](docs/kararlar.md) içindedir; bunları kesinleşmiş karar gibi kodlama.

- Bitirmeden önce `npm run check` çalıştır.
- Yeni davranış için önce başarısız olan testi yaz.
- Kod adları İngilizce; kullanıcı metinleri, test adları ve belgeler Türkçe.
- Hesap `metrics`, eşik `rules`, yorum `agents` içindedir. Yapay zekâya sayı hesaplatma.
- Dış veriyi ortak formata girerken doğrula; anahtarları günlüğe veya hataya yazma.
- Yeni parça için mevcut sınıfa `if` ekleme, yeni bir tanım yaz.
- Yorum, kodun ne yaptığını değil neden öyle olduğunu anlatır.
- TypeScript doğrudan Node ile çalışır: içe aktarmalar `.ts` ile biter, `enum` ve parametre özelliği kullanılmaz.

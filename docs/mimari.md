# Mimari

## Katmanlar

| Katman | Klasör | Sorumluluğu |
|---|---|---|
| Ortak format | `src/domain` | Ürün, satış, stok ve trafik kayıtlarının tanımı |
| Bağlantılar | `src/connections` | Kaynak bağlama, giriş akışı, anahtarların saklanması |
| Veri | `src/data` | Kaynaktan çekme, doğrulama, depoya yazma |
| Matematik | `src/metrics` | Kayıtlardan sayı üretme (satış hızı, stok yeterliliği) |
| Kurallar | `src/rules` | Sayılardan bulgu çıkarma (stok bitiyor, satış artıyor) |
| Ajanlar | `src/agents` | Kendi alanındaki bulguları yorumlayıp öneri yazma |
| Üst akıl | `src/mastermind` | Önerileri birlikte tartıp sıralı karara çevirme |
| Altyapı | `src/infrastructure` | Dış dünya: Claude, şifreleme, depolar |
| Birleştirme | `src/app` | Parçaları birbirine bağlama, analizi yürütme |

`src/shared` küçük ortak araçları, `src/demo` örnek veriyi tutar.

## Bağımlılık yönü

Her katman yalnızca altındakileri tanır. Örneğin kurallar yapay zekâdan, matematik bağlantılardan habersizdir. Bu yüzden bir katman değişince üsttekiler dışında bir şey etkilenmez. İzinli yönler [tests/architecture.test.ts](../tests/architecture.test.ts) içinde yazılıdır; ihlal eden kod testten geçmez.

Dış dünyaya bağımlılıklar arayüz arkasındadır:

| Arayüz | Bugünkü uygulama |
|---|---|
| `ConnectorDefinition` | Demo kaynaklar |
| `ConnectionStore`, `PendingLoginStore`, `RecordStore`, `SecretStore` | Bellek |
| `CredentialVault` | AES-256-GCM ile şifreleme |
| `Advisor`, `Strategist` | Claude veya yapay zekâsız şablon |
| `Clock` | Sistem saati |

## Bir analizin yolu

1. **Bağlanma.** `ConnectionService`, bilgileri kaynağa doğrulatır, anahtarı şifreleyip kasaya koyar. Bağlantı kaydının içinde anahtar bulunmaz.
2. **Çekme.** `SyncService` her kaynaktan son başarılı çekimden sonrasını ister. Ortak formata uymayan kayıt depoya girmez ve sayısı bildirilir. Aynı kayıt tekrar gelirse çoğalmaz, güncellenir.
3. **Hesap.** Ölçümler saf fonksiyondur: aynı veri aynı sonucu verir.
4. **Bulgu.** Kurallar yalnızca ölçümleri görür. Her bulgu ilgilendirdiği alanları (`areas`) ve dayandığı sayıları (`facts`) taşır.
5. **Öneri.** Her ajan yalnızca kendi alanındaki bulguları alır. Bulgusu olmayan ajan için yapay zekâ çağrılmaz.
6. **Karar.** Üst akıl bütün önerileri birlikte değerlendirip sıralar.

## Hata davranışı

- Bir kaynağın veya ajanın hatası diğerlerini durdurmaz; sonuçta `failed` veya `failures` altında görünür.
- Yapay zekânın var olmayan bir bulguya ya da öneriye dayandırdığı maddeler atılır, sayısı `discardedCount` alanındadır. Bu denetim kimlikleri doğrular; metnin içindeki her cümleyi doğrulamaz.

## Güvenlik ve gizlilik

- Her veri bir işletmeye (`workspaceId`) aittir. İşletmenin kim olduğunu doğrulamak, bu çekirdeği çağıran uygulamanın işidir.
- Bağlantı kaldırılınca anahtarı ve çekilen verisi silinir.
- Ortak formatta müşteri adı, telefonu veya adresi yoktur. Claude'a ham kayıtlar değil, yalnızca bulgular ve öneriler gider.

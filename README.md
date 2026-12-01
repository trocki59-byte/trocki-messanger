# trocki-messanger

Telefon ve bilgisayarda tarayıcıdan açılan, internet üzerinden çalışan bağımsız Türkçe mesajlaşma uygulaması.

## Güncel web sürümü

- Kayıt, şifre veya misafir giriş ekranı olmadan otomatik cihaz kimliği ve benzersiz kullanıcı numarası.
- Numara ile kişi ekleme; özel birebir sohbet ve 30 kişiye kadar grup sohbeti.
- Yazılı mesaj, fotoğraf ve 60 saniyeye kadar ses kaydı; dosya sınırı 10 MB.
- Birebir mesaj engelleme, çevrimiçi durumu, gönderildi/iletildi/okundu bilgisi.
- Uygulama açıkken tarayıcı izin veriyorsa yeni mesaj bildirimleri.
- Gece, Sade, Mor ve Sıcak temaları.

Mesajlar ve medya **sunucuda** saklanır ve diğer kullanıcıların cihazlarına internet üzerinden ulaşır. Güncel arayüz `src/device-api.js` üzerinden Supabase Edge Function `messenger` ile konuşur; Supabase Auth veya Anonymous Sign-Ins kullanılmaz.

## Kimlik ve erişim

Tarayıcı ilk açılışta sunucudan rastgele 256 bit cihaz anahtarı alır. Anahtar localStorage'da saklanır; sunucuda yalnızca SHA-256 özeti tutulur. Her veri isteğinde sunucu cihaz anahtarını ve sohbet üyeliğini denetler. Cihaz oturumu 365 gün geçerlidir. Site verilerinin silinmesi veya başka tarayıcıya geçilmesi bu kimliğe erişimi kaybettirir; kalıcı hesap kurtarma bu sürümde yoktur.

`dm_*` tablolarında RLS açıktır; `anon` ve `authenticated` için doğrudan erişim kapalıdır. Sunucudaki service-role anahtarı tarayıcıya gönderilmez. RPC'ler yalnızca service-role tarafından çağrılır. `device-messenger-media` bucket'ı özeldir; dosya bağlantısı ancak sohbet üyeliği doğrulandıktan sonra, sınırlı süreli olarak üretilir. Mesajlar uçtan uca şifrelenmez.

`verify_jwt = false`, Supabase Auth JWT'si kullanılmadığı içindir: Edge Function veri işlemlerinde kendi cihaz token doğrulamasını uygular. Yalnızca yeni cihaz oluşturma işlemi cihaz token'ı gerektirmez; saatlik oluşturma ve dakikalık mesaj sınırlaması vardır. CORS web yayınının ve GitHub Pages'in tam origin değerleriyle sınırlandırılmıştır.

## Geliştirme ve doğrulama

Node.js 22 veya üstü:

```sh
npm ci
npm test
npm run dev
npm run build
```

Canlı API doğrulaması (üç test cihazı, özel/grup mesajı, medya, engelleme ve erişim reddi oluşturur):

```sh
node scripts/verify-web.mjs
```

Proxy kullanan Node 24 ortamında `NODE_USE_ENV_PROXY=1` gerekebilir. Betik cihaz anahtarlarını yazdırmaz. Güvenlik doğrulamalarının saf testleri `tests/device-security.test.js` içindedir.

## Sunucu kurulumu

Bağımsız Supabase projesi: `jcavmmyzrssgchloagii` (`trocki-messenger`). `supabase/device-messenger.sql` canlı projeye uygulanmış sunucu şemasının referansıdır; yeniden uygulanmamalıdır. Edge Function kaynakları `supabase/functions/messenger/` içindedir. Sunucu sıralı mesaj hız sınırı için cihaz bazlı transaction lock kullanır. Önceki `tm_*` şema ve yerel-not referans dosyaları güncel arayüz tarafından kullanılmaz; eski veriler silinmemiştir.

## Yayın

GitHub: https://github.com/trocki59-byte/trocki-messanger

Sites kimliği `.openai/hosting.json` içindedir. GitHub Actions test ve derleme sonrası Pages yayını yapar; bunun için depo ayarlarında **Settings → Pages → Source: GitHub Actions** seçilmelidir. Göreli asset yolları her iki host'u destekler.

Yeni mesajlar açık uygulamada yaklaşık 4 saniyede, arka planda yaklaşık 15 saniyede kontrol edilir; çevrimiçi bilgisi 60 saniyelik aktivite penceresine dayanır. Kapalı uygulamada push bildirimleri ve sesli/görüntülü arama bu sürümde yoktur.

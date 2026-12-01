# trocki-messanger

VİTANEX'ten bağımsız, telefon ve bilgisayar için Türkçe web mesajlaşma uygulaması.

## Özellikler

- Şifre veya kayıt formu olmadan otomatik Supabase misafir hesabı ve benzersiz kullanıcı numarası.
- Birebir ve 30 kişiye kadar grup sohbetleri, fotoğraf ve 60 saniyeye kadar sesli mesaj.
- Numara ile kişi ekleme ve birebir mesajlaşmayı sunucuda da durduran engelleme.
- Son 60 saniyedeki aktiviteye göre çevrimiçi durumu; gönderildi, iletildi ve okundu bilgisi.
- Uygulama açıkken, tarayıcının izin verdiği yeni mesaj bildirimleri.
- Gece (varsayılan), Sade, Mor ve Sıcak; hesapta kaydedilen tema tercihi.

## Çalıştırma

Node.js 22 veya üstü:

```sh
npm ci
npm run dev
npm test
npm run build
```

Vite `dist/` dizinine statik çıktı üretir. Supabase bağlantısı `src/api.js` içindedir; yalnızca tarayıcıda paylaşılması güvenli publishable key kullanılır. Secret/service_role anahtarı istemcide bulunmaz.

## Mevcut Supabase

Proje: `jcavmmyzrssgchloagii` (trocki-messenger). Bu uygulama için oluşturulan bağımsız Supabase projesidir; önceki VITANEX projesi kullanılmaz.

`supabase/bootstrap-new-project.sql`, boş projeye uygulanmış başlangıç şemasıdır. Canlı projeye `trocki_messenger_initial_schema` migration'ı uygulanmıştır. Aynı projeye tekrar çalıştırılmamalıdır. `supabase/schema.sql` önceki kurulumdan gelen şema referansıdır; yeni boş kurulumlar için bootstrap dosyası kullanılır.

**Gerekli ayar:** Authentication → Sign In / Providers → Anonymous Sign-Ins → Allow anonymous sign-ins → Save.

RLS, sohbet üyeliğine göre erişimi sınırlar. `messenger-media` bucket'ı özeldir; yüklemeler 10 MB ve izin verilen MIME türleriyle sınırlıdır. Sunucuda kontrollü işlemler için private şemadaki fonksiyonlara yalnızca doğrulanmış kimlikler erişebilir. Üç kullanıcılı SQL doğrulaması `tests/database.sql` içindedir; tek transaction içinde çalışır ve `ROLLBACK` ile test verilerini geri alır.

## İlk sürüm sınırları

- Misafir oturumu bu tarayıcıya aittir. Site verileri silinirse veya başka cihaz kullanılırsa eski hesaba erişim kaybolur.
- Mesajlar uçtan uca şifrelenmez. Grup yöneticisi araçları, uygulama kapalıyken push bildirimleri, arama ve kalıcı hesap kurtarma bu sürümde yoktur.
- Çevrimiçi durumu anlık kopuşlarda yaklaşık 60 saniyede güncellenir. Realtime olayları kaçırıldığında açık uygulama 7 saniyede bir yeniler.
- Uzun sohbetlerde ilk yüklemede son 200 mesaj gösterilir; eski mesajlar ayrıca yüklenebilir.
- Tarayıcı bildirimleri ve mikrofon desteği cihaza, izinlere ve HTTPS'e bağlıdır.

## Yayınlama

GitHub kaynak deposu: https://github.com/trocki59-byte/trocki-messanger

Sites kimliği `.openai/hosting.json` içinde tutulur. Statik paket `dist/` ve hosting manifestinden oluşur. Canlı yayın için derlenen commit, Sites kaynak deposuna da gönderilir. Kod değişiklikleri tek başına otomatik yayın yapmaz.

## GitHub Pages otomatik yayını

`.github/workflows/pages.yml`, `main` dalına gönderilen her değişiklikte `npm ci`, `npm test` ve `npm run build` çalıştırır. Yalnızca başarılı derlemenin `dist/` çıktısı GitHub Pages'e yayınlanır. Pull request'lerde test ve derleme yapılır; yayın yapılmaz. Actions ek bir Supabase gizli anahtarı gerektirmez.

GitHub depo ayarı: **Settings → Pages → Source: GitHub Actions**. `vite.config.js` içindeki göreli taban yolu, hem depo alt dizinindeki Pages adresini hem Sites adresini destekler.

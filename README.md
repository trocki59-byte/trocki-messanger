# trocki-messanger

Telefon ve bilgisayar için hesap gerektirmeden açılan Türkçe web arayüzü.

## Güncel sürüm: hesapsız ve yerel

Kullanıcının talebiyle zorunlu misafir hesabı kaldırıldı. Uygulama Supabase Auth'a bağlanmadan doğrudan açılır. Güncel giriş noktası `src/local-api.js` ve `src/local-store.js` kullanır.

- Kendime notlar alanında yazılı not, fotoğraf ve 60 saniyeye kadar ses kaydı.
- Yazılı notlar ve ayarlar localStorage'da, fotoğraf ve ses dosyaları IndexedDB'de tutulur.
- Gece, Sade, Mor ve Sıcak temaları; yerel görünen ad.
- Giriş, kayıt, şifre ve misafir hesabı gerekmez.

**Bu sürüm kişiler arasında internet üzerinden mesaj göndermez.** Kişi ekleme, grup sohbetleri ve bildirimler etkin değildir; arayüz bunu açıkça belirtir. Yerel kayıtlar için iletildi/okundu bilgisi gösterilmez. Tarayıcı verilerinin silinmesi kayıtları siler; başka cihazlarda bu verilere erişilemez. Yerel medya için üst sınır 10 MB'dır. Mikrofon HTTPS ve tarayıcı izni gerektirir.

## Geliştirme

Node.js 22 veya üstü:

```sh
npm ci
npm test
npm run dev
npm run build
```

## Kaynak ve yayın

GitHub: https://github.com/trocki59-byte/trocki-messanger

`.github/workflows/pages.yml`, `main` dalına gönderilen kodu test eder, derler ve GitHub Pages'e yayınlamayı dener. Pages için depo **Settings → Pages → Source: GitHub Actions** ayarı gerekir. `vite.config.js` göreli dosya yollarıyla hem Pages hem Sites barındırmasını destekler. Sites kimliği `.openai/hosting.json` içindedir.

## Önceki sunucu çalışması

`src/api.js` ve `supabase/` önceki Supabase uygulamasının referans dosyalarıdır. Güncel uygulama bunları içe aktarmaz, Supabase'e istek göndermez ve buluttaki verilerin erişim kurallarını değiştirmez. Bağımsız `trocki-messenger` projesindeki mevcut veriler silinmemiştir.

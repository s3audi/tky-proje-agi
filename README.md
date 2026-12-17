# TKY Örümcek Ağı — Toplam Kalite Yönetimi

AI Studio, Antigravity, Arena.ai, Codex, ChatGPT, Figma Coding ve Statik HTML projelerinizi tek bir etkileşimli örümcek ağı üzerinde yöneten **Toplam Kalite Yönetimi (TKY / PUKÖ)** uygulaması.

## Özellikler
- **Google ile Bağlan (Google Identity Services)** + anında test için tek tık **Demo Girişi**
- **İnteraktif Örümcek Ağı (Graph)**: Düğüm sürükleme, yakınlaştırma/kaydırma, kalite halkalarına otomatik dizme (`Ağa Diz`) ve projeler arası `Bağ Kur` modu
- **PUKÖ (Planla–Uygula–Kontrol Et–Önlem Al)** aşama ve not yönetimi
- **TKY Kalite Puanı (0–100)** ve proje bazlı **Kalite Kontrol Listesi**
- **TKY Matris (Tablo)** görünümü ve platform dağılım özeti
- **JSON Dışa / İçe Aktar** ile tek tıkla yedekleme

## Cloudflare Pages Üzerinde Yayınlama

### Yöntem 1: Doğrudan `dist` Klasörü ile (En Hızlı)
```bash
npm install
npm run build
npx wrangler pages deploy dist --project-name tky-proje-agi
```
veya Cloudflare Dashboard > **Workers & Pages** > **Create** > **Pages** > **Upload assets** bölümünden `dist` klasörünü sürükleyip bırakabilirsiniz.

### Yöntem 2: GitHub Bağlantısı ile
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment Variable (isteğe bağlı):** `VITE_GOOGLE_CLIENT_ID=<Google OAuth 2.0 Client ID>`

## Google ile Bağlan Ayarı
1. [Google Cloud Console — Credentials](https://console.cloud.google.com/apis/credentials?utm_source=antigravity) üzerinden bir **OAuth 2.0 Client ID (Web application)** oluşturun.
2. **Authorized JavaScript origins** listesine Cloudflare Pages adresinizi ekleyin (örn. `https://tky-proje-agi.pages.dev`).
3. Client ID değerini Cloudflare Pages ortam değişkeni (`VITE_GOOGLE_CLIENT_ID`) olarak ekleyin veya doğrudan uygulamanın giriş ekranındaki **Google ile Bağlan** ayar kutusuna yapıştırın.

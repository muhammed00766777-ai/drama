# DramaPall - Kurulum

Yapı: Render (site + API) + Neon (PostgreSQL veritabanı) + Cloudinary (video yükleme).

## 1) Veritabanı (neon.tech)
1. neon.tech -> ücretsiz hesap -> New Project.
2. Dashboard'daki "Connection string" değerini kopyala (postgres://... ?sslmode=require). Bu DATABASE_URL olacak.
Tablolar site ilk açıldığında otomatik oluşur.

## 2) Video depolama (cloudinary.com)
1. Ücretsiz hesap aç. Dashboard'dan "Cloud name" değerini not al.
2. Settings -> Upload -> Upload presets -> Add: Signing mode = Unsigned. Preset adını not al.

## 3) GitHub
1. github.com -> New repository (ör. dramapall).
2. Bu klasörün İÇİNDEKİ dosyaları yükle (Add file -> Upload files): server.js, package.json, .gitignore, .env.example, README.md ve public klasörü.
   Ya da: git init && git add . && git commit -m "ilk" && git branch -M main && git remote add origin REPO_URL && git push -u origin main

## 4) Render (render.com)
1. New -> Web Service -> GitHub reposunu seç.
2. Runtime: Node. Build Command: npm install. Start Command: npm start. Plan: Free.
3. Environment Variables ekle:
   DATABASE_URL, SECRET (uzun rastgele metin), ADMIN_USER, ADMIN_PASS (güçlü şifre),
   CLOUDINARY_CLOUD, CLOUDINARY_PRESET
4. Deploy. Adres: https://uygulaman.onrender.com

## 5) Kullanım
Siteye gir -> Giriş Yap -> ADMIN_USER / ADMIN_PASS -> Yönetim paneli.
Not: Ücretsiz Render planı 15 dk işlem yapılmazsa uyur, ilk açılış 30-60 sn sürebilir.

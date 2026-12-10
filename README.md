# Serat Ulem Digital — Pawiwahan Agung Adat Jawa

Aplikasi **undangan pernikahan digital bernuansa Adat Jawa Keraton (*Raja & Ratu*)** yang dirancang untuk disebarkan secara personal melalui **WhatsApp**, dilengkapi konfirmasi kehadiran (**RSVP**) real-time, buku tamu online, peta lokasi interaktif Google Maps, galeri foto layar penuh, musik latar bervolume fleksibel, hitung mundur acara, serta panel kendali penuh melalui `/admin`.

---

## Fitur Utama

### 1. Pengalaman Undangan Tamu (`/`)
- **Personalisasi Nama Tamu Otomatis**: Membaca parameter URL (`?to=`, `?tamu=`, atau `?guest=`) untuk menyapa setiap penerima secara khusus pada tirai sampul, beranda, hingga footer—tanpa bilah navigasi atau tombol bagikan agar privasi undangan terjaga.
- **Estetika Adat Jawa Keraton**: Palet warna *Royal Parchment* & *Sogan Velvet* dengan aksen emas, ornamen SVG khusus (*Gunungan*, *Mahkota Keraton*, *Ukiran Sudut*, dan *Batik Kawung*), tipografi klasik `Cinzel` + `Lora`, serta koreografi animasi halus berbasis `motion`.
- **Hitung Mundur Acara Real-Time**: Menghitung hari, jam, menit, dan detik menuju prosesi suci dengan pembaruan setiap detik.
- **Perjalanan Cinta (Love Story Timeline)**: Linimasa bernuansa keraton yang menceritakan kisah pasangan dari awal berjumpa, menjalin kasih, lamaran, hingga menuju pelaminan.
- **Rangkaian Acara & Foto Khusus**: Menampilkan detail jadwal **Akad Nikah / Panggih** dan **Resepsi Adat Jawa** lengkap dengan foto terpisah, waktu, tempat, serta catatan busana.
- **Galeri Momen & Lightbox**: Kisi foto berbingkai emas dengan pratinjau layar penuh (*lightbox*) dan keterangan momen.
- **Peta Lokasi Interaktif & Rute**: Terintegrasi dengan Google Maps API untuk menampilkan penanda lokasi acara beserta petunjuk rute langsung dari lokasi tamu.
- **RSVP Real-Time & Buku Tamu Tanpa Login**: Tamu undangan dapat langsung mengisi konfirmasi kehadiran dan menulis doa restu tanpa perlu masuk akun Google.
- **Kontrol Musik Latar**: Musik latar lembut berbasis Web Audio API yang dapat dijeda/diputar ulang, dibisukan, dan diatur tingkat volumenya.

### 2. Pusat Kontrol Pengelola (`/admin`)
Dilindungi oleh autentikasi **Google Sign-In** yang diverifikasi oleh aturan keamanan Firestore:
- **Identitas & Teks Lengkap**: Mengubah nama mempelai, keterangan orang tua, kata sambutan, sapaan sampul, hingga kalimat penutup.
- **Editor Perjalanan Cinta (Kisah Cinta)**: Menambah, menyunting, mengurutkan ulang, atau menghapus hingga 6 babak linimasa kisah cinta lengkap dengan tahun, judul babak, lokasi, dan cerita.
- **Jadwal & Peta Acara**: Mengatur tanggal hitung mundur, informasi Akad & Resepsi, serta kueri pencarian dan alamat Google Maps.
- **Manajemen Foto & Galeri**: Mengganti seluruh 5 foto utama (Sampul, Beranda, Profil Mempelai, Akad, Resepsi) dan hingga 6 foto galeri melalui unggahan terkompresi otomatis atau URL gambar, lengkap dengan indikator kapasitas dokumen.
- **Pembuat Tautan WhatsApp (Satuan & Massal)**: Membuat tautan unik personal beserta template pesan WhatsApp yang dapat disunting dan langsung dikirim.
- **Moderasi Tamu & Kontrol Fitur**: Mengaktifkan/menonaktifkan bagian tertentu (Perjalanan Cinta, Galeri, Peta, RSVP, Buku Tamu, Musik), mengatur volume awal, memfilter daftar RSVP, mengunduh rekap **CSV**, serta menghapus entri RSVP/ucapan.
- **Sinkronisasi Langsung**: Setiap perubahan tersimpan ke Cloud Firestore dengan verifikasi token & server serta langsung memperbarui tampilan undangan tamu.

---

## Teknologi yang Digunakan

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite |
| **Styling & Animasi** | Tailwind CSS v4, Motion (`motion/react`), Lucide Icons |
| **Database & Auth** | Firebase Cloud Firestore & Firebase Authentication |
| **Peta & Lokasi** | `@vis.gl/react-google-maps` & Google Maps JavaScript API |
| **Audio** | Web Audio API (Sintesis instrumen lembut bawaan tanpa ketergantungan berkas eksternal) |

---

## Struktur Proyek

```text
├── public/
│   ├── favicon.ico                # Multi-size favicon keraton (16px–64px)
│   ├── favicon-32x32.png          # Ikon web PNG 32x32
│   └── apple-touch-icon.png       # Ikon perangkat mobile 180x180
├── src/
│   ├── assets/images/             # Aset gambar adat Jawa keraton
│   ├── components/
│   │   ├── AdminPage.tsx          # Panel pengelola /admin terproteksi
│   │   ├── AudioControl.tsx       # Kontrol putar/jeda & volume musik
│   │   ├── CountdownSection.tsx   # Hitung mundur menuju acara
│   │   ├── CoverScreen.tsx        # Tirai sampul personal tamu
│   │   ├── ErrorBoundary.tsx      # Penanganan error antarmuka React
│   │   ├── GallerySection.tsx     # Galeri foto & lightbox
│   │   ├── JavaneseOrnaments.tsx  # Ornamen SVG Gunungan, Mahkota, Kawung
│   │   ├── LocationMapSection.tsx # Peta interaktif Google Maps & rute
│   │   ├── RoyalMotion.tsx        # Komponen transisi gerak halus
│   │   ├── RsvpGuestbookSection.tsx # Form RSVP & buku tamu real-time
│   │   └── StoryTimelineSection.tsx # Linimasa Perjalanan Cinta (Love Story)
│   ├── types/
│   │   └── invitation.ts          # Tipe konfigurasi, preset, kompresor gambar
│   ├── utils/
│   │   └── audioSynth.ts          # Synthesizer musik latar Web Audio API
│   ├── App.tsx                    # Rute utama (/ dan /admin) & sinkronisasi
│   ├── firebase.ts                # Inisialisasi Firebase & helper error
│   └── index.css                  # Konfigurasi tema, font, dan tekstur batik
├── firebase-applet-config.json    # Konfigurasi proyek Firebase & database ID
├── firebase-blueprint.json        # Cetak biru skema data Firestore
├── firestore.rules                # Aturan keamanan baca/tulis Firestore
├── index.html                     # Entry HTML, meta OG, & web icons
└── package.json                   # Daftar dependensi dan skrip build
```

---

## Keamanan & Skema Data Firestore

Aturan keamanan pada `firestore.rules` memastikan:
1. **`invitation_config/{configId}`**: Dapat dibaca secara publik untuk menampilkan undangan, namun **hanya dapat dibuat/diubah/dihapus oleh akun admin terverifikasi** (`request.auth.token.email_verified == true`) dengan validasi tipe data, batas array galeri & kisah cinta (maks. 6), dan stempel waktu server.
2. **`rsvps/{rsvpId}` & `guestbook/{wishId}`**: Tamu dapat mengirimkan konfirmasi kehadiran dan ucapan tanpa login dengan validasi ketat panjang karakter, rentang jumlah tamu (`0–5`), dan pencegahan *shadow fields*. Pengubahan maupun penghapusan hanya diizinkan untuk admin.

---

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 18+
- Proyek Firebase dengan **Cloud Firestore** & **Authentication (Google Provider)** aktif
- Kunci API **Google Maps JavaScript API** (variabel `VITE_GOOGLE_MAPS_API_KEY`)

### Langkah Instalasi

1. **Instal dependensi**
   ```bash
   npm install
   ```

2. **Konfigurasi variabel lingkungan**
   Salin `.env.example` menjadi `.env` (atau atur secrets di lingkungan hosting Anda) sesuai konfigurasi aplikasi dan Google Maps API Anda.

3. **Validasi aturan keamanan Firestore (opsional)**
   ```bash
   npx eslint firestore.rules
   ```

4. **Jalankan server pengembangan**
   ```bash
   npm run dev
   ```
   Aplikasi berjalan pada `http://localhost:3000`.
   - Halaman undangan tamu: `/?to=Nama%20Tamu`
   - Panel pengelola: `/admin`

5. **Pemeriksaan tipe & build produksi**
   ```bash
   npm run lint
   npm run build
   ```

---

## Panduan Singkat Penggunaan `/admin`

1. Buka alamat `/admin` pada browser dan masuk menggunakan akun Google admin terdaftar.
2. Sesuaikan nama mempelai, teks sampul, linimasa perjalanan cinta, jadwal Akad & Resepsi, serta alamat peta lokasi pada tab **Mempelai & Teks**, **Kisah Cinta**, dan **Akad, Resepsi & Peta**.
3. Perbarui foto utama maupun galeri momen melalui tab **Semua Foto & Galeri**, lalu klik **Simpan Semua Perubahan**.
4. Gunakan tab **Pembuatan Link WA** untuk menghasilkan tautan personal (satuan atau massal) dan menyebarkan undangan langsung ke WhatsApp tamu.
5. Pantau rekap konfirmasi kehadiran, unduh data CSV, atau kelola visibilitas fitur pada tab **Tamu & Fitur**.

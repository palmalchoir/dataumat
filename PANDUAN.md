# Panduan Deploy: Pendataan Umat Lingkungan Santo Paulus Malang

Hasil akhir: aplikasi web di `https://NAMA-GITHUB.github.io/NAMA-REPO/`, database dan login di Supabase.

Isi folder ini:

| File | Fungsi |
|---|---|
| `index.html` | Kerangka halaman |
| `css/app.css` | Seluruh tampilan |
| `js/app.js` | Logika utama (login, data, dashboard, jadwal) |
| `js/riwayat.js` | Riwayat perubahan |
| `js/data-tools.js` | Cadangan Excel dan Rapikan data |
| `js/boot.js` | Dijalankan terakhir: PWA dan pemulihan login |
| `config.js` | Alamat dan kunci Supabase (Anda isi) |
| `sw.js`, `manifest.webmanifest` | Agar aplikasi bisa dipasang di layar utama HP |
| `assets/` | Logo, ikon, template impor Excel |
| `supabase/schema.sql` | Tabel dasar, aturan akses, mode tamu |
| `supabase/tambahan-v2.sql` | Status anggota, jadwal, kunjungan |
| `supabase/tambahan-v3.sql` | Riwayat perubahan |

**Penting:** semua file dan folder di atas harus ikut diunggah ke GitHub dengan struktur yang sama. Cara termudah: ekstrak zip, lalu seret seluruh isi folder `umat-supabase` ke halaman unggah GitHub (**Add file > Upload files**). Folder ikut terunggah.

## Tahap 1. Buat proyek Supabase
1. Daftar di supabase.com, lalu **New project**.
2. Isi nama (misalnya `umat-paulus`), buat **Database password** dan simpan di tempat aman.
3. Pilih region **Southeast Asia (Singapore)**. Klik **Create new project** dan tunggu selesai.

## Tahap 2. Buat database
1. Buka **SQL Editor > New query**.
2. Tempel seluruh isi `supabase/schema.sql`, lalu klik **Run**. Hasilnya harus "Success".
3. Skrip ini sudah memuat perintah `GRANT`. Sejak 2026 Supabase tidak lagi memberi izin otomatis pada tabel baru, jadi tanpa itu login gagal dengan "permission denied".
4. Cek di **Table Editor**: ada tabel `keluarga`, `anggota`, `profiles`, `pengaturan`.

## Tahap 2b. Jalankan tambahan fitur (status anggota, jadwal, kunjungan)
1. Buka **SQL Editor > New query**, tempel isi `supabase/tambahan-v2.sql`, lalu **Run**.
2. Proyek yang sudah berjalan: cukup jalankan file ini sekali. Proyek baru: jalankan `schema.sql` dulu, baru file ini.
3. Tanpa langkah ini, menu Jadwal dan Kunjungan kosong dan status anggota tidak tersimpan.

## Tahap 2c. Aktifkan riwayat perubahan
Jalankan `supabase/tambahan-v3.sql` satu kali di SQL Editor. Setelah itu setiap tambah, ubah, dan hapus tercatat otomatis dan bisa dilihat admin di menu **Riwayat**.

## Tahap 3. Atur login
1. Buka **Authentication > Sign In / Providers > Email**.
2. Matikan **Confirm email**. Persetujuan admin sudah menjadi penjaga akses, jadi umat tidak perlu konfirmasi email. (Jika dibiarkan aktif, umat harus klik link email dulu dan email konfirmasi gratis dibatasi jumlahnya.)
3. Biarkan **Allow new users to sign up** aktif, karena umat mendaftar sendiri.
4. Nanti setelah Tahap 6, kembali ke **Authentication > URL Configuration**. Isi **Site URL** dan tambahkan alamat GitHub Pages Anda di **Redirect URLs**. Ini wajib agar tautan **Lupa kata sandi** kembali ke aplikasi.
5. Email reset dari Supabase bawaan dibatasi jumlahnya per jam. Jika umat banyak, pasang SMTP sendiri di **Authentication > SMTP Settings**.

## Tahap 4. Isi config.js
1. Buka **Project Settings > API** (atau **API Keys**).
2. Salin **Project URL** dan kunci **anon / publishable**.
3. Edit `config.js`, ganti dua nilainya.
4. Kunci ini boleh publik karena akses dibatasi aturan database. **Jangan pernah** memakai kunci `service_role` di sini.

## Tahap 5. Taruh di GitHub dan aktifkan hosting
1. Di github.com: **New repository**, beri nama (misalnya `umat-paulus`), pilih **Public** (GitHub Pages gratis memerlukan repo publik). Data umat tidak ada di repo, hanya kode. **Jangan unggah file Excel berisi data umat ke GitHub**, karena repo publik bisa dibaca siapa saja.
2. Klik **uploading an existing file**, unggah `index.html`, `config.js`, folder `supabase`, dan `PANDUAN.md`, lalu **Commit changes**.
3. Buka **Settings > Pages**. Pada **Build and deployment**, pilih **Source: Deploy from a branch**, **Branch: main**, folder **/ (root)**, lalu **Save**.
4. Tunggu 1 sampai 2 menit. Alamat aplikasi muncul di bagian atas halaman Pages.

## Tahap 6. Buat akun admin pertama
1. Buka alamat aplikasi. Isi email dan kata sandi (minimal 6 karakter), lalu klik **Daftar akun umat baru**.
2. Di Supabase **SQL Editor**, jalankan (ganti emailnya):
   ```sql
   update public.profiles set role = 'admin', status = 'aktif' where email = 'EMAIL_ANDA@contoh.com';
   ```
3. Kembali ke aplikasi, klik **Masuk**. Menu Dashboard, Data umat, Impor, dan Akun akan muncul.
4. Isi **Site URL** (Tahap 3 poin 4).

## Tahap 7. Impor data lama dari Excel
Dari aplikasi lama (Apps Script), klik **Unduh Excel**. File itu sudah memakai format impor. Lalu di aplikasi baru:
1. Masuk sebagai admin, buka tab **Impor**.
2. Klik **Unduh template Excel** jika Anda menyusun data dari awal.
3. Pilih file Excel, periksa pratinjau, lalu klik **Impor**.
4. Baca ringkasan hasilnya. Impor ulang file yang sama aman, karena anggota yang sudah ada dilewati.
5. Untuk data pernikahan lingkungan, pakai `data-keluarga-paulus-malang-siap-impor.xlsx`.

## Tahap 8. Mode tamu dan akun umat
- **Mode tamu** aktif secara bawaan. Tamu bisa melihat data seperti admin (dashboard, Data umat, Data keluarga, Data pasangan) tetapi hanya membaca: **No KK disembunyikan dan tanggal lahir diganti usia**, serta tidak ada tombol ubah, hapus, impor, atau unduh. Admin bisa mematikannya di tab **Akun**.
- **Akun umat:** umat membuka alamat aplikasi, klik **Daftar akun umat baru**, lalu menunggu. Admin membuka tab **Akun**, klik **Setujui**, memilih keluarganya, dan menyimpan. Umat hanya melihat dan mengubah keluarganya sendiri.

## Tahap 9. Uji sebelum dipakai
- [ ] Admin: tambah keluarga dan anggota, hasilnya muncul di Data umat.
- [ ] Daftar akun uji, masuk: muncul "menunggu persetujuan".
- [ ] Setujui akun uji sebagai umat: hanya satu keluarga yang terlihat, tidak ada tab Dashboard atau Akun.
- [ ] Tamu: hanya dashboard, tanpa nama.
- [ ] Muat ulang halaman: login tetap tersimpan.

## Tahap 9b. Pasang di HP (opsional)
Buka alamat aplikasi di Chrome (Android) lalu pilih **Tambahkan ke layar utama**, atau di Safari (iPhone) pilih **Bagikan > Tambah ke Layar Utama**. Aplikasi tampil seperti aplikasi biasa. Data tetap diambil langsung dari Supabase dan tidak disimpan di HP.

## Tahap 10. Perawatan
- **Proyek gratis dijeda** setelah seminggu tanpa aktivitas database. Pulihkan lewat tombol **Resume project** di dashboard Supabase (data tetap ada). Pemakaian rutin biasanya cukup mencegahnya. Paket Pro menghilangkan jeda dan menambah backup otomatis.
- **Backup manual:** tiap bulan buka menu **Impor Excel** lalu klik **Unduh cadangan lengkap** (keluarga, anggota, jadwal, kunjungan) dan simpan file-nya. Paket gratis tidak punya backup otomatis.
- **Ubah kode:** edit file di GitHub, lalu **Commit**. Halaman diperbarui dalam beberapa menit.
- **Lupa kata sandi:** admin tidak bisa melihat kata sandi. Atur ulang lewat Supabase **Authentication > Users**.

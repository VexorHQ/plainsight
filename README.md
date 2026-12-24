# PlainSight

Foto label atau dokumen, dengar penjelasan sederhana, lalu bertindak. PlainSight membantu lansia, pengguna low-vision, dan warga yang kesulitan membaca dokumen resmi: obat, label makanan, surat/tagihan, dokumen warga, struk belanja, papan pengumuman/jadwal, dan menu warung dalam satu pipeline.

Dokumen ini sensitif, jadi PlainSight dirancang membaca di perangkat pengguna dengan model vision lokal VisionPsy2, tanpa akun dan tanpa cloud.

## Status

Demo alur publik dengan contoh fiktif berlabel jelas. Pipeline lokal VisionPsy2 ada di `pipeline/README.md` dan disiapkan untuk jendela submit VisionPsy Hackathon 11–17 Januari 2027. Belum ada hasil model nyata yang diklaim di demo ini.

## Jalankan lokal

```bash
npm install
npm run dev
```

## Ekosistem PlainSight

Satu aplikasi, lima sub-projek yang saling terhubung dan berbagi data, satu pipeline VisionPsy2 lokal. Sekali scan di Baca, hasilnya mengalir sendiri ke sub-projek lain:

- **PlainSight Baca** — inti ekosistem, untuk siapa pun: foto dokumen apa pun, dideteksi dan dibacakan otomatis.
- **PlainSight Dompet** — untuk pengatur uang rumah: nota jadi catatan pengeluaran, anggaran, deteksi harga tidak wajar.
- **PlainSight Sehat** — untuk lansia dan pengasuh: label obat dan makanan jadi pengingat dosis, alergen, jadwal kontrol.
- **PlainSight Keluarga** — untuk satu rumah banyak anggota: jadwal, undangan, tiket, paket, daftar belanja jadi pengingat bersama.
- **PlainSight Usaha** — untuk pedagang warung dan UMKM: buku utang, stok menipis, nota kulakan tercatat tanpa mengetik ulang.

## Fitur

- Tujuh mode satu pipeline: Obat, Makanan, Surat, Dokumen, Struk (catatan pengeluaran), Pengumuman (jadwal jadi pengingat), Menu (harga warung dibacakan)
- Penjelasan bahasa sederhana teks besar, dibacakan suara perangkat
- Data penting bisa dikoreksi, koreksi ditandai
- Peringatan kadaluarsa, alergen, tenggat, total/kembalian struk, perubahan jadwal dan harga
- Aksi nyata: pengingat, checklist, catatan, tersimpan lokal
- Catatan pengeluaran dari nota: item dan total tersimpan lokal, ringkasan harian dan bulanan, ekspor CSV, hapus per catatan
- Panel jawaban asli model berdampingan hasil akhir
- Aksesibilitas: target sentuh besar, kontras kuat, huruf bisa diperbesar, reduced-motion dihormati

## Batas

PlainSight membaca dan menjelaskan tulisan. Ia tidak memberi saran medis dan bisa salah baca; field kritis wajib diperiksa pada kemasan atau surat asli.

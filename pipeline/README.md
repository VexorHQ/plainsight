# Pipeline lokal VisionPsy2

PlainSight dirancang membaca foto di perangkat pengguna dengan VisionPsy2 lokal, tanpa cloud dan tanpa API key.

## Rencana integrasi (jendela submit 11–17 Jan 2027)

1. Unduh VisionPsy2-850M GGUF (q4_k_m-imat) + mmproj q8 dari repo resmi Tether/QVAC.
2. Jalankan llama-server terpin di 127.0.0.1, contoh:
   `llama-server -m visionpsy2-850m-q4_k_m-imat.gguf --mmproj mmproj-q8.gguf --host 127.0.0.1 --port 8080`
3. Aplikasi mengirim gambar sebelum pertanyaan, `enable_thinking=False`, satu prompt ekstraksi per mode (obat/makanan/surat/dokumen) meminta JSON sesuai skema field.
4. Jawaban asli model ditampilkan apa adanya di panel "Jawaban asli model". JSON gagal parse ditampilkan sebagai gagal, field tidak terbaca ditandai, tidak dikarang.
5. RESULTS.md diisi 3 contoh nyata (termasuk 1 buram): gambar, ekspektasi, jawaban asli, hasil akhir, koreksi ditandai.

## Status jujur

Halaman publik saat ini demo alur dengan contoh fiktif yang dilabeli jelas. Model belum terhubung di demo publik dan belum ada hasil model nyata yang diklaim. Integrasi dan pengukuran latensi CPU dilakukan di jendela build resmi.

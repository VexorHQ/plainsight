# RESULTS — PlainSight

Status: menunggu run model lokal VisionPsy2 di jendela 11–17 Jan 2027.
Belum ada hasil model nyata; contoh di demo publik bersifat fiktif dan tidak
dipakai sebagai bukti. Pipeline: `pipeline/run_local.py` + `pipeline/prompts.json`.

Cara mengisi: jalankan `python3 pipeline/run_local.py --mode <mode> --image <foto>`
untuk tiap contoh, tempel jawaban asli model apa adanya, tandai koreksi manusia.

## Contoh 1 — label obat (jelas)

- Gambar: _diisi saat run nyata_
- Ekspektasi: nama, dosis tertulis, isi, kedaluwarsa terbaca persis.
- Jawaban asli VisionPsy2: _belum ada_
- Hasil akhir: _belum ada_
- Koreksi manusia: _belum ada_
- Latensi CPU: _belum diukur_

## Contoh 2 — surat/tagihan (jelas)

- Gambar: _diisi saat run nyata_
- Ekspektasi: pengirim, kewajiban, jumlah, jatuh tempo terbaca persis.
- Jawaban asli VisionPsy2: _belum ada_
- Hasil akhir: _belum ada_
- Koreksi manusia: _belum ada_
- Latensi CPU: _belum diukur_

## Contoh 3 — label makanan buram (kasus sulit)

- Gambar: _diisi saat run nyata, foto sengaja buram/miring_
- Ekspektasi: alergen terbaca; field yang tidak terbaca harus `null`,
  tidak dikarang.
- Jawaban asli VisionPsy2: _belum ada_
- Hasil akhir: _belum ada_
- Koreksi manusia: _belum ada_
- Perbaikan yang diharapkan dari Research: _diisi dari kegagalan nyata_
- Latensi CPU: _belum diukur_

## Ringkasan skor

| Contoh | Field benar | Field total | Koreksi |
|---|---|---|---|
| 1 Obat | – | 4 | – |
| 2 Surat | – | 4 | – |
| 3 Buram | – | 4 | – |

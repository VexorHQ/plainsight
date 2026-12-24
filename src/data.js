export const MODES = {
  obat: { label: 'Obat', color: '#007A6E', soft: '#E2F4F1', icon: 'bottle' },
  makanan: { label: 'Makanan', color: '#9A6A00', soft: '#FFF3D6', icon: 'pack' },
  surat: { label: 'Surat', color: '#1479C9', soft: '#E3F0FC', icon: 'mail' },
  dokumen: { label: 'Dokumen', color: '#7C5CBF', soft: '#EFEAFB', icon: 'folder' },
}

export const SAMPLES = [
  {
    id: 'obat', mode: 'obat', chip: 'Contoh Obat',
    title: 'Label obat — data contoh fiktif',
    label: ['SEHATFARMA', 'Parasetamol 500 mg', 'Tablet salut selaput · isi 10', 'Dosis tertulis: 1 tablet, 3 kali sehari sesudah makan', 'Kedaluwarsa: Maret 2027', 'Simpan di tempat kering'],
    explanation: 'Ini obat parasetamol 500 miligram. Pada label tertulis: minum 1 tablet, 3 kali sehari, sesudah makan. Obat ini kedaluwarsa Maret 2027. Periksa lagi ke apoteker sebelum minum.',
    fields: [
      { k: 'Nama obat', v: 'Parasetamol 500 mg' },
      { k: 'Dosis tertulis', v: '1 tablet, 3 kali sehari sesudah makan', critical: true },
      { k: 'Isi', v: '10 tablet' },
      { k: 'Kedaluwarsa', v: 'Maret 2027' },
    ],
    warning: 'Jangan melebihi dosis tertulis. PlainSight hanya membaca label, bukan memberi saran medis.',
    action: { kind: 'reminder', label: 'Buat pengingat minum obat', detail: '3 kali sehari sesudah makan' },
    raw: '{"mode":"obat","nama":"Parasetamol 500 mg","dosis_tertulis":"1 tablet, 3 kali sehari sesudah makan","isi":"10 tablet","kedaluwarsa":"2027-03"}',
  },
  {
    id: 'surat', mode: 'surat', chip: 'Contoh Surat',
    title: 'Surat tagihan — data contoh fiktif',
    label: ['PEMERINTAH KOTA CONTOH', 'Tagihan retribusi kebersihan', 'Nomor: 0042/RTB/2026', 'Nama: Keluarga Contoh', 'Jumlah: Rp85.000', 'Jatuh tempo: 10 Januari 2027'],
    explanation: 'Ini tagihan retribusi kebersihan dari Pemerintah Kota Contoh. Jumlahnya delapan puluh lima ribu rupiah. Batas bayarnya 10 Januari 2027, jadi jangan sampai lewat tanggal itu.',
    fields: [
      { k: 'Pengirim', v: 'Pemerintah Kota Contoh' },
      { k: 'Kewajiban', v: 'Retribusi kebersihan' },
      { k: 'Jumlah', v: 'Rp85.000', amount: 85000 },
      { k: 'Jatuh tempo', v: '10 Januari 2027' },
    ],
    warning: 'Tenggat 10 Januari 2027. Catat sekarang supaya tidak terlewat.',
    action: { kind: 'deadline', label: 'Catat tenggat pembayaran', detail: '10 Januari 2027 · Rp85.000' },
    raw: '{"mode":"surat","pengirim":"Pemerintah Kota Contoh","kewajiban":"Retribusi kebersihan","jumlah":85000,"jatuh_tempo":"2027-01-10"}',
  },
  {
    id: 'buram', mode: 'makanan', chip: 'Contoh Label Buram',
    title: 'Label makanan buram — kasus sulit, data fiktif',
    label: ['BISKUIT GANDUM CONTOH', 'Berat bersih 200 g', 'Komposisi: gandum, gula, susu bubuk, kacang tanah', 'Gula total: 18 g per sajian', 'Mengandung alergen: susu, kacang tanah, gluten', 'Baik digunakan sebelum: 02/2027'],
    explanation: 'Ini biskuit gandum. Labelnya buram, tetapi terbaca mengandung susu, kacang tanah, dan gluten. Gulanya 18 gram per sajian, cukup tinggi. Baik digunakan sebelum Februari 2027.',
    fields: [
      { k: 'Produk', v: 'Biskuit Gandum Contoh 200 g' },
      { k: 'Alergen', v: 'Susu, kacang tanah, gluten', critical: true },
      { k: 'Gula', v: '18 g per sajian' },
      { k: 'Kedaluwarsa', v: null },
    ],
    warning: 'Ada alergen susu dan kacang tanah. Satu field tidak terbaca karena foto buram — periksa kemasan asli.',
    action: { kind: 'note', label: 'Simpan catatan alergen', detail: 'Susu, kacang tanah, gluten' },
    raw: '{"mode":"makanan","produk":"Biskuit Gandum Contoh","alergen":["susu","kacang tanah","gluten"],"gula_g":18,"kedaluwarsa":null}',
  },
  {
    id: 'dokumen', mode: 'dokumen', chip: 'Contoh Dokumen',
    title: 'Dokumen warga — data contoh fiktif',
    label: ['KARTU KELUARGA CONTOH', 'Kepala keluarga: Bapak Contoh', 'Anggota: 4 orang', 'Alamat: Jalan Contoh No. 1', 'Diterbitkan: 12 Mei 2024'],
    explanation: 'Ini Kartu Keluarga contoh dengan 4 anggota. Dokumen seperti ini biasanya dibawa saat mengurus layanan warga. Data aslinya tetap di perangkat ini, tidak dikirim ke mana pun.',
    fields: [
      { k: 'Jenis dokumen', v: 'Kartu Keluarga' },
      { k: 'Kepala keluarga', v: 'Bapak Contoh' },
      { k: 'Anggota', v: '4 orang' },
      { k: 'Diterbitkan', v: '12 Mei 2024' },
    ],
    warning: 'Dokumen identitas bersifat pribadi. PlainSight membacanya hanya di perangkat ini.',
    action: { kind: 'checklist', label: 'Buat checklist berkas', detail: 'KK asli, KTP, surat pengantar RT' },
    raw: '{"mode":"dokumen","jenis":"Kartu Keluarga","kepala_keluarga":"Bapak Contoh","anggota":4,"diterbitkan":"2024-05-12"}',
  },
]

/* Isi halaman Panduan (dipakai juga untuk unduhan Word). Format: [judul, ringkas, [langkah...], tautan menu, tips] */
window.PANDUAN = {
  mulai: [
    ["Koordinator: atur identitas sekolah", "Sekali di awal, oleh koordinator.", [
      "Buka menu <b>Pengaturan & Data</b>.",
      "Periksa nama yayasan, nama sekolah, NPSN, alamat, telepon, email. Ganti logo bila perlu (<b>Ganti logo…</b>).",
      "Isi nama kepala sekolah, NIY, ketua yayasan, kota, kode nomor surat, tahun pelajaran, dan <b>tanggal visitasi</b>.",
      "Di kolom <b>Penanggung jawab folder</b>, isi PJ untuk folder A–M (mis. Waka Kurikulum untuk folder D).",
      "Klik <b>Simpan pengaturan</b>. Semua dokumen yang dibuat setelah ini otomatis memakai kop & nama pejabat tersebut."
    ], "#pengaturan", "Pratinjau kop (di kanan; di HP ada di bawah formulir) berubah saat Anda mengetik, jadi kesalahan ketik langsung terlihat."],
    ["Lihat apa yang kurang", "Setiap hari/minggu, oleh koordinator.", [
      "Buka <b>Pusat Kesiapan</b>. Lihat <b>skor kesiapan</b> dan rinciannya per aspek.",
      "Kerjakan dari daftar <b>Yang kurang</b>, mulai dari label <span class=\"tag s0\">Kritis</span>, lalu <span class=\"tag s1\">Penting</span>.",
      "Klik <b>Bagi tenggat otomatis</b> agar setiap berkas yang kurang punya batas waktu (dokumen wajib didahulukan).",
      "Di <b>Tugas per penanggung jawab</b>, buka nama PJ lalu klik <b>Kirim daftar via WhatsApp</b> untuk membagikan tugasnya.",
      "Untuk rapat, klik <b>Unduh laporan (Word)</b> — laporan berkop berisi skor, kesiapan per butir, masalah, dan daftar berkas yang kurang."
    ], "#kesiapan", "Skor adalah perkiraan internal untuk memantau persiapan, bukan prediksi nilai resmi asesor."]
  ],
  kerja: [
    ["Membuat dokumen yang belum ada", "Oleh PJ / guru yang ditugasi.", [
      "Buka <b>Pembuat Dokumen</b> (atau klik <b>✎ Buat</b> pada daftar berkas).",
      "Pilih dokumen di daftar kiri. Buka <b>Apa yang dicari asesor dari dokumen ini?</b> agar isinya tepat sasaran.",
      "Isi <b>nomor urut surat</b> dan <b>tanggal</b> — bulan romawi dan tahun terisi otomatis (contoh 012/SMKI-ANG/I/2027).",
      "Isi kolom isian. Bila tertulis <i>muncul 5×</i>, tulis satu baris untuk semua, atau 5 baris (satu per baris) untuk isi berbeda sesuai urutan di dokumen — misalnya 5 nama anggota tim.",
      "Klik <b>Buat & unduh</b>. File Word/Excel berkop langsung terunduh; status berkas berubah menjadi <i>Disiapkan</i>.",
      "Buka file di Word/Excel, lengkapi bagian yang masih <span style=\"background:#fff3b0;padding:0 4px\">kuning</span>, cetak & tandatangani bila perlu."
    ], "#buat", "Klik Simpan isian bila belum selesai — isian tersimpan dan bisa dilanjutkan, lalu dibuat ulang kapan saja."],
    ["Gambar & foto oleh Tim DKV", "Oleh guru Konsentrasi Keahlian DKV.", [
      "Buka <b>Gambar Tim DKV</b>. Koordinator mengisi nama guru DKV untuk setiap peran (desain, tata letak, foto, cetak), lalu <b>Simpan nama tim</b>.",
      "Klik <b>WA</b> di samping nama guru untuk mengirim daftar gambar yang menjadi tugasnya.",
      "Guru DKV membuat desain/foto sesuai ukuran di daftar, memakai foto asli kegiatan sekolah dan logo resmi.",
      "Simpan hasilnya di Drive, klik <b>+ Tautan</b> untuk menempel tautannya, lalu tandai <b>Selesai</b>.",
      "Tempel gambar ke kotak <b>TEMPAT GAMBAR</b> di dokumen terkait (Word: klik kotak › Sisipkan › Gambar)."
    ], "#gambar", "Gunakan filter peran untuk melihat tugas satu guru saja; unduh CSV untuk rapat tim."],
    ["Menyimpan bukti & tautan Drive", "Setelah dokumen selesai.", [
      "Unggah dokumen final (atau hasil pindai bertanda tangan) ke folder Google Drive akreditasi.",
      "Di Drive: klik kanan → Bagikan → Akses umum: <b>Siapa saja yang memiliki link</b> (Pelihat) → Salin link.",
      "Di web: buka <b>Berkas A–M</b>, klik baris berkas, tempel tautan, ubah status menjadi <b>Ada / lengkap</b>, lalu Simpan.",
      "Koordinator yang sudah memeriksa isi dokumen mengubah status menjadi <b>Terverifikasi tim</b>."
    ], "#berkas", "Centang \"ada tapi belum bertautan\" di Berkas A–M untuk menemukan berkas yang belum punya tautan."],
    ["Menulis narasi DKA", "Oleh tim inti / kepala sekolah.", [
      "Buka <b>Instrumen & DKA</b>, klik salah satu butir (1–14).",
      "Baca <b>Yang dilihat asesor</b> dan <b>Berkas terkait</b>.",
      "Klik <b>✎ Bantu susun narasi DKA</b>, isi 6 poin singkat (praktik, pelaku, frekuensi, dampak + data, refleksi, bukti), lalu <b>Tambahkan ke narasi</b>.",
      "Perbaiki kalimatnya. Perhatikan <b>cek mutu</b> di bawah kotak: usahakan semua bertanda ✓ dan minimal 150 kata.",
      "Tulisan tersimpan otomatis. Setelah 14 butir selesai, klik <b>Unduh semua DKA (Word)</b> untuk diunggah ke Sispena."
    ], "#instrumen", "Tulis praktik yang benar-benar terjadi. Asesor mencocokkan DKA dengan wawancara dan pengamatan."],
    ["Latihan wawancara visitasi", "Bersama guru, murid, orang tua.", [
      "Buka <b>Simulasi Visitasi</b>. Muncul satu pertanyaan asesor secara acak.",
      "Jawab dengan suara keras: sebut praktik nyata, contoh, data, dan dokumen buktinya. Buka <b>Lihat panduan jawaban</b> bila perlu.",
      "Tandai <b>Siap menjawab</b>, <b>Masih ragu</b>, atau <b>Belum bisa</b>. Klik <b>Pertanyaan lain ↻</b> untuk lanjut.",
      "Di bagian bawah, semua pertanyaan per butir bisa ditandai langsung. Targetkan semuanya <i>Siap</i> sebelum visitasi."
    ], "#simulasi", ""],
    ["Perangkat ajar guru & tahapan", "Pelengkap.", [
      "<b>Perangkat Ajar Guru</b>: tambahkan nama guru & mapel, centang perangkat yang sudah ada (CP, ATP, modul ajar, asesmen, dll.), tempel tautan folder Drive-nya.",
      "<b>Tahapan & Jadwal</b>: isi tanggal rencana tiap tahap dan klik <b>Selesai</b> bila sudah dilakukan."
    ], "#perangkat", ""],
    ["Saat visitasi", "Hari H.", [
      "Buka <b>Mode Asesor</b> di laptop/proyektor: tampil rapi per komponen & butir, berisi narasi DKA dan tautan bukti yang bisa diklik.",
      "Pastikan semua tautan Drive bisa dibuka tanpa login (uji dari HP lain sebelum hari H).",
      "Gunakan tombol <b>Cetak</b> di atas bila ingin versi kertas."
    ], "#asesor", ""]
  ],
  tim: ["Data tersimpan di <b>browser perangkat masing-masing</b> (tidak ada server). Cara bekerja bersama:", [
    "Setiap anggota tim bekerja di HP/laptopnya sendiri.",
    "Secara berkala (mis. setiap Jumat), anggota membuka <b>Pengaturan & Data → Ekspor data (.json)</b> dan mengirim filenya ke koordinator (WA/email).",
    "Koordinator klik <b>Impor & gabung</b> untuk setiap file. Isian terbaru yang dipakai; tidak ada yang tertimpa mundur.",
    "Koordinator lalu mengekspor data gabungan dan membagikannya kembali agar semua perangkat sama.",
    "Anggota baru: impor file dari koordinator — pengaturan, logo, dan kop ikut terbawa."
  ]],
  tanya: [
    ["Apakah dokumen saya terunggah ke internet?", "Tidak. Web hanya menyimpan daftar, status, dan tautan Drive di browser Anda. File asli tetap di Google Drive sekolah."],
    ["Bagian kuning di dokumen itu apa?", "Bagian yang harus diisi sesuai kondisi nyata sekolah. Isi lewat formulir Pembuat Dokumen atau langsung di Word/Excel."],
    ["Kop atau nama kepala sekolah salah?", "Perbaiki di Pengaturan, simpan, lalu buat/unduh ulang dokumennya."],
    ["Membuat dokumen gagal?", "Fitur penyesuaian butuh internet saat pertama dipakai. Bila gagal, web otomatis mengunduh templat biasa."],
    ["Data hilang setelah ganti HP / bersihkan browser?", "Data ada di browser. Rutinlah Ekspor data sebagai cadangan, lalu Impor di perangkat baru."],
    ["Berkas yang dimiliki sekolah tidak ada di daftar?", "Di Berkas A–M pilih foldernya, klik + Tambah berkas, isi nama & butir terkait."]
  ]
};

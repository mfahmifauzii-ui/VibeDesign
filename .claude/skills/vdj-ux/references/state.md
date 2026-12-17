# State: isi tiap keadaan

Tiap layar yang memuat data punya empat keadaan nyata ditambah satu keadaan tepi. Tulis **isinya**, bukan namanya.

| State | Isi | Contoh (CMS artikel) |
|---|---|---|
| Memuat | Kerangka (skeleton) dengan bentuk isi yang akan datang, bukan spinner di tengah kosong. Bila > 1 detik, beri teks kecil. | 5 baris skeleton dengan lebar bervariasi; judul halaman tetap tampil |
| Kosong | Apa yang akan muncul di sini + cara mengisinya + satu aksi. Bedakan "belum ada" dari "tidak ada hasil filter". | "Belum ada artikel. Tulis yang pertama." [Tulis artikel] / "Tidak ada hasil untuk 'kopi'. Hapus filter." |
| Galat | Apa yang salah dalam bahasa manusia + cara pulih + aksi (Coba lagi). Jangan kode mentah. Isian pengguna tidak hilang. | "Artikel tidak bisa disimpan. Periksa koneksi lalu coba lagi." [Coba lagi] |
| Sukses | Konfirmasi singkat yang menyebut apa yang terjadi; toast yang hilang sendiri atau tanda di tempat. Aksi destruktif: beri Urungkan. | "Artikel dipublikasikan." [Lihat] [Urungkan] |
| Tepi | Satu kasus ekstrem yang menguji tata letak. | nama sangat panjang, 500 baris, offline, hak akses terbatas |

## Aturan

- Keadaan memuat dan kosong tidak boleh sama; pengguna harus tahu mana yang terjadi.
- Galat sebagian (satu bagian gagal) tidak mematikan seluruh layar.
- Tombol aksi saat proses: nonaktif + label berubah ("Menyimpan..."), bukan hilang.
- Kosong pertama kali adalah peluang onboarding: contoh data atau satu langkah jelas.
- Offline/galat jaringan: data terakhir tetap terlihat dengan penanda "belum diperbarui".

## Cara menampilkan di mockup

Bila mockup harus memperlihatkan state ke klien, sediakan pengalih keadaan kecil (query `?state=kosong|galat|memuat`) atau layar contoh berurutan, supaya klien bisa melihat tiap keadaan tanpa mengubah kode.

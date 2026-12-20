# Brief uji "terasa AI" (subagent baru, terpisah dari juri rubrik)

Tujuan: mengukur apakah halaman terasa dikerjakan orang atau dirakit model. Rubrik Awwwards tidak mengukur ini dan cenderung menghukum desain konvensional.

Siapkan: folder `.jury/manusia/<A,B,C,...>/` berisi `1280-1..6.png` dan `390-1..4.png` per halaman, **label diacak**, peta label disimpan sendiri. Sertakan 1 sampai 3 pembanding nyata (situs buatan tim produk atau pembanding dari Meta/Gemini/ChatGPT) dan versi lama halaman yang sama. Tanpa pembanding, skor tidak bermakna.

Berikan ke subagent baru tanpa penjelasan lain: tiap halaman diberi (1) skor "terasa AI" 0-100, (2) tiga tanda AI dan tiga tanda manusiawi dengan berkas tangkapan, (3) tebakan pembuat dan keyakinan, lalu urutan dari paling manusiawi, dan 5 aturan pembeda. Hasil ke `.jury/manusia/hasil.md`.

Catatan jujur: logo di tangkapan bisa membocorkan asal; satu juri dan satu sampel memberi selisih kecil yang tidak bermakna (kurang dari sekitar 10 poin). Bandingkan arah dan alasan, bukan angka tunggal.

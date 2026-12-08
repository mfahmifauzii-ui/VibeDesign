# Casa Momo — section "Feel at Home. Beautifully." (diukur 2026-12-08, 1280 & 390)

Stack: Framer + Framer Motion, scroll-linked. Section 4000px (≈5 layar), 1 stage sticky 100vh overflow hidden, bg hijau gelap, teks krem rgb(255,240,202).

Lapisan di dalam stage:
1. 1 SVG line-art (arch + jendela + rak), opacity naik 0 -> 0.2, ikut membesar (scale) = "kamera masuk ke rumah".
2. 8 objek cut-out (kursi, bantal, lampu, bunga, radio, guci, tanaman, lukisan), WebP transparan. Semua `left/top:50%`, ukuran 16-25vw, z-index berjenjang (905 ... 430). Mulai kecil di titik tengah lalu scale besar + geser keluar tepi (lewat kamera), sehingga terasa terbang dari kedalaman. Urutan: kursi, bantal, lampu -> bunga, radio -> guci, tanaman, lukisan.
3. Headline (z 3000, di atas semua): per-huruf/kata `translateY(100px) rotate(8deg)` origin 50% 100%, masuk dari bawah (mask), keluar ke atas di akhir.
4. Di mobile objek lebih besar (36-44vw), headline pecah 2 baris. Header tetap.

Catatan: ritme = headline muncul di 15% pertama, objek lewat 15-85%, semua bersih di 100% lalu lanjut ke section berikut.

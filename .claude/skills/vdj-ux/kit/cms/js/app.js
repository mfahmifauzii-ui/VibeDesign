/* Contoh penyambungan kit CMS. Ganti SAMPLE dengan data yang spesifik untuk produk ini (boleh karangan yang masuk akal:
   nama panjang, status campuran, satu baris panjang). ?state=memuat|kosong|galat memperlihatkan tiap keadaan ke klien. */
(function () {
  var SAMPLE = [
    { id: 1, name: 'Panduan memulai untuk anggota baru', status: 'terbit', updated: '14 Des 2026' },
    { id: 2, name: 'Jadwal rapat bulanan', status: 'draf', updated: '13 Des 2026' },
    { id: 3, name: 'Laporan kegiatan semester ganjil beserta lampiran dokumentasi dan daftar hadir seluruh peserta', status: 'terbit', updated: '10 Des 2026' },
    { id: 4, name: 'Pengumuman libur', status: 'terbit', updated: '2 Des 2026' }
  ];
  var forced = new URLSearchParams(location.search).get('state');
  var tbl = UI.table(document.getElementById('tabel'), {
    columns: [
      { key: 'name', header: '[ISI kolom 1]', sortable: true },
      { key: 'status', header: '[ISI kolom 2]', sortable: true, render: function (r) { return '<span class="tag tag--' + (r.status === 'terbit' ? 'good' : 'neutral') + '">' + UI.esc(r.status) + '</span>'; } },
      { key: 'updated', header: '[ISI kolom 3]', sortable: true, align: 'right' }
    ],
    state: { status: 'loading' }, empty: '[ISI keadaan kosong: apa yang akan muncul dan cara mengisinya]',
    onRow: function (r) { UI.sheet(r.name, '<p>[ISI kolom 2]: ' + UI.esc(r.status) + '</p><p>[ISI kolom 3]: ' + UI.esc(r.updated) + '</p><div class="actions"><button class="btn" type="button" data-tutup>[ISI aksi detail]</button></div>'); }
  });
  function load() {
    tbl.set({ status: 'loading' }); if (forced === 'memuat') return;
    setTimeout(function () {
      if (forced === 'galat') tbl.set({ status: 'error', message: 'Data tidak bisa dimuat. Periksa koneksi lalu coba lagi.', retry: load });
      else tbl.set({ status: 'ready', rows: forced === 'kosong' ? [] : SAMPLE });
    }, 700);
  }
  load();
  document.getElementById('muat-ulang').onclick = load;

  UI.tabs(document.getElementById('tabs'));
  var dlg = UI.dialog('dlg-baru');
  document.getElementById('aksi-utama').onclick = dlg.open;
  document.getElementById('dlg-batal').onclick = dlg.close;
  document.getElementById('form-baru').addEventListener('submit', function (e) { e.preventDefault(); dlg.close(); UI.toast('[ISI pesan sukses]', 'good', function () { UI.toast('Dibatalkan'); }); });

  // navigasi: tampilkan #view-<hash>, tandai menu aktif, ganti h1 dari data-judul (opsional data-sub) dan mulai dari atas.
  // Tiap layar wajib punya judulnya sendiri; judul yang sama di semua rute membuat orang tidak tahu sedang di mana.
  function route() {
    var h = (location.hash || '#daftar').slice(1), views = document.querySelectorAll('.view'), cur = null;
    views.forEach(function (v) { v.hidden = v.id !== 'view-' + h; if (!v.hidden) cur = v; });
    if (!cur) { cur = views[0]; if (cur) cur.hidden = false; h = cur ? cur.id.replace('view-', '') : h; }
    document.querySelectorAll('.shell__nav nav a').forEach(function (a) { if (a.getAttribute('href') === '#' + h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var t = document.getElementById('judul-layar'); if (t && cur && cur.dataset.judul) t.textContent = cur.dataset.judul;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  addEventListener('hashchange', route); route();
})();

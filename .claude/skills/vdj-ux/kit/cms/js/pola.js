/* Perilaku kecil untuk pola beranda: master-detail (terbelah) dan saklar editor di mobile. Tanpa pustaka. */
(function () {
  document.querySelectorAll('.p-terbelah').forEach(function (root) {
    var rows = root.querySelectorAll('.p-baris'), detail = root.querySelector('.p-terbelah__detail');
    rows.forEach(function (r) { r.addEventListener('click', function () {
      rows.forEach(function (x) { x.setAttribute('aria-selected', x === r ? 'true' : 'false'); });
      var t = detail.querySelector('[data-judul]'); if (t) t.textContent = r.dataset.judul || r.textContent.trim();
      root.setAttribute('data-open', ''); detail.scrollTop = 0;
    }); });
    var back = root.querySelector('.p-kembali'); if (back) back.addEventListener('click', function () { root.removeAttribute('data-open'); });
  });
  document.querySelectorAll('.p-editor').forEach(function (root) {
    root.setAttribute('data-pane', 'isi');
    root.querySelectorAll('.p-saklar [data-pane]').forEach(function (b) { b.addEventListener('click', function () { root.setAttribute('data-pane', b.dataset.pane); }); });
    var ta = root.querySelector('textarea'), pv = root.querySelector('.p-pratinjau');
    if (ta && pv) ta.addEventListener('input', function () { pv.textContent = ta.value; });
  });
})();

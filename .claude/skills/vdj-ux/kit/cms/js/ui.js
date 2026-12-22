/* Kit CMS HTML biasa (tanpa framework, tanpa modul: jalan dari file:// dan server statis).
   Menyediakan window.UI: esc, toast, dialog, sheet, tabs, table (state memuat/kosong/galat nyata, urut kolom). */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function toast(text, tone, undo) {
    var box = document.querySelector('.toaster'); if (!box) return;
    var t = document.createElement('div'); t.className = 'toast toast--' + (tone || 'neutral'); t.textContent = text;
    if (undo) { var b = document.createElement('button'); b.className = 'btn btn--ghost'; b.textContent = 'Urungkan'; b.style.marginLeft = '12px'; b.onclick = function () { undo(); t.remove(); }; t.appendChild(b); }
    box.appendChild(t); setTimeout(function () { t.remove(); }, 5000);
  }

  function dialog(id) { // <dialog id=...>: buka/tutup, klik latar menutup, fokus kembali ke pemicu
    var d = document.getElementById(id), opener = null;
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { if (opener && opener.focus) opener.focus(); });
    return { open: function () { opener = document.activeElement; d.showModal(); var f = d.querySelector('input,select,textarea,button'); if (f) f.focus(); }, close: function () { d.close(); }, el: d };
  }

  function tabs(root, onChange) { // root berisi [role=tablist] dan [role=tabpanel]; panah kiri/kanan berpindah
    var list = root.querySelector('[role=tablist]'), tabEls = [].slice.call(list.querySelectorAll('[role=tab]'));
    function select(i) { tabEls.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; var p = document.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = k !== i; }); if (onChange) onChange(tabEls[i].dataset.id, i); }
    tabEls.forEach(function (t, i) { t.addEventListener('click', function () { select(i); }); });
    list.addEventListener('keydown', function (e) { var i = tabEls.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }); if (e.key === 'ArrowRight') { select((i + 1) % tabEls.length); tabEls[(i + 1) % tabEls.length].focus(); } if (e.key === 'ArrowLeft') { select((i - 1 + tabEls.length) % tabEls.length); tabEls[(i - 1 + tabEls.length) % tabEls.length].focus(); } });
    select(0); return { select: select };
  }

  // table(el, { columns:[{key,header,render?,sortable?,align?}], state:{status:'loading'|'error'|'ready', rows, message, retry}, empty, onRow })
  function table(el, o) {
    var sort = null;
    function draw() {
      var s = o.state;
      if (s.status === 'loading') { el.innerHTML = '<div class="skeleton" aria-hidden="true">' + [0, 1, 2, 3, 4].map(function (i) { return '<span style="width:' + (92 - (i % 3) * 14) + '%"></span>'; }).join('') + '</div>'; return; }
      if (s.status === 'error') { el.innerHTML = '<div class="state state--error" role="alert"><p>' + esc(s.message) + '</p>' + (s.retry ? '<button class="btn btn--ghost" data-retry>Coba lagi</button>' : '') + '</div>'; var r = el.querySelector('[data-retry]'); if (r) r.onclick = s.retry; return; }
      if (!s.rows.length) { el.innerHTML = '<div class="state"><p>' + esc(o.empty || 'Belum ada data.') + '</p></div>'; return; }
      var rows = s.rows.slice(); if (sort) rows.sort(function (a, b) { return (a[sort.key] > b[sort.key] ? 1 : -1) * sort.dir; });
      el.innerHTML = '<div class="table-wrap"><table class="table"><thead><tr>' + o.columns.map(function (c) {
        var as = sort && sort.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none';
        return '<th scope="col" aria-sort="' + as + '"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + (c.sortable ? '<button class="th-btn" data-sort="' + c.key + '">' + esc(c.header) + '</button>' : esc(c.header)) + '</th>';
      }).join('') + '</tr></thead><tbody>' + rows.map(function (r, i) {
        return '<tr data-i="' + i + '"' + (o.onRow ? ' tabindex="0"' : '') + '>' + o.columns.map(function (c) { return '<td data-label="' + esc(c.header) + '"' + (c.align ? ' style="text-align:' + c.align + '"' : '') + '>' + (c.render ? c.render(r) : esc(r[c.key])) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
      el.querySelectorAll('[data-sort]').forEach(function (b) { b.onclick = function () { var k = b.dataset.sort; sort = { key: k, dir: sort && sort.key === k && sort.dir === 1 ? -1 : 1 }; draw(); }; });
      if (o.onRow) el.querySelectorAll('tbody tr').forEach(function (tr) { var row = rows[+tr.dataset.i]; tr.onclick = function () { o.onRow(row); }; tr.onkeydown = function (e) { if (e.key === 'Enter') o.onRow(row); }; });
    }
    draw(); return { set: function (st) { o.state = st; draw(); } };
  }

  // sheet(judul, html): detail item. Desktop = panel kanan, mobile = lembar bawah. html harus sudah di-esc.
  function sheet(judul, html) {
    var d = document.getElementById('ui-sheet');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'ui-sheet'; d.className = 'sheet'; d.setAttribute('aria-labelledby', 'ui-sheet-judul');
      d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-tutup]')) d.close(); });
      document.body.appendChild(d);
    }
    d.innerHTML = '<header class="sheet__head"><h2 id="ui-sheet-judul">' + esc(judul) + '</h2><button class="btn btn--ghost" type="button" data-tutup>Tutup</button></header><div class="sheet__isi">' + html + '</div>';
    d.showModal(); return d;
  }

  window.UI = { esc: esc, toast: toast, dialog: dialog, tabs: tabs, table: table, sheet: sheet };
})();

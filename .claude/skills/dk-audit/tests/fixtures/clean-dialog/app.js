const dlg = document.getElementById('dlg');
document.querySelectorAll('.open-dlg').forEach((b) => b.addEventListener('click', () => {
  document.getElementById('dlg-t').textContent = 'Kelas ' + b.dataset.kelas + ' dipilih (contoh).';
  dlg.showModal();
}));
document.getElementById('tutup').addEventListener('click', () => dlg.close());
const setuju = document.getElementById('setuju'), lanjut = document.getElementById('lanjut');
setuju.addEventListener('change', () => { lanjut.disabled = !setuju.checked; });
lanjut.addEventListener('click', () => { document.getElementById('msg').textContent = 'Lanjut ke pembayaran (contoh).'; });
document.getElementById('cari').addEventListener('input', (e) => { document.getElementById('msg').textContent = e.target.value ? 'Mencari: ' + e.target.value : ''; });

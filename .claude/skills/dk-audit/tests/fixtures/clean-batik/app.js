const cart = [];
const count = document.getElementById('cart-count');
document.querySelectorAll('[data-add]').forEach((b) => {
  b.addEventListener('click', () => {
    cart.push(b.dataset.add);
    count.textContent = String(cart.length);
    b.textContent = 'Ditambahkan';
  });
});
document.getElementById('cart-open').addEventListener('click', () => {
  document.getElementById('cart-panel').hidden = !document.getElementById('cart-panel').hidden;
  document.getElementById('cart-list').textContent = cart.length ? cart.join(', ') : 'Keranjang masih kosong.';
});
document.querySelectorAll('[data-filter]').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    const f = chip.dataset.filter;
    document.querySelectorAll('.product').forEach((p) => { p.hidden = f !== 'semua' && p.dataset.teknik !== f; });
  });
});

const fmt = (n) => n.toLocaleString('id-ID');
document.querySelectorAll('[role="tab"]').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('[role="tab"]').forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  });
});
const amount = document.getElementById('amount');
amount.addEventListener('input', () => {
  const digits = amount.value.replace(/\D/g, '');
  amount.value = digits ? fmt(Number(digits)) : '';
});
const form = document.getElementById('transfer');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const n = Number(amount.value.replace(/\D/g, ''));
  const err = document.getElementById('err');
  if (!n || n < 10000) { err.textContent = 'Minimal transfer Rp10.000.'; return; }
  err.textContent = '';
  document.getElementById('c-amount').textContent = 'Rp' + fmt(n);
  document.getElementById('c-total').textContent = 'Rp' + fmt(n + 2500);
  document.getElementById('confirm').hidden = false;
});
document.getElementById('confirm-ok').addEventListener('click', () => {
  document.getElementById('confirm').innerHTML = '<p>Transfer contoh terkirim. Ini halaman uji, tidak ada uang berpindah.</p>';
});

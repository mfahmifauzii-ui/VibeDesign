const rp = (n) => "Rp" + n.toLocaleString("id-ID");
const FEE = 4000, MAX = 4;
const $ = (s) => document.querySelector(s);
let qty = 1;

// barcode on the stub (signature)
const bars = $("#bars");
for (let x = 0, i = 0; x < 60; i++) {
  const w = [2, 1, 3, 1, 2, 4][i % 6];
  const r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  r.setAttribute("x", x); r.setAttribute("y", 0); r.setAttribute("width", w); r.setAttribute("height", 120);
  bars.appendChild(r); x += w + [2, 1, 2, 3][i % 4];
}

// day tabs
document.querySelectorAll(".days [role=tab]").forEach((t) => t.addEventListener("click", () => {
  document.querySelectorAll(".days [role=tab]").forEach((o) => {
    const on = o === t; o.setAttribute("aria-selected", on); o.tabIndex = on ? 0 : -1;
    $("#" + o.getAttribute("aria-controls")).hidden = !on;
  });
}));

function chosen() { return document.querySelector("input[name=tier]:checked"); }
function update() {
  const c = chosen();
  const price = c ? +c.dataset.price : 0;
  const sub = price * qty, fee = c ? FEE * qty : 0, total = sub + fee;
  $("#q-val").textContent = qty;
  $("#q-minus").disabled = qty <= 1;
  $("#q-plus").disabled = qty >= MAX;
  $("#s-sub").textContent = rp(sub);
  $("#s-fee").textContent = rp(fee);
  $("#s-total").textContent = rp(total);
  $("#stub-tier").textContent = c ? `${qty} × ${c.dataset.name}` : "Belum dipilih";
  $("#stub-total").textContent = rp(total);
  $("#stub-note").textContent = c ? "Sudah termasuk pajak dan biaya layanan." : "Pilih jenis tiket di bawah, total all-in muncul di sini.";
  $("#buy-err").textContent = qty >= MAX ? "Maksimal 4 tiket per transaksi." : "";
  return total;
}
document.querySelectorAll("input[name=tier]").forEach((r) => r.addEventListener("change", () => { $("#buy-err").textContent = ""; update(); }));
$("#q-minus").addEventListener("click", () => { qty = Math.max(1, qty - 1); update(); });
$("#q-plus").addEventListener("click", () => { qty = Math.min(MAX, qty + 1); update(); });

const dlg = $("#dlg");
$("#checkout").addEventListener("click", () => {
  const c = chosen();
  if (!c) { $("#buy-err").textContent = "Pilih jenis tiket dulu."; return; }
  $("#dlg-sum").textContent = `${qty} × ${c.dataset.name} · total ${rp(update())} (all-in)`;
  $("#dlg-pay").textContent = "Bayar " + rp(update());
  $("#pay-form").hidden = false; $("#done").hidden = true; $("#f-err").textContent = "";
  dlg.showModal();
});
$("#dlg-cancel").addEventListener("click", () => dlg.close());
$("#done-close").addEventListener("click", () => dlg.close());
$("#pay-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#f-name").value.trim(), mail = $("#f-mail").value.trim();
  if (name.length < 3) { $("#f-err").textContent = "Isi nama sesuai KTP (minimal 3 huruf)."; $("#f-name").focus(); return; }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { $("#f-err").textContent = "Email belum benar, contoh: nama@email.com."; $("#f-mail").focus(); return; }
  const btn = $("#dlg-pay"); btn.disabled = true; btn.textContent = "Memproses pembayaran…";
  setTimeout(() => {
    btn.disabled = false;
    const code = "PMPK-" + String(Math.floor(Math.random() * 9e5) + 1e5);
    $("#done-text").textContent = `Kode pesanan ${code}. E-tiket untuk ${name} dikirim ke ${mail}. Total dibayar ${rp(update())}. (Simulasi, tidak ada pembayaran sungguhan.)`;
    $("#pay-form").hidden = true; $("#done").hidden = false;
  }, 600);
});
update();

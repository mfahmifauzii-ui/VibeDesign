const $ = (s) => document.querySelector(s);
const rp = (n) => "Rp" + n.toLocaleString("id-ID");
function go(name) {
  document.querySelectorAll("[data-screen]").forEach((s) => (s.hidden = s.dataset.screen !== name));
  document.querySelectorAll("[data-nav]").forEach((b) => b.dataset.nav === name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  scrollTo(0, 0);
}
document.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => go(b.dataset.nav)));
document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => {
  const t = b.dataset.go;
  if (t === "harga") { $("#harga").scrollIntoView({ behavior: "smooth" }); return; }
  if (t === "beranda") { $("#ok").hidden = true; }
  go(t);
}));
let kg = 5;
const price = () => +document.querySelector("input[name=svc]:checked").value;
function upd() {
  $("#kg .big").textContent = kg;
  $("#kg-minus").disabled = kg <= 3; $("#kg-plus").disabled = kg >= 30;
  $("#est").textContent = rp(kg * price());
}
$("#kg-minus").addEventListener("click", () => { kg = Math.max(3, kg - 1); upd(); });
$("#kg-plus").addEventListener("click", () => { kg = Math.min(30, kg + 1); upd(); });
document.querySelectorAll("input[name=svc]").forEach((r) => r.addEventListener("change", upd));
document.querySelectorAll("input[name=slot]").forEach((r) => r.addEventListener("change", () => ($("#p-err").textContent = "")));
$("#p-go").addEventListener("click", () => {
  const s = document.querySelector("input[name=slot]:checked");
  if (!s) { $("#p-err").textContent = "Pilih waktu jemput dulu."; return; }
  $("#sh-sum").textContent = `${kg} kg (perkiraan) · ${s.value} · perkiraan ${rp(kg * price())}. Dibayar setelah ditimbang.`;
  $("#sheet").hidden = false; $("#sh-yes").focus();
});
$("#sh-no").addEventListener("click", () => ($("#sheet").hidden = true));
$("#sh-yes").addEventListener("click", () => {
  const b = $("#sh-yes"); b.disabled = true; b.textContent = "Menjadwalkan…";
  setTimeout(() => {
    b.disabled = false; b.textContent = "Ya, jemput"; $("#sheet").hidden = true;
    $("#ok-t").textContent = "Kurir datang " + document.querySelector("input[name=slot]:checked").value + ". Nota baru muncul setelah ditimbang.";
    $("#ok").hidden = false;
  }, 500);
});
document.querySelectorAll(".f").forEach((f) => f.addEventListener("click", () => {
  document.querySelectorAll(".f").forEach((o) => o.setAttribute("aria-pressed", o === f));
  let n = 0;
  document.querySelectorAll("#list li").forEach((li) => { const show = f.dataset.f === "semua" || li.dataset.st === f.dataset.f; li.hidden = !show; n += show; });
  $("#empty").hidden = n > 0;
}));
document.querySelectorAll("[data-msg]").forEach((b) => b.addEventListener("click", () => ($("#toast").textContent = b.dataset.msg)));
$("#logout").addEventListener("click", () => ($("#toast").textContent = "Keluar dari akun? Ketuk sekali lagi untuk konfirmasi (contoh).") );
upd();

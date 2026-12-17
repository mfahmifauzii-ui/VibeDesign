const { handler } = await import("../server/handler.mjs");
const a = JSON.parse(process.argv[2] || "{}");
const r = await new Promise((res) => { const req = { method: "POST", headers: { host: "x" }, on(e, f) { if (e === "data") f(JSON.stringify({ action: "brain.set", args: a })); if (e === "end") f(); } }; handler(req, { setHeader() {}, end(b) { res(b); } }); });
console.log(r);

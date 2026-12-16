// Kirim file browser ke folder project lewat aksi files.write (base64). Batas server 5 MB per permintaan, jadi 3,5 MB mentah.
export const MAX_UPLOAD = 3.5 * 1024 * 1024;

export async function fileToB64(f: File) {
  const bytes = new Uint8Array(await f.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export const safeName = (n: string) => n.replace(/[^\w.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "file";

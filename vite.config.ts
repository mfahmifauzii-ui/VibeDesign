import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// @ts-ignore server lokal berupa .mjs tanpa tipe
import { handler, chatHandler, startPreviewServer } from "./server/handler.mjs";

// Satu `npm run dev` menjalankan UI dan server lokal (/api/actions, /api/chat, dan pratinjau aplikasi di port 5174).
const localApi = () => ({
  name: "vibedesign-local-api",
  configureServer(s: any) { s.middlewares.use("/api/actions", handler); s.middlewares.use("/api/chat", chatHandler); startPreviewServer(); },
  configurePreviewServer(s: any) { s.middlewares.use("/api/actions", handler); s.middlewares.use("/api/chat", chatHandler); startPreviewServer(); },
});

export default defineConfig({
  plugins: [react(), localApi()],
  server: {
    host: "127.0.0.1",
    // Hasil generate dan skill tidak boleh memicu reload halaman saat Claude bekerja.
    watch: { ignored: ["**/workspace/**", "**/.claude/**", "**/design-system/**", "**/docs/**"] },
  },
});

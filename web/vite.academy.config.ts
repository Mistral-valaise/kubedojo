import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "academy-entry",
      transformIndexHtml: {
        order: "pre",
        handler: (html) =>
          html.replace("/src/main.tsx", "/src/academy/main.tsx").replace(
            "<title>kubedojo</title>",
            `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'">
    <title>Kube Dojo Academy · Linux &amp; Kubernetes</title>`,
          ),
      },
    },
  ],
  build: { outDir: "../preview/public", emptyOutDir: true, chunkSizeWarningLimit: 1200 },
});

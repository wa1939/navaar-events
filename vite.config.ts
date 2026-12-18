import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // `--mode fixtures` swaps the Supabase client for an in-memory synthetic dataset so the REAL app
  // (routes, guards, menus, pages) can be rendered without a backend for screenshots/visual tests.
  // Only `fixtures.html` uses it; the production build (`index.html`) never imports fixture code.
  const fixtures = mode === "fixtures";
  return {
  // The fixtures mode pulls a different module graph; keep its dep cache apart so two dev servers
  // (fixtures + plain) can run side by side without invalidating each other's optimized deps.
  cacheDir: fixtures ? "node_modules/.vite-fixtures" : undefined,
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  build: {
    // Routes are lazy-loaded (src/App.tsx), so chunks follow real import graphs.
    chunkSizeWarningLimit: 1500,
  },
  plugins: [
    react(),
    VitePWA({
      // Custom service worker in src/sw.ts — handles push notifications AND offline caching.
      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.ts",
      registerType: "autoUpdate",
      injectRegister: false, // registered manually in src/main.tsx
      includeAssets: ["favicon.svg", "og-image.png", "notification-icon.png"],
      manifest: {
        name: "Navaar — Event planner",
        short_name: "Navaar",
        description:
          "Bilingual event planner for attendees and hosts: sessions, saved plans, passes, notifications and more.",
        lang: "ar",
        dir: "rtl",
        start_url: "/home",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#282137",
        theme_color: "#282137",
        categories: ["events", "productivity", "lifestyle"],
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
          { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        shortcuts: [
          {
            name: "Today",
            short_name: "Today",
            description: "Today's schedule",
            url: "/today",
            icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Schedule",
            short_name: "Schedule",
            description: "Full program and activities",
            url: "/schedule",
            icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
          },
          {
            name: "Notifications",
            short_name: "Alerts",
            description: "Announcements and reminders",
            url: "/notifications",
            icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
          },
        ],
      },
      // Emit the web manifest so we can also link it explicitly from index.html if needed.
      injectManifest: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff,woff2}"],
        // Do not precache the OG image / large media — they're not needed offline.
        globIgnores: ["**/og-image.png"],
      },
      devOptions: {
        enabled: mode === "development",
        type: "module",
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: [
      ...(fixtures
        ? [
            { find: "@/integrations/supabase/client", replacement: path.resolve(__dirname, "./src/fixtures/supabase.ts") },
          ]
        : []),
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
  };
});

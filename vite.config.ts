import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// https://vite.dev/config/
export default defineConfig({
  esbuild: {
    drop: ["console", "debugger"],
  },
  plugins: [react(), tailwindcss(), VitePWA({
  registerType: "autoUpdate",

workbox: {
  cleanupOutdatedCaches: true,
  importScripts: ["/push-sw.js"], // إشعارات المنصة (public/push-sw.js)
  clientsClaim: true,
  skipWaiting: true,
  maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB بدل 2MB الافتراضي

  navigateFallback: "/index.html",
  navigateFallbackDenylist: [/^\/api\//], // رجوع جوجل بعد ربط يوتيوب لازم يوصل للسيرفر

  runtimeCaching: [
    {
      urlPattern: ({ url }) =>
        url.pathname.includes("/images/logo") ||
        url.pathname.includes("/images/footer") ||
        url.pathname.includes("/images/notebook-teacher") ||
        url.pathname.includes("/images/teacher"),

      handler: "StaleWhileRevalidate",

      options: {
        cacheName: "brand-images",
      },
    },

    {
  urlPattern: ({ request, url }) =>
    request.destination === "image" &&
    !url.pathname.includes("/images/logo") &&
    !url.pathname.includes("/images/footer") &&
    !url.pathname.includes("/images/teacher"),

      handler: "CacheFirst",

      options: {
        cacheName: "images",

        expiration: {
          maxEntries: 150,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        },
      },
    },

    {
      urlPattern: ({ request }) =>
        request.destination === "script" ||
        request.destination === "style",

      handler: "StaleWhileRevalidate",
    },
  ],
},

  includeAssets: [
  "favicon.png",
  "favicon-192.png",
  "favicon-512.png",
  "maskable-512.png"
],

manifest: {
  name: "Zeyad Rabie",
  short_name: "زياد ربيع",
  description: "منصة تعليمية لمستر زياد ربيع",

  lang: "ar",
  dir: "rtl",

  start_url: "/",
  scope: "/",

  display: "standalone",
  orientation: "any",

  theme_color: "#421651",
  background_color: "#ffffff",

  icons: [
    {
      src: "favicon-192.png",
      sizes: "192x192",
      type: "image/png",
    },
    {
      src: "favicon-512.png",
      sizes: "512x512",
      type: "image/png",
    },
    {
      src: "maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable"
    }
  ]
}
})],
  // في التشغيل المحلي: طلبات /api بتروح للسيرفر الحقيقي (رفع الفيديوهات، تسجيل دخول الطلبة...)
  server: {
    proxy: {
      "/api": {
        target: "https://www.zeyadrabie.com",
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // بيمنع Vite من تقسيم مكتبات الأيقونات (lucide-react / react-icons)
        // لملف منفصل لكل أيقونة (كان بيعمل عشرات الـ requests الصغيرة).
        // باقي المكتبات (react, framer-motion, supabase...) بنسيبها لـ Vite
        // يتصرف فيها تلقائيًا عشان نتجنب مشاكل ترتيب التحميل (load order).
        manualChunks(id) {
          if (id.includes("node_modules") && (id.includes("lucide-react") || id.includes("react-icons"))) {
            return "vendor-icons";
          }
        },
      },
    },
  },
});
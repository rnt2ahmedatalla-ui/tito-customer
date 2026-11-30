import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import type { Plugin } from 'vite';

// رقم النسخة: بيتكتب في version.json علشان أي جهاز فاتح نسخة قديمة يعرف ويحدّث نفسه
const BUILD_ID = process.env.VERCEL_GIT_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || String(Date.now());
const versionFile = (): Plugin => ({
  name: 'tito-version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ v: BUILD_ID }) });
  },
});

// GitHub Pages مش بيقرأ ملف _headers، فبنحط نفس سياسة الأمان (CSP) جوه الصفحة نفسها.
// بتتضاف بس في بناء GitHub Pages (لما VITE_BASE متحدد)، فنسخة Cloudflare/Vercel مش بتتغير.
const META_CSP =
  "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data: blob: https://*.supabase.co; media-src 'self' blob: https://*.supabase.co; " +
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://cloudflareinsights.com; font-src 'self' data:; " +
  "base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests";
const metaCsp = (): Plugin => ({
  name: 'tito-meta-csp',
  apply: 'build',
  transformIndexHtml() {
    if (!process.env.VITE_BASE) return [];
    return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: META_CSP }, injectTo: 'head-prepend' }];
  },
});

export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), versionFile(), metaCsp()],
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  esbuild: {
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          query: ['@tanstack/react-query'],
          supabase: ['@supabase/supabase-js'],
          i18n: ['i18next', 'react-i18next'],
        },
      },
    },
  },
});

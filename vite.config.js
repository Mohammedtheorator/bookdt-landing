import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

// base: '/' because the site is served from the apex custom domain (bookdt.app),
// i.e. the site root — not a GitHub project subpath. Do NOT change to '/repo/'.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Three pages: landing, invite and support. invite.html builds to
    // dist/invite.html, which GitHub Pages serves at /invite with a 200 (a
    // folder, invite/index.html, would answer /invite with a 301). The same
    // for support.html at /support, the App Store's Support URL.
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        invite: fileURLToPath(new URL('./invite.html', import.meta.url)),
        support: fileURLToPath(new URL('./support.html', import.meta.url)),
      },
    },
  },
});

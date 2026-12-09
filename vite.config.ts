import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// GitHub Pages serves the app from /locket/; local dev serves it from /.
export default defineConfig({
  base: process.env.GITHUB_PAGES ? '/locket/' : '/',
  plugins: [preact()],
  define: { __BUILD__: JSON.stringify(new Date().toISOString().slice(5, 16).replace('T', ' ')) },
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1600,
    // Phaser is large and rarely changes: its own file so phones keep it cached between updates.
    rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } },
  },
});

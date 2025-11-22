import { defineConfig } from 'vite';
import * as path from 'path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        index: path.resolve(__dirname, 'src/index.ts'),
        preload: path.resolve(__dirname, 'src/preload.ts'),
      },
      output: {
        entryFileNames: '[name].js',
        assetFileNames: (assetInfo) => {
          if (assetInfo.name === 'preload.ts' || assetInfo.name === 'preload.js') {
            return 'preload.js';
          }
          return assetInfo.name || 'assets/[name].[ext]';
        },
      },
    },
    emptyOutDir: false,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
});
import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/lib/index.ts'),
      name: 'JazzVisualizer',
      formats: ['es'],
      fileName: () => 'jazz-visualizer.es.js',
    },
    outDir: 'dist-lib',
    rollupOptions: {
      external: ['three'],
    },
    target: 'es2022',
    sourcemap: true,
  },
});

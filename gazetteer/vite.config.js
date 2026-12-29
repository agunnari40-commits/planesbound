import { defineConfig } from 'vite';

export default defineConfig({
  root: '.',
  base: './',
  resolve: {
    // Addons import `three`. Point that at the WebGPU build so the scene,
    // the renderer, and TSL share one copy of the library.
    alias: [{ find: /^three$/, replacement: 'three/webgpu' }],
    dedupe: ['three'],
  },
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});

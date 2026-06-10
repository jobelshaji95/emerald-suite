import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  main: {
    resolve: {
      alias: { '@core': resolve(__dirname, 'src/core') }
    },
    css: { postcss: { plugins: [] } },
    build: {
      rollupOptions: { input: resolve(__dirname, 'src/main/index.ts') }
    }
  },
  preload: {
    css: { postcss: { plugins: [] } },
    build: {
      rollupOptions: { input: resolve(__dirname, 'src/preload/index.ts') }
    }
  },
  renderer: {
    resolve: {
      alias: { '@core': resolve(__dirname, 'src/core') }
    },
    // Prevent config search from escaping into the parent repo's postcss setup.
    css: { postcss: { plugins: [] } },
    plugins: [react()],
    build: {
      rollupOptions: { input: resolve(__dirname, 'src/renderer/index.html') }
    }
  }
})

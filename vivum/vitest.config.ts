import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: { '@core': resolve(__dirname, 'src/core') }
  },
  // Prevent config search from escaping into the parent repo's postcss setup.
  css: { postcss: { plugins: [] } },
  test: {
    include: ['tests/**/*.test.ts']
  }
})

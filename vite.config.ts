import { precompress } from './scripts/compress.ts'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { analyzer } from 'vite-bundle-analyzer'

export default defineConfig({
  plugins: [
    vue(),
    tailwindcss(),
    precompress(),
    ...(process.env.ANALYZE === '1'
      ? [analyzer({ analyzerMode: 'static', fileName: 'stats', openAnalyzer: true })]
      : []),
  ],
  worker: { format: 'es' },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Cache the editor independently of the DBML bindings and workspace UI.
            { name: 'monaco-core', test: /node_modules[\\/]monaco-editor-core[\\/]/ },
          ],
        },
      },
    },
  },
  optimizeDeps: { include: ['@dbml/parse', 'elkjs/lib/elk.bundled'] },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
})

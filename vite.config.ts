import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// PREVIEW=1 gera um único arquivo JS (usado por scripts/gerar-preview.mjs para a prévia em arquivo único).
const preview = !!process.env.PREVIEW

export default defineConfig({
  plugins: [react()],
  build: preview
    ? { outDir: 'dist-preview', assetsInlineLimit: 0, rollupOptions: { output: { inlineDynamicImports: true } } }
    : undefined,
})

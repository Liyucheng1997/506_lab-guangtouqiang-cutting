import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({ plugins: [viteSingleFile()], server: { port: 5506, strictPort: true }, build: { target: 'es2022', chunkSizeWarningLimit: 9999, assetsInlineLimit: 1e8 } })

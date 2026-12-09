import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// WebContainers need cross-origin isolation (COOP + COEP) on every page.
const isolation = {
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Opener-Policy": "same-origin",
}

export default defineConfig({
  plugins: [ react() ],
  server: { headers: isolation },
  preview: { headers: isolation },
})

import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const path = id.replaceAll('\\', '/')
          if (path.includes('/node_modules/@firebase/firestore/') || path.includes('/node_modules/@firebase/webchannel-wrapper/')) return 'firebase-firestore'
          if (path.includes('/node_modules/@firebase/auth/')) return 'firebase-auth'
          if (path.includes('/node_modules/@firebase/storage/')) return 'firebase-storage'
          if (path.includes('/node_modules/@firebase/')) return 'firebase-core'
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()], base: './',
  build: { rollupOptions: { output: { manualChunks: {
    ui: ['sonner', 'vaul', '@radix-ui/react-dialog', '@number-flow/react', 'react-dropzone'],
  } } } },
})

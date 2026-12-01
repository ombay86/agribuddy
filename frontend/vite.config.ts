import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-vue': ['vue', 'vue-router'],
          'vendor-pdf': ['jspdf', 'jspdf-autotable'],
          'vendor-map': ['leaflet'],
          'vendor-ui': ['lucide-vue-next', 'sweetalert2', 'marked'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true
  }
})

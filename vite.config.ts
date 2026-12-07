import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/impacts/',
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        periods: 'index.html',
        compare: 'compare/index.html',
        weekly: 'weekly/index.html',
      },
    },
  },
})

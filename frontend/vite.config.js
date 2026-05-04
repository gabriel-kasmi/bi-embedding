import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  envDir: '..',
  server: {
    port: 3000,
    strictPort: true,
    proxy: {
      '/auth': 'http://localhost:5000',
      '/metabase': 'http://localhost:5000',
      '/users': 'http://localhost:5000',
    },
  },
})

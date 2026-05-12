import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
  ],
  server: {
    proxy: {
      '/auth': 'http://localhost:8000',
      '/users': 'http://localhost:8000',
      '/workflows': 'http://localhost:8000',
      '/manager': 'http://localhost:8000',
      '/finance': 'http://localhost:8000',
      '/ai': 'http://localhost:8000'
    }
  }
})

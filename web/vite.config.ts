import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3002,
    allowedHosts: ['.cpolar.top', '56c59387.r30.cpolar.top'],
  },
})

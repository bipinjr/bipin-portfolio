import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { clientArea } from './portal/dev.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), clientArea()],
  // The portfolio, and the two pages of the client area, each with its own code and styles
  build: { rolldownOptions: { input: ['index.html', 'client/index.html', 'client/admin/index.html'] } },
})

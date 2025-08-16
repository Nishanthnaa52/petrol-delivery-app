import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],
  server: {
    allowedHosts: [
      '55f427838e71b019c346f98710d4044b.serveo.net', // your tunnel/lt/ngrok domain
    ],
    host: true, // allows access from external devices
  },

})
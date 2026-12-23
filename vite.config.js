import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// সব JSX src/i18n হয়ে যায়, যাতে এক জায়গা থেকে অনুবাদ করা যায়
export default defineConfig({
  plugins: [react({ jsxImportSource: '@i18n' })],
  resolve: { alias: { '@i18n': fileURLToPath(new URL('./src/i18n', import.meta.url)) } },
  base: './',
})

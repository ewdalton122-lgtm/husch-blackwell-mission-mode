import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()], base: process.env.MM_BASE || '/hb-mission-mode/', build: { cssMinify: false } })

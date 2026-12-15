import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 안드로이드 앱(WebView)에서도 열리도록 상대 경로(base './')로 빌드합니다.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1200
  },
  server: {
    host: true,
    port: 5173
  }
})

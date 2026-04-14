import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { compressAssetPlugin } from './vite-plugin-compress-assets'

/** Next runs on 3001; Vite is the public dev server on 5173 (avoids Docker/other tools on :3000). */
const dispatchDevTarget =
  process.env.VITE_DISPATCH_DEV_TARGET || 'http://127.0.0.1:3001'

const apiDevTarget =
  process.env.VITE_API_DEV_TARGET || 'http://127.0.0.1:9090'

const dispatchProxy = {
  '/dashboard': {
    target: dispatchDevTarget,
    changeOrigin: true,
    ws: true,
  },
  '/api': {
    target: apiDevTarget,
    changeOrigin: true,
  },
} as const

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), compressAssetPlugin()],
  base: './',
  server: {
    /** Listen on IPv4 + IPv6 loopback so both `localhost` and `127.0.0.1` work (default Vite often only ::1). */
    host: true,
    port: Number(process.env.VITE_DEV_PORT) || 5173,
    strictPort: false,
    proxy: dispatchProxy,
  },
  preview: {
    proxy: dispatchProxy,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': ['lucide-react', 'framer-motion', '@headlessui/react'],
        },
      },
    },
    cssCodeSplit: true,
    minify: 'esbuild',
    target: 'es2020',
    reportCompressedSize: true,
  },
})

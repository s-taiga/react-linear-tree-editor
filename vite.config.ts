import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: './src/lib.ts',
      fileName: 'bundle',
      formats: ['es'],
    }
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'), 
  }
})

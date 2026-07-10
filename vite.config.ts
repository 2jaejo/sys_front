import { defineConfig, loadEnv, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'path'
// https://vite.dev/config/

export default defineConfig(({ mode }): UserConfig => {

  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    resolve: {
      dedupe: ['react', 'react-dom'],
      extensions: ['.tsx', '.ts', '.jsx', '.js', '.json'],
      alias: {
        '@': path.resolve(__dirname, './src'),
        '@components': path.resolve(__dirname, './src/components'),
        '@pages': path.resolve(__dirname, './src/pages'),
        '@utils': path.resolve(__dirname, './src/utils'),
        '@context': path.resolve(__dirname, './src/context'),
        '@hooks': path.resolve(__dirname, './src/hooks'),
        '@assets': path.resolve(__dirname, './src/assets'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 8102,
      allowedHosts: true,
      proxy: {
        '/api': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/auth': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/user': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/m1': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/m2': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/m3': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/m4': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/m5': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/m6': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
        '/m7': {
          target: env.VITE_API_URL,
          changeOrigin: true,
          secure: false,
          // rewrite: (p) => p.replace(/^\/api/, '')
        },
      },
    },
  };

})
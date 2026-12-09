import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // 一键发布到根路径用 '/'
  // 若将来改推 GitHub Pages，改回 '/plc-auto-mount-demo/'
  base: '/',
  plugins: [vue()],
  // 允许沙箱反向代理域名访问，否则会报 Blocked request
  // 监听 PORT 环境变量：发布沙箱注入 PORT=3000，本地无该变量时用 5173
  server: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 5173,
    allowedHosts: true
  },
  preview: {
    host: '0.0.0.0',
    port: Number(process.env.PORT) || 4173,
    allowedHosts: true
  }
})

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  base: './', // 关键：将绝对路径改为相对路径，这样放在任何子目录下(如 GitHub Pages)都能正常加载资源
})

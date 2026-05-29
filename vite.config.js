import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  // Відносний base — щоб коректно працювало і в підпапці GitLab Pages,
  // і на унікальному домені.
  base: './',
  plugins: [vue()],
  build: {
    // GitLab Pages публікує вміст папки public/.
    outDir: 'public',
    emptyOutDir: true
  }
})

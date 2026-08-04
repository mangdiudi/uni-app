import { defineConfig, loadEnv } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import { resolve } from 'path'
import { readFileSync, writeFileSync } from 'fs'

// 构建后注入微信组件按需加载配置
function injectLazyCodeLoading() {
  return {
    name: 'inject-lazy-code-loading',
    closeBundle() {
      const targets = [
        resolve(process.cwd(), 'dist/dev/mp-weixin/app.json'),
        resolve(process.cwd(), 'dist/build/mp-weixin/app.json'),
      ]
      for (const file of targets) {
        try {
          const content = JSON.parse(readFileSync(file, 'utf-8'))
          if (!content.lazyCodeLoading) {
            content.lazyCodeLoading = 'requiredComponents'
            writeFileSync(file, JSON.stringify(content, null, 2), 'utf-8')
            console.log('[lazyCodeLoading] injected into', file)
          }
        } catch (e) {}
      }
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  const apiBaseUrl = env.VITE_API_BASE_URL || 'http://localhost:3000'

  return {
    plugins: [uni(), injectLazyCodeLoading()],
    server: {
      port: 5174,
      proxy: {
        '/api': {
          target: apiBaseUrl,
          changeOrigin: true
        },
        '/uploads': {
          target: apiBaseUrl,
          changeOrigin: true
        }
      }
    }
  }
})

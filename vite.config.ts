import { URL, fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import pxtorem from 'postcss-pxtorem'
import createVitePlugins from './config/plugins'
import { MOBILE_REM_ROOT_VALUE } from './src/constants/mobile'

const isMobileRemTarget = (filePath = '') => {
  const normalizedFilePath = filePath.replace(/\\/g, '/')

  return normalizedFilePath.includes('/src/views/mobile/')
    || normalizedFilePath.includes('/src/layout/mobile/')
    || normalizedFilePath.includes('/src/styles/mobile.scss')
}

/**
 * 解析生产构建第三方依赖的手动分包名称。
 *
 * 采用严格两层无环有向无环图（DAG）分层策略，防止共享工具包留在入口 Chunk 引发循环依赖警告：
 * - 第 0 层（vue-vendor）：Vue 核心运行时、路由、状态管理及被双端 UI 与业务共用的纯叶工具库；
 * - 第 1 层（arco-vendor / tdesign-vendor / echarts-vendor）：仅依赖第 0 层的稳定同步底座；
 * - 其余重型异步业务库（如 @vue-office、aieditor、codemirror）保持 Rollup 自然懒加载分包。
 *
 * @author Wangsongsong
 * @date 2026-12-30
 * @param id 模块绝对路径
 * @returns 分包名称；返回 undefined 时由 Rollup 自动分包
 */
const resolveManualChunk = (id: string): string | undefined => {
  const normalizedId = id.replace(/\\/g, '/')
  if (!normalizedId.includes('/node_modules/')) {
    return undefined
  }
  // 第 0 层：Vue 核心生态与被 UI/业务广泛共用的纯叶工具库
  if (
    normalizedId.includes('/node_modules/vue/')
    || normalizedId.includes('/node_modules/@vue/')
    || normalizedId.includes('/node_modules/vue-demi/')
    || normalizedId.includes('/node_modules/vue-router/')
    || normalizedId.includes('/node_modules/pinia/')
    || normalizedId.includes('/node_modules/pinia-plugin-persistedstate/')
    || normalizedId.includes('/node_modules/@vueuse/')
    || normalizedId.includes('/node_modules/dayjs/')
    || normalizedId.includes('/node_modules/lodash-es/')
  ) {
    return 'vue-vendor'
  }
  // 第 1A 层：Web 桌面端 Arco Design 组件与图标库
  if (normalizedId.includes('/node_modules/@arco-design/')) {
    return 'arco-vendor'
  }
  // 第 1B 层：Mobile 移动端 TDesign 组件与图标库
  if (
    normalizedId.includes('/node_modules/tdesign-mobile-vue/')
    || normalizedId.includes('/node_modules/tdesign-icons-vue-next/')
  ) {
    return 'tdesign-vendor'
  }
  // 第 1C 层：ECharts 图表渲染引擎与 Vue 适配层
  if (
    normalizedId.includes('/node_modules/echarts/')
    || normalizedId.includes('/node_modules/vue-echarts/')
    || normalizedId.includes('/node_modules/zrender/')
    || normalizedId.includes('/node_modules/resize-detector/')
  ) {
    return 'echarts-vendor'
  }
  return undefined
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd()) as ImportMetaEnv

  return {
    // 开发或生产环境服务的公共基础路径
    base: env.VITE_BASE,
    // 路径别名
    resolve: {
      alias: {
        '~': fileURLToPath(new URL('./', import.meta.url)),
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    // 引入sass全局样式变量
    css: {
      postcss: {
        plugins: [
          pxtorem({
            rootValue: MOBILE_REM_ROOT_VALUE,
            unitPrecision: 5,
            propList: ['*'],
            mediaQuery: true,
            minPixelValue: 2,
            exclude: filePath => !isMobileRemTarget(filePath),
          }),
        ],
      },
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@/styles/var.scss" as *;`,
          api: 'modern-compiler',
        },
      },
    },
    // 添加需要vite优化的依赖
    optimizeDeps: {
      include: ['vue-draggable-plus'],
    },
    server: {
      // 服务启动时是否自动打开浏览器
      open: true,
      // 本地跨域代理 -> 代理到服务器的接口地址
      proxy: {
        [env.VITE_API_PREFIX]: {
          target: env.VITE_API_BASE_URL, // 后台服务器地址
          changeOrigin: true, // 是否允许不同源
          secure: false, // 支持https
          rewrite: (path) => path.replace(new RegExp(`^${env.VITE_API_PREFIX}`), ''),
        },
      },
    },
    plugins: createVitePlugins(env, command === 'build'),
    // 生产构建阶段使用原生 esbuild 剔除 console、debugger 与注释（替代单线程 terser）
    esbuild: command === 'build'
      ? {
          drop: ['console', 'debugger'],
          legalComments: 'none',
        }
      : undefined,
    // 构建
    build: {
      // 与 tsconfig 目标语法对齐，避免不必要的语法降级转译
      target: 'es2020',
      // 消除按需懒加载重型依赖（如 @vue-office/pdf 约 2044 kB）触发的体积告警
      chunkSizeWarningLimit: 2500,
      // 指定打包路径，默认为项目根目录下的 dist 目录
      outDir: 'dist',
      // 使用 Vite 5 原生 Go 多核压缩器替代单线程 terser
      minify: 'esbuild',
      // 关闭构建后对全部 JS/CSS 同步计算并打印 Gzip 压缩体积
      reportCompressedSize: false,
      // 静态资源打包到dist下的不同目录
      rollupOptions: {
        output: {
          chunkFileNames: 'static/js/[name]-[hash].js',
          entryFileNames: 'static/js/[name]-[hash].js',
          assetFileNames: 'static/[ext]/[name]-[hash].[ext]',
          // 两层无环 DAG 安全分包，异步重型库保持自然懒加载
          manualChunks: resolveManualChunk,
        },
      },
    },
    // 以 envPrefix 开头的环境变量会通过 import.meta.env 暴露在你的客户端源码中。
    envPrefix: ['VITE', 'FILE'],
  }
})

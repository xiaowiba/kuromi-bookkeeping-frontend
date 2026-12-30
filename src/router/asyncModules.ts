type ImportVueFileType = typeof import('*.vue')
type ImportVueFileFnType = () => Promise<ImportVueFileType>

// 编译期排除登录页与各模块私有子组件目录，避免触发无效异步 Chunk 拆包
const moduleFiles = import.meta.glob<ImportVueFileType>([
  '@/views/**/*.vue',
  '!@/views/login/**/*.vue',
  '!@/views/**/components/**/*.vue',
])

/**
 * 动态路由视图组件异步加载映射表。
 *
 * 编译期通过负向 Glob 排除非路由组件，运行时保留正则守卫作双保险。
 *
 * @author Wangsongsong
 * @date 2026-12-30
 */
export const asyncRouteModules = Object.entries(moduleFiles).reduce((routes, [url, importFn]) => {
  if (!/\/(views\/login|components)\//.test(url)) {
    const path = url.replace('/src/views/', '').replace('.vue', '')
    routes[path] = importFn
  }

  return routes
}, {} as Recordable<ImportVueFileFnType>)

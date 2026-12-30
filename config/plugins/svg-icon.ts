import path from 'node:path'
import process from 'node:process'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'

/**
 * 创建 SVG 图标雪碧图插件。
 *
 * 图标资源长期静态稳定，关闭生产构建阶段的实时 SVGO AST 压缩以降低构建开销。
 *
 * @author Wangsongsong
 * @date 2026-12-30
 * @param _isBuild 是否为生产构建模式
 * @returns vite-plugin-svg-icons 插件实例
 */
export default function createSvgIcon(_isBuild: boolean) {
  return createSvgIconsPlugin({
    // 指定需要缓存的图标文件夹
    iconDirs: [path.resolve(process.cwd(), 'src/assets/icons')],
    // 指定 symbolId 格式
    symbolId: 'icon-[dir]-[name]',
    // 跳过每次生产构建对静态 SVG 图标的重复 AST 压缩
    svgoOptions: false,
  })
}

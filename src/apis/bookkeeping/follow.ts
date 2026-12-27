/**
 * 关注管理 API
 *
 * @author Wangsongsong
 * @date 2026-03-18
 * @update 2026-03-19 @Wangsongsong
 * @desc 新增用户选项列表接口，绕过数据权限
 */
import type * as T from './type'
import http from '@/utils/http'
import type { LabelValueState } from '@/types/global'

export type * from './type'

const BASE_URL = '/bookkeeping/follow'

/** @desc 分页查询关注列表 */
export function listFollow(query: T.FollowPageQuery) {
  return http.get<PageRes<T.FollowResp[]>>(`${BASE_URL}`, query)
}

/** @desc 获取当前用户关注列表 */
export function listMyFollow() {
  return http.get<T.FollowResp[]>(`${BASE_URL}/my`)
}

/** @desc 查询指定用户的关注列表 */
export function listFollowByUserId(userId: string | number) {
  return http.get<T.FollowResp[]>(`${BASE_URL}/list/${userId}`)
}

/** @desc 保存关注配置（全量覆盖） */
export function saveFollow(data: T.FollowReq) {
  return http.post(`${BASE_URL}/save`, data)
}

/** @desc 删除关注关系 */
export function deleteFollow(ids: Array<string | number>) {
  return http.del(`${BASE_URL}`, ids)
}

/** @desc 查询用户选项列表（不走数据权限） */
export function listFollowUserOptions() {
  return http.get<LabelValueState[]>(`${BASE_URL}/user-options`)
}

/** @desc 查询可切换账户列表 */
export function listSwitchableAccounts() {
  return http.get<T.SwitchableAccount[]>(`${BASE_URL}/switchable-list`)
}

/** @desc 切换授权状态 */
export function toggleAllowSwitch(followId: string | number, allowSwitch: boolean) {
  return http.put(`${BASE_URL}/toggle-switch/${followId}`, { allowSwitch })
}

/**
 * 动态查询当前可见活跃家庭记账成员选项（自动排除系统超管与无活动闲置账号，支持未来新家庭成员零改代码接入）
 *
 * @author Wangsongsong
 * @date 2026-12-25
 */
export function listFamilyMemberOptions() {
  return http.get<LabelValueState[]>(`${BASE_URL}/family-member-options`)
}

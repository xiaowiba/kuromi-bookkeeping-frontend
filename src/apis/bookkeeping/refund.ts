/**
 * 同账户退款冲销管理 API
 *
 * @author Wangsongsong
 * @date 2026-12-29
 */
import type * as T from './type'
import http from '@/utils/http'

const BASE_URL = '/bookkeeping/refund'

/** 查询同账户下可参与退款冲销的反向候选明细列表 */
export function listRefundCandidates(query: T.RefundCandidateQuery) {
  return http.get<T.DetailResp[]>(`${BASE_URL}/candidates`, query)
}

/** 建立同账户退款冲销关联（支持 1:1 / 1:N / M:1 显式分摊） */
export function linkRefund(data: T.RefundLinkReq) {
  return http.post<T.RefundGroupResp>(`${BASE_URL}/link`, data)
}

/** 新增同账户退款收入明细并单事务自动关联冲销 */
export function createRefundAndLink(data: T.RefundCreateAndLinkReq) {
  return http.post<T.RefundGroupResp>(`${BASE_URL}/create-refund-and-link`, data)
}

/** 解除同账户退款冲销关联 */
export function unlinkRefund(data: T.RefundUnlinkReq) {
  return http.post(`${BASE_URL}/unlink`, data)
}

/** 查询指定明细关联的全部有效退款冲销组列表 */
export function listRefundGroupsByDetailId(detailId: string | number) {
  return http.get<T.RefundGroupResp[]>(`${BASE_URL}/by-detail/${detailId}`)
}

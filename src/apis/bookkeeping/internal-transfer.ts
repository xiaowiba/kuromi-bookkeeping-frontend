/**
 * 家庭内部转账关联 API
 *
 * 封装内部转账候选查询、已有流水 1:1 / 1:N / N:1 关联、补增对端自动关联、
 * 快捷“记转账”双边创建、整组解除关联及按明细查询关联组详情共 6 个接口。
 *
 * @author Wangsongsong
 * @date 2026-12-25
 */
import type * as T from './type'
import http from '@/utils/http'

const BASE_URL = '/bookkeeping/internal-transfer'

/**
 * 查询可与源明细建立内部转账关联的目标账户反向候选明细列表
 *
 * @param query 候选查询条件
 * @returns 候选明细列表
 */
export function listInternalTransferCandidates(query: T.InternalTransferCandidateQuery) {
  return http.get<T.DetailResp[]>(`${BASE_URL}/candidates`, query)
}

/**
 * 将已有的转出明细集合与转入明细集合建立内部转账关联（支持 1:1 / 1:N / N:1 等额配平）
 *
 * @param data 关联请求参数
 * @returns 内部转账组详情
 */
export function linkInternalTransfer(data: T.InternalTransferLinkReq) {
  return http.post<T.InternalTransferResp>(`${BASE_URL}/link`, data)
}

/**
 * 单事务新增对端反向等额明细并自动与源明细建立 1:1 内部转账关联
 *
 * @param data 补增对端并关联参数
 * @returns 内部转账组详情
 */
export function createInternalTransferPeerAndLink(data: T.InternalTransferCreatePeerReq) {
  return http.post<T.InternalTransferResp>(`${BASE_URL}/create-peer-and-link`, data)
}

/**
 * 快捷“记转账”：单事务同时生成转出方负数支出与转入方正数收入流水并自动绑定内部转账组
 *
 * @param data 快捷记转账参数
 * @returns 内部转账组详情
 */
export function quickCreateInternalTransfer(data: T.InternalTransferQuickCreateReq) {
  return http.post<T.InternalTransferResp>(`${BASE_URL}/quick-create`, data)
}

/**
 * 整组解除内部转账关联（保留原始收支流水）
 *
 * @param data 解绑参数（transferId 与 detailId 二选一）
 */
export function unlinkInternalTransfer(data: T.InternalTransferUnlinkReq) {
  return http.post(`${BASE_URL}/unlink`, data)
}

/**
 * 按单条明细 ID 查询其当前所属的有效内部转账组详情
 *
 * @param detailId 明细 ID
 * @returns 内部转账组详情
 */
export function getInternalTransferByDetailId(detailId: string | number) {
  return http.get<T.InternalTransferResp>(`${BASE_URL}/by-detail/${detailId}`)
}

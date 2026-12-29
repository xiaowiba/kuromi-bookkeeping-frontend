/**
 * 明细关联关系（退款冲销 / 报销组 / 内部转账）双端共用辅助工具
 *
 * 从超 2,000 行的桌面端与移动端明细列表大文件中外置出来，统一收口按钮准入判定、
 * 净额展示文案与双层关系标签构造，保证 Web 与移动端规则 100% 一致。
 *
 * @author Wangsongsong
 * @date 2026-12-29
 */
import type { DetailResp } from '@/apis/bookkeeping/type'
import { absCents, formatAmount, toCents } from '@/utils/amountDecimal'

/**
 * 判断指定明细是否处于任意有效退款冲销关联中。
 */
export function hasActiveRefundRelation(record?: Partial<DetailResp> | null): boolean {
  if (!record) return false
  return record.refundStatus === 'PARTIAL' || record.refundStatus === 'FULL'
}

/**
 * 判断指定明细是否允许发起【关联退款】动作。
 */
export function canLinkRefundForDetail(record?: Partial<DetailResp> | null): boolean {
  if (!record || !record.id) return false
  if (record.transferId) return false
  const signedCents = toCents(record.amount)
  if (signedCents === 0n) return false
  if (signedCents < 0n) {
    // 支出侧：已报销（含报销组）、已报销他人、或已全额退清均不可新增退款
    if (record.linkedDetailId || record.reimburseGroupId) return false
    if (Number(record.isReimburseOther) === 1) return false
    return record.refundStatus !== 'FULL'
  }
  // 收入侧：未被退款组占用即可发起关联
  return !hasActiveRefundRelation(record)
}

/**
 * 获取支出明细扣除有效退款后的待报销/有效净金额绝对值文案（单位：元）。
 */
export function getEffectiveNetAbsText(record?: Partial<DetailResp> | null): string {
  if (!record) return '0.00'
  const net = record.effectiveNetAmount !== undefined && record.effectiveNetAmount !== null
    ? record.effectiveNetAmount
    : record.amount
  return formatAmount(net, { abs: true })
}

/**
 * 判断明细是否发生部分退款（需在金额列额外展示退后净额胶囊）。
 */
export function isPartialRefundExpense(record?: Partial<DetailResp> | null): boolean {
  if (!record) return false
  return toCents(record.amount) < 0n && record.refundStatus === 'PARTIAL'
}

/**
 * 构造桌面端 Arco 退款标签文案与配色。
 */
export function resolveRefundTagMeta(
  record?: Partial<DetailResp> | null,
): { label: string; color: string; tooltip: string } | null {
  if (!record || !hasActiveRefundRelation(record)) return null
  const isIncomeSide = toCents(record.amount) > 0n
  if (isIncomeSide) {
    return {
      label: '退款冲销',
      color: 'cyan',
      tooltip: record.refundPeerSummary || '同账户退款冲销收入',
    }
  }
  if (record.refundStatus === 'FULL') {
    return {
      label: '已全额退款',
      color: 'cyan',
      tooltip: record.refundPeerSummary || '原消费已全额退款冲清',
    }
  }
  const refundedText = formatAmount(record.refundedAmount ?? 0, { abs: true })
  return {
    label: `部分退款 +${refundedText}`,
    color: 'orangered',
    tooltip: record.refundPeerSummary || `已退款 +${refundedText}`,
  }
}

/**
 * 构造部分退款金额列下方展示的退后净额短文案。
 */
export function formatNetAmountHint(record?: Partial<DetailResp> | null): string {
  if (!isPartialRefundExpense(record)) return ''
  return `退后净 -${formatAmount(absCents(record?.effectiveNetAmount ?? record?.amount))}`
}

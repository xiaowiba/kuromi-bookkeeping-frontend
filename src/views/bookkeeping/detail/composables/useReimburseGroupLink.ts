/**
 * 多对一 / 一对多净额报销组配平计算共享逻辑
 *
 * 供 ReimburseModal.vue 与 LinkAdvanceModal.vue 共同复用，
 * 全部基于 amountDecimal.ts（BigInt 整数分）计算有效净支出之和与配平差额。
 *
 * @author Wangsongsong
 * @date 2026-12-29
 */
import { computed, type Ref } from 'vue'
import type { DetailResp } from '@/apis/bookkeeping/type'
import { absCents, centsToNumber, formatCents, sumCents } from '@/utils/amountDecimal'

/**
 * 提取单条支出明细的有效净金额（优先取扣除退款后的 effectiveNetAmount）。
 */
export function getDetailNetSignedAmount(detail?: Partial<DetailResp> | null): number | string {
  if (!detail) return 0
  if (detail.effectiveNetAmount !== undefined && detail.effectiveNetAmount !== null) {
    return detail.effectiveNetAmount
  }
  return detail.amount ?? 0
}

/**
 * 多选净额报销配平计算 Hook。
 *
 * @param targetItems 源侧已选明细数组（如待报销垫付列表或待关联报销列表）
 * @param selectedCandidates 候选侧已勾选明细数组
 * @returns 整数分总额、差额、可提交状态与展示文本
 */
export function useReimburseGroupLink(
  targetItems: Ref<DetailResp[]>,
  selectedCandidates: Ref<DetailResp[]>,
) {
  const targetNetCents = computed(() =>
    sumCents(
      targetItems.value.map((item) => getDetailNetSignedAmount(item)),
      { abs: true },
    ),
  )

  const selectedCandidateNetCents = computed(() =>
    sumCents(
      selectedCandidates.value.map((item) => getDetailNetSignedAmount(item)),
      { abs: true },
    ),
  )

  const remainToBalanceCents = computed(() => targetNetCents.value - selectedCandidateNetCents.value)

  const isBalanced = computed(
    () =>
      targetItems.value.length > 0
      && selectedCandidates.value.length > 0
      && remainToBalanceCents.value === 0n,
  )

  const isValidCardinality = computed(
    () => !(targetItems.value.length > 1 && selectedCandidates.value.length > 1),
  )

  const canSubmitGroupLink = computed(() => isBalanced.value && isValidCardinality.value)

  const targetNetAmountNumber = computed(() => centsToNumber(targetNetCents.value))
  const targetNetText = computed(() => formatCents(targetNetCents.value))
  const selectedNetText = computed(() => formatCents(selectedCandidateNetCents.value))

  return {
    targetNetCents,
    selectedCandidateNetCents,
    remainToBalanceCents,
    isBalanced,
    isValidCardinality,
    canSubmitGroupLink,
    targetNetAmountNumber,
    targetNetText,
    selectedNetText,
  }
}

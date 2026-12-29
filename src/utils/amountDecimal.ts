/**
 * 记账金额整数分（BigInt）精确计算工具
 *
 * 所有前端金额求和、差额配平、相等比较与格式化统一基于整数分（1 元 = 100 分）执行，
 * 严禁使用 JS Number 裸浮点加减乘除再 .toFixed(2)，从根源消除 0.1 + 0.2 !== 0.3 等精度误差。
 *
 * @author Wangsongsong
 * @date 2026-12-25
 */

export type AmountInput = string | number | bigint | null | undefined

const HUNDRED_CENTS = 100n
const TEN_CENTS = 10n

/**
 * 将任意金额输入（字符串、数字、BigInt 整数分或空值）安全解析为整数分 BigInt。
 *
 * 说明：
 * - 当传入 bigint 时，视为已经是整数分并原样返回；
 * - 当传入 string 或 number 时，按“元”为单位通过纯十进制字符串拆解为整数分（第三位小数四舍五入），
 *   绝不执行 Number(val) * 100 的浮点乘法。
 *
 * @param value 金额输入（单位：元；若为 bigint 则单位为分）
 * @returns 整数分 BigInt（非法或空值返回 0n）
 */
export function toCents(value: AmountInput): bigint {
  if (typeof value === 'bigint') {
    return value
  }
  if (value === null || value === undefined) {
    return 0n
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value === 0) {
      return 0n
    }
    return parseDecimalYuanStringToCents(value.toFixed(6))
  }
  const raw = String(value).trim().replace(/,/g, '')
  if (!raw) {
    return 0n
  }
  return parseDecimalYuanStringToCents(raw)
}

/**
 * 纯字符串十进制“元”转整数“分”（支持正负号与第三位小数四舍五入）。
 *
 * @param raw 去除首尾空白与千分位后的金额字符串
 * @returns 整数分 BigInt
 */
function parseDecimalYuanStringToCents(raw: string): bigint {
  const match = /^([+-])?(\d+)(?:\.(\d*))?$/.exec(raw)
  if (!match) {
    const num = Number(raw)
    if (!Number.isFinite(num) || num === 0) {
      return 0n
    }
    return parseDecimalYuanStringToCents(num.toFixed(6))
  }

  const isNegative = match[1] === '-'
  const integerPart = BigInt(match[2] || '0')
  const fractionRaw = match[3] || ''
  const paddedFraction = (fractionRaw + '000').slice(0, 3)
  const twoDigits = BigInt(paddedFraction.slice(0, 2))
  const thirdDigit = Number(paddedFraction[2] || '0')

  let absResult = integerPart * HUNDRED_CENTS + twoDigits
  if (thirdDigit >= 5) {
    absResult += 1n
  }
  if (absResult === 0n) {
    return 0n
  }
  return isNegative ? -absResult : absResult
}

/**
 * 获取金额对应的非负绝对值整数分。
 *
 * @param value 金额输入
 * @returns 非负整数分 BigInt
 */
export function absCents(value: AmountInput): bigint {
  const cents = toCents(value)
  return cents < 0n ? -cents : cents
}

/**
 * 将整数分 BigInt 格式化为固定两位小数的标准金额字符串（如 "5535.00" 或 "-433.20"）。
 *
 * @param cents 整数分 BigInt
 * @param options 格式化选项（showPlus 为 true 时正数前缀 "+"）
 * @returns 标准两位小数金额字符串
 */
export function formatCents(cents: bigint, options?: { showPlus?: boolean }): string {
  const isNegative = cents < 0n
  const abs = isNegative ? -cents : cents
  const yuan = abs / HUNDRED_CENTS
  const remainder = abs % HUNDRED_CENTS
  const fractionText = remainder < TEN_CENTS ? `0${remainder.toString()}` : remainder.toString()
  const sign = isNegative ? '-' : options?.showPlus && abs > 0n ? '+' : ''
  return `${sign}${yuan.toString()}.${fractionText}`
}

/**
 * 将整数分安全还原为供表单输入框或 JSON 参数使用的两位小数数值。
 *
 * @param cents 整数分 BigInt
 * @returns 精确到两位小数的数值
 */
export function centsToNumber(cents: bigint): number {
  return Number(formatCents(cents))
}

/**
 * 直接将任意金额输入格式化为固定两位小数字符串。
 *
 * @param value 金额输入
 * @param options 格式化选项（abs 为 true 时取绝对值；showPlus 为 true 时正数带 "+"）
 * @returns 两位小数金额字符串
 */
export function formatAmount(
  value: AmountInput,
  options?: { abs?: boolean; showPlus?: boolean },
): string {
  const cents = options?.abs ? absCents(value) : toCents(value)
  return formatCents(cents, { showPlus: options?.showPlus })
}

/**
 * 对一组金额按整数分执行精确累加。
 *
 * @param values 金额数组
 * @param options 求和选项（abs 为 true 时累加每项绝对值）
 * @returns 累加后的整数分 BigInt
 */
export function sumCents(values: AmountInput[], options?: { abs?: boolean }): bigint {
  let total = 0n
  for (const item of values) {
    total += options?.abs ? absCents(item) : toCents(item)
  }
  return total
}

/**
 * 对一组金额按整数分精确累加并输出两位小数字符串。
 *
 * @param values 金额数组
 * @param options 求和与格式化选项
 * @returns 累加后的两位小数金额字符串
 */
export function sumAmountsFormatted(
  values: AmountInput[],
  options?: { abs?: boolean; showPlus?: boolean },
): string {
  return formatCents(sumCents(values, { abs: options?.abs }), { showPlus: options?.showPlus })
}

/**
 * 计算两个金额之间的整数分差值（left - right）。
 *
 * @param left 被减数金额
 * @param right 减数金额
 * @returns 整数分差值 BigInt
 */
export function diffCents(left: AmountInput, right: AmountInput): bigint {
  return toCents(left) - toCents(right)
}

/**
 * 计算目标绝对金额与当前已选绝对金额的配平差额（targetAbs - selectedAbs）。
 *
 * - 返回 > 0n：表示还差多少分待凑齐；
 * - 返回 === 0n：表示金额恰好完全配平；
 * - 返回 < 0n：表示已超出目标金额多少分。
 *
 * @param targetAmount 目标总金额（正负均可，自动取绝对值）
 * @param selectedAmounts 已选明细金额列表（正负均可，逐项取绝对值求和）
 * @returns 配平差额整数分 BigInt
 */
export function calcRemainToBalanceCents(
  targetAmount: AmountInput,
  selectedAmounts: AmountInput[],
): bigint {
  return absCents(targetAmount) - sumCents(selectedAmounts, { abs: true })
}

/**
 * 比较两个金额的绝对值大小。
 *
 * @param left 左侧金额
 * @param right 右侧金额
 * @returns -1（left < right）| 0（相等）| 1（left > right）
 */
export function compareAbsAmounts(left: AmountInput, right: AmountInput): -1 | 0 | 1 {
  const a = absCents(left)
  const b = absCents(right)
  if (a === b) return 0
  return a < b ? -1 : 1
}

/**
 * 判断两个金额的绝对值在整数分精度下是否严格相等。
 *
 * @param left 左侧金额
 * @param right 右侧金额
 * @returns true 表示严格等额
 */
export function isAbsAmountEqual(left: AmountInput, right: AmountInput): boolean {
  return absCents(left) === absCents(right)
}

export interface RefundLifoCandidate {
  id: string
  detailDate?: string
  refundableAmount: AmountInput
}

export interface RefundLifoResult {
  /** 明细 ID -> 分摊冲销金额（单位：元，两位小数数值） */
  allocationMap: Record<string, number>
  /** 已分配合计（整数分） */
  allocatedCents: bigint
  /** 尚未分配余量（整数分，>0 表示消费总额不足覆盖退款；=0 表示已完全分摊） */
  remainCents: bigint
}

/**
 * 基于整数分按时间倒序（后进先出 LIFO）无副作用地自动预填 M:1 退款分摊冲销金额。
 *
 * 说明：
 * 1. 先按 detailDate 倒序、再按 id 倒序（字符串补零安全比对）依次扣减目标退款总额；
 * 2. 每次调用均生成全新的 allocationMap，保证取消勾选或改选时零残留状态。
 *
 * @param targetRefundAmount 目标退款总金额（单位：元）
 * @param candidates 已勾选的原消费支出候选列表
 * @returns 倒序预填的分摊映射与余量统计
 * @author Wangsongsong
 * @date 2026-12-29
 */
export function allocateRefundLifoCents(
  targetRefundAmount: AmountInput,
  candidates: RefundLifoCandidate[],
): RefundLifoResult {
  let remain = absCents(targetRefundAmount)
  let allocated = 0n
  const allocationMap: Record<string, number> = {}

  const sorted = [...candidates].sort((a, b) => {
    const dateA = a.detailDate || ''
    const dateB = b.detailDate || ''
    if (dateA !== dateB) {
      return dateB.localeCompare(dateA)
    }
    const idA = String(a.id || '')
    const idB = String(b.id || '')
    if (idA.length !== idB.length) {
      return idB.length - idA.length
    }
    return idB.localeCompare(idA)
  })

  for (const item of sorted) {
    const cap = absCents(item.refundableAmount)
    if (remain <= 0n || cap <= 0n) {
      allocationMap[String(item.id)] = 0
      continue
    }
    const take = remain <= cap ? remain : cap
    allocationMap[String(item.id)] = centsToNumber(take)
    allocated += take
    remain -= take
  }

  return {
    allocationMap,
    allocatedCents: allocated,
    remainCents: remain,
  }
}

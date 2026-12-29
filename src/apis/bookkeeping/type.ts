/**
 * 记账模块类型定义
 *
 * @author Wangsongsong
 * @date 2026-03-18
 * @update 2026-03-23 @Wangsongsong
 * @desc 明细响应补充 subjectIcon 字段，供移动端列表渲染科目图标
 * @update 2026-03-19 @Wangsongsong
 * @desc 增加明细统计响应类型 DetailStatisticsResp
 * @update 2026-03-22 @Wangsongsong
 * @desc 增加隐私配置响应类型 PrivacyConfigResp
 * @update 2026-03-22 @Wangsongsong
 * @desc 增加隐私配置修改请求类型 PrivacyConfigUpdateReq
 * @update 2026-03-23 @Wangsongsong
 * @desc 明细模型补充支付方式字段及查询条件，统一桌面端与移动端类型定义
 * @update 2026-04-03 @Wangsongsong
 * @desc 增加日历报表查询与响应类型，供 Web 端日历报表页面使用
 * @update 2026-07-08 @Wangsongsong
 * @desc 扩展明细统计响应字段，支持实际统计与全量统计同时展示
 * @update 2026-07-08 @Wangsongsong
 * @desc 增加报表中心报销角色汇总响应类型，支持展示垫付、被报销和报销他人数据
 * @update 2026-07-08 @Wangsongsong
 * @desc 扩展日历报表汇总响应字段，支持实际统计与全量统计同时展示
 * @update 2026-07-09 @Wangsongsong
 * @desc 扩展账单汇总与月账单响应字段，支持实际统计与全量统计同时展示
 */

/** 科目响应类型 */
export interface SubjectResp {
  id: string
  name: string
  category: string
  icon: string
  sort: number
  isDefault: boolean
  status: 1 | 2
  createUserString: string
  createTime: string
  updateUserString: string
  updateTime: string
}

/** 科目查询条件 */
export interface SubjectQuery {
  name?: string
  category?: string
  status?: number
  sort: Array<string>
}

/** 科目分页查询条件 */
export interface SubjectPageQuery extends SubjectQuery, PageQuery {}
/** 科目标签响应类型 */
export interface SubjectTagResp {
  id: string
  subjectId: string
  subjectName: string
  subjectCategory: string
  name: string
  icon: string
  isDefault: boolean
  sort: number
  status: 1 | 2
  createUserString: string
  createTime: string
  updateUserString: string
  updateTime: string
}

/** 科目标签查询条件 */
export interface SubjectTagQuery {
  subjectId?: string
  name?: string
  status?: number
}

/** 科目标签分页查询条件 */
export interface SubjectTagPageQuery extends SubjectTagQuery, PageQuery {}

/** 科目标签新增/修改参数 */
export interface SubjectTagReq {
  subjectId: string | number
  name: string
  icon: string
  sort?: number
  status: 1 | 2
}

/** 标签删除影响预检查响应 */
export interface SubjectTagDeleteImpactResp {
  tagId: string
  tagName: string
  subjectId: string
  subjectName: string
  isDefault: boolean
  canDelete: boolean
  defaultTagId: string
  defaultTagName: string
  affectedDetailCount: number
  warningMessage: string
}

/** 明细响应类型 */
export interface DetailResp {
  id: string
  userId: string
  userNickname: string
  subjectId: string
  subjectName: string
  subjectCategory: string
  subjectIcon?: string
  tagId?: string
  tagName?: string
  name: string
  amount: number
  detailDate: string
  paymentMethod: string
  paymentAccountId?: string
  paymentAccountName?: string
  paymentAccountDeleted?: boolean
  // isNecessary: number
  /** 是否垫付（0：否；1：是） */
  isAdvance: number
  /** 是否报销他人（0：否；1：是） */
  isReimburseOther: number
  /** 是否已报销（0：否；1：是） */
  isReimbursed: number
  /** 关联明细 ID */
  linkedDetailId?: string
  /** 关联用户 ID */
  linkedUserId?: string
  /** 关联用户昵称 */
  linkedUserNickname?: string
  /** 关联明细名称 */
  linkedDetailName?: string
  /** 关联明细金额 */
  linkedDetailAmount?: number
  /** 关联明细日期 */
  linkedDetailDate?: string
  /** 所属内部转账组标识 */
  transferId?: string
  /** 内部转账方向（OUT：转出方；IN：转入方） */
  transferDirection?: InternalTransferDirection
  /** 所属内部转账组总金额 */
  transferTotalAmount?: number
  /** 内部转账对端摘要文案 */
  transferPeerSummary?: string
  /** 当前统计口径下是否已被抵消剔除 */
  excludedInScope?: boolean
  /** 当前统计口径剔除原因编码 */
  excludeReason?: ScopeExcludeReason
  /** 已退款冲销金额（正数） */
  refundedAmount?: number
  /** 扣除退款后有效净金额（带符号） */
  effectiveNetAmount?: number
  /** 退款状态（NONE / PARTIAL / FULL） */
  refundStatus?: RefundStatus
  /** 退款冲销摘要文案 */
  refundPeerSummary?: string
  /** 关联的有效退款组标识列表 */
  refundGroupIds?: string[]
  /** 所属有效报销组标识 */
  reimburseGroupId?: string
  /** 报销组对端摘要文案 */
  reimbursePeerSummary?: string
  remark: string
  hidden: number
  createUserString: string
  createTime: string
  updateUserString: string
  updateTime: string
}

/** 明细时间模式 */
export type DetailTimeMode = 'preset' | 'week' | 'month' | 'quarter' | 'year' | 'range'

/** 明细快捷范围预设 */
export type DetailDatePreset =
  | 'currentMonth'
  | 'lastMonth'
  | 'last3Months'
  | 'last6Months'
  | 'currentYear'

/** 明细查询条件 */
export interface DetailQuery {
  id?: string
  userId?: string
  name?: string
  category?: string
  subjectId?: string
  tagId?: string
  paymentAccountId?: string
  unselectedTagOnly?: boolean
  paymentMethod?: string
  // isNecessary?: number | string
  /** 是否垫付 */
  isAdvance?: number | string
  /** 是否报销他人 */
  isReimburseOther?: number | string
  /** 是否已报销 */
  isReimbursed?: number | string
  /** 备注模糊查询 */
  remark?: string
  timeMode?: DetailTimeMode
  datePreset?: DetailDatePreset
  startDate?: string
  endDate?: string
  month?: string
  minAmount?: number
  maxAmount?: number
  candidateAmount?: number
  hidden?: number | string
  privacyMode?: boolean
  /** 统计口径（LEDGER / ACTUAL / FAMILY_EXTERNAL） */
  statisticsScope?: StatisticsScope
  /** 家庭成员用户标识集合（仅 FAMILY_EXTERNAL 口径生效） */
  familyMemberIds?: Array<string | number>
  /** 列表是否隐藏当前口径已抵消剔除的流水 */
  excludeFilteredOut?: boolean
  sort: Array<string>
}

/** 明细分页查询条件 */
export interface DetailPageQuery extends DetailQuery, PageQuery {}

/** 明细查询模式响应 */
export interface DetailQueryModeResp {
  total: number
  pageMode: boolean
  threshold: number
}

/**
 * 明细统计响应类型
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
export interface DetailStatisticsResp {
  /** 实际总支出 */
  actualTotalExpense: number
  /** 实际总收入 */
  actualTotalIncome: number
  /** 实际净收入 */
  actualNetIncome: number
  /** 实际总条数 */
  actualTotalCount: number
  /** 总支出 */
  totalExpense: number
  /** 总收入 */
  totalIncome: number
  /** 净收入 */
  netIncome: number
  /** 总条数 */
  totalCount: number
  /** 当前生效统计口径 */
  scope?: StatisticsScope
  /** 全家对外总收入 */
  externalTotalIncome?: number
  /** 全家对外总支出 */
  externalTotalExpense?: number
  /** 全家对外总结余 */
  externalBalance?: number
  /** 全家对外有效事项条数 */
  externalRecordCount?: number
  /** 关联抵消汇总信息 */
  relationSummary?: ScopeRelationSummaryResp
}

/** 关注响应类型 */
export interface FollowResp {
  id: string
  userId: string
  userNickname: string
  followUserId: string
  followUserNickname: string
  allowSwitch?: boolean
  mutualFollow?: boolean
  createTime: string
}

/** 关注查询条件 */
export interface FollowQuery {
  userId?: string
  sort?: Array<string>
}

/** 关注分页查询条件 */
export interface FollowPageQuery extends FollowQuery, PageQuery {}

/** 关注配置请求参数 */
export interface FollowReq {
  userId: string | number
  followUserIds: Array<string | number>
}

/** 可切换账户 */
export interface SwitchableAccount {
  userId: string
  username: string
  nickname: string
  avatar: string
  entryKey: string
}

/** 隐藏对象配置响应类型 */
export interface HideTargetResp {
  id: string
  userId: string
  userNickname: string
  targetUserId: string
  targetUserNickname: string
  createTime: string
}

/** 隐藏对象配置请求参数 */
export interface HideTargetReq {
  userId: string | number
  targetUserIds: Array<string | number>
}

/** 隐私密码验证请求 */
export interface PrivacyVerifyReq {
  password: string
}

/** 隐私密码验证响应 */
export interface PrivacyVerifyResp {
  verified: boolean
}

/** 隐私密码设置/修改请求 */
export interface PrivacyPasswordReq {
  password: string
  oldPassword?: string
}

/** 是否已设置隐私密码响应 */
export interface PrivacyHasPasswordResp {
  hasPassword: boolean
}

/** 隐私配置响应 */
export interface PrivacyConfigResp {
  hasPassword: boolean
  expireMinutes: number
}

/** 隐私配置修改请求 */
export interface PrivacyConfigUpdateReq {
  expireMinutes: number
}

/** 记账统计口径 */
export type StatisticsScope = 'LEDGER' | 'ACTUAL' | 'FAMILY_EXTERNAL'

/** 内部转账资金方向 */
export type InternalTransferDirection = 'OUT' | 'IN'

/** 口径抵消剔除原因编码 */
export type ScopeExcludeReason =
  | 'INTERNAL_TRANSFER'
  | 'REIMBURSED_ADVANCE'
  | 'REIMBURSE_SETTLEMENT'
  | 'REFUND_OFFSET'
  | 'FULL_REFUNDED'

/** 口径关联抵消汇总信息 */
export interface ScopeRelationSummaryResp {
  internalTransferOutAmount: number
  internalTransferInAmount: number
  eliminatedTransferAmount: number
  eliminatedTransferGroupCount: number
  eliminatedReimburseAmount: number
  eliminatedReimburseCount: number
  /** 当前口径已冲销剔除的退款收入总金额 */
  eliminatedRefundAmount?: number
  /** 当前口径已冲销剔除的退款收入笔数 */
  eliminatedRefundCount?: number
}

/** 内部转账候选查询参数 */
export interface InternalTransferCandidateQuery {
  sourceDetailId: string | number
  targetUserId: string | number
  startDate?: string
  endDate?: string
  subjectId?: string | number
  tagId?: string | number
  name?: string
}

/** 内部转账已有明细成组请求参数 */
export interface InternalTransferLinkReq {
  outDetailIds: Array<string | number>
  inDetailIds: Array<string | number>
  transferDate?: string
  remark?: string
}

/** 内部转账补增对端并自动关联请求参数 */
export interface InternalTransferCreatePeerReq {
  sourceDetailId: string | number
  peerDetail: Record<string, any>
  remark?: string
}

/** 快捷“记转账”双边创建请求参数 */
export interface InternalTransferQuickCreateReq {
  outUserId: string | number
  outSubjectId: string | number
  outTagId?: string | number | null
  outPaymentMethod: string
  outPaymentAccountId?: string | number | null
  inUserId: string | number
  inSubjectId: string | number
  inTagId?: string | number | null
  inPaymentMethod: string
  inPaymentAccountId?: string | number | null
  amount: number
  detailDate: string
  name: string
  remark?: string
}

/** 解除内部转账关联请求参数 */
export interface InternalTransferUnlinkReq {
  transferId?: string | number
  detailId?: string | number
}

/** 内部转账组内单条明细响应 */
export interface InternalTransferItemResp {
  id: string
  detailId: string
  userId: string
  userNickname: string
  direction: InternalTransferDirection
  amount: number
  signedAmount: number
  detailName: string
  detailDate: string
  subjectName: string
  tagName?: string
  paymentMethod: string
  paymentAccountName?: string
}

/** 内部转账组详情响应 */
export interface InternalTransferResp {
  id: string
  totalAmount: number
  transferDate: string
  status: number
  remark?: string
  createTime: string
  items: InternalTransferItemResp[]
}

/** 报表时间预设 */
export type ReportDatePreset =
  | 'currentMonth'
  | 'lastMonth'
  | 'last3Months'
  | 'last6Months'
  | 'currentYear'
  | 'custom'

/** 账单类型 */
export type BillType = 'monthly' | 'yearly'

/** 报表用户范围 */
export type ReportUserScope = 'current' | 'all' | 'specific' | 'family'

/** 日历报表视图模式 */
export type ReportCalendarViewMode = 'month' | 'year'

/** 报表查询条件 */
export interface ReportQuery {
  datePreset?: ReportDatePreset
  startDate?: string
  endDate?: string
  category?: string
  subjectId?: string
  tagId?: string
  paymentMethod?: string
  paymentAccountId?: string
  // isNecessary?: number | string
  isReimburseOther?: number | string
  isAdvance?: number | string
  userId?: string
  hidden?: number | string
  privacyMode?: boolean
  statisticsScope?: StatisticsScope
  familyMemberIds?: Array<string | number>
}

/** 账单查询条件 */
export interface BillQuery {
  category?: string
  subjectId?: string
  tagId?: string
  paymentMethod?: string
  paymentAccountId?: string
  // isNecessary?: number | string
  isReimburseOther?: number | string
  isAdvance?: number | string
  userId?: string
  hidden?: number | string
  privacyMode?: boolean
  statisticsScope?: StatisticsScope
  familyMemberIds?: Array<string | number>
}

/** 月账单查询条件 */
export interface BillMonthlyQuery extends BillQuery {
  year: number | string
}

/** 年账单查询条件 */
export interface BillYearlyQuery extends BillQuery {}

/** 账单筛选表单 */
export interface BillFilterForm {
  billType: BillType
  year: string
  category: string
  subjectId: string
  tagId: string
  paymentMethod: string
  paymentAccountId: string
  // isNecessary: number | string
  isReimburseOther: number | string
  isAdvance: number | string
  userId: string
  hidden: number | string
  statisticsScope?: StatisticsScope
  familyMemberIds?: string[]
}

/** 账单汇总响应 */
export interface BillSummaryResp {
  actualTotalIncome: number
  actualTotalExpense: number
  actualBalance: number
  actualRecordCount: number
  totalIncome: number
  totalExpense: number
  balance: number
  recordCount: number
  scope?: StatisticsScope
  externalTotalIncome?: number
  externalTotalExpense?: number
  externalBalance?: number
  externalRecordCount?: number
  relationSummary?: ScopeRelationSummaryResp
}

/** 月账单项 */
export interface BillMonthItemResp {
  month: string
  monthNumber: number
  actualTotalIncome: number
  actualTotalExpense: number
  actualBalance: number
  actualRecordCount: number
  income: number
  expense: number
  balance: number
  recordCount: number
  externalTotalIncome?: number
  externalTotalExpense?: number
  externalBalance?: number
  externalRecordCount?: number
}

/** 月账单响应 */
export interface BillMonthlyResp {
  year: number
  summary: BillSummaryResp
  months: BillMonthItemResp[]
}

/**
 * 年账单项。
 *
 * 年度行级数据同时提供总统计和实际统计，实际统计沿用已完成报销闭环的
 * 垫付方明细剔除口径，便于账单页面按统一结构展示。
 *
 * @update 2026-08-30 @Wangsongsong
 * @desc 增加年账单行级实际统计字段
 */
export interface BillYearItemResp {
  year: number
  actualTotalIncome: number
  actualTotalExpense: number
  actualBalance: number
  actualRecordCount: number
  income: number
  expense: number
  balance: number
  recordCount: number
  externalTotalIncome?: number
  externalTotalExpense?: number
  externalBalance?: number
  externalRecordCount?: number
}

/** 年账单响应 */
export interface BillYearlyResp {
  summary: BillSummaryResp
  years: BillYearItemResp[]
}

/** 报表分页查询条件 */
export interface ReportPageQuery extends ReportQuery, PageQuery {
  sort: Array<string>
}

/** 报表筛选表单 */
export interface ReportFilterForm {
  datePreset: ReportDatePreset
  dateRange: string[]
  timeMode: DetailTimeMode
  startDate: string
  endDate: string
  category: string
  subjectId: string
  tagId: string
  paymentMethod: string
  paymentAccountId: string
  // isNecessary: number | string
  isReimburseOther: number | string
  isAdvance: number | string
  userScope: ReportUserScope
  userId: string
  hidden: number | string
  statisticsScope: StatisticsScope
  familyMemberIds: string[]
}

/** 日历报表筛选表单 */
export interface ReportCalendarFilterForm {
  viewMode: ReportCalendarViewMode
  anchorDate: string
  category: string
  subjectId: string
  tagId: string
  paymentMethod: string
  paymentAccountId: string
  // isNecessary: number | string
  isReimburseOther: number | string
  isAdvance: number | string
  userId: string
  statisticsScope: StatisticsScope
  familyMemberIds: string[]
}

/** 报表总览 */
export interface ReportOverviewResp {
  totalExpense: number
  totalIncome: number
  balance: number
  recordCount: number
  maxExpenseCategoryName: string
  maxExpenseCategoryAmount: number
  maxIncomeSubjectName: string
  maxIncomeSubjectAmount: number
}

/** 报表趋势点 */
export interface ReportTrendPointResp {
  label: string
  expense: number
  income: number
}

/** 报表趋势 */
export interface ReportTrendResp {
  granularity: 'day' | 'month'
  points: ReportTrendPointResp[]
}

/** 报表分类占比项 */
export interface ReportCategoryShareItemResp {
  key?: string
  name: string
  amount: number
  ratio: number
}

/** 报表科目排行项 */
export interface ReportSubjectRankItemResp {
  subjectId: string
  subjectName: string
  category: string
  amount: number
  ratio: number
  count: number
}

/** 报表标签排行项 */
export interface ReportTagRankItemResp {
  tagId?: string
  tagName: string
  subjectId: string
  subjectName: string
  amount: number
  ratio: number
  count: number
}

/** 报表支付方式占比项 */
export interface ReportPaymentMethodShareItemResp {
  key: string
  label: string
  amount: number
  ratio: number
}

/** 报表用户对比项 */
export interface ReportUserCompareItemResp {
  userId: string
  userName: string
  expense: number
  income: number
}

/** 报表报销角色汇总 */
export interface ReportReimbursementRoleSummaryResp {
  advanceAmount: number
  advanceCount: number
  reimbursedAdvanceAmount: number
  reimbursedAdvanceCount: number
  pendingAdvanceAmount: number
  pendingAdvanceCount: number
  reimburseOtherAmount: number
  reimburseOtherCount: number
  linkedReimburseOtherAmount: number
  linkedReimburseOtherCount: number
  pendingReimburseOtherAmount: number
  pendingReimburseOtherCount: number
}

/** 报表看板响应 */
export interface ReportDashboardResp {
  overview: ReportOverviewResp
  trend: ReportTrendResp
  categoryShare: ReportCategoryShareItemResp[]
  subjectRank: ReportSubjectRankItemResp[]
  tagRank: ReportTagRankItemResp[]
  paymentMethodShare: ReportPaymentMethodShareItemResp[]
  userCompare: ReportUserCompareItemResp[]
  reimbursementRoleSummary: ReportReimbursementRoleSummaryResp
  insight: string[]
  scope?: StatisticsScope
  familyMemberIds?: string[]
  relationSummary?: ScopeRelationSummaryResp
}

export interface ReportEarliestDateResp {
  date?: string
}

/** 报表表格行 */
export interface ReportRankingTableResp {
  detailId: string
  detailDate: string
  detailName: string
  subjectId: string
  subjectName: string
  subjectIcon?: string
  tagId?: string
  tagName?: string
  dimensionName: string
  category: string
  paymentMethod: string
  paymentMethodLabel: string
  paymentAccountId?: string
  paymentAccountName?: string
  paymentAccountDeleted?: boolean
  // isNecessary: number
  isAdvance: number
  isReimburseOther: number
  isReimbursed: number
  linkedDetailId?: string
  linkedUserId?: string
  linkedUserNickname?: string
  linkedDetailName?: string
  linkedDetailDate?: string
  userId: string
  userName: string
  amount: number
  ratio: number
  count: number
}

/** 日历报表查询条件 */
export interface ReportCalendarQuery extends ReportQuery {
  viewMode?: ReportCalendarViewMode
  anchorDate?: string
  date?: string
}

/** 日历报表汇总 */
export interface ReportCalendarSummaryResp {
  actualTotalExpense: number
  actualTotalIncome: number
  actualBalance: number
  actualRecordCount: number
  totalExpense: number
  totalIncome: number
  balance: number
  recordCount: number
  externalTotalExpense?: number
  externalTotalIncome?: number
  externalBalance?: number
  externalRecordCount?: number
}

/** 日历格子内的预览明细 */
export interface ReportCalendarPreviewItemResp {
  detailId: string
  subjectId: string
  subjectName: string
  subjectIcon?: string
  tagId?: string
  tagName?: string
  detailName: string
  category: string
  amount: number
  paymentAccountId?: string
  paymentAccountName?: string
  paymentAccountDeleted?: boolean
  userId: string
  userName: string
}

/** 日历按日统计项 */
export interface ReportCalendarDayStatItemResp {
  date: string
  expense: number
  income: number
  balance: number
  recordCount: number
  previewItems: ReportCalendarPreviewItemResp[]
  overflowCount: number
}

/** 日历按月统计项 */
export interface ReportCalendarMonthStatItemResp {
  month: string
  expense: number
  income: number
  balance: number
  recordCount: number
  activeDayCount: number
}

/** 日历报表总览响应 */
export interface ReportCalendarResp {
  viewMode: ReportCalendarViewMode
  anchorDate: string
  rangeStart: string
  rangeEnd: string
  summary: ReportCalendarSummaryResp
  defaultSelectedDate?: string
  dayStats: ReportCalendarDayStatItemResp[]
  monthStats: ReportCalendarMonthStatItemResp[]
  scope?: StatisticsScope
  relationSummary?: ScopeRelationSummaryResp
}

/** 日历报表单日汇总 */
export interface ReportCalendarDayDetailSummaryResp {
  expense: number
  income: number
  balance: number
  recordCount: number
}

/** 日历报表单日详情项 */
export interface ReportCalendarDayDetailItemResp {
  id: string
  detailDate: string
  subjectId: string
  subjectName: string
  subjectIcon?: string
  tagId?: string
  tagName?: string
  detailName: string
  category: string
  paymentMethod: string
  paymentMethodLabel: string
  paymentAccountId?: string
  paymentAccountName?: string
  paymentAccountDeleted?: boolean
  // isNecessary: number
  isAdvance?: number
  isReimburseOther?: number
  isReimbursed?: number
  linkedDetailId?: string
  linkedUserId?: string
  linkedUserNickname?: string
  linkedDetailName?: string
  linkedDetailDate?: string
  transferId?: string
  transferDirection?: InternalTransferDirection
  transferPeerSummary?: string
  excludedInScope?: boolean
  excludeReason?: ScopeExcludeReason
  refundedAmount?: number
  effectiveNetAmount?: number
  refundStatus?: RefundStatus
  refundPeerSummary?: string
  reimburseGroupId?: string
  reimbursePeerSummary?: string
  userId: string
  userName: string
  amount: number
  remark: string
  hidden: number
}

/** 日历报表单日详情响应 */
export interface ReportCalendarDayDetailResp {
  date: string
  summary: ReportCalendarDayDetailSummaryResp
  details: ReportCalendarDayDetailItemResp[]
  scope?: StatisticsScope
}

export type RefundStatus = 'NONE' | 'PARTIAL' | 'FULL'

/** 退款冲销明细候选查询参数 */
export interface RefundCandidateQuery {
  sourceDetailId: string | number
  startDate?: string
  endDate?: string
  subjectId?: string | number
  tagId?: string | number
  name?: string
}

/** 退款分摊冲销项 */
export interface RefundExpenseAllocateItem {
  detailId: string | number
  allocatedAmount: number
}

/** 建立同账户退款冲销关联请求 */
export interface RefundLinkReq {
  expenseItems: RefundExpenseAllocateItem[]
  refundDetailIds: Array<string | number>
  refundDate?: string
  remark?: string
}

/** 新增同账户退款明细并自动关联请求 */
export interface RefundCreateAndLinkReq {
  sourceExpenseDetailId?: string | number
  allocatedAmount?: number
  expenseItems?: RefundExpenseAllocateItem[]
  refundDetail: Record<string, any>
  remark?: string
}

/** 解除退款冲销关联请求 */
export interface RefundUnlinkReq {
  refundGroupId?: string | number
  detailId?: string | number
}

/** 退款冲销组明细项响应 */
export interface RefundGroupItemResp {
  id: string
  detailId: string
  userId: string
  itemRole: 'EXPENSE' | 'REFUND'
  detailAbsAmount: number
  allocatedAmount: number
  signedAmount: number
  detailName: string
  detailDate?: string
  subjectName?: string
  tagName?: string
  paymentAccountName?: string
}

/** 退款冲销组详情响应 */
export interface RefundGroupResp {
  id: string
  userId: string
  userNickname: string
  totalRefundAmount: number
  refundDate: string
  status: number
  remark?: string
  createTime: string
  items: RefundGroupItemResp[]
}

/** 多对一 / 一对多净额报销组关联请求 */
export interface LinkReimburseGroupReq {
  advanceDetailIds: Array<string | number>
  reimburseDetailIds: Array<string | number>
  reimburseDate?: string
  remark?: string
}

/** 新增合并报销单并自动关联多笔垫付请求 */
export interface CreateReimburseAndLinkGroupReq {
  advanceDetailIds: Array<string | number>
  reimburseDetail: Record<string, any>
  remark?: string
}

/** 报销组明细项响应 */
export interface ReimburseGroupItemResp {
  id: string
  detailId: string
  userId: string
  userNickname: string
  itemRole: 'ADVANCE' | 'REIMBURSE'
  settledAmount: number
  rawAmount: number
  refundedAmount: number
  detailName: string
  detailDate?: string
  subjectName?: string
  tagName?: string
  paymentAccountName?: string
}

/** 报销组详情响应 */
export interface ReimburseGroupResp {
  id: string
  advanceUserId: string
  advanceUserNickname: string
  reimburseUserId: string
  reimburseUserNickname: string
  totalAmount: number
  reimburseDate: string
  status: number
  remark?: string
  createTime: string
  items: ReimburseGroupItemResp[]
}

/** 支付账号响应类型 */
export interface PaymentAccountResp {
  id: string
  userId: string
  userNickname: string
  name: string
  sort: number
  status: 1 | 2
  createUserString: string
  createTime: string
  updateUserString: string
  updateTime: string
}

/** 支付账号查询条件 */
export interface PaymentAccountQuery {
  userId?: string
  name?: string
  status?: number
}

/** 支付账号分页查询条件 */
export interface PaymentAccountPageQuery extends PaymentAccountQuery, PageQuery {}

/** 支付账号新增/修改参数 */
export interface PaymentAccountReq {
  name: string
  sort?: number
  status: 1 | 2
}

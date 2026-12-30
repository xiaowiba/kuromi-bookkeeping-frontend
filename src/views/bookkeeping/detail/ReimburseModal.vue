<template>
  <a-modal
    v-model:visible="visible"
    title="关联报销"
    fullscreen
    :footer="false"
    :class="{ 'mobile-modal': isMobile() }"
    unmount-on-close
  >
    <div class="reimburse-modal-content">
      <!-- 左侧：搜索 + 信息卡 + 候选列表 -->
      <div class="left-panel">
        <!-- 当前垫付明细信息卡 -->
        <div class="source-detail-banner">
          <div class="banner-title-group">
            <icon-info-circle class="banner-icon" />
            <span class="banner-title">当前垫付明细</span>
          </div>
          <div class="banner-divider"></div>
          <div class="banner-content-inline">
            <div class="info-item" title="日期">
              <icon-calendar class="info-icon" />
              <span class="info-value">{{ sourceDetail?.detailDate || '--' }}</span>
            </div>
            <div class="info-item" title="所属用户">
              <icon-user class="info-icon" />
              <span class="info-value">{{ sourceDetail?.userNickname || '--' }}</span>
            </div>
            <div class="info-item" title="标签">
              <icon-tag class="info-icon" />
              <span class="info-value tag-text">{{ sourceDetail?.tagName || '--' }}</span>
            </div>
            <div class="info-item" title="明细名称">
              <icon-bookmark class="info-icon" />
              <span class="info-value name-value" :title="sourceDetail?.name">{{ sourceDetail?.name || '--' }}</span>
            </div>
            <div class="info-item" title="净额">
              <span class="info-icon amount-icon">¥</span>
              <span class="info-value amount-value">{{ targetNetText }}</span>
              <a-tag v-if="sourceDetail?.refundStatus === 'PARTIAL'" color="orangered" size="small">
                原 {{ formatAmount(sourceDetail.amount, { abs: true }) }} · 已退 +{{ formatAmount(sourceDetail.refundedAmount ?? 0, { abs: true }) }}
              </a-tag>
            </div>
            <div class="info-item" title="备注">
              <icon-message class="info-icon" />
              <span class="info-value remark-value" :title="sourceDetail?.remark">{{ sourceDetail?.remark || '--' }}</span>
            </div>
          </div>
        </div>

        <!-- 可选：合并本账户其他待报销垫付（支持 M:1 一键合并净额报销） -->
        <div v-if="peerAdvanceList.length > 0" class="peer-advance-section">
          <div class="peer-advance-section__title">
            合并本账户其他待报销垫付（可选，当前共选 {{ targetAdvanceItems.length }} 笔，待报销净额合计
            <strong>¥{{ targetNetText }}</strong>）
          </div>
          <a-table
            :data="peerAdvanceList"
            :pagination="false"
            row-key="id"
            size="small"
            :scroll="{ y: 150 }"
            :row-selection="{ type: 'checkbox', selectedRowKeys: extraAdvanceIds, showCheckedAll: true }"
            @selection-change="(keys: (string | number)[]) => (extraAdvanceIds = keys.map(String))"
          >
            <template #columns>
              <a-table-column title="名称" data-index="name" :width="140" ellipsis tooltip />
              <a-table-column title="待报销净额" :width="145" align="right">
                <template #cell="{ record }">
                  <span>{{ getEffectiveNetAbsText(record) }}</span>
                  <div v-if="record.refundStatus === 'PARTIAL'" class="net-sub-hint">
                    原 {{ formatAmount(record.amount, { abs: true }) }} · 已退 +{{ formatAmount(record.refundedAmount ?? 0, { abs: true }) }}
                  </div>
                </template>
              </a-table-column>
              <a-table-column title="日期" data-index="detailDate" :width="110" />
              <a-table-column title="科目" data-index="subjectName" :width="100" ellipsis />
            </template>
          </a-table>
        </div>

        <!-- 搜索区 -->
        <div class="search-area">
          <a-space direction="vertical" size="medium" fill>
            <!-- 顶层必须选择账户 -->
            <div class="public-user-selector">
              <div class="public-user-selector__label">请选择公户</div>
              <div class="subject-query-radio-scroll">
                <a-radio-group
                  v-model="selectedPublicUserId"
                  :options="filteredUserOptions"
                  @change="onPublicUserChange"
                />
              </div>
            </div>
              
            <!-- 过滤条件表单（GiForm 内部原地修改属性，使用单向绑定避免给 const filterForm 重新赋值） -->
            <GiForm
              :model-value="filterForm"
              search
              :columns="queryFormColumns"
              size="small"
              :hide-fold-btn="true"
              @search="loadCandidates"
              @reset="onResetSearch"
            >
              <template #category>
                <div class="subject-query-radio-scroll">
                  <a-radio-group
                    v-model="filterForm.category"
                    :options="categoryQueryOptions"
                    @change="handleCategoryQueryChange"
                  />
                </div>
              </template>
              <template #subjectId>
                <div class="subject-query-radio-scroll">
                  <a-radio-group
                    v-model="filterForm.subjectId"
                    :options="subjectQueryOptions"
                    @change="handleSubjectQueryChange"
                  />
                </div>
              </template>
              <template #tagId>
                <div class="subject-query-radio-scroll">
                  <a-radio-group
                    v-model="filterForm.tagId"
                    :options="tagQueryOptions"
                    :disabled="!filterForm.subjectId"
                    @change="handleTagQueryChange"
                  />
                </div>
              </template>
              <template #paymentMethod>
                <div class="subject-query-radio-scroll">
                  <a-radio-group
                    v-model="filterForm.paymentMethod"
                    :options="paymentMethodQueryOptions"
                    @change="handlePaymentMethodQueryChange"
                  />
                </div>
              </template>
              <template #paymentAccountId>
                <div class="subject-query-radio-scroll">
                  <a-radio-group
                    v-model="filterForm.paymentAccountId"
                    :options="paymentAccountQueryOptions"
                    @change="handlePaymentAccountQueryChange"
                  />
                </div>
              </template>
              <!-- <template #isNecessary>
                <div class="subject-query-radio-scroll">
                  <a-radio-group
                    v-model="filterForm.isNecessary"
                    :options="yesNoQueryOptions"
                    @change="handleIsNecessaryQueryChange"
                  />
                </div>
              </template> -->
              <template #timeFilter>
                <div class="detail-time-filter">
                  <a-radio-group
                    v-model="filterForm.timeMode"
                    type="button"
                    size="small"
                    class="detail-time-filter__mode"
                    @change="handleTimeModeChange"
                  >
                    <a-radio
                      v-for="item in detailTimeModeOptions"
                      :key="String(item.value)"
                      :value="item.value"
                    >
                      {{ item.label }}
                    </a-radio>
                  </a-radio-group>

                  <div class="detail-time-filter__panel">
                    <div v-if="filterForm.timeMode === 'preset'" class="detail-time-filter__preset-list">
                      <a-radio-group
                        v-model="filterForm.datePreset"
                        type="button"
                        size="small"
                        @change="handleDatePresetChange"
                      >
                        <a-radio
                          v-for="item in detailDatePresetOptions"
                          :key="String(item.value)"
                          :value="item.value"
                        >
                          {{ item.label }}
                        </a-radio>
                      </a-radio-group>
                    </div>

                    <a-date-picker
                      v-else-if="filterForm.timeMode === 'week'"
                      v-model="timePickerState.weekDate"
                      class="detail-time-filter__picker"
                      format="YYYY-MM-DD"
                      value-format="YYYY-MM-DD"
                      :allow-clear="false"
                      @change="handleWeekPickerChange"
                    />

                    <a-month-picker
                      v-else-if="filterForm.timeMode === 'month'"
                      v-model="timePickerState.month"
                      class="detail-time-filter__picker"
                      format="YYYY-MM"
                      value-format="YYYY-MM"
                      :allow-clear="false"
                      @change="handleMonthPickerChange"
                    />

                    <a-quarter-picker
                      v-else-if="filterForm.timeMode === 'quarter'"
                      v-model="timePickerState.quarter"
                      class="detail-time-filter__picker"
                      format="YYYY-[Q]Q"
                      value-format="YYYY-[Q]Q"
                      :allow-clear="false"
                      @change="handleQuarterPickerChange"
                    />

                    <a-year-picker
                      v-else-if="filterForm.timeMode === 'year'"
                      v-model="timePickerState.year"
                      class="detail-time-filter__picker"
                      format="YYYY"
                      value-format="YYYY"
                      :allow-clear="false"
                      @change="handleYearPickerChange"
                    />

                    <a-range-picker
                      v-else
                      v-model="timePickerState.range"
                      class="detail-time-filter__picker detail-time-filter__picker--range"
                      :style="detailRangePickerStyle"
                      format="YYYY-MM-DD"
                      value-format="YYYY-MM-DD"
                      :allow-clear="false"
                      @change="handleRangePickerChange"
                    />

                    <span class="detail-time-filter__range-text">
                      {{ activeDateRangeText }}
                    </span>
                  </div>
                </div>
              </template>
            </GiForm>
          </a-space>
        </div>

        <!-- 候选明细列表（支持多选净额平账：1笔垫付 -> 多笔报销） -->
        <div class="candidate-list">
          <a-table :data="candidateList" :loading="loading" :pagination="false" row-key="id"
            :row-selection="{ type: 'checkbox', selectedRowKeys: selectedDetailIds, showCheckedAll: true }" size="small"
            @selection-change="onSelectionChange">
            <template #columns>
              <a-table-column title="名称" data-index="name" :width="140" ellipsis tooltip />
              <a-table-column title="有效净额" data-index="amount" :width="125" align="right">
                <template #cell="{ record }">
                  <span>{{ getEffectiveNetAbsText(record) }}</span>
                  <div v-if="record.refundStatus === 'PARTIAL'" class="net-sub-hint">
                    原 {{ formatAmount(record.amount, { abs: true }) }}
                  </div>
                </template>
              </a-table-column>
              <a-table-column title="日期" data-index="detailDate" :width="110" />
              <a-table-column title="科目" data-index="subjectName" :width="100" ellipsis />
            </template>
          </a-table>
        </div>

        <!-- 净额配平与确认按钮 -->
        <div class="action-bar">
          <div class="balance-summary">
            <span>源垫付净额：<strong>¥{{ targetNetText }}</strong></span>
            <span>已选报销合计：<strong>¥{{ selectedNetText }}</strong></span>
            <span v-if="selectedDetailIds.length > 0" :class="isBalanced ? 'balance-ok' : 'balance-diff'">
              {{ isBalanced ? '已净额平账' : `差额：¥${formatCents(remainToBalanceCents)}` }}
            </span>
          </div>
          <a-space>
            <a-button type="primary" :loading="submitting" :disabled="!canSubmitGroupLink" @click="onConfirmLink">确认关联</a-button>
            <a-button @click="visible = false">取消</a-button>
          </a-space>
        </div>
      </div>

      <!-- 右侧：新增明细表单 -->
      <div class="right-panel">
        <div class="panel-title">为公户新增明细</div>
        <a-spin :loading="loading" style="width: 100%;">
          <template v-if="selectedPublicUserId">
            <div class="inline-add-wrapper">
              <a-alert type="info" :show-icon="false" class="inline-add-alert">
                暂无可关联的垫付明细，请直接在下方录入：
              </a-alert>
              <div class="inline-add-form-container">
                <DetailForm ref="inlineFormRef" @save-success="onAddSuccess" />
                <div class="inline-action-bar">
                  <a-space>
                    <a-button type="primary" :loading="submitting" @click="submitInlineFormAndLink">保存并立即关联</a-button>
                  </a-space>
                </div>
              </div>
            </div>
          </template>
          <div v-else class="empty-tip">
            <a-empty description="请先在左侧选择需要报销关联的公户" />
          </div>
        </a-spin>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
/**
 * 关联报销弹窗
 *
 * @author Wangsongsong
 * @date 2026-05-30
 * @update 2026-05-30 @Wangsongsong
 * @desc 优化并对齐搜索条件至明细管理筛选项，支持多维度过滤和重置查询
 * @update 2026-06-07 @Codex
 * @desc 右侧快捷新增不再手工传 isReimbursed，关联完成后由后端按真实双向关系自动派生
 */
import { Message, Modal } from '@arco-design/web-vue'
import { computed, ref, reactive, watch, nextTick } from 'vue'
import DetailForm from './DetailForm.vue'
import { createReimburseAndLinkGroup, linkReimburseGroup, listAdvanceCandidates, listReimburseCandidates } from '@/apis/bookkeeping/detail'
import { formatAmount, formatCents } from '@/utils/amountDecimal'
import { isMobile } from '@/utils'
import { useReimburseGroupLink } from './composables/useReimburseGroupLink'
import { getEffectiveNetAbsText } from './utils/detailRelationHelper'
import type { DetailResp } from '@/apis/bookkeeping/type'
import { useDetailUserOptions } from '../shared/useDetailUserOptions'
import { useBookkeepingCommonFilters } from '../shared/useBookkeepingCommonFilters'
import { GiForm, type ColumnItem } from '@/components/GiForm'
import {
  DETAIL_DATE_PRESET_OPTIONS,
  DETAIL_DEFAULT_DATE_PRESET,
  DETAIL_DEFAULT_TIME_MODE,
  DETAIL_TIME_MODE_OPTIONS,
  type DetailTimePickerState,
  createDefaultDetailTimePickerState,
  getDetailMonthRange,
  getDetailPresetRange,
  getDetailQuarterRange,
  getDetailWeekRange,
  getDetailYearRange,
} from '../shared/detailTime'
import type { DetailDatePreset, DetailTimeMode } from '@/apis/bookkeeping/type'

interface Props {
  sourceDetail: DetailResp
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'link-success'): void
}>()

const visible = ref(false)
const loading = ref(false)
const submitting = ref(false)
const selectedPublicUserId = ref('')
const selectedDetailIds = ref<string[]>([])
const candidateList = ref<DetailResp[]>([])
const peerAdvanceList = ref<DetailResp[]>([])
const extraAdvanceIds = ref<string[]>([])
const inlineFormRef = ref<InstanceType<typeof DetailForm>>()

const targetAdvanceItems = computed<DetailResp[]>(() => {
  const base = props.sourceDetail ? [props.sourceDetail] : []
  const idSet = new Set(extraAdvanceIds.value.map(String))
  const extras = peerAdvanceList.value.filter((item) => idSet.has(String(item.id)))
  return [...base, ...extras]
})
const selectedCandidateItems = computed<DetailResp[]>(() => {
  const idSet = new Set(selectedDetailIds.value.map(String))
  return candidateList.value.filter((item) => idSet.has(String(item.id)))
})

const {
  remainToBalanceCents,
  isBalanced,
  isValidCardinality,
  canSubmitGroupLink,
  targetNetAmountNumber,
  targetNetText,
  selectedNetText,
} = useReimburseGroupLink(targetAdvanceItems, selectedCandidateItems)

const submitInlineFormAndLink = async () => {
  const payload = await inlineFormRef.value?.validateAndBuildPayload()
  if (!payload) return
  submitting.value = true
  try {
    await createReimburseAndLinkGroup({
      advanceDetailIds: targetAdvanceItems.value.map((item) => String(item.id)),
      reimburseDetail: payload,
    })
    Message.success('已补录并完成报销关联')
    emit('link-success')
    visible.value = false
  } finally {
    submitting.value = false
  }
}

// 当选择的公户或待报销垫付净额合计变化时，联动更新右侧的新增表单金额
watch([() => selectedPublicUserId.value, () => targetNetAmountNumber.value], ([newId, netAmount]) => {
  if (newId && visible.value) {
    setTimeout(() => {
      inlineFormRef.value?.onAddForUser({
        userId: newId,
        category: 'expense',
        isAdvance: 0,
        isReimburseOther: 1,
        amount: netAmount,
        amountDisabled: true,
        categoryDisabled: true,
        isReimburseOtherDisabled: true,
        hiddenDisabled: true,
      })
    }, 0)
  }
})

/** 加载当前垫付人账户下其他可合并报销的待报销垫付明细 */
async function loadPeerAdvances() {
  if (!props.sourceDetail?.userId) {
    peerAdvanceList.value = []
    return
  }
  try {
    const res = await listAdvanceCandidates({
      userId: String(props.sourceDetail.userId),
      sort: ['detailDate,desc', 'id,desc'],
    } as any)
    const list: DetailResp[] = res.data ?? res ?? []
    peerAdvanceList.value = list.filter((item) => String(item.id) !== String(props.sourceDetail.id))
  } catch {
    peerAdvanceList.value = []
  }
}

// 用户选项
const { userOptions, loadUserOptions } = useDetailUserOptions()

// 过滤掉当前明细所属的用户（自己不能选自己关联自己）
const filteredUserOptions = computed(() => {
  if (!props.sourceDetail?.userId) return userOptions.value
  return userOptions.value.filter((item: any) => String(item.value) !== String(props.sourceDetail.userId))
})

// 多选净额报销支持 1:1 / 1:N 拆分与部分退款后的净额匹配，不再用源单原始绝对值做硬过滤。

// 创建弹窗过滤表单默认状态
const createDefaultFilterForm = () => {
  const presetRange = getDetailPresetRange(DETAIL_DEFAULT_DATE_PRESET)
  return {
    name: '',
    category: '',
    subjectId: '',
    tagId: '',
    paymentMethod: '',
    paymentAccountId: '',
    // isNecessary: '',
    remark: '',
    timeMode: DETAIL_DEFAULT_TIME_MODE as DetailTimeMode,
    datePreset: DETAIL_DEFAULT_DATE_PRESET as DetailDatePreset,
    startDate: presetRange.startDate,
    endDate: presetRange.endDate,
  }
}

// 搜索过滤表单条件
const filterForm = reactive(createDefaultFilterForm())
const timePickerState = reactive<DetailTimePickerState>(createDefaultDetailTimePickerState())

const detailTimeModeOptions = DETAIL_TIME_MODE_OPTIONS
const detailDatePresetOptions = DETAIL_DATE_PRESET_OPTIONS

const detailRangePickerStyle = {
  flex: '0 0 320px',
  width: '320px',
  minWidth: '320px',
  maxWidth: '320px',
}

const activeDateRangeText = computed(() => {
  if (!filterForm.startDate || !filterForm.endDate) {
    return '未选择时间范围'
  }
  return `${filterForm.startDate} 至 ${filterForm.endDate}`
})

/**
 * 同步候选列表选中项。
 *
 * 筛选条件变化后，旧的 selectedDetailId 可能已经不在当前候选列表中。
 * 这里统一兜底清理，避免用户确认时关联到当前界面不可见的历史选中明细。
 */
function syncSelectedCandidate() {
  if (!selectedDetailIds.value.length) {
    return
  }
  const existingSet = new Set(candidateList.value.map((item) => String(item.id)))
  selectedDetailIds.value = selectedDetailIds.value.filter((id) => existingSet.has(String(id)))
}

// 通用筛选项挂载
const {
  paymentMethodQueryOptions,
  paymentAccountQueryOptions,
  // yesNoQueryOptions,
  subjectQueryOptions,
  tagQueryOptions,
  categoryQueryOptions,
  clearSubjectSelection,
  loadCommonFilterOptions,
  createCommonQueryColumns,
} = useBookkeepingCommonFilters({
  form: filterForm,
  labels: {
    userAll: '全部',
    categoryAll: '全部',
    subjectAll: '全部',
    paymentAll: '全部',
  },
})

// 复用一比一 Radio Group 查询列
const commonQueryColumns = createCommonQueryColumns({
  category: {
    span: 24,
    useRadioGroup: true,
    onChange: handleCategoryQueryChange,
  },
  subject: {
    span: 24,
    useRadioGroup: true,
    onChange: handleSubjectQueryChange,
  },
  tag: {
    span: 24,
    useRadioGroup: true,
    onChange: handleTagQueryChange,
  },
  paymentMethod: {
    span: 24,
    useRadioGroup: true,
    onChange: handlePaymentMethodQueryChange,
  },
  paymentAccount: {
    span: 24,
    useRadioGroup: true,
    onChange: handlePaymentAccountQueryChange,
  },
  // isNecessary: {
    // span: 24,
    // useRadioGroup: true,
    // onChange: handleIsNecessaryQueryChange,
  // },
})

// 表单列结构配置定义
const queryFormColumns = computed<ColumnItem[]>(() => [
  {
    label: '时间范围',
    field: 'timeFilter',
    span: 24,
  },
  commonQueryColumns.categoryColumn,
  commonQueryColumns.subjectColumn,
  commonQueryColumns.tagColumn,
  commonQueryColumns.paymentMethodColumn,
  commonQueryColumns.paymentAccountColumn,
  // {
    // ...commonQueryColumns.isNecessaryColumn,
    // span: 8,
  // },
  {
    type: 'input',
    label: '明细名称',
    field: 'name',
    span: 8,
    props: {
      placeholder: '请输入明细名称',
      allowClear: true,
    },
  },
  {
    type: 'input',
    label: '备注',
    field: 'remark',
    span: 8,
    props: {
      placeholder: '备注关键字搜索',
      allowClear: true,
    },
  },
])

// 联动处理函数
function handleCategoryQueryChange() {
  clearSubjectSelection()
  loadCandidates()
}

function handleSubjectQueryChange() {
  loadCandidates()
}

function handleTagQueryChange() {
  loadCandidates()
}

function handlePaymentMethodQueryChange() {
  loadCandidates()
}

function handlePaymentAccountQueryChange() {
  loadCandidates()
}

// function handleIsNecessaryQueryChange() {
  // loadCandidates()
// }

// 时间过滤相关处理函数
const applyTimeRangeToQuery = (options: {
  timeMode: DetailTimeMode
  startDate: string
  endDate: string
  datePreset?: DetailDatePreset
}) => {
  filterForm.timeMode = options.timeMode
  filterForm.startDate = options.startDate
  filterForm.endDate = options.endDate
  filterForm.datePreset = options.datePreset ?? filterForm.datePreset
}

const handleTimeModeChange = (value: string | number | boolean) => {
  const nextMode = String(value) as DetailTimeMode
  if (filterForm.startDate && filterForm.endDate) {
    timePickerState.range = [filterForm.startDate, filterForm.endDate]
  }

  switch (nextMode) {
    case 'preset': {
      const preset = filterForm.datePreset || DETAIL_DEFAULT_DATE_PRESET
      const range = getDetailPresetRange(preset)
      applyTimeRangeToQuery({ timeMode: 'preset', datePreset: preset, ...range })
      timePickerState.range = [range.startDate, range.endDate]
      break
    }
    case 'week': {
      const range = getDetailWeekRange(timePickerState.weekDate)
      applyTimeRangeToQuery({ timeMode: 'week', ...range })
      break
    }
    case 'month': {
      const range = getDetailMonthRange(timePickerState.month)
      applyTimeRangeToQuery({ timeMode: 'month', ...range })
      break
    }
    case 'quarter': {
      const range = getDetailQuarterRange(timePickerState.quarter)
      applyTimeRangeToQuery({ timeMode: 'quarter', ...range })
      break
    }
    case 'year': {
      const range = getDetailYearRange(timePickerState.year)
      applyTimeRangeToQuery({ timeMode: 'year', ...range })
      break
    }
    case 'range': {
      const [startDate, endDate] = timePickerState.range
      if (startDate && endDate) {
        applyTimeRangeToQuery({ timeMode: 'range', startDate, endDate })
      }
      break
    }
  }

  loadCandidates()
}

const handleDatePresetChange = (value: string | number | boolean) => {
  const preset = String(value || DETAIL_DEFAULT_DATE_PRESET) as DetailDatePreset
  const range = getDetailPresetRange(preset)
  applyTimeRangeToQuery({ timeMode: 'preset', datePreset: preset, ...range })
  timePickerState.range = [range.startDate, range.endDate]
  loadCandidates()
}

const handleWeekPickerChange = (value?: string) => {
  timePickerState.weekDate = value || timePickerState.weekDate
  const range = getDetailWeekRange(timePickerState.weekDate)
  applyTimeRangeToQuery({ timeMode: 'week', ...range })
  loadCandidates()
}

const handleMonthPickerChange = (value?: string) => {
  timePickerState.month = value || timePickerState.month
  const range = getDetailMonthRange(timePickerState.month)
  applyTimeRangeToQuery({ timeMode: 'month', ...range })
  loadCandidates()
}

const handleQuarterPickerChange = (value?: string) => {
  timePickerState.quarter = value || timePickerState.quarter
  const range = getDetailQuarterRange(timePickerState.quarter)
  applyTimeRangeToQuery({ timeMode: 'quarter', ...range })
  loadCandidates()
}

const handleYearPickerChange = (value?: string) => {
  timePickerState.year = value || timePickerState.year
  const range = getDetailYearRange(timePickerState.year)
  applyTimeRangeToQuery({ timeMode: 'year', ...range })
  loadCandidates()
}

const handleRangePickerChange = (value?: string[]) => {
  if (!value || value.length !== 2 || !value[0] || !value[1]) {
    return
  }
  timePickerState.range = [...value]
  applyTimeRangeToQuery({ timeMode: 'range', startDate: value[0], endDate: value[1] })
  loadCandidates()
}

/** 公户切换时重新加载候选列表 */
function onPublicUserChange() {
  selectedDetailIds.value = []
  loadCandidates()
}

/** 加载候选明细列表 */
async function loadCandidates() {
  if (!selectedPublicUserId.value) {
    candidateList.value = []
    selectedDetailIds.value = []
    return
  }
  loading.value = true
  try {
    const params: any = {
      userId: selectedPublicUserId.value,
      name: filterForm.name || undefined,
      category: filterForm.category || undefined,
      subjectId: filterForm.subjectId || undefined,
      tagId: filterForm.tagId || undefined,
      paymentMethod: filterForm.paymentMethod || undefined,
      paymentAccountId: filterForm.paymentAccountId || undefined,
      remark: filterForm.remark || undefined,
      sort: ['detailDate,desc', 'id,desc'],
    }
    if (filterForm.startDate && filterForm.endDate) {
      params.startDate = filterForm.startDate
      params.endDate = filterForm.endDate
    }
    const res = await listReimburseCandidates(params)
    candidateList.value = res.data ?? res ?? []
    syncSelectedCandidate()
  } finally {
    loading.value = false
  }
}

/** 多选变化 */
function onSelectionChange(keys: (string | number)[]) {
  selectedDetailIds.value = keys.map(String)
}

/** 确认关联 */
async function onConfirmLink() {
  if (!selectedDetailIds.value.length) {
    Message.warning('请先选择要关联的报销明细')
    return
  }
  if (!isValidCardinality.value) {
    Message.warning('暂不支持多笔垫付与多笔报销同时多对多绑定，请拆分为 M:1 或 1:N 关联')
    return
  }
  if (!canSubmitGroupLink.value) {
    Message.warning('所选报销明细有效净额合计须与所选垫付净额合计相等')
    return
  }
  submitting.value = true
  try {
    await linkReimburseGroup({
      advanceDetailIds: targetAdvanceItems.value.map((item) => String(item.id)),
      reimburseDetailIds: selectedDetailIds.value,
    })
    Message.success('关联成功')
    emit('link-success')
    visible.value = false
  } finally {
    submitting.value = false
  }
}

/** 右侧新增成功后刷新左侧列表 */
function onAddSuccess() {
  loadCandidates()
}

/** 重置搜索 */
function onResetSearch() {
  Object.assign(filterForm, createDefaultFilterForm())
  Object.assign(timePickerState, createDefaultDetailTimePickerState())
  selectedDetailIds.value = []
  loadCandidates()
}

/** 打开弹窗 */
function open() {
  visible.value = true
  selectedPublicUserId.value = ''
  selectedDetailIds.value = []
  extraAdvanceIds.value = []
  peerAdvanceList.value = []
  Object.assign(filterForm, createDefaultFilterForm())
  Object.assign(timePickerState, createDefaultDetailTimePickerState())
  candidateList.value = []
  loadUserOptions()
  loadCommonFilterOptions()
  loadPeerAdvances()
}

defineExpose({ open })
</script>

<style scoped lang="scss">
.reimburse-modal-content {
  display: flex;
  gap: 16px;
  min-height: 500px;
}

.left-panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-x: hidden;
}

.right-panel {
  flex: 1;
  min-width: 0;
  border-left: 1px solid var(--color-border-2);
  padding-left: 16px;
  overflow-y: auto;
  overflow-x: hidden;
}

.panel-title {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 12px;
  color: var(--color-text-1);
}

.source-detail-banner {
  display: flex;
  align-items: center;
  background: linear-gradient(to right, rgba(var(--primary-6), 0.08), rgba(var(--primary-6), 0.02));
  border: 1px solid rgba(var(--primary-6), 0.15);
  border-radius: 6px;
  padding: 10px 16px;
  margin-bottom: 8px;
  transition: all 0.3s ease;

  &:hover {
    box-shadow: 0 2px 8px rgba(var(--primary-6), 0.05);
  }

  .banner-title-group {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    
    .banner-icon {
      color: rgb(var(--primary-6));
      font-size: 16px;
    }
    
    .banner-title {
      font-size: 14px;
      font-weight: 600;
      color: var(--color-text-1);
    }
  }

  .banner-divider {
    width: 1px;
    height: 16px;
    background-color: var(--color-border-2);
    margin: 0 16px;
    flex-shrink: 0;
  }

  .banner-content-inline {
    display: flex;
    align-items: center;
    gap: 24px;
    flex: 1;
    min-width: 0;
    
    .info-item {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      
      .info-icon {
        color: var(--color-text-3);
        font-size: 14px;
        flex-shrink: 0;

        &.amount-icon {
          color: rgb(var(--danger-6));
          font-weight: bold;
          font-family: Arial, sans-serif;
        }
      }
      
      .info-value {
        font-size: 13px;
        color: var(--color-text-1);
        
        &.amount-value {
          color: rgb(var(--danger-6));
          font-family: 'Din', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          font-weight: 600;
          font-size: 15px;
        }
        
        &.name-value {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 120px;
          display: inline-block;
          vertical-align: middle;
        }

        &.remark-value {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 150px;
          display: inline-block;
          vertical-align: middle;
        }

        &.tag-text {
          color: rgb(var(--primary-6));
          background: rgba(var(--primary-6), 0.1);
          padding: 2px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
      }
    }
  }
}

.search-area {
  :deep(.arco-space) {
    width: 100%;
  }
}

.public-user-selector {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.public-user-selector__label {
  color: var(--color-text-2);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.4;
}

.candidate-list {
  flex: 1;
  overflow-y: auto;
}

.action-bar {
  padding-top: 12px;
  border-top: 1px solid var(--color-border-2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.balance-summary {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  font-size: 13px;
  color: var(--color-text-2);
}

.balance-ok {
  color: rgb(var(--success-6));
  font-weight: 600;
}

.balance-diff {
  color: rgb(var(--danger-6));
  font-weight: 600;
}

.net-sub-hint {
  font-size: 11px;
  color: var(--color-text-3);
}

.peer-advance-section {
  padding: 10px 12px;
  background-color: var(--color-fill-1);
  border: 1px dashed var(--color-border-3);
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  &__title {
    font-size: 13px;
    color: var(--color-text-2);
  }
}

@media (max-width: 768px) {
  .reimburse-modal-content {
    flex-direction: column;
  }

  .right-panel {
    border-left: none;
    border-top: 1px solid var(--color-border-2);
    padding-left: 0;
    padding-top: 16px;
  }

  .source-detail-banner {
    flex-wrap: wrap;
    gap: 8px;

    .banner-content-inline {
      flex-wrap: wrap;
      gap: 10px 16px;
    }
  }
}

.mobile-modal {
  :deep(.arco-modal-body) {
    padding: 8px 12px;
  }

  :deep(.arco-form) {
    .arco-form-item {
      margin-bottom: 12px;
    }

    .arco-form-item-label-col {
      font-size: 17px;
      font-weight: 500;
      margin-bottom: 4px;
    }

    .arco-input,
    .arco-textarea,
    .arco-input-number,
    .arco-picker,
    .arco-select-view {
      font-size: 18px;
      padding: 8px 12px;
    }
  }
}

.subject-query-radio-scroll {
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  white-space: nowrap;

  :deep(.arco-radio-group) {
    display: flex;
    flex-wrap: nowrap;
    width: max-content;
    padding-bottom: 4px;
  }

  :deep(.arco-radio) {
    flex: 0 0 auto;
    margin-right: 16px;
    margin-bottom: 0;
    white-space: nowrap;
  }

  :deep(.arco-radio-label) {
    white-space: nowrap;
  }
}

.detail-time-filter {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: nowrap;
  width: 100%;
}

.detail-time-filter__mode {
  flex: 0 0 auto;

  :deep(.arco-radio-group) {
    flex-wrap: nowrap;
  }
}

.detail-time-filter__panel {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1 1 auto;
  flex-wrap: nowrap;
  min-width: 0;
}

.detail-time-filter__preset-list {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
}

.detail-time-filter__picker {
  flex: 0 0 220px;
  min-width: 220px;
}

.detail-time-filter__picker--range {
  flex-basis: 320px;
  min-width: 320px;
  max-width: 320px;
}

.detail-time-filter__range-text {
  flex: 0 1 auto;
  color: var(--color-text-3);
  font-size: 13px;
  line-height: 1.6;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .detail-time-filter {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .detail-time-filter__mode {
    width: 100%;

    :deep(.arco-radio-group) {
      flex-wrap: wrap;
    }
  }

  .detail-time-filter__panel {
    flex-wrap: wrap;
  }

  .detail-time-filter__preset-list {
    flex-wrap: wrap;
  }

  .detail-time-filter__picker {
    min-width: 100%;
  }

  .detail-time-filter__range-text {
    width: 100%;
    white-space: normal;
  }
}
.inline-add-wrapper {
  padding: 16px;
  background-color: var(--color-bg-2);
  border-radius: 4px;
  border: 1px dashed var(--color-border-3);
  
  .inline-add-alert {
    margin-bottom: 16px;
  }
  
  .inline-add-form-container {
    padding: 0 8px;
    
    .inline-action-bar {
      margin-top: 16px;
      display: flex;
      justify-content: flex-end;
      padding-top: 16px;
      border-top: 1px solid var(--color-border-2);
    }
  }
}
</style>

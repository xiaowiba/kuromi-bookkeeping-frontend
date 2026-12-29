<template>
  <a-modal
    v-model:visible="visible"
    :title="modalTitle"
    :fullscreen="viewMode === 'link' || isMobile()"
    :width="viewMode === 'view' && !isMobile() ? 780 : undefined"
    :footer="false"
    :class="{ 'mobile-modal': isMobile() }"
    unmount-on-close
  >
    <!-- 查看已关联退款组详情模式（支持单笔消费挂载多个分批退款组） -->
    <div v-if="viewMode === 'view'" class="refund-view-wrapper">
      <a-spin :loading="viewLoading" style="width: 100%">
        <template v-if="refundGroups.length">
          <div v-for="group in refundGroups" :key="group.id" class="refund-group-card">
            <a-descriptions
              :column="isMobile() ? 1 : 3"
              size="small"
              bordered
              :title="`退款冲销组（退款总额 ¥${formatAmount(group.totalRefundAmount, { abs: true })}）`"
            >
              <a-descriptions-item label="所属账户">{{ group.userNickname || '--' }}</a-descriptions-item>
              <a-descriptions-item label="退款日期">{{ group.refundDate || '--' }}</a-descriptions-item>
              <a-descriptions-item label="关联状态">
                <a-tag color="cyan" size="small">已关联</a-tag>
              </a-descriptions-item>
              <a-descriptions-item v-if="group.remark" label="备注" :span="isMobile() ? 1 : 3">
                {{ group.remark }}
              </a-descriptions-item>
            </a-descriptions>

            <a-table
              :data="group.items"
              :pagination="false"
              row-key="id"
              size="small"
              style="margin-top: 10px"
            >
              <template #columns>
                <a-table-column title="角色" :width="90" align="center">
                  <template #cell="{ record }">
                    <a-tag :color="record.itemRole === 'EXPENSE' ? 'red' : 'green'" size="small">
                      {{ record.itemRole === 'EXPENSE' ? '原消费' : '退款单' }}
                    </a-tag>
                  </template>
                </a-table-column>
                <a-table-column title="日期" data-index="detailDate" :width="110" />
                <a-table-column title="科目" data-index="subjectName" :width="100" ellipsis />
                <a-table-column title="名称" data-index="detailName" ellipsis tooltip />
                <a-table-column title="原始金额" :width="105" align="right">
                  <template #cell="{ record }">
                    <span :class="record.itemRole === 'EXPENSE' ? 'text-expense' : 'text-income'">
                      {{ record.itemRole === 'EXPENSE' ? '-' : '+' }}{{ formatAmount(record.detailAbsAmount, { abs: true }) }}
                    </span>
                  </template>
                </a-table-column>
                <a-table-column title="本次冲销额" :width="105" align="right">
                  <template #cell="{ record }">
                    <strong>¥{{ formatAmount(record.allocatedAmount, { abs: true }) }}</strong>
                  </template>
                </a-table-column>
                <a-table-column v-if="!isMobile()" title="定位" :width="78" align="center">
                  <template #cell="{ record }">
                    <a-link @click="openLinkedDetailTab(record)">查看</a-link>
                  </template>
                </a-table-column>
              </template>
            </a-table>

            <div class="refund-group-card__footer">
              <a-button
                v-permission="['bookkeeping:detail:refund']"
                status="warning"
                size="small"
                :loading="submitting"
                @click="handleUnlinkGroup(group)"
              >
                解除本组退款关联
              </a-button>
            </div>
          </div>
          <div class="refund-view-footer">
            <a-button @click="visible = false">关闭</a-button>
          </div>
        </template>
        <a-empty v-else description="当前明细暂无有效的退款冲销关联" />
      </a-spin>
    </div>

    <!-- 建立退款冲销关联模式 -->
    <div v-else class="refund-modal-content" :class="{ 'is-mobile': isMobile() }">
      <div class="left-panel">
        <div class="source-detail-banner">
          <div class="banner-title-group">
            <a-tag :color="isSourceRefund ? 'green' : 'orangered'" size="small">
              {{ isSourceRefund ? '源退款收入' : '源原消费支出' }}
            </a-tag>
            <span class="banner-title">
              {{ isSourceRefund ? '请选择同账户待冲销消费支出（支持多选分摊）' : '请选择同账户退款收入或右侧直接补录' }}
            </span>
          </div>
          <div class="banner-content-inline">
            <span class="info-chip">日期：{{ activeSource?.detailDate || '--' }}</span>
            <span class="info-chip">账户：{{ activeSource?.userNickname || '--' }}</span>
            <span class="info-chip">名称：{{ activeSource?.name || '--' }}</span>
            <span class="info-chip amount-chip">
              {{ isSourceRefund ? '退款金额' : '剩余可退额' }}：¥{{ sourceTargetAbsText }}
            </span>
            <span v-if="!isSourceRefund && activeSource?.refundStatus === 'PARTIAL'" class="info-chip">
              （原额 ¥{{ formatAmount(activeSource?.amount, { abs: true }) }} | 已退 ¥{{ formatAmount(activeSource?.refundedAmount, { abs: true }) }}）
            </span>
          </div>
        </div>

        <a-form
          :model="candidateFilter"
          :layout="isMobile() ? 'vertical' : 'inline'"
          :size="isMobile() ? 'large' : 'small'"
          class="candidate-filter-form"
        >
          <a-form-item label="日期区间">
            <a-range-picker
              v-model="candidateDateRange"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              allow-clear
              style="width: 240px"
              @change="loadCandidates"
            />
          </a-form-item>
          <a-form-item label="名称">
            <a-input
              v-model="candidateFilter.name"
              placeholder="明细名称关键字"
              allow-clear
              style="width: 150px"
              @press-enter="loadCandidates"
            />
          </a-form-item>
          <a-form-item>
            <a-space>
              <a-button type="primary" @click="loadCandidates">查询</a-button>
              <a-button @click="resetCandidateFilter">重置</a-button>
            </a-space>
          </a-form-item>
        </a-form>

        <!-- 实时分摊配平状态条 -->
        <div class="balance-status-bar" :class="balanceStatusClass">
          <div class="balance-status-bar__metrics">
            <span>{{ isSourceRefund ? '退款总额' : '原消费可退余量' }}：<strong>¥{{ sourceTargetAbsText }}</strong></span>
            <span>{{ isSourceRefund ? '已分摊合计' : '已选退款合计' }}：<strong>¥{{ selectedSumText }}</strong></span>
          </div>
          <div class="balance-status-bar__tip">
            <a-tag v-if="selectedIds.length === 0" color="gray" size="small">
              {{ isSourceRefund ? '勾选 1 笔或多笔原消费（默认按时间倒序预填）' : '勾选 1 笔或多笔同账户退款收入' }}
            </a-tag>
            <a-tag v-else-if="isSourceRefund && remainCents === 0n" color="green" size="small">
              分摊已精确配平，可确认关联
            </a-tag>
            <a-tag v-else-if="isSourceRefund && remainCents > 0n" color="orange" size="small">
              还有 ¥{{ formatCents(remainCents) }} 未分摊，请继续勾选或调大金额
            </a-tag>
            <a-tag v-else-if="isSourceRefund && remainCents < 0n" color="red" size="small">
              分摊超出退款额 ¥{{ formatCents(-remainCents) }}，请调小金额
            </a-tag>
            <a-tag v-else-if="!isSourceRefund && remainCents >= 0n" color="green" size="small">
              {{ remainCents === 0n ? '将全额退清该笔消费' : `部分退款，退后剩余净额 ¥${formatCents(remainCents)}` }}
            </a-tag>
            <a-tag v-else color="red" size="small">
              已选退款超出可退余量 ¥{{ formatCents(-remainCents) }}
            </a-tag>
          </div>
        </div>

        <div class="candidate-list">
          <a-table
            :data="candidateList"
            :loading="candidateLoading"
            :pagination="false"
            row-key="id"
            :row-selection="{
              type: 'checkbox',
              selectedRowKeys: selectedIds,
              showCheckedAll: false,
            }"
            size="small"
            @selection-change="onSelectionChange"
          >
            <template #columns>
              <a-table-column title="明细名称" data-index="name" :width="140" ellipsis tooltip />
              <a-table-column title="日期" data-index="detailDate" :width="105" />
              <a-table-column title="科目" data-index="subjectName" :width="95" ellipsis />
              <a-table-column :title="isSourceRefund ? '剩余可退额' : '退款金额'" :width="110" align="right">
                <template #cell="{ record }">
                  <span :class="isSourceRefund ? 'text-expense' : 'text-income'">
                    ¥{{ getCandidateCapText(record) }}
                  </span>
                </template>
              </a-table-column>
              <a-table-column v-if="isSourceRefund" title="分摊冲销金额" :width="145" align="center">
                <template #cell="{ record }">
                  <a-input-number
                    v-if="selectedIds.includes(String(record.id))"
                    v-model="allocationMap[String(record.id)]"
                    :min="0.01"
                    :max="getCandidateCapNumber(record)"
                    :precision="2"
                    size="small"
                    style="width: 120px"
                  />
                  <span v-else class="text-muted">勾选后预填</span>
                </template>
              </a-table-column>
            </template>
          </a-table>
        </div>

        <div class="action-bar">
          <a-input
            v-model="groupRemark"
            placeholder="可选：填写本次退款冲销备注（最多200字）"
            :max-length="200"
            allow-clear
            style="max-width: 320px"
          />
          <a-space>
            <a-button
              type="primary"
              :loading="submitting"
              :disabled="!canSubmitLink"
              @click="handleConfirmLink"
            >
              确认建立退款关联
            </a-button>
            <a-button @click="visible = false">取消</a-button>
          </a-space>
        </div>
      </div>

      <!-- 右侧：仅当源为原消费支出时提供一键补录同账户退款收入 -->
      <div v-if="!isSourceRefund" class="right-panel">
        <div class="panel-title">直接补录同账户退款收入并自动冲销</div>
        <a-alert type="info" :show-icon="false" class="inline-add-alert">
          若尚未记录该笔退款收入，可在下方直接录入（系统自动锁定同账户与同隐私属性）并一键完成冲销：
        </a-alert>
        <div class="inline-add-form-container">
          <DetailForm ref="inlineFormRef" />
          <div class="inline-action-bar">
            <a-button
              type="primary"
              status="success"
              :loading="creatingRefund"
              @click="handleCreateRefundAndLink"
            >
              保存退款并自动冲销
            </a-button>
          </div>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
/**
 * 同账户退款冲销关联与详情查看弹窗
 *
 * 支持：
 * 1. link 模式：M:1 勾选多笔原消费时按日期倒序（后进先出）基于整数分自动预填分摊额，并支持手调；
 *    源为原消费时支持勾选多笔部分退款，或在右栏直接补录同账户退款收入并单事务绑定；
 * 2. view 模式：查看当前明细关联的全部有效退款组并支持按组解除关联。
 *
 * @author Wangsongsong
 * @date 2026-12-29
 */
import dayjs from 'dayjs'
import { Message, Modal } from '@arco-design/web-vue'
import { computed, nextTick, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import DetailForm from './DetailForm.vue'
import {
  createRefundAndLink,
  linkRefund,
  listRefundCandidates,
  listRefundGroupsByDetailId,
  unlinkRefund,
} from '@/apis/bookkeeping/refund'
import type { DetailResp, RefundGroupItemResp, RefundGroupResp } from '@/apis/bookkeeping/type'
import {
  absCents,
  allocateRefundLifoCents,
  centsToNumber,
  formatAmount,
  formatCents,
  sumCents,
  toCents,
} from '@/utils/amountDecimal'
import { isMobile } from '@/utils'

defineProps<{
  sourceDetail?: DetailResp | null
}>()

const emit = defineEmits<{
  (e: 'link-success'): void
}>()

const router = useRouter()
const visible = ref(false)
const viewMode = ref<'link' | 'view'>('link')
const activeSource = ref<DetailResp | null>(null)
const candidateLoading = ref(false)
const viewLoading = ref(false)
const submitting = ref(false)
const creatingRefund = ref(false)

const candidateList = ref<DetailResp[]>([])
const selectedIds = ref<string[]>([])
const allocationMap = reactive<Record<string, number>>({})
const groupRemark = ref('')
const candidateDateRange = ref<string[]>([])
const candidateFilter = reactive({ name: '' })

const refundGroups = ref<RefundGroupResp[]>([])
const inlineFormRef = ref<InstanceType<typeof DetailForm>>()

const isSourceRefund = computed(() => toCents(activeSource.value?.amount) > 0n)
const modalTitle = computed(() =>
  viewMode.value === 'view' ? '退款冲销关联详情' : '关联同账户退款冲销',
)

const sourceTargetCents = computed(() => {
  if (!activeSource.value) return 0n
  if (isSourceRefund.value) {
    return absCents(activeSource.value.amount)
  }
  const net = activeSource.value.effectiveNetAmount ?? activeSource.value.amount
  return absCents(net)
})

const sourceTargetAbsText = computed(() => formatCents(sourceTargetCents.value))

const selectedCandidates = computed(() => {
  const keySet = new Set(selectedIds.value.map(String))
  return candidateList.value.filter((item) => keySet.has(String(item.id)))
})

const getCandidateCapCents = (record: DetailResp) => {
  if (isSourceRefund.value) {
    return absCents(record.effectiveNetAmount ?? record.amount)
  }
  return absCents(record.amount)
}

const getCandidateCapText = (record: DetailResp) => formatCents(getCandidateCapCents(record))
const getCandidateCapNumber = (record: DetailResp) => centsToNumber(getCandidateCapCents(record))

const selectedSumCents = computed(() => {
  if (isSourceRefund.value) {
    return sumCents(
      selectedIds.value.map((id) => allocationMap[String(id)] ?? 0),
      { abs: true },
    )
  }
  return sumCents(
    selectedCandidates.value.map((item) => item.amount),
    { abs: true },
  )
})

const selectedSumText = computed(() => formatCents(selectedSumCents.value))
const remainCents = computed(() => sourceTargetCents.value - selectedSumCents.value)

const canSubmitLink = computed(() => {
  if (!selectedIds.value.length) return false
  if (isSourceRefund.value) {
    const allPositive = selectedIds.value.every((id) => toCents(allocationMap[id] ?? 0) > 0n)
    return allPositive && remainCents.value === 0n
  }
  return remainCents.value >= 0n
})

const balanceStatusClass = computed(() => {
  if (!selectedIds.value.length) return 'is-idle'
  if (isSourceRefund.value) {
    if (remainCents.value === 0n) return 'is-balanced'
    return remainCents.value > 0n ? 'is-under' : 'is-over'
  }
  return remainCents.value >= 0n ? 'is-balanced' : 'is-over'
})

/**
 * 每次勾选变化时按日期倒序无副作用重算默认分摊映射，确保取消勾选零残留。
 */
const recomputeDefaultAllocations = () => {
  Object.keys(allocationMap).forEach((k) => delete allocationMap[k])
  if (!isSourceRefund.value || !selectedCandidates.value.length) return
  const result = allocateRefundLifoCents(
    sourceTargetCents.value,
    selectedCandidates.value.map((item) => ({
      id: String(item.id),
      detailDate: item.detailDate,
      refundableAmount: item.effectiveNetAmount ?? item.amount,
    })),
  )
  Object.entries(result.allocationMap).forEach(([id, val]) => {
    allocationMap[id] = val
  })
}

const onSelectionChange = (keys: Array<string | number>) => {
  selectedIds.value = keys.map(String)
  recomputeDefaultAllocations()
}

const initDefaultDateRange = (baseDate?: string) => {
  const anchor = baseDate && dayjs(baseDate).isValid() ? dayjs(baseDate) : dayjs()
  candidateDateRange.value = [
    anchor.subtract(90, 'day').format('YYYY-MM-DD'),
    anchor.add(30, 'day').format('YYYY-MM-DD'),
  ]
}

const syncInlineRefundForm = () => {
  if (!visible.value || viewMode.value !== 'link' || isSourceRefund.value || !activeSource.value) {
    return
  }
  nextTick(() => {
    setTimeout(() => {
      inlineFormRef.value?.onAddForUser({
        userId: activeSource.value!.userId,
        category: 'income',
        amount: centsToNumber(sourceTargetCents.value),
        name: `${activeSource.value!.name || '消费'}退款`,
        detailDate: dayjs().format('YYYY-MM-DD'),
        remark: `冲销「${activeSource.value!.name || ''}」`,
        isAdvance: 0,
        isReimburseOther: 0,
        userIdDisabled: true,
        categoryDisabled: true,
        isAdvanceDisabled: true,
        isReimburseOtherDisabled: true,
        hiddenDisabled: true,
      })
    }, 0)
  })
}

const loadCandidates = async () => {
  if (!activeSource.value?.id) return
  candidateLoading.value = true
  try {
    const [startDate, endDate] = candidateDateRange.value ?? []
    const { data } = await listRefundCandidates({
      sourceDetailId: activeSource.value.id,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      name: candidateFilter.name.trim() || undefined,
    })
    candidateList.value = data ?? []
    const validSet = new Set(candidateList.value.map((item) => String(item.id)))
    selectedIds.value = selectedIds.value.filter((id) => validSet.has(String(id)))
    recomputeDefaultAllocations()
  } finally {
    candidateLoading.value = false
  }
}

const resetCandidateFilter = () => {
  candidateFilter.name = ''
  initDefaultDateRange(activeSource.value?.detailDate)
  loadCandidates()
}

const handleConfirmLink = async () => {
  if (!activeSource.value || !canSubmitLink.value) return
  submitting.value = true
  try {
    if (isSourceRefund.value) {
      await linkRefund({
        expenseItems: selectedIds.value.map((id) => ({
          detailId: id,
          allocatedAmount: Number(allocationMap[id] ?? 0),
        })),
        refundDetailIds: [activeSource.value.id],
        remark: groupRemark.value.trim() || undefined,
      })
    } else {
      await linkRefund({
        expenseItems: [
          {
            detailId: activeSource.value.id,
            allocatedAmount: centsToNumber(selectedSumCents.value),
          },
        ],
        refundDetailIds: selectedIds.value,
        remark: groupRemark.value.trim() || undefined,
      })
    }
    Message.success('退款冲销关联成功')
    visible.value = false
    emit('link-success')
  } finally {
    submitting.value = false
  }
}

const handleCreateRefundAndLink = async () => {
  if (!activeSource.value) return
  const payload = await inlineFormRef.value?.validateAndBuildPayload()
  if (!payload) return
  const inputCents = toCents(payload.amount)
  if (inputCents <= 0n) {
    Message.warning('退款金额必须大于 0')
    return
  }
  if (inputCents > sourceTargetCents.value) {
    Message.warning(`退款金额不能超过原消费剩余可退额 ¥${sourceTargetAbsText.value}`)
    return
  }
  creatingRefund.value = true
  try {
    await createRefundAndLink({
      sourceExpenseDetailId: activeSource.value.id,
      allocatedAmount: centsToNumber(inputCents),
      refundDetail: {
        ...payload,
        userId: activeSource.value.userId,
        hidden: activeSource.value.hidden ?? 0,
      },
      remark: groupRemark.value.trim() || payload.remark || undefined,
    })
    Message.success('已新增退款并完成冲销关联')
    visible.value = false
    emit('link-success')
  } finally {
    creatingRefund.value = false
  }
}

const handleUnlinkGroup = (group: RefundGroupResp) => {
  Modal.warning({
    title: '确认解除退款冲销关联',
    content: '解除后原消费与退款流水均完整保留，统计将自动还原。是否确认解除？',
    hideCancel: false,
    onBeforeOk: async () => {
      submitting.value = true
      try {
        await unlinkRefund({ refundGroupId: group.id })
        Message.success('已解除退款冲销关联')
        emit('link-success')
        visible.value = false
        return true
      } catch {
        return false
      } finally {
        submitting.value = false
      }
    },
  })
}

const openLinkedDetailTab = (item: RefundGroupItemResp) => {
  if (!item.detailId || !item.detailDate) return
  const target = router.resolve({
    path: '/bookkeeping/detail',
    query: {
      from: 'linkedDetail',
      detailId: String(item.detailId),
      userId: String(item.userId),
      timeMode: 'range',
      startDate: item.detailDate,
      endDate: item.detailDate,
    },
  })
  window.open(target.href, '_blank', 'noopener')
}

const open = async (detail: DetailResp) => {
  viewMode.value = 'link'
  activeSource.value = detail
  selectedIds.value = []
  candidateList.value = []
  Object.keys(allocationMap).forEach((k) => delete allocationMap[k])
  groupRemark.value = ''
  candidateFilter.name = ''
  initDefaultDateRange(detail.detailDate)
  visible.value = true
  syncInlineRefundForm()
  await loadCandidates()
}

const openView = async (detail: DetailResp) => {
  viewMode.value = 'view'
  activeSource.value = detail
  refundGroups.value = []
  visible.value = true
  viewLoading.value = true
  try {
    const { data } = await listRefundGroupsByDetailId(detail.id)
    refundGroups.value = data ?? []
  } finally {
    viewLoading.value = false
  }
}

defineExpose({ open, openView })
</script>

<style scoped lang="scss">
.refund-modal-content {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(350px, 1fr);
  gap: 16px;
  min-height: 500px;

  &.is-mobile {
    display: flex;
    flex-direction: column;
  }
}

.left-panel,
.right-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px;
  border: 1px solid var(--color-border-2);
  border-radius: 8px;
  background: var(--color-bg-2);
  overflow-y: auto;
}

.source-detail-banner {
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--color-fill-2);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.banner-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.banner-content-inline {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  font-size: 13px;
  color: var(--color-text-2);
}

.amount-chip {
  font-weight: 700;
  color: rgb(var(--primary-6));
}

.balance-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid var(--color-border-2);
  background: var(--color-fill-2);

  &.is-balanced {
    background: rgba(var(--green-1), 0.65);
    border-color: rgb(var(--green-4));
  }

  &.is-under {
    background: rgba(var(--orange-1), 0.65);
    border-color: rgb(var(--orange-4));
  }

  &.is-over {
    background: rgba(var(--red-1), 0.65);
    border-color: rgb(var(--red-4));
  }

  &__metrics {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    font-size: 13px;
  }
}

.candidate-list {
  flex: 1;
  min-height: 220px;
  overflow: auto;
}

.action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px solid var(--color-border-1);
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
}

.inline-add-alert {
  margin-bottom: 4px;
}

.inline-action-bar {
  display: flex;
  justify-content: flex-end;
  padding-top: 10px;
}

.refund-view-wrapper {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.refund-group-card {
  padding: 12px;
  border: 1px solid var(--color-border-2);
  border-radius: 8px;
  background: var(--color-bg-2);

  &__footer {
    margin-top: 10px;
    display: flex;
    justify-content: flex-end;
  }
}

.refund-view-footer {
  display: flex;
  justify-content: flex-end;
}

.text-income {
  color: rgb(var(--red-6));
  font-weight: 600;
}

.text-expense {
  color: rgb(var(--green-6));
  font-weight: 600;
}

.text-muted {
  color: var(--color-text-4);
  font-size: 12px;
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
</style>

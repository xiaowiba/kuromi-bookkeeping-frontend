<template>
  <a-modal
    v-model:visible="visible"
    :title="modalTitle"
    :fullscreen="viewMode === 'link' || isMobile()"
    :width="viewMode === 'view' && !isMobile() ? 760 : undefined"
    :footer="false"
    :class="{ 'mobile-modal': isMobile() }"
    unmount-on-close
  >
    <!-- 查看已关联转账组详情模式 -->
    <div v-if="viewMode === 'view'" class="transfer-view-wrapper">
      <a-spin :loading="viewLoading" style="width: 100%">
        <template v-if="transferGroup">
          <a-descriptions
            :column="isMobile() ? 1 : 3"
            size="medium"
            bordered
            title="内部转账组概览"
          >
            <a-descriptions-item label="转账总金额">
              <span class="transfer-amount-highlight">
                ¥{{ formatAmount(transferGroup.totalAmount, { abs: true }) }}
              </span>
            </a-descriptions-item>
            <a-descriptions-item label="转账日期">
              {{ transferGroup.transferDate || '--' }}
            </a-descriptions-item>
            <a-descriptions-item label="关联状态">
              <a-tag :color="transferGroup.status === 1 ? 'arcoblue' : 'gray'" size="small">
                {{ transferGroup.status === 1 ? '已关联' : '已解除' }}
              </a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="备注" :span="isMobile() ? 1 : 3">
              {{ transferGroup.remark || '无' }}
            </a-descriptions-item>
          </a-descriptions>

          <div class="transfer-group-section">
            <div class="transfer-group-section__header">
              <a-tag color="red" size="small">转出方（支出）</a-tag>
              <span class="transfer-group-section__sub">共 {{ outGroupItems.length }} 笔</span>
            </div>
            <a-table
              :data="outGroupItems"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #columns>
                <a-table-column title="账户" data-index="userNickname" :width="90" />
                <a-table-column title="日期" data-index="detailDate" :width="115" />
                <a-table-column title="科目 / 标签" :width="150">
                  <template #cell="{ record }">
                    <span>{{ record.subjectName }}</span>
                    <a-tag v-if="record.tagName" size="small" color="gold" style="margin-left: 4px">
                      {{ record.tagName }}
                    </a-tag>
                  </template>
                </a-table-column>
                <a-table-column title="明细名称" data-index="detailName" ellipsis tooltip />
                <a-table-column title="金额" :width="110" align="right">
                  <template #cell="{ record }">
                    <span class="text-expense">
                      -{{ formatAmount(record.amount, { abs: true }) }}
                    </span>
                  </template>
                </a-table-column>
                <a-table-column v-if="!isMobile()" title="定位" :width="80" align="center">
                  <template #cell="{ record }">
                    <a-link @click="openLinkedDetailTab(record)">查看流水</a-link>
                  </template>
                </a-table-column>
              </template>
            </a-table>
          </div>

          <div class="transfer-group-section">
            <div class="transfer-group-section__header">
              <a-tag color="green" size="small">转入方（收入）</a-tag>
              <span class="transfer-group-section__sub">共 {{ inGroupItems.length }} 笔</span>
            </div>
            <a-table
              :data="inGroupItems"
              :pagination="false"
              row-key="id"
              size="small"
            >
              <template #columns>
                <a-table-column title="账户" data-index="userNickname" :width="90" />
                <a-table-column title="日期" data-index="detailDate" :width="115" />
                <a-table-column title="科目 / 标签" :width="150">
                  <template #cell="{ record }">
                    <span>{{ record.subjectName }}</span>
                    <a-tag v-if="record.tagName" size="small" color="gold" style="margin-left: 4px">
                      {{ record.tagName }}
                    </a-tag>
                  </template>
                </a-table-column>
                <a-table-column title="明细名称" data-index="detailName" ellipsis tooltip />
                <a-table-column title="金额" :width="110" align="right">
                  <template #cell="{ record }">
                    <span class="text-income">
                      +{{ formatAmount(record.amount, { abs: true }) }}
                    </span>
                  </template>
                </a-table-column>
                <a-table-column v-if="!isMobile()" title="定位" :width="80" align="center">
                  <template #cell="{ record }">
                    <a-link @click="openLinkedDetailTab(record)">查看流水</a-link>
                  </template>
                </a-table-column>
              </template>
            </a-table>
          </div>

          <div class="transfer-view-footer">
            <a-space>
              <a-button
                v-if="transferGroup.status === 1"
                v-permission="['bookkeeping:detail:transfer']"
                status="warning"
                :loading="submitting"
                @click="handleUnlinkCurrentGroup"
              >
                整组解除转账关联
              </a-button>
              <a-button @click="visible = false">关闭</a-button>
            </a-space>
          </div>
        </template>
        <a-empty v-else description="未查询到有效的内部转账关联组" />
      </a-spin>
    </div>

    <!-- 建立内部转账关联模式（左右分栏：左多选凑额 + 右单事务补增对端） -->
    <div v-else class="transfer-modal-content" :class="{ 'is-mobile': isMobile() }">
      <div class="left-panel">
        <!-- 源明细信息横幅 -->
        <div class="source-detail-banner">
          <div class="banner-title-group">
            <a-tag :color="isSourceOut ? 'red' : 'green'" size="small">
              {{ isSourceOut ? '源转出明细（支出）' : '源转入明细（收入）' }}
            </a-tag>
            <span class="banner-title">
              {{ isSourceOut ? '请勾选对端转入收入配平' : '请勾选对端转出支出配平' }}
            </span>
          </div>
          <div class="banner-content-inline">
            <span class="info-chip">日期：{{ activeSource?.detailDate || '--' }}</span>
            <span class="info-chip">账户：{{ activeSource?.userNickname || '--' }}</span>
            <span class="info-chip">科目：{{ activeSource?.subjectName || '--' }}</span>
            <span v-if="activeSource?.tagName" class="info-chip">标签：{{ activeSource.tagName }}</span>
            <span class="info-chip">名称：{{ activeSource?.name || '--' }}</span>
            <span class="info-chip amount-chip">
              目标金额：¥{{ formatAmount(activeSource?.amount, { abs: true }) }}
            </span>
          </div>
        </div>

        <!-- 对端目标账户与搜索栏 -->
        <div class="search-area">
          <div class="target-user-row">
            <span class="target-user-row__label">
              {{ isSourceOut ? '选择转入目标账户：' : '选择转出源账户：' }}
            </span>
            <a-radio-group
              v-model="selectedTargetUserId"
              type="button"
              :size="isMobile() ? 'large' : 'small'"
              @change="handleTargetUserChange"
            >
              <a-radio
                v-for="item in filteredUserOptions"
                :key="String(item.value)"
                :value="String(item.value)"
              >
                {{ item.label }}
              </a-radio>
            </a-radio-group>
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
            <a-form-item label="对端科目">
              <a-select
                v-model="candidateFilter.subjectId"
                :options="peerSubjectOptions"
                placeholder="全部反向科目"
                allow-clear
                style="width: 150px"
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
        </div>

        <!-- 整数分实时凑额配平状态条 -->
        <div class="balance-status-bar" :class="balanceStatusClass">
          <div class="balance-status-bar__metrics">
            <span>源明细金额：<strong>¥{{ targetAbsText }}</strong></span>
            <span>已勾选 {{ selectedCandidateIds.length }} 笔合计：<strong>¥{{ selectedSumText }}</strong></span>
          </div>
          <div class="balance-status-bar__tip">
            <a-tag v-if="selectedCandidateIds.length === 0" color="gray" size="small">
              请勾选 1 笔或多笔对端流水凑齐等额
            </a-tag>
            <a-tag v-else-if="remainToBalanceCents === 0n" color="green" size="small">
              金额已精确配平，可确认关联
            </a-tag>
            <a-tag v-else-if="remainToBalanceCents > 0n" color="orange" size="small">
              还差 ¥{{ formatCents(remainToBalanceCents) }} 待配平
            </a-tag>
            <a-tag v-else color="red" size="small">
              已超出 ¥{{ formatCents(-remainToBalanceCents) }}，请调整勾选
            </a-tag>
          </div>
        </div>

        <!-- 多选候选表格（支持 1:1 / 1:N / N:1） -->
        <div class="candidate-list">
          <a-table
            :data="candidateList"
            :loading="candidateLoading"
            :pagination="false"
            row-key="id"
            :row-selection="{
              type: 'checkbox',
              selectedRowKeys: selectedCandidateIds,
              showCheckedAll: false,
            }"
            size="small"
            @selection-change="onCandidateSelectionChange"
          >
            <template #columns>
              <a-table-column title="明细名称" data-index="name" :width="150" ellipsis tooltip />
              <a-table-column title="金额" :width="110" align="right">
                <template #cell="{ record }">
                  <span :class="toCents(record.amount) >= 0n ? 'text-income' : 'text-expense'">
                    {{ toCents(record.amount) >= 0n ? '+' : '-' }}{{ formatAmount(record.amount, { abs: true }) }}
                  </span>
                </template>
              </a-table-column>
              <a-table-column title="明细日期" data-index="detailDate" :width="115" />
              <a-table-column title="科目 / 标签" :width="150" ellipsis>
                <template #cell="{ record }">
                  <span>{{ record.subjectName }}</span>
                  <a-tag v-if="record.tagName" size="small" color="gold" style="margin-left: 4px">
                    {{ record.tagName }}
                  </a-tag>
                </template>
              </a-table-column>
              <a-table-column title="支付账号" data-index="paymentAccountName" :width="110" ellipsis />
              <a-table-column title="备注" data-index="remark" ellipsis tooltip />
            </template>
          </a-table>
        </div>

        <div class="action-bar">
          <a-input
            v-model="groupRemark"
            placeholder="可选：填写本次内部转账备注（最多200字）"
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
              确认建立转账关联
            </a-button>
            <a-button @click="visible = false">取消</a-button>
          </a-space>
        </div>
      </div>

      <!-- 右侧：目标账户不存在流水时，直接补增对端并单事务自动关联 -->
      <div class="right-panel">
        <div class="panel-title">
          {{ isSourceOut ? '补增对端转入收入并自动关联' : '补增对端转出支出并自动关联' }}
        </div>
        <template v-if="selectedTargetUserId">
          <a-alert type="info" :show-icon="false" class="inline-add-alert">
            若「{{ selectedTargetUserLabel }}」尚未记录对端流水，可在下方直接录入并一键完成内部转账绑定：
          </a-alert>
          <div class="inline-add-form-container">
            <DetailForm ref="inlineFormRef" />
            <div class="inline-action-bar">
              <a-button
                type="primary"
                status="success"
                :loading="peerCreating"
                @click="handleCreatePeerAndLink"
              >
                保存对端流水并自动关联
              </a-button>
            </div>
          </div>
        </template>
        <div v-else class="empty-tip">
          <a-empty description="请先在左侧选择目标对端家庭账户" />
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script setup lang="ts">
/**
 * 家庭内部转账关联与详情查看弹窗
 *
 * 支持两种模式：
 * 1. link 模式：左栏多选已有反向候选明细（基于 amountDecimal.ts 整数分精确凑额，支持 1:1 / 1:N / N:1），
 *    右栏支持为所选对端账户单事务补增反向等额明细并自动建立内部转账关联；
 * 2. view 模式：查看已关联内部转账组的双边明细清单，并支持一键整组解除关联。
 *
 * @author Wangsongsong
 * @date 2026-12-25
 */
import dayjs from 'dayjs'
import { Message, Modal } from '@arco-design/web-vue'
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import DetailForm from './DetailForm.vue'
import {
  createInternalTransferPeerAndLink,
  getInternalTransferByDetailId,
  linkInternalTransfer,
  listInternalTransferCandidates,
  unlinkInternalTransfer,
} from '@/apis/bookkeeping/internal-transfer'
import { listSubject } from '@/apis/bookkeeping/subject'
import type {
  DetailResp,
  InternalTransferItemResp,
  InternalTransferResp,
} from '@/apis/bookkeeping/type'
import { useDetailUserOptions } from '../shared/useDetailUserOptions'
import {
  absCents,
  calcRemainToBalanceCents,
  centsToNumber,
  formatAmount,
  formatCents,
  sumCents,
  toCents,
} from '@/utils/amountDecimal'
import { isMobile } from '@/utils'
import type { LabelValueState } from '@/types/global'

interface Props {
  sourceDetail?: DetailResp | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'link-success'): void
}>()

const router = useRouter()
const { userOptions, loadUserOptions } = useDetailUserOptions()

const visible = ref(false)
const viewMode = ref<'link' | 'view'>('link')
const localSource = ref<DetailResp | null>(null)
const activeSource = computed(() => localSource.value ?? props.sourceDetail ?? null)

const candidateLoading = ref(false)
const viewLoading = ref(false)
const submitting = ref(false)
const peerCreating = ref(false)

const selectedTargetUserId = ref('')
const selectedCandidateIds = ref<string[]>([])
const candidateList = ref<DetailResp[]>([])
const groupRemark = ref('')
const candidateDateRange = ref<string[]>([])
const candidateFilter = reactive({
  subjectId: '',
  name: '',
})

const allSubjects = ref<any[]>([])
const inlineFormRef = ref<InstanceType<typeof DetailForm>>()
const transferGroup = ref<InternalTransferResp | null>(null)

const isSourceOut = computed(() => toCents(activeSource.value?.amount) < 0n)
const peerCategory = computed(() => (isSourceOut.value ? 'income' : 'expense'))
const modalTitle = computed(() =>
  viewMode.value === 'view' ? '内部转账关联详情' : '关联家庭内部转账',
)

const filteredUserOptions = computed(() => {
  const sourceUserId = String(activeSource.value?.userId ?? '')
  return userOptions.value.filter((item) => String(item.value) !== sourceUserId)
})

const selectedTargetUserLabel = computed(() => {
  const hit = filteredUserOptions.value.find(
    (item) => String(item.value) === String(selectedTargetUserId.value),
  )
  return hit?.label || '对端账户'
})

const peerSubjectOptions = computed<LabelValueState[]>(() =>
  allSubjects.value
    .filter((item) => item.status === 1 && item.category === peerCategory.value)
    .map((item) => ({ label: item.name, value: String(item.id) })),
)

const selectedCandidates = computed(() => {
  const keySet = new Set(selectedCandidateIds.value.map(String))
  return candidateList.value.filter((item) => keySet.has(String(item.id)))
})

const targetAbsText = computed(() => formatAmount(activeSource.value?.amount, { abs: true }))

const selectedSumCents = computed(() =>
  sumCents(
    selectedCandidates.value.map((item) => item.amount),
    { abs: true },
  ),
)

const selectedSumText = computed(() => formatCents(selectedSumCents.value))

const remainToBalanceCents = computed(() =>
  calcRemainToBalanceCents(
    activeSource.value?.amount,
    selectedCandidates.value.map((item) => item.amount),
  ),
)

const canSubmitLink = computed(
  () => selectedCandidateIds.value.length > 0 && remainToBalanceCents.value === 0n,
)

const balanceStatusClass = computed(() => {
  if (selectedCandidateIds.value.length === 0) return 'is-idle'
  if (remainToBalanceCents.value === 0n) return 'is-balanced'
  if (remainToBalanceCents.value > 0n) return 'is-under'
  return 'is-over'
})

const outGroupItems = computed(() =>
  (transferGroup.value?.items ?? []).filter((item) => item.direction === 'OUT'),
)
const inGroupItems = computed(() =>
  (transferGroup.value?.items ?? []).filter((item) => item.direction === 'IN'),
)

/**
 * 加载全部科目缓存以过滤对端反向科目下拉选项。
 */
const ensureSubjectsLoaded = async () => {
  if (allSubjects.value.length) return
  const { data } = await listSubject({ sort: ['sort,asc'], page: 1, size: 200 } as any)
  allSubjects.value = data?.list ?? []
}

/**
 * 按源明细日期前后 45 天初始化默认候选查询区间，覆盖跨月末发薪上缴场景。
 */
const initDefaultCandidateDateRange = (baseDate?: string) => {
  const anchor = baseDate && dayjs(baseDate).isValid() ? dayjs(baseDate) : dayjs()
  candidateDateRange.value = [
    anchor.subtract(45, 'day').format('YYYY-MM-DD'),
    anchor.add(45, 'day').format('YYYY-MM-DD'),
  ]
}

/**
 * 同步初始化右栏内嵌补增对端表单，锁定反向分类、等额绝对值与非隐藏属性。
 */
const syncInlinePeerForm = () => {
  if (!visible.value || viewMode.value !== 'link' || !selectedTargetUserId.value || !activeSource.value) {
    return
  }
  nextTick(() => {
    inlineFormRef.value?.onAddForUser({
      userId: selectedTargetUserId.value,
      category: peerCategory.value,
      amount: centsToNumber(absCents(activeSource.value?.amount)),
      name: activeSource.value?.name || '家庭内部转账',
      detailDate: activeSource.value?.detailDate || dayjs().format('YYYY-MM-DD'),
      remark: activeSource.value?.remark || '',
      isAdvance: 0,
      isReimburseOther: 0,
      userIdDisabled: true,
      amountDisabled: true,
      categoryDisabled: true,
      isAdvanceDisabled: true,
      isReimburseOtherDisabled: true,
      hiddenDisabled: true,
    })
  })
}

watch(
  () => selectedTargetUserId.value,
  () => {
    syncInlinePeerForm()
  },
)

/**
 * 查询目标账户下的可配对反向候选流水列表。
 */
const loadCandidates = async () => {
  if (!activeSource.value?.id || !selectedTargetUserId.value) {
    candidateList.value = []
    selectedCandidateIds.value = []
    return
  }
  candidateLoading.value = true
  try {
    const [startDate, endDate] = candidateDateRange.value ?? []
    const { data } = await listInternalTransferCandidates({
      sourceDetailId: activeSource.value.id,
      targetUserId: selectedTargetUserId.value,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      subjectId: candidateFilter.subjectId || undefined,
      name: candidateFilter.name.trim() || undefined,
    })
    candidateList.value = data ?? []
    const validKeySet = new Set(candidateList.value.map((item) => String(item.id)))
    selectedCandidateIds.value = selectedCandidateIds.value.filter((id) => validKeySet.has(String(id)))

    // 若列表中恰好只有 1 笔与源明细等额的同日/近期记录，自动预勾选提升手动收口效率
    if (selectedCandidateIds.value.length === 0) {
      const exactMatches = candidateList.value.filter(
        (item) => absCents(item.amount) === absCents(activeSource.value?.amount),
      )
      if (exactMatches.length === 1) {
        selectedCandidateIds.value = [String(exactMatches[0].id)]
      }
    }
  } finally {
    candidateLoading.value = false
  }
}

const handleTargetUserChange = () => {
  selectedCandidateIds.value = []
  loadCandidates()
}

const resetCandidateFilter = () => {
  candidateFilter.subjectId = ''
  candidateFilter.name = ''
  initDefaultCandidateDateRange(activeSource.value?.detailDate)
  loadCandidates()
}

const onCandidateSelectionChange = (rowKeys: Array<string | number>) => {
  selectedCandidateIds.value = rowKeys.map(String)
}

/**
 * 提交多选已有流水成组关联（支持 1:1 / 1:N / N:1）。
 */
const handleConfirmLink = async () => {
  if (!activeSource.value || !canSubmitLink.value) return
  submitting.value = true
  try {
    const sourceId = String(activeSource.value.id)
    const peerIds = selectedCandidateIds.value.map(String)
    const payload = isSourceOut.value
      ? {
          outDetailIds: [sourceId],
          inDetailIds: peerIds,
          remark: groupRemark.value.trim() || undefined,
        }
      : {
          outDetailIds: peerIds,
          inDetailIds: [sourceId],
          remark: groupRemark.value.trim() || undefined,
        }
    await linkInternalTransfer(payload)
    Message.success('内部转账关联成功')
    visible.value = false
    emit('link-success')
  } finally {
    submitting.value = false
  }
}

/**
 * 右栏单事务创建对端反向等额流水并自动建立 1:1 内部转账关联。
 */
const handleCreatePeerAndLink = async () => {
  if (!activeSource.value || !selectedTargetUserId.value) return
  const peerPayload = await inlineFormRef.value?.validateAndBuildPayload()
  if (!peerPayload) return
  peerCreating.value = true
  try {
    await createInternalTransferPeerAndLink({
      sourceDetailId: activeSource.value.id,
      peerDetail: {
        ...peerPayload,
        userId: selectedTargetUserId.value,
        hidden: 0,
      },
      remark: groupRemark.value.trim() || peerPayload.remark || undefined,
    })
    Message.success('已新增对端流水并完成内部转账关联')
    visible.value = false
    emit('link-success')
  } finally {
    peerCreating.value = false
  }
}

/**
 * 在查看详情模式下整组解除当前内部转账关联。
 */
const handleUnlinkCurrentGroup = () => {
  if (!transferGroup.value?.id) return
  Modal.warning({
    title: '确认解除内部转账关联',
    content: '解除后组内原始收支流水均完整保留，且可重新参与关联，是否确认解除？',
    hideCancel: false,
    onBeforeOk: async () => {
      submitting.value = true
      try {
        await unlinkInternalTransfer({ transferId: transferGroup.value!.id })
        Message.success('已解除内部转账关联')
        visible.value = false
        emit('link-success')
        return true
      } catch {
        return false
      } finally {
        submitting.value = false
      }
    },
  })
}

/**
 * 新开标签页精确定位到转账组内某条明细流水。
 */
const openLinkedDetailTab = (item: InternalTransferItemResp) => {
  if (!item.detailId || !item.detailDate) return
  const targetRoute = router.resolve({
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
  window.open(targetRoute.href, '_blank', 'noopener')
}

/**
 * 打开“建立内部转账关联”弹窗。
 *
 * @param detail 可选源明细（不传时回退使用 props.sourceDetail）
 */
const open = async (detail?: DetailResp) => {
  viewMode.value = 'link'
  localSource.value = detail ?? props.sourceDetail ?? null
  selectedCandidateIds.value = []
  candidateList.value = []
  groupRemark.value = ''
  candidateFilter.subjectId = ''
  candidateFilter.name = ''
  initDefaultCandidateDateRange(activeSource.value?.detailDate)
  visible.value = true

  await Promise.all([loadUserOptions(), ensureSubjectsLoaded()])

  // 优先默认选中“家庭”公户（若源本身是家庭公户则默认选第一个其他家庭成员）
  const options = filteredUserOptions.value
  const familyAccount = options.find((item) => String(item.label).includes('家庭'))
  selectedTargetUserId.value = familyAccount
    ? String(familyAccount.value)
    : options.length
      ? String(options[0].value)
      : ''

  syncInlinePeerForm()
  if (selectedTargetUserId.value) {
    await loadCandidates()
  }
}

/**
 * 打开“查看已关联内部转账组详情”弹窗。
 *
 * @param detail 已关联内部转账的任意组员明细
 */
const openView = async (detail: DetailResp) => {
  viewMode.value = 'view'
  localSource.value = detail
  transferGroup.value = null
  visible.value = true
  viewLoading.value = true
  try {
    const { data } = await getInternalTransferByDetailId(detail.id)
    transferGroup.value = data
  } finally {
    viewLoading.value = false
  }
}

defineExpose({ open, openView })
</script>

<style scoped lang="scss">
.transfer-modal-content {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(360px, 1fr);
  gap: 16px;
  height: calc(100vh - 88px);
  min-height: 520px;

  &.is-mobile {
    display: flex;
    flex-direction: column;
    height: auto;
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

.search-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.target-user-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;

  &__label {
    font-weight: 600;
    color: var(--color-text-1);
  }
}

.balance-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 6px;
  background: var(--color-fill-2);
  border: 1px solid var(--color-border-2);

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
  color: var(--color-text-1);
}

.inline-add-alert {
  margin-bottom: 4px;
}

.inline-add-form-container {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.inline-action-bar {
  display: flex;
  justify-content: flex-end;
  padding-top: 8px;
}

.transfer-view-wrapper {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.transfer-amount-highlight {
  font-size: 16px;
  font-weight: 700;
  color: rgb(var(--primary-6));
}

.transfer-group-section {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;

  &__header {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__sub {
    font-size: 12px;
    color: var(--color-text-3);
  }
}

.transfer-view-footer {
  margin-top: 16px;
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

    .arco-radio-group {
      font-size: 17px;
    }
  }
}
</style>

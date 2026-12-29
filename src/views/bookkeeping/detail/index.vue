<template>
  <GiPageLayout>
    <!-- 左侧树预留 -->
    <GiTable
      ref="tableRef"
      row-key="id"
      :data="dataList"
      :columns="columns"
      :loading="loading"
      :row-class="resolveRowClass"
      :scroll="{ x: '100%', y: '100%', minWidth: 960 }"
      :pagination="tablePagination"
      :disabled-tools="['size']"
      :disabled-column-keys="['subjectDetail']"
      @refresh="searchMethod"
    >
      <template #top>
        <GiForm
          v-model="queryForm"
          search
          :columns="queryFormColumns"
          size="medium"
          :default-collapsed="isMobile()"
          @search="searchMethod"
          @reset="reset"
        >
          <template #statisticsScope>
            <div class="scope-query-panel">
              <a-radio-group
                v-model="queryForm.statisticsScope"
                type="button"
                size="small"
                @change="handleStatisticsScopeChange"
              >
                <a-radio
                  v-for="item in statisticsScopeOptions"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.label }}
                </a-radio>
              </a-radio-group>
              <div
                v-if="queryForm.statisticsScope === 'FAMILY_EXTERNAL'"
                class="scope-query-panel__members"
              >
                <span class="scope-query-panel__members-label">计入家庭成员：</span>
                <a-checkbox-group
                  :model-value="queryForm.familyMemberIds"
                  :options="familyMemberCheckOptions"
                  @change="handleFamilyMemberIdsChange"
                />
              </div>
            </div>
          </template>
          <template #subjectId>
            <div class="subject-query-radio-scroll">
              <a-radio-group
                v-model="queryForm.subjectId"
                :options="subjectOptions"
                @change="handleSubjectQueryChange"
              />
            </div>
          </template>
          <template #tagId>
            <div class="subject-query-radio-scroll">
              <a-radio-group
                v-model="queryForm.tagId"
                :options="tagQueryOptions"
                :disabled="!queryForm.subjectId"
                @change="handleTagQueryChange"
              />
            </div>
          </template>
          <template #paymentMethod>
            <div class="subject-query-radio-scroll">
              <a-radio-group
                v-model="queryForm.paymentMethod"
                :options="paymentMethodQueryOptions"
                @change="handlePaymentMethodQueryChange"
              />
            </div>
          </template>
          <template #paymentAccountId>
            <div class="subject-query-radio-scroll">
              <a-radio-group
                v-model="queryForm.paymentAccountId"
                :options="paymentAccountQueryOptions"
                @change="handlePaymentAccountQueryChange"
              />
            </div>
          </template>
          <!-- <template #isNecessary>
            <div class="subject-query-radio-scroll">
              <a-radio-group
                v-model="queryForm.isNecessary"
                :options="yesNoQueryOptions"
                @change="handleIsNecessaryQueryChange"
              />
            </div>
          </template> -->
          <template #timeFilter>
            <div class="detail-time-filter">
              <a-radio-group
                v-model="queryForm.timeMode"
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
                <div v-if="queryForm.timeMode === 'preset'" class="detail-time-filter__preset-list">
                  <a-radio-group
                    v-model="queryForm.datePreset"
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
                  v-else-if="queryForm.timeMode === 'week'"
                  v-model="timePickerState.weekDate"
                  class="detail-time-filter__picker"
                  format="YYYY-MM-DD"
                  value-format="YYYY-MM-DD"
                  :allow-clear="false"
                  @change="handleWeekPickerChange"
                />

                <a-month-picker
                  v-else-if="queryForm.timeMode === 'month'"
                  v-model="timePickerState.month"
                  class="detail-time-filter__picker"
                  format="YYYY-MM"
                  value-format="YYYY-MM"
                  :allow-clear="false"
                  @change="handleMonthPickerChange"
                />

                <a-quarter-picker
                  v-else-if="queryForm.timeMode === 'quarter'"
                  v-model="timePickerState.quarter"
                  class="detail-time-filter__picker"
                  format="YYYY-[Q]Q"
                  value-format="YYYY-[Q]Q"
                  :allow-clear="false"
                  @change="handleQuarterPickerChange"
                />

                <a-year-picker
                  v-else-if="queryForm.timeMode === 'year'"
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
      </template>
      <template #toolbar-left>
        <a-space wrap>
          <a-button v-permission="['bookkeeping:detail:create']" type="primary" @click="onAdd">
            <template #icon><icon-plus /></template>
            <template #default>新增</template>
          </a-button>
          <a-button
            v-permission="['bookkeeping:detail:transfer']"
            type="outline"
            status="success"
            @click="onQuickTransfer"
          >
            <template #icon><icon-swap /></template>
            <template #default>记转账</template>
          </a-button>
          <span
            v-if="queryForm.statisticsScope !== 'LEDGER'"
            class="exclude-filter-switch"
          >
            <a-switch
              v-model="queryForm.excludeFilteredOut"
              size="small"
              @change="triggerQuerySearch"
            />
            <span class="exclude-filter-switch__label">隐藏已抵消流水</span>
          </span>
          <!-- 隐私模式退出按钮 -->
          <a-button v-if="privacyStore.isPrivacyMode" status="warning" size="small" @click="onExitPrivacy">
            <template #icon><icon-lock /></template>
            退出隐私模式
          </a-button>
          <a-tag v-if="privacyStore.isPrivacyMode" color="orange" size="small">
            剩余 {{ privacyStore.remainingDurationText }}
          </a-tag>
          <!-- 隐私模式下进入隐藏配置 -->
          <a-button v-if="privacyStore.isPrivacyMode" size="small" @click="router.push('/bookkeeping/hide-target')">
            <template #icon><icon-settings /></template>
            隐藏配置
          </a-button>
        </a-space>
      </template>
      <template #toolbar-right>
        <!-- 多口径统计数据展示 -->
        <div class="statistics-container">
          <div
            v-if="queryForm.statisticsScope === 'FAMILY_EXTERNAL'"
            class="statistics-row external"
          >
            <span class="statistics-row-title">全家对外</span>
            <div class="statistics-item expense">
              <span class="label">对外总支出：</span>
              <span class="value">{{ formatAmountText(statistics.externalTotalExpense) }}</span>
            </div>
            <div class="statistics-item income">
              <span class="label">对外总收入：</span>
              <span class="value">{{ formatAmountText(statistics.externalTotalIncome) }}</span>
            </div>
            <div class="statistics-item" :class="(statistics.externalBalance ?? 0) >= 0 ? 'income' : 'expense'">
              <span class="label">对外总结余：</span>
              <span class="value">{{ formatAmountText(statistics.externalBalance) }}</span>
            </div>
            <div class="statistics-item count">
              <span class="label">有效条数：</span>
              <span class="value">{{ statistics.externalRecordCount ?? 0 }}</span>
            </div>
            <a-tag
              v-if="(statistics.relationSummary?.eliminatedTransferAmount ?? 0) > 0"
              size="small"
              color="arcoblue"
            >
              已抵消内部转账 ¥{{ formatAmountText(statistics.relationSummary?.eliminatedTransferAmount) }}
            </a-tag>
          </div>
          <div v-else class="statistics-row actual">
            <span class="statistics-row-title">实际</span>
            <div class="statistics-item expense">
              <span class="label">实际总支出：</span>
              <span class="value">{{ formatAmountText(statistics.actualTotalExpense) }}</span>
            </div>
            <div class="statistics-item income">
              <span class="label">实际总收入：</span>
              <span class="value">{{ formatAmountText(statistics.actualTotalIncome) }}</span>
            </div>
            <div class="statistics-item" :class="statistics.actualNetIncome >= 0 ? 'income' : 'expense'">
              <span class="label">实际总结余：</span>
              <span class="value">{{ formatAmountText(statistics.actualNetIncome) }}</span>
            </div>
            <div class="statistics-item count">
              <span class="label">实际总条数：</span>
              <span class="value">{{ statistics.actualTotalCount }}</span>
            </div>
          </div>
          <div class="statistics-row total">
            <span class="statistics-row-title">原始流水</span>
            <div class="statistics-item expense">
              <span class="label">总支出：</span>
              <span class="value">{{ formatAmountText(statistics.totalExpense) }}</span>
            </div>
            <div class="statistics-item income">
              <span class="label">总收入：</span>
              <span class="value">{{ formatAmountText(statistics.totalIncome) }}</span>
            </div>
            <div class="statistics-item" :class="statistics.netIncome >= 0 ? 'income' : 'expense'">
              <span class="label">总结余：</span>
              <span class="value">{{ formatAmountText(statistics.netIncome) }}</span>
            </div>
            <div class="statistics-item count">
              <span class="label">总条数：</span>
              <span class="value">{{ statistics.totalCount }}</span>
            </div>
          </div>
        </div>
      </template>
      <template #userNickname="{ record }">
        <span>{{ record.userNickname }}</span>
      </template>
      <template #subjectCategory="{ record }">
        <GiCellTag :value="record.subjectCategory" :dict="bk_subject_category" />
      </template>
      <template #subjectDetail="{ record }">
        <BookkeepingSubjectDetailCell
          :icon="record.subjectIcon"
          :subject-name="record.subjectName"
          :detail-name="record.name"
        />
      </template>
      <template #tagName="{ record }">
        <a-tag v-if="record.tagName" size="small" color="gold">{{ record.tagName }}</a-tag>
        <span v-else class="detail-tag-empty">未选择</span>
      </template>
      <template #paymentMethod="{ record }">
        <GiCellTag :value="record.paymentMethod" :dict="bk_payment_method" />
      </template>
      <template #paymentAccountName="{ record }">
        <a-tag
          v-if="record.paymentAccountName"
          size="small"
          :color="record.paymentAccountDeleted ? 'gray' : 'cyan'"
          :class="{ 'tag-deleted': record.paymentAccountDeleted }"
        >
          {{ formatPaymentAccountName(record.paymentAccountName, record.paymentAccountDeleted) }}
        </a-tag>
      </template>
      <!-- <template #isNecessary="{ record }">
        <a-tag
          size="small"
          :color="record.isNecessary === 1 ? 'green' : 'gray'"
        >
          {{ record.isNecessary === 1 ? '必要' : '非必要' }}
        </a-tag>
      </template> -->
      <template #reimburseStatus="{ record }">
        <a-space size="mini" wrap style="justify-content: center">
          <a-tooltip
            v-if="record.linkedDetailId"
            :content="record.reimbursePeerSummary || formatLinkedDetailSummary(record)"
            mini
          >
            <a-tag v-if="record.isAdvance === 1" color="green" size="small">
              {{ record.reimbursePeerSummary || `已报销 -> ${record.linkedUserNickname}` }}
            </a-tag>
            <a-tag v-else-if="record.isReimburseOther === 1" color="blue" size="small">
              {{ record.reimbursePeerSummary || `报销 -> ${record.linkedUserNickname}` }}
            </a-tag>
          </a-tooltip>
          <a-tooltip
            v-else-if="record.transferId"
            :content="record.transferPeerSummary || '家庭内部转账关联'"
            mini
          >
            <a-tag
              :color="record.transferDirection === 'OUT' ? 'cyan' : 'arcoblue'"
              size="small"
            >
              {{ record.transferPeerSummary || (record.transferDirection === 'OUT' ? '内部转出' : '内部转入') }}
            </a-tag>
          </a-tooltip>
          <a-tag v-else-if="record.isAdvance === 1 && record.refundStatus !== 'FULL'" color="orange" size="small">待报销</a-tag>
          <a-tag v-else-if="record.isReimburseOther === 1" color="purple" size="small">待关联</a-tag>
          <span v-else-if="!record.excludedInScope && !hasActiveRefundRelation(record)" class="text-muted">--</span>

          <a-tooltip
            v-if="hasActiveRefundRelation(record)"
            :content="resolveRefundTagMeta(record)?.tooltip"
            mini
          >
            <a-tag :color="resolveRefundTagMeta(record)?.color" size="small">
              {{ resolveRefundTagMeta(record)?.label }}
            </a-tag>
          </a-tooltip>
          <a-tooltip
            v-if="record.excludedInScope"
            :content="resolveExcludeReasonText(record.excludeReason)"
            mini
          >
            <a-tag color="gray" size="small">已抵消</a-tag>
          </a-tooltip>
        </a-space>
      </template>
      <template #detailDate="{ record }">
        <div class="detail-date-inline">
          <span class="detail-date-inline__text">{{ record.detailDate }}</span>
          <BookkeepingWeekdayTag :date="record.detailDate" />
        </div>
      </template>
      <template #amount="{ record }">
        <div class="detail-amount-cell">
          <div>
            <span :class="record.amount >= 0 ? 'text-income' : 'text-expense'" style="font-weight: bold">
              {{ record.amount < 0 ? record.amount.toFixed(2) : `+${record.amount.toFixed(2)}` }}
            </span>
            <a-tag v-if="privacyStore.isPrivacyMode && record.hidden === 1" color="orangered" size="small" style="margin-left: 4px">隐</a-tag>
          </div>
          <div v-if="formatNetAmountHint(record)" class="detail-amount-net-hint">
            {{ formatNetAmountHint(record) }}
          </div>
        </div>
      </template>
      <template #hidden="{ record }">
        <a-tag v-if="record.hidden === 1" color="orangered" size="small">隐藏</a-tag>
        <a-tag v-else color="arcoblue" size="small">正常</a-tag>
      </template>
      <template #action="{ record }">
        <a-space size="mini">
          <a-link
            v-for="act in getPrimaryRowActions(record)"
            :key="act.key"
            :status="act.status"
            :title="act.label"
            @click="act.onClick"
          >
            {{ act.label }}
          </a-link>
          <a-dropdown
            v-if="getMoreRowActions(record).length > 0"
            trigger="click"
            position="br"
          >
            <a-link>
              更多
              <icon-down style="font-size: 12px" />
            </a-link>
            <template #content>
              <a-doption
                v-for="moreAct in getMoreRowActions(record)"
                :key="moreAct.key"
                @click="moreAct.onClick"
              >
                <span :class="moreAct.status ? `dropdown-action--${moreAct.status}` : ''">
                  {{ moreAct.label }}
                </span>
              </a-doption>
            </template>
          </a-dropdown>
        </a-space>
      </template>
    </GiTable>

    <AddModal ref="AddModalRef" @save-success="onSaveSuccess" />
    <QuickTransferDrawer ref="QuickTransferDrawerRef" @save-success="onSaveSuccess" />
    <InternalTransferModal
      ref="InternalTransferModalRef"
      :source-detail="currentLinkDetail"
      @link-success="onLinkSuccess"
    />
    <RefundLinkModal
      ref="RefundLinkModalRef"
      :source-detail="currentLinkDetail"
      @link-success="onLinkSuccess"
    />
    <ReimburseGroupViewModal
      ref="ReimburseGroupViewModalRef"
      @unlink-success="onLinkSuccess"
    />

    <!-- 关联报销弹窗 -->
    <ReimburseModal v-if="currentLinkDetail" ref="ReimburseModalRef"
      :source-detail="currentLinkDetail" @link-success="onLinkSuccess" />
    <!-- 关联垫付弹窗 -->
    <LinkAdvanceModal v-if="currentLinkDetail" ref="LinkAdvanceModalRef"
      :source-detail="currentLinkDetail" @link-success="onLinkSuccess" />

    <!-- 密码验证弹窗 -->
    <a-modal v-model:visible="verifyModalVisible" title="请输入密码" :width="360" :mask-closable="false" simple @before-ok="onVerifyPassword" @close="verifyPassword = ''">
      <a-input-password v-model="verifyPassword" placeholder="请输入隐私密码" allow-clear />
    </a-modal>

    <!-- 首次设置密码弹窗 -->
    <a-modal v-model:visible="setupModalVisible" title="设置隐私密码" :width="360" :mask-closable="false" :esc-to-close="false" simple @before-ok="onSetupPassword">
      <a-space direction="vertical" fill>
        <a-input-password v-model="setupForm.password" placeholder="请输入隐私密码" allow-clear />
        <a-input-password v-model="setupForm.confirmPassword" placeholder="请再次输入密码" allow-clear />
      </a-space>
    </a-modal>
  </GiPageLayout>
</template>

<script setup lang="ts">
/**
 * Web 端明细管理列表页面
 *
 * 当前职责：
 * 1. 提供按时间、排序、用户、分类、科目、支付方式、名称等条件查询明细
 * 2. 支持分页查询与全量查询两种模式切换
 * 3. 展示总支出、总收入、结余、条数等统计信息
 * 4. 集成隐私模式入口、验证、过期同步与隐藏数据展示
 *
 * 说明：
 * 1. 当前页面只服务 Web 端展示
 * 2. 移动端明细能力由独立页面维护，不再在本页保留移动端展示分支
 *
 * @author Wangsongsong
 * @date 2026-03-18
 * @update 2026-04-03 @Wangsongsong
 * @desc 查询区重构为 Web 专用布局，统一时间模型、排序方式与共享筛选项
 * @update 2026-04-03 @Wangsongsong
 * @desc Web 端统计区补充当前查询条数，便于无分页模式下确认命中结果规模
 * @update 2026-07-08 @Wangsongsong
 * @desc Web 端统计区扩展实际统计与全量统计，支持剔除已报销垫付方后的展示口径
 * @update 2026-07-08 @Wangsongsong
 * @desc 增加报表中心报销角色钻取来源，支持从报表页跳转查看垫付和报销他人明细
 * @update 2026-07-08 @Wangsongsong
 * @desc 支持接收报表中心已被报销和待报销钻取参数，按 isReimbursed 隐藏条件过滤明细
 */
import dayjs from 'dayjs'
import type { TableInstance } from '@arco-design/web-vue'
import { Message, Modal } from '@arco-design/web-vue'
import { computed, h, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQueryValue } from 'vue-router'
import BookkeepingSubjectDetailCell from '../shared/components/BookkeepingSubjectDetailCell.vue'
import BookkeepingWeekdayTag from '../shared/components/BookkeepingWeekdayTag.vue'
import {
  DETAIL_DATE_PRESET_OPTIONS,
  DETAIL_DEFAULT_DATE_PRESET,
  DETAIL_DEFAULT_SORT,
  DETAIL_DEFAULT_TIME_MODE,
  DETAIL_ROUTE_ALLOWED_SOURCES,
  DETAIL_ROUTE_SOURCE_LINKED_DETAIL,
  DETAIL_TIME_MODE_OPTIONS,
  STATISTICS_SCOPE_OPTIONS,
  type DetailTimePickerState,
  createDefaultDetailTimePickerState,
  getDetailMonthRange,
  getDetailPresetRange,
  getDetailQuarterRange,
  getDetailWeekRange,
  getDetailYearRange,
  parseFamilyMemberIdsQuery,
} from '../shared/detailTime'
import { useBookkeepingCommonFilters } from '../shared/useBookkeepingCommonFilters'
import AddModal from './AddModal.vue'
import InternalTransferModal from './InternalTransferModal.vue'
import QuickTransferDrawer from './QuickTransferDrawer.vue'
import RefundLinkModal from './RefundLinkModal.vue'
import ReimburseGroupViewModal from './ReimburseGroupViewModal.vue'
import ReimburseModal from './ReimburseModal.vue'
import LinkAdvanceModal from './LinkAdvanceModal.vue'
import {
  canLinkRefundForDetail,
  formatNetAmountHint,
  hasActiveRefundRelation,
  resolveRefundTagMeta,
} from './utils/detailRelationHelper'
import {
  type DetailResp,
  deleteDetail,
  getDetailQueryMode,
  getDetailStatistics,
  listDetail,
  listDetailAll,
  unlinkReimburse,
} from '@/apis/bookkeeping/detail'
import { unlinkInternalTransfer } from '@/apis/bookkeeping/internal-transfer'
import type {
  DetailDatePreset,
  DetailStatisticsResp,
  DetailTimeMode,
  ScopeExcludeReason,
  StatisticsScope,
} from '@/apis/bookkeeping/type'
import { getPrivacyConfig, setPrivacyPassword, verifyPrivacyPassword } from '@/apis/bookkeeping/privacy'
import type { ColumnItem } from '@/components/GiForm'
import { useResetReactive, useTable } from '@/hooks'
import { useDict } from '@/hooks/app'
import { usePrivacyStore, useUserStore } from '@/stores'
import { formatAmount } from '@/utils/amountDecimal'
import has from '@/utils/has'
import mittBus from '@/utils/mitt'
import { formatPaymentAccountName } from '@/utils/paymentAccountDisplay'
import { isMobile } from '@/utils'

defineOptions({ name: 'BookkeepingDetail' })

const DETAIL_ROUTE_TAG_MODE_UNSELECTED = 'unselected'
const DETAIL_UNSELECTED_TAG_VALUE = '__UNSELECTED__'
const DETAIL_DELETED_TAG_FALLBACK_NAME = '标签已删除'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const privacyStore = usePrivacyStore()
const { bk_subject_category, bk_payment_method } = useDict('bk_subject_category', 'bk_payment_method')

/** 是否拥有隐藏权限 */
const hasHidePermission = computed(() => has.hasPermOr(['bk:hide-target:manage']))

const detailSortModeOptions = [
  { label: '日期最新', value: 'date-desc' },
  { label: '日期最早', value: 'date-asc' },
  { label: '金额从高到低', value: 'amount-desc' },
  { label: '金额从低到高', value: 'amount-asc' },
]

const DETAIL_SORT_QUERY_MAP = {
  'date-desc': [...DETAIL_DEFAULT_SORT],
  'date-asc': ['detailDate,asc', 'id,desc'],
  'amount-desc': ['amount,desc', 'detailDate,desc', 'id,desc'],
  'amount-asc': ['amount,asc', 'detailDate,desc', 'id,desc'],
} as const

type DetailSortMode = keyof typeof DETAIL_SORT_QUERY_MAP
const DETAIL_DEFAULT_SORT_MODE: DetailSortMode = 'date-desc'
type TemporaryTagOption = {
  label: string
  value: string
  subjectId: string
}

/**
 * 创建明细列表默认查询条件。
 *
 * 这里把“默认排序 + 默认时间范围”集中管理，避免重置、首屏加载和手动切换条件时口径不一致。
 */
const createDefaultDetailQueryForm = () => {
  const presetRange = getDetailPresetRange(DETAIL_DEFAULT_DATE_PRESET)
  return {
    sort: [...DETAIL_DEFAULT_SORT],
    sortMode: DETAIL_DEFAULT_SORT_MODE as DetailSortMode,
    id: '',
    name: '',
    category: '',
    subjectId: '',
    tagId: '',
    unselectedTagOnly: false,
    paymentMethod: '',
    paymentAccountId: '',
    // isNecessary: '',
    isReimburseOther: '',
    isAdvance: '',
    isReimbursed: '',
    remark: '',
    timeMode: DETAIL_DEFAULT_TIME_MODE as DetailTimeMode,
    datePreset: DETAIL_DEFAULT_DATE_PRESET as DetailDatePreset,
    startDate: presetRange.startDate,
    endDate: presetRange.endDate,
    hidden: '',
    userId: String(userStore.userInfo.id ?? ''),
    statisticsScope: 'ACTUAL' as StatisticsScope,
    familyMemberIds: [] as string[],
    excludeFilteredOut: false,
  }
}

const [queryForm, resetForm] = useResetReactive(createDefaultDetailQueryForm)
const timePickerState = reactive<DetailTimePickerState>(createDefaultDetailTimePickerState())
const temporaryTagOption = ref<TemporaryTagOption | null>(null)

const detailTimeModeOptions = DETAIL_TIME_MODE_OPTIONS
const detailDatePresetOptions = DETAIL_DATE_PRESET_OPTIONS

/** 自定义范围选择器在 Web 端限制为更短的固定宽度，避免横向占用过大。 */
const detailRangePickerStyle = {
  flex: '0 0 320px',
  width: '320px',
  minWidth: '320px',
  maxWidth: '320px',
}

/** 通用筛选项下沉到 shared，明细页只保留自身特有的时间、排序、名称和隐藏条件。 */
const {
  isAdmin,
  userOptions,
  paymentMethodQueryOptions,
  paymentAccountQueryOptions,
  // yesNoQueryOptions,
  subjectQueryOptions: subjectOptions,
  tagQueryOptions: baseTagQueryOptions,
  clearSubjectSelection,
  loadCommonFilterOptions,
  loadSubjectTagOptions,
  createCommonQueryColumns,
} = useBookkeepingCommonFilters({
  form: queryForm,
  labels: {
    userAll: '全部',
    categoryAll: '全部',
    subjectAll: '全部',
    paymentAll: '全部',
  },
})

const statisticsScopeOptions = STATISTICS_SCOPE_OPTIONS
const familyMemberCheckOptions = computed(() =>
  userOptions.value.map((item) => ({
    label: String(item.label),
    value: String(item.value),
  })),
)

const ensureFamilyMemberIdsInitialized = () => {
  if (!queryForm.familyMemberIds.length && userOptions.value.length) {
    queryForm.familyMemberIds = userOptions.value.map((item) => String(item.value))
  }
}

const formatAmountText = (val?: number | string | null) => formatAmount(val ?? 0)

const resolveRowClass = (record: DetailResp) => (record.excludedInScope ? 'is-scope-excluded-row' : '')

const resolveExcludeReasonText = (reason?: ScopeExcludeReason) => {
  switch (reason) {
    case 'INTERNAL_TRANSFER':
      return '家庭成员集合内部转账，已在全家对外口径成对抵消'
    case 'REIMBURSED_ADVANCE':
      return '已完成报销闭环的垫付支出，当前口径已剔除'
    case 'REIMBURSE_SETTLEMENT':
      return '家庭报销结算单，全家对外口径已按垫付原始消费计入，此处不重算'
    case 'REFUND_OFFSET':
      return '同账户退款冲销收入，已在当前口径抵消'
    case 'FULL_REFUNDED':
      return '原消费已全额退款冲清'
    default:
      return '当前统计口径下已抵消剔除'
  }
}

const canShowHiddenColumn = computed(() => privacyStore.isPrivacyMode && (hasHidePermission.value || isAdmin.value))

const tagQueryOptions = computed<Array<{ label: string, value: string | number, disabled?: boolean }>>(() => {
  const options = [...baseTagQueryOptions.value]

  if (queryForm.subjectId && !options.some((item) => String(item.value ?? '') === DETAIL_UNSELECTED_TAG_VALUE)) {
    options.splice(1, 0, {
      label: '未选择标签',
      value: DETAIL_UNSELECTED_TAG_VALUE,
    })
  }

  if (
    temporaryTagOption.value
    && temporaryTagOption.value.subjectId === queryForm.subjectId
    && !options.some((item) => String(item.value ?? '') === String(temporaryTagOption.value?.value ?? ''))
  ) {
    options.push({
      label: temporaryTagOption.value.label,
      value: temporaryTagOption.value.value,
    })
  }

  return options
})

/** 当前时间范围的文案回显，方便用户确认筛选口径。 */
const activeDateRangeText = computed(() => {
  if (!queryForm.startDate || !queryForm.endDate) {
    return '未选择时间范围'
  }
  return `${queryForm.startDate} 至 ${queryForm.endDate}`
})

/** 记录当前查询是否进入分页模式。 */
const detailQueryMode = reactive({
  total: 0,
  threshold: 1000,
  pageMode: false,
})

const triggerQuerySearch = () => {
  nextTick(() => {
    searchMethod()
  })
}

/**
 * 统一更新明细时间查询条件。
 *
 * 真实查询只依赖 timeMode + startDate + endDate，datePreset 仅用于记住快捷范围选中项。
 */
const applyTimeRangeToQuery = (options: {
  timeMode: DetailTimeMode
  startDate: string
  endDate: string
  datePreset?: DetailDatePreset
}) => {
  queryForm.timeMode = options.timeMode
  queryForm.startDate = options.startDate
  queryForm.endDate = options.endDate
  queryForm.datePreset = options.datePreset ?? queryForm.datePreset
}

const getSingleRouteQueryValue = (value: LocationQueryValue | LocationQueryValue[] | undefined) => {
  if (Array.isArray(value)) {
    return String(value[0] ?? '')
  }
  return String(value ?? '')
}

const resolveQuarterValue = (dateText?: string) => {
  if (!dateText || !dayjs(dateText).isValid()) {
    return timePickerState.quarter
  }
  const current = dayjs(dateText)
  return `${current.format('YYYY')}-Q${Math.ceil((current.month() + 1) / 3)}`
}

/**
 * 外部通过 URL 回填时间范围后，需要同步更新各类时间选择器的显示值，
 * 否则表单里的查询口径虽然变了，但周/月/季/年选择器仍会停留在旧值。
 */
const syncTimePickerStateFromQuery = () => {
  if (!queryForm.startDate || !queryForm.endDate) {
    return
  }

  timePickerState.range = [queryForm.startDate, queryForm.endDate]
  timePickerState.weekDate = queryForm.startDate
  timePickerState.month = dayjs(queryForm.startDate).isValid() ? dayjs(queryForm.startDate).format('YYYY-MM') : timePickerState.month
  timePickerState.quarter = resolveQuarterValue(queryForm.startDate)
  timePickerState.year = dayjs(queryForm.startDate).isValid() ? dayjs(queryForm.startDate).format('YYYY') : timePickerState.year
}

const applyDetailRouteTimeQuery = () => {
  const timeMode = getSingleRouteQueryValue(route.query.timeMode) as DetailTimeMode
  const startDate = getSingleRouteQueryValue(route.query.startDate)
  const endDate = getSingleRouteQueryValue(route.query.endDate)
  const datePreset = getSingleRouteQueryValue(route.query.datePreset) as DetailDatePreset

  if (!startDate || !endDate) {
    return
  }

  applyTimeRangeToQuery({
    timeMode: timeMode || DETAIL_DEFAULT_TIME_MODE,
    startDate,
    endDate,
    datePreset: timeMode === 'preset' && datePreset ? datePreset : undefined,
  })
  syncTimePickerStateFromQuery()
}

/**
 * 从外部跳转进来时，首次根据 route.query 回填筛选条件。
 *
 * 回填顺序必须保持稳定：
 * 1. 先回填时间
 * 2. 再回填用户、分类、科目
 * 3. 等待科目下标签选项加载完成
 * 4. 最后再回填标签、支付方式、支付账号、报销筛选和隐藏状态
 *
 * 否则标签值很容易在科目联动重新加载后被清空。
 */
const applyDetailRouteQuery = async () => {
  const from = getSingleRouteQueryValue(route.query.from)
  if (!DETAIL_ROUTE_ALLOWED_SOURCES.has(from)) {
    return false
  }

  resetForm()
  Object.assign(timePickerState, createDefaultDetailTimePickerState())
  temporaryTagOption.value = null
  applyDetailRouteTimeQuery()

  if (from === DETAIL_ROUTE_SOURCE_LINKED_DETAIL) {
    queryForm.userId = getSingleRouteQueryValue(route.query.userId)
    queryForm.id = getSingleRouteQueryValue(route.query.detailId)
    queryForm.statisticsScope = 'LEDGER'
    queryForm.excludeFilteredOut = false
    return true
  }

  const routeScope = getSingleRouteQueryValue(route.query.statisticsScope) as StatisticsScope
  const routeFamilyMembers = parseFamilyMemberIdsQuery(route.query.familyMemberIds)
  if (routeScope === 'FAMILY_EXTERNAL' || routeScope === 'ACTUAL' || routeScope === 'LEDGER') {
    queryForm.statisticsScope = routeScope
  }
  if (queryForm.statisticsScope === 'FAMILY_EXTERNAL') {
    queryForm.userId = ''
    queryForm.familyMemberIds = routeFamilyMembers.length
      ? routeFamilyMembers
      : userOptions.value.map((item) => String(item.value))
  } else {
    queryForm.userId = getSingleRouteQueryValue(route.query.userId)
  }
  queryForm.category = getSingleRouteQueryValue(route.query.category)
  queryForm.subjectId = getSingleRouteQueryValue(route.query.subjectId)

  if (queryForm.subjectId) {
    await loadSubjectTagOptions()
  }

  const tagMode = getSingleRouteQueryValue(route.query.tagMode)
  const tagId = getSingleRouteQueryValue(route.query.tagId)
  const tagName = getSingleRouteQueryValue(route.query.tagName)
  temporaryTagOption.value = null
  queryForm.unselectedTagOnly = false

  if (tagMode === DETAIL_ROUTE_TAG_MODE_UNSELECTED) {
    queryForm.tagId = DETAIL_UNSELECTED_TAG_VALUE
    queryForm.unselectedTagOnly = true
  } else {
    queryForm.tagId = tagId
    if (tagId && !baseTagQueryOptions.value.some((item) => String(item.value ?? '') === tagId)) {
      temporaryTagOption.value = {
        label: tagName || DETAIL_DELETED_TAG_FALLBACK_NAME,
        value: tagId,
        subjectId: queryForm.subjectId,
      }
    }
  }

  queryForm.paymentMethod = getSingleRouteQueryValue(route.query.paymentMethod)
  queryForm.paymentAccountId = getSingleRouteQueryValue(route.query.paymentAccountId)
  // 通用“是/否”筛选项的选项值是字符串，路由回填也保留字符串，避免 radio-group 因类型不一致无法选中。
  // const isNecessary = getSingleRouteQueryValue(route.query.isNecessary)
  // queryForm.isNecessary = isNecessary
  const isReimburseOther = getSingleRouteQueryValue(route.query.isReimburseOther)
  queryForm.isReimburseOther = isReimburseOther
  const isAdvance = getSingleRouteQueryValue(route.query.isAdvance)
  queryForm.isAdvance = isAdvance
  const isReimbursed = getSingleRouteQueryValue(route.query.isReimbursed)
  queryForm.isReimbursed = isReimbursed

  const hidden = getSingleRouteQueryValue(route.query.hidden)
  queryForm.hidden = hidden === '' ? '' : Number(hidden)
  return true
}

const handleTimeModeChange = (value: string | number | boolean) => {
  const nextMode = String(value) as DetailTimeMode
  if (queryForm.startDate && queryForm.endDate) {
    timePickerState.range = [queryForm.startDate, queryForm.endDate]
  }

  switch (nextMode) {
    case 'preset': {
      const preset = queryForm.datePreset || DETAIL_DEFAULT_DATE_PRESET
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

  triggerQuerySearch()
}

const handleDatePresetChange = (value: string | number | boolean) => {
  const preset = String(value || DETAIL_DEFAULT_DATE_PRESET) as DetailDatePreset
  const range = getDetailPresetRange(preset)
  applyTimeRangeToQuery({ timeMode: 'preset', datePreset: preset, ...range })
  timePickerState.range = [range.startDate, range.endDate]
  triggerQuerySearch()
}

const handleWeekPickerChange = (value?: string) => {
  timePickerState.weekDate = value || timePickerState.weekDate
  const range = getDetailWeekRange(timePickerState.weekDate)
  applyTimeRangeToQuery({ timeMode: 'week', ...range })
  triggerQuerySearch()
}

const handleMonthPickerChange = (value?: string) => {
  timePickerState.month = value || timePickerState.month
  const range = getDetailMonthRange(timePickerState.month)
  applyTimeRangeToQuery({ timeMode: 'month', ...range })
  triggerQuerySearch()
}

const handleQuarterPickerChange = (value?: string) => {
  timePickerState.quarter = value || timePickerState.quarter
  const range = getDetailQuarterRange(timePickerState.quarter)
  applyTimeRangeToQuery({ timeMode: 'quarter', ...range })
  triggerQuerySearch()
}

const handleYearPickerChange = (value?: string) => {
  timePickerState.year = value || timePickerState.year
  const range = getDetailYearRange(timePickerState.year)
  applyTimeRangeToQuery({ timeMode: 'year', ...range })
  triggerQuerySearch()
}

const handleRangePickerChange = (value?: string[]) => {
  if (!value || value.length !== 2 || !value[0] || !value[1]) {
    return
  }
  timePickerState.range = [...value]
  applyTimeRangeToQuery({ timeMode: 'range', startDate: value[0], endDate: value[1] })
  triggerQuerySearch()
}

const handleCategoryQueryChange = () => {
  temporaryTagOption.value = null
  queryForm.unselectedTagOnly = false
  clearSubjectSelection()
  triggerQuerySearch()
}

const handleSubjectQueryChange = () => {
  temporaryTagOption.value = null
  queryForm.unselectedTagOnly = false
  triggerQuerySearch()
}

const handleTagQueryChange = () => {
  queryForm.unselectedTagOnly = queryForm.tagId === DETAIL_UNSELECTED_TAG_VALUE
  if (temporaryTagOption.value && String(queryForm.tagId || '') !== String(temporaryTagOption.value.value)) {
    temporaryTagOption.value = null
  }
  triggerQuerySearch()
}

const handlePaymentMethodQueryChange = () => {
  triggerQuerySearch()
}

const handlePaymentAccountQueryChange = () => {
  triggerQuerySearch()
}

// const handleIsNecessaryQueryChange = () => {
  // triggerQuerySearch()
// }

const handleIsReimburseOtherQueryChange = () => {
  triggerQuerySearch()
}

const handleIsAdvanceQueryChange = () => {
  triggerQuerySearch()
}

const handleUserQueryChange = () => {
  if (queryForm.userId && queryForm.statisticsScope === 'FAMILY_EXTERNAL') {
    queryForm.statisticsScope = 'ACTUAL'
  }
  triggerQuerySearch()
}

const handleStatisticsScopeChange = (val: string | number | boolean) => {
  const nextScope = String(val || 'ACTUAL') as StatisticsScope
  queryForm.statisticsScope = nextScope
  if (nextScope === 'FAMILY_EXTERNAL') {
    queryForm.userId = ''
    ensureFamilyMemberIdsInitialized()
  } else if (nextScope === 'LEDGER') {
    queryForm.excludeFilteredOut = false
  }
  triggerQuerySearch()
}

const handleFamilyMemberIdsChange = (values: Array<string | number | boolean>) => {
  const normalized = values.map((v) => String(v)).filter(Boolean)
  if (!normalized.length) {
    Message.warning('全家对外口径至少需保留勾选一位家庭成员')
    return
  }
  queryForm.familyMemberIds = normalized
  triggerQuerySearch()
}

const handleHiddenQueryChange = () => {
  triggerQuerySearch()
}

/**
 * 表头排序已移除，统一改为搜索区排序条件，避免排序入口分散。
 */
const handleSortModeChange = (value: string | number | boolean) => {
  const nextSortMode = String(value || DETAIL_DEFAULT_SORT_MODE) as DetailSortMode
  queryForm.sortMode = nextSortMode
  queryForm.sort = [...DETAIL_SORT_QUERY_MAP[nextSortMode]]
  triggerQuerySearch()
}

/**
 * 统一复用“所属用户 / 分类 / 科目 / 支付方式”列定义，避免明细页和日历页各维护一套。
 *
 * 当前明细页查询区布局：
 * 1. 第一行：时间范围
 * 2. 第二行：排序方式
 * 3. 第三行：所属用户 + 分类
 * 4. 第四行：科目
 * 5. 第五行：标签
 * 6. 第六行：支付方式
 * 7. 第七行：支付账号
 * 8. 垫付与报销他人筛选使用通用是否选项
 * 9. 第九行：明细名称
 * 10. 第十行：是否隐藏（仅管理员可见）
 */
const commonQueryColumns = createCommonQueryColumns({
  user: {
    span: { xs: 24, sm: 12, xxl: 12 },
    useRadioGroup: true,
    placeholder: '请选择用户',
    allowSearch: true,
    onChange: handleUserQueryChange,
  },
  category: {
    span: { xs: 24, sm: 12, xxl: 12 },
    useRadioGroup: true,
    onChange: handleCategoryQueryChange,
  },
  subject: {
    span: { xs: 24, sm: 24, xxl: 24 },
    useRadioGroup: true,
    onChange: handleSubjectQueryChange,
  },
  tag: {
    span: { xs: 24, sm: 24, xxl: 24 },
    useRadioGroup: true,
    onChange: handleTagQueryChange,
  },
  paymentMethod: {
    span: { xs: 24, sm: 24, xxl: 24 },
    useRadioGroup: true,
    onChange: handlePaymentMethodQueryChange,
  },
  paymentAccount: {
    span: { xs: 24, sm: 24, xxl: 24 },
    useRadioGroup: true,
    onChange: handlePaymentAccountQueryChange,
  },
  // isNecessary: {
    // span: { xs: 24, sm: 8, xxl: 8 },
    // useRadioGroup: true,
    // onChange: handleIsNecessaryQueryChange,
  // },
  isReimburseOther: {
    span: { xs: 24, sm: 8, xxl: 8 },
    useRadioGroup: true,
    onChange: handleIsReimburseOtherQueryChange,
  },
  isAdvance: {
    span: { xs: 24, sm: 8, xxl: 8 },
    useRadioGroup: true,
    onChange: handleIsAdvanceQueryChange,
  },
})

const queryFormColumns: ColumnItem[] = reactive([
  {
    label: '统计口径',
    field: 'statisticsScope',
    span: { xs: 24, sm: 24, xxl: 24 },
  },
  {
    label: '时间范围',
    field: 'timeFilter',
    span: { xs: 24, sm: 24, xxl: 24 },
  },
  {
    label: '排序方式',
    field: 'sortMode',
    span: { xs: 24, sm: 8, xxl: 8 },
    type: 'radio-group',
    props: {
      options: detailSortModeOptions,
      placeholder: '请选择排序方式',
      allowClear: false,
      onChange: handleSortModeChange,
    },
  },
  {
    type: 'input',
    label: '明细名称',
    field: 'name',
    span: { xs: 24, sm: 8, xxl: 8 },
    props: {
      placeholder: '请输入明细名称',
    },
  },
  // 备注模糊查询（仅明细管理独有）
  {
    label: '备注',
    field: 'remark',
    type: 'input',
    span: { xs: 24, sm: 8, xxl: 8 },
    props: { placeholder: '备注关键字搜索', allowClear: true },
  },
  commonQueryColumns.userColumn,
  commonQueryColumns.categoryColumn,
  commonQueryColumns.subjectColumn,
  commonQueryColumns.tagColumn,
  commonQueryColumns.paymentMethodColumn,
  commonQueryColumns.paymentAccountColumn,
  // commonQueryColumns.isNecessaryColumn,
  commonQueryColumns.isAdvanceColumn,
  commonQueryColumns.isReimburseOtherColumn,
  {
    label: '是否隐藏',
    field: 'hidden',
    span: { xs: 24, sm: 24, xxl: 24 },
    show: () => isAdmin.value,
    type: 'radio-group',
    props: {
      options: [
        { label: '全部', value: '' },
        { label: '正常', value: 0 },
        { label: '隐藏', value: 1 },
      ],
      placeholder: '请选择',
      allowClear: true,
      onChange: handleHiddenQueryChange,
    },
  },
])

/**
 * 搜索区会带上仅供前端展示的 sortMode 字段，这里统一在请求前剔除。
 */
const buildDetailQuery = () => {
  const query = {
    ...queryForm,
    sort: [...queryForm.sort],
    privacyMode: privacyStore.isPrivacyMode,
  }
  delete (query as typeof query & { sortMode?: DetailSortMode }).sortMode
  if (!query.id) {
    delete (query as typeof query & { id?: string }).id
  }
  // if (query.isNecessary !== '' && query.isNecessary !== null && query.isNecessary !== undefined) {
    // query.isNecessary = Number(query.isNecessary)
  // } else {
    // delete (query as typeof query & { isNecessary?: string | number }).isNecessary
  // }
  if (query.isReimburseOther !== '' && query.isReimburseOther !== null && query.isReimburseOther !== undefined) {
    query.isReimburseOther = Number(query.isReimburseOther)
  } else {
    delete (query as typeof query & { isReimburseOther?: string | number }).isReimburseOther
  }
  if (query.isAdvance !== '' && query.isAdvance !== null && query.isAdvance !== undefined) {
    query.isAdvance = Number(query.isAdvance)
  } else {
    delete (query as typeof query & { isAdvance?: string | number }).isAdvance
  }
  if (query.isReimbursed !== '' && query.isReimbursed !== null && query.isReimbursed !== undefined) {
    query.isReimbursed = Number(query.isReimbursed)
  } else {
    delete (query as typeof query & { isReimbursed?: string | number }).isReimbursed
  }
  if (query.tagId === DETAIL_UNSELECTED_TAG_VALUE) {
    query.unselectedTagOnly = true
    delete (query as typeof query & { tagId?: string }).tagId
  } else {
    query.unselectedTagOnly = false
  }
  if (query.statisticsScope === 'FAMILY_EXTERNAL') {
    delete (query as typeof query & { userId?: string }).userId
    if (!query.familyMemberIds?.length && userOptions.value.length) {
      query.familyMemberIds = userOptions.value.map((item) => String(item.value))
    }
  } else {
    delete (query as typeof query & { familyMemberIds?: string[] }).familyMemberIds
  }
  return query
}

const {
  tableData: dataList,
  loading,
  pagination,
  search,
  handleDelete,
} = useTable(
  (page) => {
    const query = buildDetailQuery()
    if (detailQueryMode.pageMode) {
      return listDetail({ ...query, ...page })
    }
    return listDetailAll(query)
  },
  {
    immediate: false,
    paginationOption: isMobile() ? { defaultPageSize: 50 } : undefined,
  },
)

const tablePagination = computed(() => (detailQueryMode.pageMode ? pagination : false))
const currentTableOffset = computed(() => (detailQueryMode.pageMode ? (pagination.current - 1) * pagination.pageSize : 0))

/**
 * 统计数据
 *
 * @author Wangsongsong
 * @date 2026-03-19
 * @update 2026-07-08 @Wangsongsong
 * @desc 补齐实际统计与总条数字段，保证接口失败时仍有完整兜底结构
 */
const createDefaultStatistics = (): DetailStatisticsResp => ({
  actualTotalExpense: 0,
  actualTotalIncome: 0,
  actualNetIncome: 0,
  actualTotalCount: 0,
  totalExpense: 0,
  totalIncome: 0,
  netIncome: 0,
  totalCount: 0,
  externalTotalExpense: 0,
  externalTotalIncome: 0,
  externalBalance: 0,
  externalRecordCount: 0,
})

const statistics = ref(createDefaultStatistics())

/**
 * 查询当前筛选结果是否超过阈值。
 *
 * 小于等于阈值时前端直接改走全量接口，减少用户翻页成本。
 */
const loadDetailQueryMode = async () => {
  const { data } = await getDetailQueryMode(buildDetailQuery())
  detailQueryMode.total = data.total
  detailQueryMode.threshold = data.threshold
  detailQueryMode.pageMode = data.pageMode
}

/**
 * 加载统计数据
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
const loadStatistics = async () => {
  try {
    const { data } = await getDetailStatistics(buildDetailQuery())
    statistics.value = { ...createDefaultStatistics(), ...data }
  } catch {
    // 加载失败不影响列表展示
    statistics.value = createDefaultStatistics()
  }
}

/**
 * 统一的查询方法，同时加载列表和统计数据
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
async function searchMethod() {
  await loadDetailQueryMode()
  await Promise.all([search(), loadStatistics()])
}

/** 表格引用 */
const tableRef = ref()

const columns = computed<TableInstance['columns']>(() => [
  {
    title: '序号',
    width: 66,
    align: 'center',
    render: ({ rowIndex }) => h('span', {}, rowIndex + 1 + currentTableOffset.value),
    show: false,
  },
  { title: '科目 / 明细', dataIndex: 'subjectDetail', slotName: 'subjectDetail', width: 160, show: true },
  {
    title: '所属用户',
     dataIndex: 'userNickname',
     slotName: 'userNickname',
     width: 90,
     ellipsis: true,
     tooltip: true,
     show: true,
    },
  { title: '分类', dataIndex: 'subjectCategory', slotName: 'subjectCategory', width: 70, align: 'center', show: true },
  { title: '标签', dataIndex: 'tagName', slotName: 'tagName', width: 120, align: 'center', show: true },
  { title: '支付方式', dataIndex: 'paymentMethod', slotName: 'paymentMethod', width: 90, align: 'center', show: true },
  { title: '支付账号', dataIndex: 'paymentAccountName', slotName: 'paymentAccountName', width: 110, align: 'center', show: true },
  {
    title: '金额',
    dataIndex: 'amount',
    slotName: 'amount',
    width: 100,
    align: 'right',
    show: true,
  },
  {
    title: '明细日期',
    dataIndex: 'detailDate',
    slotName: 'detailDate',
    width: 200,
    align: 'center',
    show: true,
  },
  // {
    // title: '必要',
    // dataIndex: 'isNecessary',
    // slotName: 'isNecessary',
    // width: 60,
    // align: 'center',
    // show: true,
  // },
  {
    title: '关联状态',
    dataIndex: 'reimburseStatus',
    slotName: 'reimburseStatus',
    width: 185,
    align: 'center',
    show: true,
  },
  {
    title: '备注',
    dataIndex: 'remark',
    width: 80,
    ellipsis: true,
    tooltip: true,
    show: true,
  },
  ...(canShowHiddenColumn.value
    ? [{
        title: '隐藏',
        dataIndex: 'hidden',
        slotName: 'hidden',
        width: 60,
        align: 'center',
        show: true,
      }]
    : []),
  { title: '创建人', dataIndex: 'createUserString', width: 100, ellipsis: true, tooltip: true, show: false },
  { title: '创建时间', dataIndex: 'createTime', width: 160, show: false },
  { title: '修改人', dataIndex: 'updateUserString', width: 100, ellipsis: true, tooltip: true, show: false },
  { title: '修改时间', dataIndex: 'updateTime', width: 160, show: false },
  {
    title: '操作',
    dataIndex: 'action',
    slotName: 'action',
    width: 180,
    align: 'center',
    fixed: 'right',
    show: has.hasPermOr([
      'bookkeeping:detail:update',
      'bookkeeping:detail:reimburse',
      'bookkeeping:detail:transfer',
      'bookkeeping:detail:delete',
    ]),
  },
])

/** 重置查询条件 */
const reset = () => {
  resetForm()
  ensureFamilyMemberIdsInitialized()
  Object.assign(timePickerState, createDefaultDetailTimePickerState())
  temporaryTagOption.value = null
  searchMethod()
}

/**
 * 删除明细。
 *
 * 删除成功后需要重新同步：
 * 1. 列表数据
 * 2. 统计卡片
 * 3. 是否分页模式
 *
 * 否则当删除后总数跨过分页阈值时，界面状态会和真实数据不一致。
 */
const onDelete = async (record: DetailResp) => {
  const success = await handleDelete(() => deleteDetail(record.id), {
    content: `是否确定删除明细「${record.name}」？`,
    showModal: true,
  })
  if (success) {
    await searchMethod()
  }
  return success
}

const AddModalRef = ref<InstanceType<typeof AddModal>>()
const QuickTransferDrawerRef = ref<InstanceType<typeof QuickTransferDrawer>>()
const InternalTransferModalRef = ref<InstanceType<typeof InternalTransferModal>>()
const RefundLinkModalRef = ref<InstanceType<typeof RefundLinkModal>>()
const ReimburseGroupViewModalRef = ref<InstanceType<typeof ReimburseGroupViewModal>>()
const ReimburseModalRef = ref<InstanceType<typeof ReimburseModal>>()
const LinkAdvanceModalRef = ref<InstanceType<typeof LinkAdvanceModal>>()
// 当前选中用于关联的明细
const currentLinkDetail = ref<DetailResp | null>(null)

interface DetailRowActionItem {
  key: string
  label: string
  status?: 'normal' | 'warning' | 'danger' | 'success'
  onClick: () => void
}

/**
 * 按行状态与权限矩阵动态计算操作列表（严格遵循“≤2 项平铺、>2 项前 2 项平铺 + 其余下拉收纳”规范）。
 */
function buildPermittedRowActions(record: DetailResp): DetailRowActionItem[] {
  const actions: DetailRowActionItem[] = []
  const canEdit = has.hasPermOr(['bookkeeping:detail:update'])
  const canList = has.hasPermOr(['bookkeeping:detail:list'])
  const canReimburse = has.hasPermOr(['bookkeeping:detail:reimburse'])
  const canTransfer = has.hasPermOr(['bookkeeping:detail:transfer'])
  const canRefund = has.hasPermOr(['bookkeeping:detail:refund'])
  const canRemove = has.hasPermOr(['bookkeeping:detail:delete'])

  if (canEdit) {
    actions.push({
      key: 'edit',
      label: '修改',
      onClick: () => onUpdate(record),
    })
  }

  // 主关联动作：报销线与内部转账线严格强互斥，隐藏明细（hidden === 1）不开放跨账户关联
  if (record.linkedDetailId) {
    if (canList) {
      actions.push({
        key: 'viewReimburse',
        label: '查看关联',
        onClick: () => onViewLinkedDetail(record),
      })
    }
  } else if (record.transferId) {
    if (canList) {
      actions.push({
        key: 'viewTransfer',
        label: '查看关联',
        onClick: () => onViewTransfer(record),
      })
    }
  } else if (record.isAdvance === 1) {
    if (canReimburse && record.hidden !== 1 && record.refundStatus !== 'FULL') {
      actions.push({
        key: 'linkReimburse',
        label: '关联报销',
        onClick: () => onLinkReimburse(record),
      })
    }
  } else if (record.isReimburseOther === 1) {
    if (canReimburse && record.hidden !== 1 && !hasActiveRefundRelation(record)) {
      actions.push({
        key: 'linkAdvance',
        label: '关联垫付',
        onClick: () => onLinkAdvance(record),
      })
    }
  } else if (canTransfer && record.hidden !== 1 && !hasActiveRefundRelation(record)) {
    actions.push({
      key: 'linkTransfer',
      label: '关联转账',
      onClick: () => onLinkTransfer(record),
    })
  }

  // 次级退款冲销动作（支持部分退款后再报销，与报销组并存不互斥）
  if (canRefund && canLinkRefundForDetail(record)) {
    actions.push({
      key: 'linkRefund',
      label: '关联退款',
      onClick: () => onLinkRefund(record),
    })
  }
  if (hasActiveRefundRelation(record) && canList) {
    actions.push({
      key: 'viewRefund',
      label: '查看退款',
      onClick: () => onViewRefund(record),
    })
  }
  // 次级解除与删除操作（自动收纳进“更多”下拉菜单）
  if (record.linkedDetailId && canReimburse) {
    actions.push({
      key: 'unlinkReimburse',
      label: '解除报销',
      status: 'warning',
      onClick: () => onUnlink(record),
    })
  }
  if (record.transferId && canTransfer) {
    actions.push({
      key: 'unlinkTransfer',
      label: '解除转账',
      status: 'warning',
      onClick: () => onUnlinkTransfer(record),
    })
  }
  if (canRemove) {
    actions.push({
      key: 'delete',
      label: '删除',
      status: 'danger',
      onClick: () => onDelete(record),
    })
  }
  return actions
}

const getPrimaryRowActions = (record: DetailResp) => buildPermittedRowActions(record).slice(0, 2)
const getMoreRowActions = (record: DetailResp) => buildPermittedRowActions(record).slice(2)

/** 新增 */
const onAdd = () => {
  AddModalRef.value?.onAdd()
}

/** 打开快捷“记转账”双边录入抽屉 */
const onQuickTransfer = () => {
  QuickTransferDrawerRef.value?.open()
}

/** 打开退款冲销关联弹窗 */
async function onLinkRefund(record: DetailResp) {
  currentLinkDetail.value = record
  await nextTick()
  RefundLinkModalRef.value?.open(record)
}

/** 查看已关联退款冲销组详情（支持组内按组解除） */
async function onViewRefund(record: DetailResp) {
  currentLinkDetail.value = record
  await nextTick()
  RefundLinkModalRef.value?.openView(record)
}

/** 打开内部转账关联弹窗 */
async function onLinkTransfer(record: DetailResp) {
  currentLinkDetail.value = record
  await nextTick()
  InternalTransferModalRef.value?.open(record)
}

/** 查看已关联内部转账组详情 */
async function onViewTransfer(record: DetailResp) {
  currentLinkDetail.value = record
  await nextTick()
  InternalTransferModalRef.value?.openView(record)
}

/** 整组解除内部转账关联 */
function onUnlinkTransfer(record: DetailResp) {
  Modal.warning({
    title: '确认解除内部转账关联',
    content: `是否确认解除明细“${record.name}”所属的内部转账关联？解除后双边原始流水均完整保留。`,
    hideCancel: false,
    onBeforeOk: async () => {
      try {
        await unlinkInternalTransfer({ detailId: String(record.id) })
        Message.success('已解除内部转账关联')
        await searchMethod()
        return true
      } catch {
        return false
      }
    },
  })
}

/** 修改 */
const onUpdate = (record: DetailResp) => {
  AddModalRef.value?.onUpdate(record.id)
}

/**
 * 保存成功后刷新列表和统计数据
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
const onSaveSuccess = () => {
  searchMethod()
}

/** 关联报销（垫付方发起） */
async function onLinkReimburse(record: DetailResp) {
  currentLinkDetail.value = record
  // 弹窗由 currentLinkDetail 控制挂载，首次点击时需要等组件 ref 建立后再打开。
  await nextTick()
  ReimburseModalRef.value?.open()
}

/** 关联垫付（报销方发起） */
async function onLinkAdvance(record: DetailResp) {
  currentLinkDetail.value = record
  // 同上，避免首次点击时 ref 仍为空导致用户需要点第二次。
  await nextTick()
  LinkAdvanceModalRef.value?.open()
}

/**
 * 查看关联明细。
 *
 * 这里复用明细页的路由筛选协议，但改为新开标签页，
 * 避免覆盖用户当前正在操作的明细列表页面。
 * 同时额外带上 detailId 精确条件，避免同名、同金额、同日期的记录一起命中。
 */
function onViewLinkedDetail(record: DetailResp) {
  if (record.reimburseGroupId || record.linkedDetailId) {
    ReimburseGroupViewModalRef.value?.open(record)
    return
  }
  Message.warning('当前关联明细暂不可查看')
}

/** 关联明细摘要 */
function formatLinkedDetailSummary(record: DetailResp) {
  const summary = [
    record.linkedDetailName ? `关联明细：${record.linkedDetailName}` : '',
    record.linkedDetailAmount != null ? `金额：${Math.abs(record.linkedDetailAmount).toFixed(2)}` : '',
    record.linkedDetailDate ? `日期：${record.linkedDetailDate}` : '',
  ].filter(Boolean)
  return summary.length ? summary.join(' | ') : '已关联明细'
}

/** 解除关联 */
async function onUnlink(record: DetailResp) {
  Modal.warning({
    title: '确认解除关联',
    content: `是否确认解除明细“${record.name}”的报销关联？`,
    hideCancel: false,
    onBeforeOk: async () => {
      try {
        await unlinkReimburse({ detailId: String(record.id) })
        Message.success('已解除关联')
        await searchMethod()
        return true
      } catch {
        return false
      }
    },
  })
}

/** 关联成功回调 */
function onLinkSuccess() {
  searchMethod()
}

// ==================== 隐私模式相关 ====================

/** 版权区域点击计数器 */
let footerClickCount = 0
let footerClickTimer: ReturnType<typeof setTimeout> | null = null

/** 密码验证弹窗 */
const verifyModalVisible = ref(false)
const verifyPassword = ref('')

/** 首次设置密码弹窗 */
const setupModalVisible = ref(false)
const setupForm = reactive({ password: '', confirmPassword: '' })

/**
 * 检查是否已设置隐私密码，决定弹出验证还是设置弹窗
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
const checkAndShowPasswordModal = async () => {
  try {
    const { data } = await getPrivacyConfig()
    privacyStore.syncExpireMinutes(data.expireMinutes)
    if (data.hasPassword) {
      verifyPassword.value = ''
      verifyModalVisible.value = true
    } else {
      setupForm.password = ''
      setupForm.confirmPassword = ''
      setupModalVisible.value = true
    }
  } catch {
    Message.error('检查密码状态失败')
  }
}

/**
 * 验证隐私密码
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
const onVerifyPassword = async () => {
  if (!verifyPassword.value) {
    Message.warning('请输入密码')
    return false
  }
  try {
    const { data } = await verifyPrivacyPassword({ password: verifyPassword.value })
    if (data.verified) {
      const { data: config } = await getPrivacyConfig()
      privacyStore.syncExpireMinutes(config.expireMinutes)
      privacyStore.enterPrivacyMode(config.expireMinutes)
      Message.success('已进入隐私模式')
      verifyPassword.value = ''
      return true
    } else {
      Message.error('密码错误')
      return false
    }
  } catch {
    Message.error('验证失败')
    return false
  }
}

/**
 * 首次设置隐私密码
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
const onSetupPassword = async () => {
  if (!setupForm.password) {
    Message.warning('请输入密码')
    return false
  }
  if (setupForm.password.length < 4) {
    Message.warning('密码长度不能少于4位')
    return false
  }
  if (setupForm.password !== setupForm.confirmPassword) {
    Message.warning('两次输入的密码不一致')
    return false
  }
  try {
    await setPrivacyPassword({ password: setupForm.password })
    const { data } = await getPrivacyConfig()
    privacyStore.syncExpireMinutes(data.expireMinutes)
    privacyStore.enterPrivacyMode(data.expireMinutes)
    Message.success('密码设置成功，已进入隐私模式')
    return true
  } catch {
    Message.error('设置密码失败')
    return false
  }
}

/**
 * 退出隐私模式
 *
 * @author Wangsongsong
 * @date 2026-03-19
 */
const onExitPrivacy = () => {
  privacyStore.exitPrivacyMode()
  Message.success('已退出隐私模式')
}

/**
 * 页脚版权区域点击事件（通过 mitt 监听）
 *
 * 连续点击 3 次触发隐私模式入口
 *
 * @author Wangsongsong
 * @date 2026-03-19
 * @update 2026-03-19 @Wangsongsong
 * @desc 改为监听 GiFooter 的 mitt 事件，用底部版权区域作为隐蔽入口
 */
const onFooterClick = () => {
  if (!hasHidePermission.value) return
  footerClickCount++
  if (footerClickTimer) clearTimeout(footerClickTimer)
  footerClickTimer = setTimeout(() => {
    footerClickCount = 0
  }, 2000)
  if (footerClickCount >= 3) {
    footerClickCount = 0
    if (footerClickTimer) clearTimeout(footerClickTimer)
    if (privacyStore.isPrivacyMode) {
      Message.info('当前已在隐私模式')
      return
    }
    checkAndShowPasswordModal()
  }
}

/**
 * 隐私模式状态变化后立即重刷列表和统计。
 *
 * 这样无论是手动进入 / 退出，还是停留超时后自动失效，
 * 页面都不会继续残留旧口径下的隐藏数据。
 */
watch(
  () => privacyStore.isPrivacyMode,
  () => {
    void searchMethod()
  },
)

watch(
  () => route.fullPath,
  () => {
    void (async () => {
      const applied = await applyDetailRouteQuery()
      if (applied) {
        await searchMethod()
      }
    })()
  },
)

onMounted(async () => {
  if (isMobile()) {
    setTimeout(() => {
      tableRef.value?.toggleFullscreen?.()
    }, 100)
  }
  mittBus.on('footer-click', onFooterClick)
  await loadCommonFilterOptions()
  ensureFamilyMemberIdsInitialized()
  await applyDetailRouteQuery()
  // 初始加载数据和统计
  await searchMethod()
})

onUnmounted(() => {
  mittBus.off('footer-click', onFooterClick)
})
</script>

<style scoped lang="scss">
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

/** 自定义范围选择器比默认全宽更短，避免在桌面端挤占过多横向空间。 */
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

// 统计数据样式
.statistics-container {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  margin-right: 12px;

  .statistics-row {
    display: flex;
    align-items: center;
    gap: 16px;
    white-space: nowrap;

    &.actual {
      .statistics-row-title {
        color: var(--color-white);
        background: var(--color-primary-light-4);
      }
    }

    &.external {
      .statistics-row-title {
        color: var(--color-white);
        background: rgb(var(--arcoblue-6));
      }
    }

    &.total {
      opacity: 0.86;
    }
  }

  .statistics-row-title {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 38px;
    height: 22px;
    padding: 0 8px;
    border-radius: 999px;
    color: var(--color-text-2);
    background: var(--color-fill-2);
    font-size: 12px;
    font-weight: 600;
  }

  .statistics-item {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 14px;
    font-weight: 500;

    .label {
      color: var(--color-text-2);
    }

    .value {
      font-size: 16px;
      font-weight: 600;
    }

    &.expense .value {
      color: var(--amount-expense-primary);
    }

    &.income .value {
      color: var(--amount-income-primary);
    }

    &.count .value {
      color: var(--color-text-1);
    }
  }
}

.subject-query-radio-scroll {
  width: 100%;
  overflow: visible;

  :deep(.arco-radio-group) {
    display: flex;
    flex-wrap: wrap;
    width: 100%;
  }

  :deep(.arco-radio) {
    flex: 0 0 auto;
    margin-right: 16px;
    margin-bottom: 8px;
    white-space: nowrap;
  }

  :deep(.arco-radio-label) {
    white-space: nowrap;
  }
}

.detail-date-inline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 100%;
  white-space: nowrap;
}

.detail-date-inline__text {
  color: var(--color-text-1);
  font-weight: 600;
}

.detail-tag-empty {
  color: var(--color-text-3);
  font-size: 12px;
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

  .statistics-container {
    gap: 10px;
    margin-right: 0;

    .statistics-row {
      flex-wrap: wrap;
      gap: 10px;
      white-space: normal;
    }
  }
}

.tag-deleted {
  text-decoration: line-through;
  opacity: 0.6;
}

.scope-query-panel {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  width: 100%;

  &__members {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 2px 10px;
    border-radius: 6px;
    background: var(--color-fill-2);
  }

  &__members-label {
    font-size: 13px;
    color: var(--color-text-2);
    font-weight: 500;
  }
}

.exclude-filter-switch {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: 4px;

  &__label {
    font-size: 13px;
    color: var(--color-text-2);
  }
}

:deep(.is-scope-excluded-row) {
  opacity: 0.62;
}

.dropdown-action--warning {
  color: rgb(var(--orange-6));
}

.dropdown-action--danger {
  color: rgb(var(--red-6));
}

.detail-amount-cell {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
}

.detail-amount-net-hint {
  font-size: 11px;
  line-height: 1.2;
  color: rgb(var(--orangered-6));
  font-weight: 500;
  white-space: nowrap;
}
</style>

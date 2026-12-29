<template>
  <a-modal
    v-model:visible="visible"
    title="报销关联组详情"
    :fullscreen="isMobile()"
    :width="!isMobile() ? 820 : undefined"
    :footer="false"
    :class="{ 'mobile-modal': isMobile() }"
    unmount-on-close
  >
    <a-spin :loading="loading" style="width: 100%">
      <template v-if="group">
        <a-descriptions :column="isMobile() ? 1 : 3" size="medium" bordered title="报销结算概览">
          <a-descriptions-item label="报销总净额">
            <strong class="amount-highlight">¥{{ formatAmount(group.totalAmount, { abs: true }) }}</strong>
          </a-descriptions-item>
          <a-descriptions-item label="垫付 -> 报销方">
            {{ group.advanceUserNickname }} -> {{ group.reimburseUserNickname }}
          </a-descriptions-item>
          <a-descriptions-item label="结算日期">{{ group.reimburseDate || '--' }}</a-descriptions-item>
          <a-descriptions-item v-if="group.remark" label="备注" :span="isMobile() ? 1 : 3">
            {{ group.remark }}
          </a-descriptions-item>
        </a-descriptions>

        <div class="group-section">
          <div class="group-section__header">
            <a-tag color="orange" size="small">垫付方明细</a-tag>
            <span class="group-section__sub">共 {{ advanceItems.length }} 笔</span>
          </div>
          <a-table :data="advanceItems" :pagination="false" row-key="id" size="small">
            <template #columns>
              <a-table-column title="日期" data-index="detailDate" :width="110" />
              <a-table-column title="科目" data-index="subjectName" :width="100" ellipsis />
              <a-table-column title="明细名称" data-index="detailName" ellipsis tooltip />
              <a-table-column title="原始金额" :width="100" align="right">
                <template #cell="{ record }">-{{ formatAmount(record.rawAmount, { abs: true }) }}</template>
              </a-table-column>
              <a-table-column title="已退冲销" :width="100" align="right">
                <template #cell="{ record }">
                  <span v-if="toCents(record.refundedAmount) > 0n" class="text-refund">
                    +{{ formatAmount(record.refundedAmount, { abs: true }) }}
                  </span>
                  <span v-else class="text-muted">--</span>
                </template>
              </a-table-column>
              <a-table-column title="报销净额" :width="105" align="right">
                <template #cell="{ record }">
                  <strong class="text-expense">¥{{ formatAmount(record.settledAmount, { abs: true }) }}</strong>
                </template>
              </a-table-column>
              <a-table-column v-if="!isMobile()" title="定位" :width="72" align="center">
                <template #cell="{ record }">
                  <a-link @click="openLinkedDetailTab(record)">查看</a-link>
                </template>
              </a-table-column>
            </template>
          </a-table>
        </div>

        <div class="group-section">
          <div class="group-section__header">
            <a-tag color="arcoblue" size="small">报销承担方明细</a-tag>
            <span class="group-section__sub">共 {{ reimburseItems.length }} 笔</span>
          </div>
          <a-table :data="reimburseItems" :pagination="false" row-key="id" size="small">
            <template #columns>
              <a-table-column title="账户" data-index="userNickname" :width="90" />
              <a-table-column title="日期" data-index="detailDate" :width="110" />
              <a-table-column title="科目" data-index="subjectName" :width="100" ellipsis />
              <a-table-column title="明细名称" data-index="detailName" ellipsis tooltip />
              <a-table-column title="报销金额" :width="110" align="right">
                <template #cell="{ record }">
                  <strong class="text-expense">-{{ formatAmount(record.settledAmount, { abs: true }) }}</strong>
                </template>
              </a-table-column>
              <a-table-column v-if="!isMobile()" title="定位" :width="72" align="center">
                <template #cell="{ record }">
                  <a-link @click="openLinkedDetailTab(record)">查看</a-link>
                </template>
              </a-table-column>
            </template>
          </a-table>
        </div>

        <div class="group-footer">
          <a-space>
            <a-button
              v-permission="['bookkeeping:detail:reimburse']"
              status="warning"
              :loading="unlinking"
              @click="handleUnlink"
            >
              整组解除报销关联
            </a-button>
            <a-button @click="visible = false">关闭</a-button>
          </a-space>
        </div>
      </template>
      <a-empty v-else description="未查询到有效的报销关联组" />
    </a-spin>
  </a-modal>
</template>

<script setup lang="ts">
/**
 * 1:1 / M:1 / 1:N 报销关联组详情查看与整组解绑弹窗
 *
 * @author Wangsongsong
 * @date 2026-12-29
 */
import { Message, Modal } from '@arco-design/web-vue'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { getReimburseGroupByDetailId, unlinkReimburse } from '@/apis/bookkeeping/detail'
import type { DetailResp, ReimburseGroupItemResp, ReimburseGroupResp } from '@/apis/bookkeeping/type'
import { formatAmount, toCents } from '@/utils/amountDecimal'
import { isMobile } from '@/utils'

const emit = defineEmits<{
  (e: 'unlink-success'): void
}>()

const router = useRouter()
const visible = ref(false)
const loading = ref(false)
const unlinking = ref(false)
const activeDetail = ref<DetailResp | null>(null)
const group = ref<ReimburseGroupResp | null>(null)

const advanceItems = computed(() =>
  (group.value?.items ?? []).filter((item) => item.itemRole === 'ADVANCE'),
)
const reimburseItems = computed(() =>
  (group.value?.items ?? []).filter((item) => item.itemRole === 'REIMBURSE'),
)

const openLinkedDetailTab = (item: ReimburseGroupItemResp) => {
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

const handleUnlink = () => {
  if (!activeDetail.value?.id) return
  Modal.warning({
    title: '确认整组解除报销关联',
    content: '解除后组内垫付明细将恢复为待报销、报销单恢复为待关联，已有退款冲销保持不变。是否确认解除？',
    hideCancel: false,
    onBeforeOk: async () => {
      unlinking.value = true
      try {
        await unlinkReimburse({ detailId: String(activeDetail.value!.id) })
        Message.success('已整组解除报销关联')
        visible.value = false
        emit('unlink-success')
        return true
      } catch {
        return false
      } finally {
        unlinking.value = false
      }
    },
  })
}

const open = async (detail: DetailResp) => {
  activeDetail.value = detail
  group.value = null
  visible.value = true
  loading.value = true
  try {
    const { data } = await getReimburseGroupByDetailId(detail.id)
    group.value = data
  } finally {
    loading.value = false
  }
}

const openView = open

defineExpose({ open, openView })
</script>

<style scoped lang="scss">
.amount-highlight {
  font-size: 16px;
  color: rgb(var(--primary-6));
}

.group-section {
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

.group-footer {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}

.text-refund {
  color: rgb(var(--red-6));
  font-weight: 600;
}

.text-expense {
  color: rgb(var(--green-6));
}

.text-muted {
  color: var(--color-text-4);
}

.mobile-modal {
  :deep(.arco-modal-body) {
    padding: 8px 12px;
  }
}
</style>

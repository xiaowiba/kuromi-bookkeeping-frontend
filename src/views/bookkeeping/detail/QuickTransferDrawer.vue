<template>
  <a-drawer
    v-model:visible="visible"
    title="快捷记转账（自动生成双边流水并关联）"
    :width="width >= 620 ? 620 : '100%'"
    :mask-closable="false"
    :class="{ 'mobile-modal': isMobile() }"
    unmount-on-close
    @before-ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-alert type="info" show-icon style="margin-bottom: 14px">
      一次录入动态转账金额，系统将在同一事务内自动为转出方生成支出流水、为转入方生成收入流水，并完成内部转账关联。
    </a-alert>

    <a-form
      ref="formRef"
      :model="form"
      :rules="rules"
      :layout="isMobile() ? 'vertical' : 'horizontal'"
      size="large"
      auto-label-width
    >
      <a-divider orientation="left">公共转账信息</a-divider>

      <a-form-item field="amount" label="转账金额">
        <a-input-number
          v-model="form.amount"
          :min="0.01"
          :max="99999999"
          :precision="2"
          placeholder="请输入本次转账金额（正数）"
          style="width: 100%"
        >
          <template #prefix>¥</template>
        </a-input-number>
      </a-form-item>

      <a-form-item field="detailDate" label="转账日期">
        <a-date-picker
          v-model="form.detailDate"
          format="YYYY-MM-DD"
          value-format="YYYY-MM-DD"
          :allow-clear="false"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item field="name" label="明细名称">
        <a-input
          v-model="form.name"
          :max-length="100"
          placeholder="例如：12月工资转家庭公户"
          allow-clear
        />
      </a-form-item>

      <a-divider orientation="left">转出方（记支出）</a-divider>

      <a-form-item field="outUserId" label="转出账户">
        <a-radio-group
          v-model="form.outUserId"
          type="button"
          @change="handleOutUserChange"
        >
          <a-radio
            v-for="item in userOptions"
            :key="String(item.value)"
            :value="String(item.value)"
          >
            {{ item.label }}
          </a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item field="outSubjectId" label="转出科目">
        <a-select
          v-model="form.outSubjectId"
          :options="expenseSubjectOptions"
          placeholder="请选择转出支出科目"
          allow-search
          @change="handleOutSubjectChange"
        />
      </a-form-item>

      <a-form-item field="outTagId" label="转出标签">
        <a-select
          v-model="form.outTagId"
          :options="outTagOptions"
          placeholder="不选择标签"
          allow-clear
          :disabled="!form.outSubjectId"
        />
      </a-form-item>

      <a-form-item field="outPaymentMethod" label="转出支付方式">
        <a-select
          v-model="form.outPaymentMethod"
          :options="bk_payment_method"
          placeholder="请选择转出支付方式"
        />
      </a-form-item>

      <a-form-item field="outPaymentAccountId" label="转出支付账号">
        <a-select
          v-model="form.outPaymentAccountId"
          :options="outPaymentAccountOptions"
          placeholder="可选：选择转出支付账号"
          allow-clear
        />
      </a-form-item>

      <a-divider orientation="left">转入方（记收入）</a-divider>

      <a-form-item field="inUserId" label="转入账户">
        <a-radio-group
          v-model="form.inUserId"
          type="button"
          @change="handleInUserChange"
        >
          <a-radio
            v-for="item in inUserOptions"
            :key="String(item.value)"
            :value="String(item.value)"
          >
            {{ item.label }}
          </a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item field="inSubjectId" label="转入科目">
        <a-select
          v-model="form.inSubjectId"
          :options="incomeSubjectOptions"
          placeholder="请选择转入收入科目"
          allow-search
          @change="handleInSubjectChange"
        />
      </a-form-item>

      <a-form-item field="inTagId" label="转入标签">
        <a-select
          v-model="form.inTagId"
          :options="inTagOptions"
          placeholder="不选择标签"
          allow-clear
          :disabled="!form.inSubjectId"
        />
      </a-form-item>

      <a-form-item field="inPaymentMethod" label="转入支付方式">
        <a-select
          v-model="form.inPaymentMethod"
          :options="bk_payment_method"
          placeholder="请选择转入支付方式"
        />
      </a-form-item>

      <a-form-item field="inPaymentAccountId" label="转入支付账号">
        <a-select
          v-model="form.inPaymentAccountId"
          :options="inPaymentAccountOptions"
          placeholder="可选：选择转入支付账号"
          allow-clear
        />
      </a-form-item>

      <a-divider orientation="left">补充说明</a-divider>

      <a-form-item field="remark" label="备注">
        <a-textarea
          v-model="form.remark"
          :max-length="200"
          show-word-limit
          placeholder="可选：填写本次转账备注"
        />
      </a-form-item>
    </a-form>
  </a-drawer>
</template>

<script setup lang="ts">
/**
 * 快捷“记转账”双边流水录入抽屉
 *
 * 因表单包含转出与转入双边共 14 个字段（> 6 个），按前端规范采用 a-drawer 抽屉承载，
 * 并通过 isMobile() 与 .mobile-modal 适配移动端垂直布局与大字号触控。
 *
 * @author Wangsongsong
 * @date 2026-12-25
 */
import dayjs from 'dayjs'
import { useWindowSize } from '@vueuse/core'
import { type FormInstance, Message } from '@arco-design/web-vue'
import { computed, ref } from 'vue'
import { quickCreateInternalTransfer } from '@/apis/bookkeeping/internal-transfer'
import { listPaymentAccount, listMyPaymentAccount } from '@/apis/bookkeeping/payment-account'
import { listSubject } from '@/apis/bookkeeping/subject'
import { listSubjectTagAll } from '@/apis/bookkeeping/subject-tag'
import { useDetailUserOptions } from '../shared/useDetailUserOptions'
import { useResetReactive } from '@/hooks'
import { useDict } from '@/hooks/app'
import { useUserStore } from '@/stores'
import { isMobile } from '@/utils'
import type { LabelValueState } from '@/types/global'

const emit = defineEmits<{
  (e: 'save-success'): void
}>()

const { width } = useWindowSize()
const userStore = useUserStore()
const { bk_payment_method } = useDict('bk_payment_method')
const { userOptions, loadUserOptions } = useDetailUserOptions()

const visible = ref(false)
const formRef = ref<FormInstance>()
const allSubjects = ref<any[]>([])
const outTagOptions = ref<LabelValueState[]>([])
const inTagOptions = ref<LabelValueState[]>([])
const outPaymentAccountOptions = ref<LabelValueState[]>([])
const inPaymentAccountOptions = ref<LabelValueState[]>([])

const [form, resetForm] = useResetReactive({
  outUserId: '',
  outSubjectId: '',
  outTagId: '',
  outPaymentMethod: 'default',
  outPaymentAccountId: '',
  inUserId: '',
  inSubjectId: '',
  inTagId: '',
  inPaymentMethod: 'default',
  inPaymentAccountId: '',
  amount: undefined as number | undefined,
  detailDate: dayjs().format('YYYY-MM-DD'),
  name: '',
  remark: '',
})

const rules = {
  amount: [{ required: true, message: '请输入转账金额' }],
  detailDate: [{ required: true, message: '请选择转账日期' }],
  name: [{ required: true, message: '请输入明细名称' }],
  outUserId: [{ required: true, message: '请选择转出账户' }],
  outSubjectId: [{ required: true, message: '请选择转出支出科目' }],
  outPaymentMethod: [{ required: true, message: '请选择转出支付方式' }],
  inUserId: [{ required: true, message: '请选择转入账户' }],
  inSubjectId: [{ required: true, message: '请选择转入收入科目' }],
  inPaymentMethod: [{ required: true, message: '请选择转入支付方式' }],
}

const inUserOptions = computed(() =>
  userOptions.value.filter((item) => String(item.value) !== String(form.outUserId)),
)

const expenseSubjectOptions = computed<LabelValueState[]>(() =>
  allSubjects.value
    .filter((item) => item.status === 1 && item.category === 'expense')
    .map((item) => ({ label: item.name, value: String(item.id) })),
)

const incomeSubjectOptions = computed<LabelValueState[]>(() =>
  allSubjects.value
    .filter((item) => item.status === 1 && item.category === 'income')
    .map((item) => ({ label: item.name, value: String(item.id) })),
)

/**
 * 加载全部科目列表缓存。
 */
const ensureSubjectsLoaded = async () => {
  if (allSubjects.value.length) return
  const { data } = await listSubject({ sort: ['sort,asc'], page: 1, size: 200 } as any)
  allSubjects.value = data?.list ?? []
}

/**
 * 按科目 ID 加载启用标签选项并返回默认标签 ID。
 */
const fetchTagOptions = async (subjectId: string): Promise<{ options: LabelValueState[]; defaultId: string }> => {
  if (!subjectId) {
    return { options: [], defaultId: '' }
  }
  try {
    const { data } = await listSubjectTagAll({ subjectId })
    const activeTags = (data ?? []).filter((item) => item.status === 1)
    const options = activeTags.map((item) => ({
      label: item.isDefault ? `${item.name}（默认）` : item.name,
      value: String(item.id),
    }))
    const defaultTag = activeTags.find((item) => item.isDefault)
    return {
      options,
      defaultId: defaultTag ? String(defaultTag.id) : '',
    }
  } catch {
    return { options: [], defaultId: '' }
  }
}

/**
 * 按目标用户加载支付账号下拉选项。
 */
const fetchUserPaymentAccounts = async (targetUserId: string): Promise<{ options: LabelValueState[]; defaultId: string }> => {
  if (!targetUserId) {
    return { options: [], defaultId: '' }
  }
  try {
    const isSelf = String(targetUserId) === String(userStore.userInfo.id)
    const response = isSelf
      ? await listMyPaymentAccount()
      : await listPaymentAccount({ userId: targetUserId, page: 1, size: 200 } as any)
    const rawList = isSelf ? response.data ?? [] : (response.data as any)?.list ?? []
    const activeAccounts = rawList.filter((item: any) => item.status === 1)
    const options = activeAccounts.map((item: any) => ({
      label: item.name,
      value: String(item.id),
    }))
    const defaultAcc = activeAccounts.find((item: any) => item.isDefault === 1)
    return {
      options,
      defaultId: defaultAcc ? String(defaultAcc.id) : '',
    }
  } catch {
    return { options: [], defaultId: '' }
  }
}

const handleOutUserChange = async () => {
  if (form.inUserId && String(form.inUserId) === String(form.outUserId)) {
    const nextIn = inUserOptions.value[0]
    form.inUserId = nextIn ? String(nextIn.value) : ''
    if (form.inUserId) {
      await handleInUserChange()
    }
  }
  const { options, defaultId } = await fetchUserPaymentAccounts(form.outUserId)
  outPaymentAccountOptions.value = options
  form.outPaymentAccountId = defaultId
}

const handleInUserChange = async () => {
  const { options, defaultId } = await fetchUserPaymentAccounts(form.inUserId)
  inPaymentAccountOptions.value = options
  form.inPaymentAccountId = defaultId
}

const handleOutSubjectChange = async () => {
  const { options, defaultId } = await fetchTagOptions(form.outSubjectId)
  outTagOptions.value = options
  form.outTagId = defaultId
}

const handleInSubjectChange = async () => {
  const { options, defaultId } = await fetchTagOptions(form.inSubjectId)
  inTagOptions.value = options
  form.inTagId = defaultId
}

/**
 * 打开快捷“记转账”抽屉并初始化智能默认账户与科目。
 */
const open = async () => {
  resetForm()
  form.detailDate = dayjs().format('YYYY-MM-DD')
  visible.value = true

  await Promise.all([loadUserOptions(), ensureSubjectsLoaded()])

  const selfId = String(userStore.userInfo.id ?? '')
  const hasSelfInPool = userOptions.value.some((item) => String(item.value) === selfId)
  form.outUserId = hasSelfInPool
    ? selfId
    : userOptions.value[0]
      ? String(userOptions.value[0].value)
      : ''

  const candidatesIn = userOptions.value.filter(
    (item) => String(item.value) !== String(form.outUserId),
  )
  const familyAcc = candidatesIn.find((item) => String(item.label).includes('家庭'))
  form.inUserId = familyAcc
    ? String(familyAcc.value)
    : candidatesIn[0]
      ? String(candidatesIn[0].value)
      : ''

  // 智能匹配常用转账支出科目（优先“家庭转账”）与转入收入科目（优先“薪资收入”）
  const defaultOutSub =
    expenseSubjectOptions.value.find((item) => String(item.label).includes('转账'))
    ?? expenseSubjectOptions.value[0]
  const defaultInSub =
    incomeSubjectOptions.value.find((item) => String(item.label).includes('薪资'))
    ?? incomeSubjectOptions.value[0]

  form.outSubjectId = defaultOutSub ? String(defaultOutSub.value) : ''
  form.inSubjectId = defaultInSub ? String(defaultInSub.value) : ''

  await Promise.all([
    handleOutUserChange(),
    handleInUserChange(),
    handleOutSubjectChange(),
    handleInSubjectChange(),
  ])
}

const handleCancel = () => {
  formRef.value?.resetFields()
  resetForm()
  visible.value = false
}

/**
 * 提交快捷双边转账创建请求。
 */
const handleSubmit = async () => {
  const errors = await formRef.value?.validate()
  if (errors) return false
  if (String(form.outUserId) === String(form.inUserId)) {
    Message.warning('转出账户与转入账户不能相同')
    return false
  }
  if (!form.amount || form.amount <= 0) {
    Message.warning('转账金额必须大于 0')
    return false
  }
  try {
    await quickCreateInternalTransfer({
      outUserId: form.outUserId,
      outSubjectId: form.outSubjectId,
      outTagId: form.outTagId || null,
      outPaymentMethod: form.outPaymentMethod,
      outPaymentAccountId: form.outPaymentAccountId || null,
      inUserId: form.inUserId,
      inSubjectId: form.inSubjectId,
      inTagId: form.inTagId || null,
      inPaymentMethod: form.inPaymentMethod,
      inPaymentAccountId: form.inPaymentAccountId || null,
      amount: form.amount,
      detailDate: form.detailDate,
      name: form.name.trim(),
      remark: form.remark?.trim() || undefined,
    })
    Message.success('记转账成功，已自动生成双边流水并关联')
    emit('save-success')
    return true
  } catch {
    return false
  }
}

defineExpose({ open })
</script>

<style scoped lang="scss">
.mobile-modal {
  :deep(.arco-drawer-body) {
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

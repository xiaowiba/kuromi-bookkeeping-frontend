<template>
  <div class="detail-form-wrapper" :class="{ 'mobile-modal': isMobile() }">
    <a-alert
      v-if="hasRelationLock"
      class="reimburse-role-lock-alert"
      type="warning"
      show-icon
    >
      {{
        transferId
          ? '该明细已建立内部转账关联，金额、收支分类、所属用户、隐藏状态与报销角色已锁定；如需变更请先解除转账关联。'
          : hasRefundLock
            ? '该明细已建立退款冲销关联，金额、收支分类、所属用户与隐藏状态已锁定；如需变更请先解除退款关联。'
            : '该明细已建立报销关联，金额、收支分类、所属用户、隐藏状态与报销角色已锁定；如需变更请先解除报销关联。'
      }}
    </a-alert>
    <GiForm ref="formRef" v-model="form" :columns="columns" :layout="formLayout" :size="formSize" />
  </div>
</template>

<script setup lang="ts">
/**
 * 明细新增/编辑表单。
 *
 * 集中维护明细字段、分类-科目-标签三级联动、支付账号加载、报销角色互斥和隐私隐藏标记。
 * 弹窗外壳只负责显隐与保存确认，表单自身负责数据准备、校验和提交。
 *
 * @author Wangsongsong
 * @date 2026-07-02
 * @update 2026-07-02 @Wangsongsong
 * @desc 完善明细表单职责说明和关键业务联动注释
 */
import { Message } from '@arco-design/web-vue'
import { computed, reactive, ref, watch } from 'vue'
import { useDetailUserOptions } from '../shared/useDetailUserOptions'
import { addDetail, getDetail, updateDetail } from '@/apis/bookkeeping/detail'
import { listSubject } from '@/apis/bookkeeping/subject'
import { listSubjectTagAll } from '@/apis/bookkeeping/subject-tag'
import { listMyPaymentAccount, listPaymentAccount } from '@/apis/bookkeeping/payment-account'
import { type ColumnItem, GiForm } from '@/components/GiForm'
import { useResetReactive } from '@/hooks'
import { useDict } from '@/hooks/app'
import { usePrivacyStore, useUserStore } from '@/stores'
import type { LabelValueState } from '@/types/global'
import has from '@/utils/has'
import { isMobile } from '@/utils'

const emit = defineEmits<{
  (e: 'save-success'): void
}>()

const userStore = useUserStore()
const privacyStore = usePrivacyStore()
const { bk_subject_category, bk_payment_method, common_yes_no } = useDict(
  'bk_subject_category',
  'bk_payment_method',
  'common_yes_no',
)
const { isAdmin, userOptions, loadUserOptions } = useDetailUserOptions()

/** 表单布局：移动端垂直排列，PC端水平排列 */
const formLayout = computed(() => (isMobile() ? 'vertical' : 'horizontal'))

/** 表单尺寸：移动端大号，PC端大号 */
const formSize = computed(() => (isMobile() ? 'large' : 'large'))

const dataId = ref('')
const isUpdate = computed(() => !!dataId.value)
const formRef = ref<InstanceType<typeof GiForm>>()
const linkedDetailId = ref('')
const transferId = ref('')
const refundStatus = ref('NONE')
const hasRefundLock = computed(() => refundStatus.value === 'PARTIAL' || refundStatus.value === 'FULL')
const userIdDisabled = ref(false)
const amountDisabled = ref(false)
const categoryDisabled = ref(false)
const isAdvanceDisabled = ref(false)
const isReimburseOtherDisabled = ref(false)
const hiddenDisabled = ref(false)

interface AddForUserOptions {
  userId: string | number
  category?: string
  isAdvance?: number
  isReimburseOther?: number
  amount?: number
  name?: string
  detailDate?: string
  remark?: string
  userIdDisabled?: boolean
  amountDisabled?: boolean
  categoryDisabled?: boolean
  isAdvanceDisabled?: boolean
  isReimburseOtherDisabled?: boolean
  hiddenDisabled?: boolean
}

/** 全部科目数据（原始） */
const allSubjects = ref<any[]>([])
/** 当前分类下的科目选项 */
const subjectOptions = ref<LabelValueState[]>([])
/** 当前科目下的标签选项，首项固定为"不选择标签" */
const subjectTagOptions = ref<Array<LabelValueState & { disabled?: boolean }>>([
  { label: '不选择标签', value: '' },
])
/** 当前用户的支付账号选项 */
const paymentAccountOptions = ref<LabelValueState[]>([
  { label: '不选择', value: '' },
])
const yesNoFallbackOptions: LabelValueState[] = [
  { label: '是', value: 1 },
  { label: '否', value: 0 },
]
// const isNecessaryOptions = computed<LabelValueState[]>(() => {
  // const options = common_yes_no.value?.length ? common_yes_no.value : yesNoFallbackOptions
  // return options.map((item) => ({
    // label: String(item.label ?? ''),
    // value: Number(item.value ?? 0),
  // }))
// })
// const necessaryFieldLabel = computed(() => (form.category === 'income' ? '是否必要收入' : '是否必要支出'))

// 报销相关选项（复用 common_yes_no 字典）
const isReimburseOtherOptions = computed<LabelValueState[]>(() => {
  const options = common_yes_no.value?.length ? common_yes_no.value : yesNoFallbackOptions
  return options.map((item) => ({
    label: String(item.label ?? ''),
    value: Number(item.value ?? 0),
  }))
})
const isAdvanceOptions = isReimburseOtherOptions
// 已建立报销关联、内部转账关联或退款冲销关联的明细统一锁定核心关联属性，须先显式解绑后方可变更。
const hasRelationLock = computed(
  () => isUpdate.value && (!!linkedDetailId.value || !!transferId.value || hasRefundLock.value),
)

const [form, resetForm] = useResetReactive({
  detailDate: new Date().toISOString().slice(0, 10),
  category: '',
  paymentMethod: 'default',
  paymentAccountId: '',
  tagId: '',
  // isNecessary: 1,
  isReimburseOther: 0,
  isAdvance: 0,
  hidden: 0,
})

const columns = computed<ColumnItem[]>(() => [
  {
    label: '所属用户',
    field: 'userId',
    type: 'select',
    span: 24,
    required: true,
    show: () => isAdmin.value,
    disabled: () => hasRelationLock.value || userIdDisabled.value,
    props: {
      options: userOptions.value,
      placeholder: '请选择所属用户',
      allowSearch: true,
    },
  },
  {
    label: '分类',
    field: 'category',
    type: 'radio-group',
    span: 24,
    required: true,
    disabled: () => hasRelationLock.value || categoryDisabled.value,
    props: {
      options: bk_subject_category.value,
    },
  },
  {
    label: '所属科目',
    field: 'subjectId',
    type: 'radio-group',
    span: 24,
    required: true,
    props: {
      options: subjectOptions.value,
    },
  },
  {
    label: '所属标签',
    field: 'tagId',
    type: 'radio-group',
    span: 24,
    props: {
      options: subjectTagOptions.value,
    },
    disabled: () => !form.subjectId,
  },
  {
    label: '明细名称',
    field: 'name',
    type: 'input',
    span: 24,
    required: true,
    props: {
      maxLength: 100,
      placeholder: '请输入明细名称',
    },
  },
  {
    label: '金额',
    field: 'amount',
    type: 'input-number',
    span: 24,
    required: true,
    disabled: () => hasRelationLock.value || amountDisabled.value,
    props: {
      min: 0.01,
      precision: 2,
      placeholder: '请输入金额（绝对值）',
    },
  },
  {
    label: '支付方式',
    field: 'paymentMethod',
    type: 'radio-group',
    span: 24,
    required: true,
    props: {
      options: bk_payment_method.value,
    },
  },
  {
    label: '明细日期',
    field: 'detailDate',
    type: 'date-picker',
    span: 24,
    required: true,
  },
  {
    label: '支付账号',
    field: 'paymentAccountId',
    type: 'radio-group',
    span: 24,
    props: {
      options: paymentAccountOptions.value,
    },
  },
  // {
    // label: () => h('span', necessaryFieldLabel.value),
    // field: 'isNecessary',
    // type: 'radio-group',
    // span: 24,
    // props: {
      // options: isNecessaryOptions.value,
    // },
  // },
  // ======== 报销相关字段 ========
  {
    label: '是否报销他人',
    field: 'isReimburseOther',
    type: 'radio-group',
    span: 24,
    show: () => form.category === 'expense',
    disabled: () => hasRelationLock.value || isReimburseOtherDisabled.value,
    props: { options: isReimburseOtherOptions.value },
  },
  // 表单只负责标记当前明细的报销角色；真正的双向关联在列表操作列中完成。
  // 当选择“报销他人”时，垫付字段需要隐藏并由后端兜底清零，避免两个角色同时成立。
  {
    label: '是否垫付',
    field: 'isAdvance',
    type: 'radio-group',
    span: 24,
    show: () => form.category === 'expense' && form.isReimburseOther !== 1,
    disabled: () => hasRelationLock.value || isAdvanceDisabled.value,
    props: { options: isAdvanceOptions.value },
  },
  {
    label: '备注',
    field: 'remark',
    type: 'textarea',
    span: 24,
    props: {
      maxLength: 200,
      showWordLimit: true,
      placeholder: '请输入备注',
    },
  },
  {
    label: '隐藏此笔',
    field: 'hidden',
    type: 'switch',
    span: 24,
    show: () => has.hasPermOr(['bk:hide-target:manage']) && privacyStore.isPrivacyMode && !hiddenDisabled.value,
    disabled: () => hasRelationLock.value || hiddenDisabled.value,
    props: {
      checkedValue: 1,
      uncheckedValue: 0,
    },
  },
])

watch(() => form.category, (val) => {
  if (val) {
    subjectOptions.value = allSubjects.value
      .filter((item: any) => item.category === val)
      .map((item: any) => ({ label: item.name, value: item.id }))
  } else {
    subjectOptions.value = []
  }
  // 切换分类时同时清空科目和标签，保证三级联动口径正确。
  form.subjectId = undefined
  form.tagId = ''
  subjectTagOptions.value = [{ label: '不选择标签', value: '' }]

  // 切换分类时重置报销相关字段
  if (val !== 'expense') {
    form.isReimburseOther = 0
    form.isAdvance = 0
  }
})

/**
 * 加载科目选项。
 *
 * 科目列表在弹窗生命周期内缓存，分类切换时再基于缓存做前端过滤。
 *
 * @author Wangsongsong
 * @date 2026-07-02
 */
const loadSubjectOptions = async () => {
  if (allSubjects.value.length) return
  const { data } = await listSubject({ sort: ['sort,asc'], page: 1, size: 200 } as any)
  allSubjects.value = data.list
}

/**
 * 加载支付账号选项。
 *
 * 管理员为指定用户新增或编辑时按目标用户查询，普通用户只查询自己的账号。
 *
 * @author Wangsongsong
 * @date 2026-07-02
 */
const loadPaymentAccountOptions = async (targetUserId?: string | number) => {
  try {
    const response = targetUserId
      ? await listPaymentAccount({
          userId: String(targetUserId),
          page: 1,
          size: 200,
        } as any)
      : await listMyPaymentAccount()
    const data = targetUserId ? response.data?.list ?? [] : response.data ?? []
    paymentAccountOptions.value = [
      { label: '不选择', value: '' },
      ...(data ?? []).map((item) => ({ label: item.name, value: String(item.id) })),
    ]
    return data ?? []
  } catch {
    paymentAccountOptions.value = [{ label: '不选择', value: '' }]
    return []
  }
}

/**
 * 加载科目标签选项。
 *
 * 编辑历史明细时允许保留当前已选停用标签，避免打开后立即丢失原有关联。
 *
 * @author Wangsongsong
 * @date 2026-07-02
 */
const loadSubjectTagOptions = async (
  subjectId: string | number,
  selectedTagId?: string | number,
) => {
  const keepTagId = String(selectedTagId ?? form.tagId ?? '')
  try {
    const { data } = await listSubjectTagAll({ subjectId: String(subjectId) })
    const tagOptions = (data ?? []).map((item) => {
      const suffixList: string[] = []
      if (item.isDefault) {
        suffixList.push('默认')
      }
      if (item.status === 2) {
        suffixList.push('停用')
      }
      return {
        label: suffixList.length ? `${item.name}（${suffixList.join(' / ')}）` : item.name,
        value: String(item.id),
        disabled: item.status === 2 && String(item.id) !== keepTagId,
      }
    })
    subjectTagOptions.value = [{ label: '不选择标签', value: '' }, ...tagOptions]
    if (!keepTagId) {
      form.tagId = ''
      return
    }
    const exists = tagOptions.some((item) => String(item.value) === keepTagId)
    form.tagId = exists ? keepTagId : ''
  } catch {
    subjectTagOptions.value = [{ label: '不选择标签', value: '' }]
    form.tagId = ''
  }
}

watch(() => form.subjectId, async (subjectId) => {
  if (!subjectId) {
    form.tagId = ''
    subjectTagOptions.value = [{ label: '不选择标签', value: '' }]
    return
  }
  await loadSubjectTagOptions(subjectId, form.tagId)
})

watch(() => form.userId, async (userId) => {
  if (!isAdmin.value || isUpdate.value) {
    return
  }
  if (!userId) {
    paymentAccountOptions.value = [{ label: '不选择', value: '' }]
    form.paymentAccountId = ''
    return
  }
  await loadPaymentAccountOptions(userId)
  form.paymentAccountId = ''
})


watch(() => form.isReimburseOther, (val) => {
  if (val === 1) {
    form.isAdvance = 0
  }
})

/** 重置 */
const reset = () => {
  formRef.value?.formRef?.resetFields()
  resetForm()
  linkedDetailId.value = ''
  transferId.value = ''
  refundStatus.value = 'NONE'
  userIdDisabled.value = false
  amountDisabled.value = false
  categoryDisabled.value = false
  isAdvanceDisabled.value = false
  isReimburseOtherDisabled.value = false
  hiddenDisabled.value = false
  subjectTagOptions.value = [{ label: '不选择标签', value: '' }]
}

/**
 * 校验表单并构造标准明细请求载荷（不直接发起落库，供单事务补增对端并关联等复合接口复用）。
 *
 * @returns 校验通过返回请求载荷对象，校验不通过返回 null
 * @author Wangsongsong
 * @date 2026-12-25
 */
const validateAndBuildPayload = async () => {
  const isInvalid = await formRef.value?.formRef?.validate()
  if (isInvalid) return null
  return {
    userId: form.userId,
    subjectId: form.subjectId,
    tagId: form.tagId ? form.tagId : null,
    name: form.name,
    amount: form.amount,
    detailDate: form.detailDate,
    paymentMethod: form.paymentMethod,
    paymentAccountId: form.paymentAccountId ? form.paymentAccountId : null,
    isReimburseOther: form.category === 'expense' ? Number(form.isReimburseOther ?? 0) : 0,
    isAdvance: (form.category === 'expense' && form.isReimburseOther !== 1) ? Number(form.isAdvance ?? 0) : 0,
    remark: form.remark,
    hidden: hiddenDisabled.value ? 0 : Number(form.hidden ?? 0),
  }
}

/**
 * 保存明细。
 *
 * 提交前统一转换空标签、空支付账号、报销角色和隐藏状态，保证后端收到的字段口径稳定。
 *
 * @author Wangsongsong
 * @date 2026-07-02
 */
const save = async () => {
  try {
    const payload = await validateAndBuildPayload()
    if (!payload) return false
    if (isUpdate.value) {
      await updateDetail(payload, dataId.value)
      Message.success('修改成功')
    } else {
      await addDetail(payload)
      Message.success('新增成功')
    }
    emit('save-success')
    return true
  } catch (error) {
    return false
  }
}

/** 新增 */
const onAdd = async () => {
  reset()
  dataId.value = ''
  const tasks: Promise<any>[] = [loadSubjectOptions()]
  if (!isAdmin.value) {
    tasks.push(loadPaymentAccountOptions())
  }
  if (isAdmin.value) {
    tasks.push(loadUserOptions())
  }
  const [accounts] = await Promise.all(tasks)
  if (!isAdmin.value) {
    form.userId = userStore.userInfo.id
    if (accounts && Array.isArray(accounts)) {
      const defaultAccount = accounts.find((item: any) => item.isDefault === 1)
      if (defaultAccount) {
        form.paymentAccountId = String(defaultAccount.id)
      }
    }
  }
}

/**
 * 为指定用户新增明细。
 *
 * 该入口主要供报销/垫付关联弹窗的右侧快捷新增使用，
 * 可锁定金额、分类和报销角色，避免用户误改关联口径。
 *
 * @author Wangsongsong
 * @date 2026-07-02
 */
const onAddForUser = async (options: AddForUserOptions) => {
  reset()
  dataId.value = ''
  const tasks: Promise<any>[] = [loadSubjectOptions(), loadPaymentAccountOptions(options.userId)]
  if (isAdmin.value) {
    tasks.push(loadUserOptions())
  }
  const [, accounts] = await Promise.all(tasks)

  form.userId = String(options.userId)
  if (accounts && Array.isArray(accounts)) {
    const defaultAccount = accounts.find((item: any) => item.status === 1 && item.isDefault === 1)
    if (defaultAccount) {
      form.paymentAccountId = String(defaultAccount.id)
    }
  }
  form.category = options.category || 'expense'
  await new Promise((resolve) => setTimeout(resolve, 0))
  form.isAdvance = Number(options.isAdvance ?? 0)
  form.isReimburseOther = Number(options.isReimburseOther ?? 0)
  if (options.amount != null) {
    form.amount = options.amount
  }
  if (options.name) {
    form.name = options.name
  }
  if (options.detailDate) {
    form.detailDate = options.detailDate
  }
  if (options.remark !== undefined) {
    form.remark = options.remark
  }
  userIdDisabled.value = !!options.userIdDisabled
  amountDisabled.value = !!options.amountDisabled
  categoryDisabled.value = !!options.categoryDisabled
  isAdvanceDisabled.value = !!options.isAdvanceDisabled
  isReimburseOtherDisabled.value = !!options.isReimburseOtherDisabled
  hiddenDisabled.value = !!options.hiddenDisabled
}

/**
 * 修改明细。
 *
 * 先加载基础选项，再回填详情数据；金额统一取绝对值展示，支出/收入方向由分类和后端字段共同确定。
 *
 * @author Wangsongsong
 * @date 2026-07-02
 */
const onUpdate = async (id: string) => {
  reset()
  dataId.value = id
  const tasks: Promise<any>[] = [loadSubjectOptions()]
  if (isAdmin.value) {
    tasks.push(loadUserOptions())
  }
  await Promise.all(tasks)
  const { data } = await getDetail(id)
  linkedDetailId.value = String(data.linkedDetailId ?? '')
  transferId.value = String(data.transferId ?? '')
  refundStatus.value = String(data.refundStatus ?? 'NONE')
  await loadPaymentAccountOptions(data.userId)
  if (data.amount != null) {
    data.amount = Math.abs(data.amount) as any
  }
  data.paymentMethod = data.paymentMethod || 'default'
  data.paymentAccountId = data.paymentAccountId ? String(data.paymentAccountId) : ''
  data.tagId = data.tagId || ''
  // data.isNecessary = Number(data.isNecessary ?? 1)
  form.category = data.subjectCategory || ''
  await new Promise((resolve) => setTimeout(resolve, 0))
  // const { isReimbursed: _ignoredReimbursed, ...detailForm } = data
  // Object.assign(form, detailForm)
  // 只回填保存所需字段，避免将服务端保留的历史分类带回表单。
  Object.assign(form, {
    userId: data.userId,
    subjectId: data.subjectId,
    tagId: data.tagId,
    name: data.name,
    amount: data.amount,
    detailDate: data.detailDate,
    paymentMethod: data.paymentMethod,
    paymentAccountId: data.paymentAccountId,
    isAdvance: data.isAdvance,
    isReimburseOther: data.isReimburseOther,
    remark: data.remark,
    hidden: data.hidden,
  })
  if (form.subjectId) {
    await loadSubjectTagOptions(form.subjectId, form.tagId)
  }
  if (!isAdmin.value) {
    form.userId = data.userId
  }
}

defineExpose({ onAdd, onAddForUser, onUpdate, save, validateAndBuildPayload, reset })
</script>

<style scoped lang="scss">
.detail-form-wrapper {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.reimburse-role-lock-alert {
  margin-bottom: 4px;
}

.detail-form-wrapper.mobile-modal {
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

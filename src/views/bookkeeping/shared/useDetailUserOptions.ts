/**
 * 明细页与统计页动态家庭成员选项共享逻辑
 *
 * 统一对接后端 /bookkeeping/follow/family-member-options 动态接口：
 * 1. 自动排除超级管理员 admin（is_system = 1）与无关注/无记账活动的闲置默认账号；
 * 2. 零硬编码成员列表或人数，未来新增二胎等家庭成员账号并建立关注后自动纳入全家默认成员池。
 *
 * @author Wangsongsong
 * @date 2026-03-21
 */
import { computed, ref } from 'vue'
import { listFamilyMemberOptions, listFollowUserOptions, listMyFollow } from '@/apis/bookkeeping/follow'
import { useUserStore } from '@/stores'
import type { LabelValueState } from '@/types/global'

/**
 * 按用户 ID 去重并标准化用户选项的值类型为字符串。
 *
 * @param options 原始用户选项列表
 * @returns 去重后的标准化选项列表
 */
const normalizeOptions = (options: LabelValueState[]): LabelValueState[] => {
  const uniqueMap = new Map<string, LabelValueState>()
  options.forEach((item) => {
    if (item?.value === null || item?.value === undefined || item?.value === '') {
      return
    }
    const strValue = String(item.value)
    uniqueMap.set(strValue, {
      ...item,
      value: strValue,
      label: String(item.label ?? strValue),
    })
  })
  return Array.from(uniqueMap.values())
}

export const useDetailUserOptions = () => {
  const userStore = useUserStore()
  const userOptions = ref<LabelValueState[]>([])
  const isAdmin = computed(() => userStore.roles.includes('super_admin'))

  /**
   * 动态加载当前登录账号可见的活跃家庭记账成员列表。
   *
   * @param forceRefresh 是否忽略缓存强制刷新
   * @returns 活跃家庭成员选项列表
   */
  const loadUserOptions = async (forceRefresh = false) => {
    if (!forceRefresh && userOptions.value.length) {
      return userOptions.value
    }

    try {
      const { data } = await listFamilyMemberOptions()
      const normalized = normalizeOptions(data ?? [])
      if (normalized.length) {
        userOptions.value = normalized
        return userOptions.value
      }
    } catch {
      // 动态成员接口异常时平稳降级至兜底查询，确保页面筛选不白屏
    }

    if (isAdmin.value) {
      try {
        const { data } = await listFollowUserOptions()
        userOptions.value = normalizeOptions(data ?? [])
      } catch {
        userOptions.value = []
      }
      return userOptions.value
    }

    const fallbackOptions: LabelValueState[] = userStore.userInfo.id
      ? [{ label: userStore.userInfo.nickname, value: String(userStore.userInfo.id) }]
      : []

    try {
      const { data } = await listMyFollow()
      ;(data ?? []).forEach((item) => {
        fallbackOptions.push({
          label: item.followUserNickname,
          value: String(item.followUserId),
        })
      })
    } catch {
      // 关注列表加载失败时保留本人选项
    }

    userOptions.value = normalizeOptions(fallbackOptions)
    return userOptions.value
  }

  /**
   * 获取动态家庭成员全量默认选中 ID 列表（供 FAMILY_EXTERNAL 口径默认全选使用）。
   */
  const defaultFamilyMemberIds = computed<string[]>(() =>
    userOptions.value.map((item) => String(item.value)),
  )

  return {
    isAdmin,
    userOptions,
    defaultFamilyMemberIds,
    loadUserOptions,
  }
}

<template>
  <div class="mobile-detail-page">
    <section class="mobile-detail-hero">
      <div v-show="false" class="mobile-detail-hero__headline">
        <h1 class="mobile-detail-hero__title">{{ appTitle }}</h1>
        <p class="mobile-detail-hero__subtitle">本月明细 · 轻量记账</p>
      </div>

      <div class="mobile-detail-hero__bar">
        <div class="mobile-detail-hero__chip-group mobile-detail-hero__chip-group--users">
          <button
            type="button"
            class="mobile-detail-hero__chip"
            :class="{ 'is-active': query.statisticsScope === 'FAMILY_EXTERNAL' }"
            @click="handleFamilyExternalMode"
          >
            全家对外
          </button>
          <button
            type="button"
            class="mobile-detail-hero__chip"
            :class="{ 'is-active': query.statisticsScope !== 'FAMILY_EXTERNAL' && !query.userId }"
            @click="handleUserFilterChange('')"
          >
            全部
          </button>
          <button
            type="button"
            class="mobile-detail-hero__chip"
            :class="{ 'is-active': query.statisticsScope !== 'FAMILY_EXTERNAL' && query.userId === currentUserId }"
            @click="handleUserFilterChange(currentUserId)"
          >
            {{ userStore.userInfo.nickname }}
          </button>
          <button
            v-for="item in followUserOptions"
            :key="item.value"
            type="button"
            class="mobile-detail-hero__chip"
            :class="{ 'is-active': query.statisticsScope !== 'FAMILY_EXTERNAL' && String(query.userId) === String(item.value) }"
            @click="handleUserFilterChange(String(item.value))"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <!-- 全家对外模式下动态家庭成员多选胶囊条 -->
      <div
        v-if="query.statisticsScope === 'FAMILY_EXTERNAL' && userOptions.length"
        class="mobile-detail-hero__member-bar"
      >
        <span class="mobile-detail-hero__member-caption">计入成员：</span>
        <button
          v-for="member in userOptions"
          :key="`fam-${member.value}`"
          type="button"
          class="mobile-detail-hero__member-pill"
          :class="{ 'is-selected': query.familyMemberIds.includes(String(member.value)) }"
          @click="toggleFamilyMemberChip(String(member.value))"
        >
          {{ member.label }}
        </button>
      </div>

      <div class="mobile-detail-hero__month-strip">
        <button
          type="button"
          class="mobile-detail-hero__month-nav"
          @click="shiftMonth(-1)"
        >
          上月
        </button>

        <button type="button" class="mobile-detail-hero__month-main" @click="openMonthPicker">
          <span class="mobile-detail-hero__month-text">{{ currentMonthText }}</span>
        </button>

        <button
          type="button"
          class="mobile-detail-hero__month-nav"
          :disabled="isCurrentMonth"
          @click="shiftMonth(1)"
        >
          下月
        </button>

        <div class="mobile-detail-hero__chip-group mobile-detail-hero__chip-group--category mobile-detail-hero__month-category">
          <button
            v-for="item in bkSubjectCategory"
            :key="item.value"
            type="button"
            class="mobile-detail-hero__chip mobile-detail-hero__chip--compact"
            :class="{ 'is-active': query.category === String(item.value) }"
            @click="handleCategoryFilterChange(String(item.value))"
          >
            {{ item.label.slice(0, 1) }}
          </button>
        </div>
      </div>

      <div v-if="loading" class="mobile-detail-hero__summary" role="status" aria-label="统计加载中">
        <div
          v-for="scope in ['actual', 'total']"
          :key="scope"
          class="mobile-detail-hero__summary-row"
          :class="`mobile-detail-hero__summary-row--${scope}`"
          aria-hidden="true"
        >
          <span class="mobile-detail-hero__summary-caption summary-placeholder">&nbsp;</span>
          <div class="mobile-detail-hero__summary-metrics">
            <article v-for="column in 3" :key="column" class="mobile-detail-hero__summary-item">
              <span class="summary-placeholder">&nbsp;</span>
              <strong class="summary-placeholder">&nbsp;</strong>
            </article>
          </div>
        </div>
      </div>
      <div v-else class="mobile-detail-hero__summary">
        <!-- 全家对外口径重点行 -->
        <div
          v-if="query.statisticsScope === 'FAMILY_EXTERNAL'"
          class="mobile-detail-hero__summary-row mobile-detail-hero__summary-row--actual"
        >
          <span class="mobile-detail-hero__summary-caption">
            全家对外 · {{ statistics.externalRecordCount ?? 0 }} 笔
          </span>
          <div class="mobile-detail-hero__summary-metrics">
            <article class="mobile-detail-hero__summary-item">
              <span>收入</span>
              <strong class="is-income">¥{{ formatNumber(statistics.externalTotalIncome ?? 0) }}</strong>
            </article>
            <article class="mobile-detail-hero__summary-item">
              <span>支出</span>
              <strong class="is-expense">¥{{ formatNumber(statistics.externalTotalExpense ?? 0) }}</strong>
            </article>
            <article class="mobile-detail-hero__summary-item">
              <span>结余</span>
              <strong :class="(statistics.externalBalance ?? 0) >= 0 ? 'is-income' : 'is-expense'">
                {{ formatBalanceNumber(statistics.externalBalance ?? 0) }}
              </strong>
            </article>
          </div>
        </div>
        <!-- 实际口径（重点行）：已剔除「已关联报销方的垫付方」明细，反映真实财务数据；条数并入口径标签 -->
        <div
          v-else
          class="mobile-detail-hero__summary-row mobile-detail-hero__summary-row--actual"
        >
          <span class="mobile-detail-hero__summary-caption">实际 · {{ statistics.actualTotalCount }} 笔</span>
          <div class="mobile-detail-hero__summary-metrics">
            <article class="mobile-detail-hero__summary-item">
              <span>收入</span>
              <strong class="is-income">¥{{ formatNumber(statistics.actualTotalIncome) }}</strong>
            </article>
            <article class="mobile-detail-hero__summary-item">
              <span>支出</span>
              <strong class="is-expense">¥{{ formatNumber(statistics.actualTotalExpense) }}</strong>
            </article>
            <article class="mobile-detail-hero__summary-item">
              <span>结余</span>
              <strong :class="statistics.actualNetIncome >= 0 ? 'is-income' : 'is-expense'">
                {{ formatBalanceNumber(statistics.actualNetIncome) }}
              </strong>
            </article>
          </div>
        </div>
        <!-- 全部口径（弱化行）：含垫付/内部划转在内的原始流水口径 -->
        <div class="mobile-detail-hero__summary-row mobile-detail-hero__summary-row--total">
          <span class="mobile-detail-hero__summary-caption">全部 · {{ statistics.totalCount }} 笔</span>
          <div class="mobile-detail-hero__summary-metrics">
            <article class="mobile-detail-hero__summary-item">
              <span>收入</span>
              <strong class="is-income">¥{{ formatNumber(statistics.totalIncome) }}</strong>
            </article>
            <article class="mobile-detail-hero__summary-item">
              <span>支出</span>
              <strong class="is-expense">¥{{ formatNumber(statistics.totalExpense) }}</strong>
            </article>
            <article class="mobile-detail-hero__summary-item">
              <span>结余</span>
              <strong :class="statistics.netIncome >= 0 ? 'is-income' : 'is-expense'">
                {{ formatBalanceNumber(statistics.netIncome) }}
              </strong>
            </article>
          </div>
        </div>
      </div>
    </section>

    <section v-show="false" class="mobile-detail-shortcuts">
      <button type="button" class="mobile-detail-shortcuts__item is-active" @click="loadData">
        <span class="mobile-detail-shortcuts__icon">
          <icon-unordered-list />
        </span>
        <span>明细</span>
      </button>
      <button type="button" class="mobile-detail-shortcuts__item" @click="router.push('/m/report')">
        <span class="mobile-detail-shortcuts__icon">
          <icon-bar-chart />
        </span>
        <span>报表</span>
      </button>
      <button type="button" class="mobile-detail-shortcuts__item" @click="router.push('/m/subject')">
        <span class="mobile-detail-shortcuts__icon">
          <icon-apps />
        </span>
        <span>科目</span>
      </button>
      <button type="button" class="mobile-detail-shortcuts__item" @click="toggleFilterPanel">
        <span class="mobile-detail-shortcuts__icon">
          <icon-search />
        </span>
        <span>筛选</span>
      </button>
    </section>

    <section v-if="filterVisible" class="mobile-detail-filter">
      <div class="mobile-detail-filter__grid">
        <div class="mobile-field">
          <label class="mobile-field__label">记账用户</label>
          <select
            v-model="query.userId"
            class="mobile-select"
            @change="handleFilterPanelUserChange"
          >
            <option value="">全部用户</option>
            <option v-for="item in userOptions" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </div>

        <div class="mobile-field">
          <label class="mobile-field__label">明细名称</label>
          <input
            v-model.trim="query.name"
            class="mobile-input"
            type="text"
            maxlength="100"
            placeholder="输入明细名称关键词"
            @keydown.enter="loadData"
          />
        </div>
      </div>

      <div class="mobile-field">
        <label class="mobile-field__label">分类筛选</label>
        <div class="mobile-detail-filter__chips">
          <button
            type="button"
            class="mobile-chip"
            :class="{ 'is-active': !query.category }"
            @click="query.category = ''"
          >
            全部
          </button>
          <button
            v-for="item in bkSubjectCategory"
            :key="item.value"
            type="button"
            class="mobile-chip"
            :class="{ 'is-active': query.category === String(item.value) }"
            @click="query.category = String(item.value)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <div class="mobile-detail-filter__actions">
        <button type="button" class="mobile-detail-filter__btn is-ghost" @click="resetFilters">
          重置
        </button>
        <button type="button" class="mobile-detail-filter__btn is-primary" @click="loadData">
          应用筛选
        </button>
      </div>
    </section>

    <section class="mobile-detail-ledger">
      <header class="mobile-detail-ledger__header">
        <div class="mobile-detail-ledger__actions">
          <!-- button
            type="button"
            class="mobile-detail-ledger__action"
            :class="{ 'is-warning': filterVisible }"
            @click="toggleFilterPanel"
          >
            {{ filterVisible ? '收起筛选' : '筛选' }}
          </button -->
          <button
            v-if="privacyStore.isPrivacyMode"
            type="button"
            class="mobile-detail-ledger__action is-warning"
            @click="handleExitPrivacy"
          >
            退出
          </button>
          <button
            v-if="query.statisticsScope !== 'LEDGER'"
            type="button"
            class="mobile-detail-ledger__action"
            :class="{ 'is-warning': query.excludeFilteredOut }"
            @click="toggleExcludeFilteredOut"
          >
            {{ query.excludeFilteredOut ? '显示全部' : '隐已抵消' }}
          </button>
          <button type="button" class="mobile-detail-ledger__action" @click="loadData">
            刷新
          </button>
        </div>
      </header>

      <MobilePageSkeleton v-if="loading" variant="detail-list" />

      <div v-else-if="groupedDetails.length" class="mobile-detail-group-list">
        <article v-for="group in groupedDetails" :key="group.date" class="mobile-detail-group">
          <header class="mobile-detail-group__header">
            <div class="mobile-detail-group__date-line">
              <h3 class="mobile-detail-group__title">{{ group.title }}</h3>
              <p class="mobile-detail-group__week">{{ group.weekText }}</p>
            </div>
            <p class="mobile-detail-group__summary" v-html="formatGroupSummary(group)"></p>
          </header>

          <div class="mobile-detail-group__panel">
            <article
              v-for="item in group.items"
              :key="item.id"
              class="mobile-detail-row is-clickable"
              :class="{
                'is-hidden': privacyStore.isPrivacyMode && item.hidden === 1,
                'is-excluded': item.excludedInScope,
              }"
              @click="handleRowClick(item)"
            >
              <div class="mobile-detail-row__content">
                <div class="mobile-detail-row__leading">
                  <h6 class="mobile-detail-row__create__user">{{ item.userNickname }}</h6>
                  <span class="mobile-detail-row__badge" :class="subjectCategoryClass(item.subjectCategory)">
                    <BookkeepingSubjectIcon
                      :icon="item.subjectIcon"
                      mode="mobile"
                      :size="18"
                    />
                  </span>
                </div>
                <div class="mobile-detail-row__body">
                  <h4 class="mobile-detail-row__title">{{ item.name }}</h4>
                  <div class="mobile-detail-row__tag-strip">
                    <t-tag
                      v-if="item.tagName"
                      class="mobile-detail-row__tag"
                      size="small"
                      variant="light"
                      theme="warning"
                    >
                      {{ item.tagName }}
                    </t-tag>
                    <t-tag
                      class="mobile-detail-row__payment-tag"
                      size="small"
                      variant="light"
                      :theme="paymentMethodTheme(item.paymentMethod)"
                    >
                      {{ paymentMethodLabel(item.paymentMethod) }}
                    </t-tag>
                    <t-tag
                      v-if="item.paymentAccountName"
                      class="mobile-detail-row__payment-tag"
                      size="small"
                      :theme="item.paymentAccountDeleted ? 'default' : 'primary'"
                      :variant="item.paymentAccountDeleted ? 'outline' : 'light'"
                    >
                      {{ formatPaymentAccountName(item.paymentAccountName, item.paymentAccountDeleted) }}
                    </t-tag>
                    <!-- <t-tag
                      class="mobile-detail-row__payment-tag"
                      size="small"
                      variant="light"
                      :theme="isNecessaryTheme(item.isNecessary)"
                    >
                      {{ isNecessaryLabel(item.isNecessary) }}
                    </t-tag> -->
                    <t-tag
                      v-for="tag in buildReimburseTags(item)"
                      :key="`${item.id}-${tag.key}`"
                      class="mobile-detail-row__payment-tag"
                      size="small"
                      variant="light"
                      :theme="tag.theme"
                    >
                      {{ tag.label }}
                    </t-tag>
                    <span
                      v-if="privacyStore.isPrivacyMode && item.hidden === 1"
                      class="mobile-detail-row__privacy"
                    >
                      隐
                    </span>
                  </div>
                </div>
              </div>

              <div class="mobile-detail-row__aside">
                <strong
                  class="mobile-detail-row__amount"
                  :class="item.amount >= 0 ? 'is-income' : 'is-expense'"
                >
                  {{ formatListAmount(item.amount) }}
                </strong>
                <span v-if="formatNetAmountHint(item)" class="mobile-detail-row__net-hint">
                  {{ formatNetAmountHint(item) }}
                </span>
              </div>
            </article>
          </div>
        </article>
      </div>

      <div v-else class="mobile-detail-empty">
        <p class="mobile-detail-empty__title">这个月份还没有明细</p>
        <p class="mobile-detail-empty__desc">可以点击底部“记账”，或者切换月份查看历史记录。</p>
      </div>
    </section>

    <button
      v-show="showBackTop"
      type="button"
      class="mobile-detail-back-top"
      @click="handleBackToTop"
    >
      <span class="mobile-detail-back-top__icon">↑</span>
      <span class="mobile-detail-back-top__text">顶部</span>
    </button>

    <t-popup v-model:visible="monthPickerVisible" placement="bottom" destroy-on-close>
      <div class="mobile-month-picker-popup">
        <t-date-time-picker
          :default-value="monthPickerValue"
          title="选择月份"
          format="YYYY-MM"
          mode="month"
          @confirm="handleMonthPickerConfirm"
          @cancel="handleMonthPickerCancel"
        />
      </div>
    </t-popup>

    <t-popup
      v-model:visible="actionPopupVisible"
      placement="bottom"
      :close-btn="true"
      destroy-on-close
    >
      <div class="mobile-bottom-sheet">
        <div class="mobile-bottom-sheet__panel">
          <div class="mobile-bottom-sheet__header">
            <p class="mobile-bottom-sheet__eyebrow">{{ actionSheetEyebrow }}</p>
            <!-- h3 class="mobile-bottom-sheet__title">{{ activeDetail?.name || '当前明细' }}</h3 -->
            <!-- p v-if="activeDetail" class="mobile-bottom-sheet__meta">
              {{ activeDetail.detailDate }}
            </p -->
          </div>

          <div v-if="activeDetail" class="mobile-bottom-sheet__detail-card">
            <div class="mobile-bottom-sheet__detail-row">
              <span>名称</span>
              <strong>{{ activeDetail.name }}</strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>日期</span>
              <strong>{{ activeDetail.detailDate }}</strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>金额</span>
              <strong :class="activeDetail.amount >= 0 ? 'is-income' : 'is-expense'">
                {{ formatListAmount(activeDetail.amount) }}
              </strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>分类</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap">
                <t-tag
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  variant="light"
                  :theme="subjectCategoryTheme(activeDetail.subjectCategory)"
                >
                  {{ subjectCategoryLabel(activeDetail.subjectCategory) }}
                </t-tag>
              </strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>科目</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap">
                <t-tag
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  variant="light"
                  theme="default"
                >
                  {{ activeDetail.subjectName }}
                </t-tag>
              </strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>标签</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap">
                <t-tag
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  variant="light"
                  :theme="activeDetail.tagName ? 'warning' : 'default'"
                >
                  {{ activeDetail.tagName || '未选择' }}
                </t-tag>
              </strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>记账人</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap">
                <t-tag
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  variant="light"
                  theme="primary"
                >
                  {{ activeDetail.userNickname }}
                </t-tag>
              </strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>支付方式</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap">
                <t-tag
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  variant="light"
                  :theme="paymentMethodTheme(activeDetail.paymentMethod)"
                >
                  {{ paymentMethodLabel(activeDetail.paymentMethod) }}
                </t-tag>
              </strong>
            </div>
            <div v-if="activeDetail.paymentAccountName" class="mobile-bottom-sheet__detail-row">
              <span>支付账号</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap">
                <t-tag
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  :theme="activeDetail.paymentAccountDeleted ? 'default' : 'primary'"
                  :variant="activeDetail.paymentAccountDeleted ? 'outline' : 'light'"
                >
                  {{ formatPaymentAccountName(activeDetail.paymentAccountName, activeDetail.paymentAccountDeleted) }}
                </t-tag>
              </strong>
            </div>
            <!-- <div class="mobile-bottom-sheet__detail-row">
              <span>是否必要</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap">
                <t-tag
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  variant="light"
                  :theme="isNecessaryTheme(activeDetail.isNecessary)"
                >
                  {{ isNecessaryLabel(activeDetail.isNecessary) }}
                </t-tag>
              </strong>
            </div> -->
            <div
              v-if="buildReimburseTags(activeDetail).length"
              class="mobile-bottom-sheet__detail-row"
            >
              <span>报销状态</span>
              <strong class="mobile-bottom-sheet__detail-tag-wrap mobile-bottom-sheet__detail-tag-wrap--multi">
                <t-tag
                  v-for="tag in buildReimburseTags(activeDetail)"
                  :key="`popup-${activeDetail.id}-${tag.key}`"
                  class="mobile-bottom-sheet__detail-tag"
                  size="small"
                  variant="light"
                  :theme="tag.theme"
                >
                  {{ tag.label }}
                </t-tag>
              </strong>
            </div>
            <div
              v-if="activeDetail.linkedDetailId"
              class="mobile-bottom-sheet__detail-row"
            >
              <span>关联说明</span>
              <strong class="mobile-bottom-sheet__linked-detail-box">
                <span
                  v-for="item in buildLinkedDetailInfo(activeDetail)"
                  :key="`linked-${activeDetail.id}-${item.key}`"
                  class="mobile-bottom-sheet__linked-detail-item"
                >
                  <i class="mobile-bottom-sheet__linked-detail-label">{{ item.label }}</i>
                  <em class="mobile-bottom-sheet__linked-detail-value">{{ item.value }}</em>
                </span>
              </strong>
            </div>
            <div
              v-if="activeDetail.transferId"
              class="mobile-bottom-sheet__detail-row"
            >
              <span>内部转账</span>
              <strong>{{ activeDetail.transferPeerSummary || '已建立内部转账关联' }}</strong>
            </div>
            <div
              v-if="hasActiveRefundRelation(activeDetail)"
              class="mobile-bottom-sheet__detail-row"
            >
              <span>退款冲销</span>
              <strong>{{ activeDetail.refundPeerSummary || resolveRefundTagMeta(activeDetail)?.label }}</strong>
            </div>
            <div class="mobile-bottom-sheet__detail-row">
              <span>备注</span>
              <strong>{{ activeDetail.remark || '无' }}</strong>
            </div>
          </div>

          <p v-if="activeDetail && !canOperateActiveDetail" class="mobile-bottom-sheet__readonly-tip">
            {{ readonlyTipText }}
          </p>

          <div class="mobile-bottom-sheet__stack">
            <t-button
              v-if="canLinkReimburseActiveDetail"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action"
              @click="handleOpenLinkReimburse"
            >
              关联报销
            </t-button>
            <t-button
              v-if="canLinkAdvanceActiveDetail"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action"
              @click="handleOpenLinkAdvance"
            >
              关联垫付
            </t-button>
            <t-button
              v-if="canLinkRefundActiveDetail"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action"
              @click="handleOpenLinkRefund"
            >
              关联退款
            </t-button>
            <t-button
              v-if="hasActiveRefundRelation(activeDetail)"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action"
              @click="handleOpenViewRefund"
            >
              查看退款
            </t-button>
            <t-button
              v-if="activeDetail?.linkedDetailId"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action"
              @click="handleOpenViewReimburseGroup"
            >
              查看报销组
            </t-button>
            <t-button
              v-if="canLinkTransferActiveDetail"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action"
              @click="handleOpenLinkTransfer"
            >
              关联内部转账
            </t-button>
            <t-button
              v-if="activeDetail?.transferId"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action"
              @click="handleOpenViewTransfer"
            >
              查看转账组
            </t-button>
            <t-button
              v-if="canUnlinkTransferActiveDetail"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action mobile-bottom-sheet__action--danger"
              @click="handleUnlinkActiveTransfer"
            >
              解除转账
            </t-button>
            <t-button
              v-if="canDeleteActiveDetail"
              block
              size="large"
              variant="outline"
              class="mobile-bottom-sheet__action mobile-bottom-sheet__action--danger"
              @click="handleDeleteActiveDetail"
            >
              删除
            </t-button>
            <t-button
              v-if="canEditActiveDetail"
              block
              size="large"
              theme="primary"
              class="mobile-bottom-sheet__action mobile-bottom-sheet__action--primary"
              @click="handleEditActiveDetail"
            >
              修改
            </t-button>
          </div>

          <!-- button type="button" class="mobile-bottom-sheet__cancel" @click="closeActionPopup">
            取消
          </button -->
        </div>
      </div>
    </t-popup>

    <InternalTransferModal
      ref="internalTransferModalRef"
      :source-detail="transferTargetDetail"
      @link-success="loadData"
    />
    <RefundLinkModal
      ref="refundLinkModalRef"
      :source-detail="transferTargetDetail"
      @link-success="loadData"
    />
    <ReimburseGroupViewModal
      ref="reimburseGroupViewModalRef"
      @unlink-success="loadData"
    />
    <ReimburseModal
      v-if="transferTargetDetail"
      ref="reimburseModalRef"
      :source-detail="transferTargetDetail"
      @link-success="loadData"
    />
    <LinkAdvanceModal
      v-if="transferTargetDetail"
      ref="linkAdvanceModalRef"
      :source-detail="transferTargetDetail"
      @link-success="loadData"
    />
  </div>
</template>

<script setup lang="ts">
/**
 * 移动端明细页
 *
 * @author Wangsongsong
 * @date 2026-03-21
 * @update 2026-03-23 @Wangsongsong
 * @desc 调整隐藏明细行的视觉样式，弱化整块底色，改为左侧提示条加轻量渐变遮罩
 * @update 2026-03-23 @Wangsongsong
 * @desc 移动端明细列表的分类圆形徽标改为展示科目图标，保留原有收入/支出配色与圆形样式
 * @update 2026-03-22 @Wangsongsong
 * @desc 移除明细页隐私进入入口，仅保留退出隐私按钮并接入隐私过期校验
 * @update 2026-03-22 @Wangsongsong
 * @desc 接入移动端骨架屏，列表加载态改为 TDesign Skeleton 渐变动效
 * @update 2026-03-22 @Wangsongsong
 * @desc 移动端页面提示统一改为使用 TDesign Toast
 * @update 2026-03-22 @Wangsongsong
 * @desc 接入移动端布局层下拉刷新，页面注册明细数据刷新回调
 * @update 2026-03-22 @Wangsongsong
 * @desc 明细页补充底部安全留白，避免最后一组数据贴近底部导航区域
 * @update 2026-03-22 @Wangsongsong
 * @desc 移除明细页对全局下拉刷新的注册逻辑，保留显式刷新按钮作为唯一刷新入口
 * @update 2026-03-22 @Wangsongsong
 * @desc 为移动端明细页增加 BackTop 回到顶部能力，使用 TDesign half-round 半圆样式
 * @update 2026-03-23 @Wangsongsong
 * @desc 列表与明细操作面板补充支付方式标签展示，不增加移动端支付方式筛选
 * @update 2026-03-23 @Wangsongsong
 * @desc 修复移动端明细页 BackTop 自动识别滚动容器失效的问题，显式绑定页面滚动根节点
 * @update 2026-03-23 @Wangsongsong
 * @desc 改为页面级自管返回顶部按钮，兼容移动端自然滚动场景，稳定控制显隐与回顶行为
 * @update 2026-03-23 @Wangsongsong
 * @desc 下调返回顶部按钮的底部固定位置，避免遮挡明细列表最后一行金额
 * @update 2026-03-23 @Wangsongsong
 * @desc 继续下调返回顶部按钮位置，进一步避开明细列表末尾金额展示区域
 * @update 2026-08-16 @Wangsongsong
 * @desc 统一移动端报销角色和状态标签，垫付方使用待报销/已报销，报销他人方使用待关联/已关联
 * @update 2026-08-24 @Wangsongsong
 * @desc 顶部统计补齐「实际/全部」两组口径：新增实际支出/收入/结余/条数展示，
 *       采用「实际」重点行 + 「全部」弱化行的双行同屏布局，条数并入口径标签
 * @update 2026-08-29 @Wangsongsong
 * @desc 移除明细列表上方重复的年月、分类和条数摘要，保留顶部统计及日期分组信息
 * @update 2026-08-29 @Wangsongsong
 * @desc 移除月份切换按钮内重复的明细条数，并统一压缩三枚月份按钮高度
 * @update 2026-08-29 @Wangsongsong
 * @desc 将支出/收入筛选按钮移动到明细刷新操作行左侧
 * @update 2026-08-29 @Wangsongsong
 * @desc 进一步缩小上月、当前月份和下月按钮的高度，减少顶部区域占用
 * @update 2026-08-29 @Wangsongsong
 * @desc 将支出/收入筛选按钮放回月份查询行最右侧，刷新操作行仅保留刷新相关操作
 */
import { Modal } from '@arco-design/web-vue'
import dayjs from 'dayjs'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import BookkeepingSubjectIcon from '@/components/BookkeepingSubjectIcon/index.vue'
import InternalTransferModal from '@/views/bookkeeping/detail/InternalTransferModal.vue'
import LinkAdvanceModal from '@/views/bookkeeping/detail/LinkAdvanceModal.vue'
import RefundLinkModal from '@/views/bookkeeping/detail/RefundLinkModal.vue'
import ReimburseGroupViewModal from '@/views/bookkeeping/detail/ReimburseGroupViewModal.vue'
import ReimburseModal from '@/views/bookkeeping/detail/ReimburseModal.vue'
import {
  canLinkRefundForDetail,
  formatNetAmountHint,
  hasActiveRefundRelation,
  resolveRefundTagMeta,
} from '@/views/bookkeeping/detail/utils/detailRelationHelper'
import MobilePageSkeleton from '@/views/mobile/components/MobilePageSkeleton.vue'
import { type DetailResp, deleteDetail, getDetailStatistics, listMobileDetail } from '@/apis/bookkeeping/detail'
import { unlinkInternalTransfer } from '@/apis/bookkeeping/internal-transfer'
import type { DetailStatisticsResp, StatisticsScope } from '@/apis/bookkeeping/type'
import { useDict } from '@/hooks/app'
import { useAppStore, usePrivacyStore, useUserStore } from '@/stores'
import { absCents, centsToNumber, toCents } from '@/utils/amountDecimal'
import has from '@/utils/has'
import mittBus from '@/utils/mitt'
import { mobileToast } from '@/utils/mobile-toast'
import { formatPaymentAccountName } from '@/utils/paymentAccountDisplay'
import { useDetailUserOptions } from '@/views/bookkeeping/shared/useDetailUserOptions'

defineOptions({ name: 'MobileBookkeepingDetail' })

interface DetailGroup {
  date: string
  title: string
  weekText: string
  totalExpense: number
  totalIncome: number
  items: DetailResp[]
}

const weekLabelList = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
const numberFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const router = useRouter()
const appStore = useAppStore()
const userStore = useUserStore()
const privacyStore = usePrivacyStore()
const { bk_subject_category: bkSubjectCategory, bk_payment_method: bkPaymentMethod } = useDict('bk_subject_category', 'bk_payment_method')
const { userOptions, loadUserOptions } = useDetailUserOptions()

const loading = ref(false)
const filterVisible = ref(false)
const monthPickerVisible = ref(false)
const monthPickerValue = ref('')
const details = ref<DetailResp[]>([])

/**
 * 构造移动端统计默认结构。
 *
 * 后端 /bookkeeping/detail/statistics 返回「实际」与「全部」两组共 8 个字段，
 * 这里显式声明全部字段并以 0 兜底，用于初始化以及请求失败/字段缺失时的回退，
 * 避免模板取值为 undefined 导致渲染报错。
 *
 * @author Wangsongsong
 * @date 2026-08-24
 */
const createDefaultStatistics = (): DetailStatisticsResp => ({
  // 实际口径：已剔除「已关联报销方的垫付方」明细
  actualTotalExpense: 0,
  actualTotalIncome: 0,
  actualNetIncome: 0,
  actualTotalCount: 0,
  // 全部口径：当前筛选条件下的全部明细
  totalExpense: 0,
  totalIncome: 0,
  netIncome: 0,
  totalCount: 0,
  // 全家对外口径：剔除成员集合内内部转账与重复报销
  externalTotalExpense: 0,
  externalTotalIncome: 0,
  externalBalance: 0,
  externalRecordCount: 0,
})

const statistics = ref(createDefaultStatistics())
const showBackTop = ref(false)
const actionPopupVisible = ref(false)
const activeDetail = ref<DetailResp | null>(null)
const transferTargetDetail = ref<DetailResp | null>(null)
const internalTransferModalRef = ref<InstanceType<typeof InternalTransferModal>>()
const refundLinkModalRef = ref<InstanceType<typeof RefundLinkModal>>()
const reimburseGroupViewModalRef = ref<InstanceType<typeof ReimburseGroupViewModal>>()
const reimburseModalRef = ref<InstanceType<typeof ReimburseModal>>()
const linkAdvanceModalRef = ref<InstanceType<typeof LinkAdvanceModal>>()
const BACK_TOP_VISIBILITY_HEIGHT = 360

const getPageScrollTop = () => {
  return window.pageYOffset
    || document.documentElement.scrollTop
    || document.body.scrollTop
    || 0
}

const syncBackTopVisible = () => {
  showBackTop.value = getPageScrollTop() >= BACK_TOP_VISIBILITY_HEIGHT
}

const handleBackToTop = () => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth',
  })
}

const currentUserId = computed(() => String(userStore.userInfo.id || ''))
const getCurrentMonth = () => dayjs().format('YYYY-MM')

const syncMonthPickerValue = (month: string) => {
  monthPickerValue.value = month || getCurrentMonth()
}

const query = reactive({
  month: getCurrentMonth(),
  category: '',
  userId: currentUserId.value,
  name: '',
  statisticsScope: 'ACTUAL' as StatisticsScope,
  familyMemberIds: [] as string[],
  excludeFilteredOut: false,
})

const resetMonthToCurrent = () => {
  query.month = getCurrentMonth()
  syncMonthPickerValue(query.month)
}

function subjectCategoryLabel(value: string) {
  if (!value) return '全部分类'
  const current = bkSubjectCategory.value.find((item) => String(item.value) === value)
  return current?.label || value
}

const appTitle = computed(() => appStore.getTitle() || '鲨鱼记账')
const followUserOptions = computed(() =>
  userOptions.value.filter((item) => String(item.value) !== String(userStore.userInfo.id)),
)
const isCurrentMonth = computed(() => query.month === getCurrentMonth())
const currentMonthText = computed(() => dayjs(`${query.month}-01`).format('YYYY年M月'))
const canUpdateDetail = computed(() => has.hasPermOr(['bookkeeping:detail:update']))
const canDeleteDetail = computed(() => has.hasPermOr(['bookkeeping:detail:delete']))
const canTransferDetail = computed(() => has.hasPermOr(['bookkeeping:detail:transfer']))
const canRefundDetail = computed(() => has.hasPermOr(['bookkeeping:detail:refund']))
const canReimburseDetail = computed(() => has.hasPermOr(['bookkeeping:detail:reimburse']))
const canEditActiveDetail = computed(() => {
  if (!activeDetail.value) return false
  return canUpdateDetail.value && String(activeDetail.value.userId) === currentUserId.value
})
const canDeleteActiveDetail = computed(() => {
  if (!activeDetail.value) return false
  return canDeleteDetail.value && String(activeDetail.value.userId) === currentUserId.value
})
const canLinkTransferActiveDetail = computed(() => {
  const cur = activeDetail.value
  if (!cur || !canTransferDetail.value) return false
  return (
    !cur.transferId
    && !cur.linkedDetailId
    && !hasActiveRefundRelation(cur)
    && Number(cur.isAdvance) !== 1
    && Number(cur.isReimburseOther) !== 1
    && Number(cur.hidden) !== 1
  )
})
const canLinkReimburseActiveDetail = computed(() => {
  const cur = activeDetail.value
  if (!cur || !canReimburseDetail.value) return false
  return (
    !cur.linkedDetailId
    && !cur.transferId
    && Number(cur.isAdvance) === 1
    && cur.refundStatus !== 'FULL'
    && Number(cur.hidden) !== 1
  )
})
const canLinkAdvanceActiveDetail = computed(() => {
  const cur = activeDetail.value
  if (!cur || !canReimburseDetail.value) return false
  return (
    !cur.linkedDetailId
    && !cur.transferId
    && !hasActiveRefundRelation(cur)
    && Number(cur.isReimburseOther) === 1
    && Number(cur.hidden) !== 1
  )
})
const canLinkRefundActiveDetail = computed(() => {
  const cur = activeDetail.value
  if (!cur || !canRefundDetail.value) return false
  return canLinkRefundForDetail(cur)
})
const canUnlinkTransferActiveDetail = computed(
  () => !!activeDetail.value?.transferId && canTransferDetail.value,
)
const canOperateActiveDetail = computed(
  () =>
    canEditActiveDetail.value
    || canDeleteActiveDetail.value
    || canLinkTransferActiveDetail.value
    || canUnlinkTransferActiveDetail.value
    || canLinkReimburseActiveDetail.value
    || canLinkAdvanceActiveDetail.value
    || canLinkRefundActiveDetail.value
    || hasActiveRefundRelation(activeDetail.value)
    || !!activeDetail.value?.linkedDetailId
    || !!activeDetail.value?.transferId,
)
const actionSheetEyebrow = computed(() => (canOperateActiveDetail.value ? '明细操作' : '明细详情'))
const readonlyTipText = computed(() => {
  if (!activeDetail.value) return ''
  if (String(activeDetail.value.userId) !== currentUserId.value) {
    return '当前明细不属于当前登录用户，编辑与删除仅限本人。'
  }
  return '当前账号没有该明细的编辑或删除权限，仅支持查看。'
})

/**
 * 按日分组并基于 amountDecimal.ts 整数分（BigInt）精确累加当前统计口径下未被抵消的收支小计，
 * 确保每日分组头小计之和 100% 等于顶部当前生效口径月度总收支。
 */
const groupedDetails = computed<DetailGroup[]>(() => {
  const groupMap = new Map<
    string,
    {
      date: string
      title: string
      weekText: string
      expenseCents: bigint
      incomeCents: bigint
      items: DetailResp[]
    }
  >()

  details.value.forEach((item) => {
    const groupKey = item.detailDate
    const currentDate = dayjs(groupKey)
    let group = groupMap.get(groupKey)

    if (!group) {
      group = {
        date: groupKey,
        title: currentDate.format('MM月DD日'),
        weekText: weekLabelList[currentDate.day()],
        expenseCents: 0n,
        incomeCents: 0n,
        items: [],
      }
      groupMap.set(groupKey, group)
    }

    if (!item.excludedInScope) {
      const effectiveVal = query.statisticsScope !== 'LEDGER'
        && item.effectiveNetAmount !== undefined
        && item.effectiveNetAmount !== null
        ? item.effectiveNetAmount
        : item.amount
      const signedCents = toCents(effectiveVal)
      if (signedCents < 0n) {
        group.expenseCents += absCents(signedCents)
      } else if (signedCents > 0n) {
        group.incomeCents += signedCents
      }
    }
    group.items.push(item)
  })

  return Array.from(groupMap.values()).map((g) => ({
    date: g.date,
    title: g.title,
    weekText: g.weekText,
    totalExpense: centsToNumber(g.expenseCents),
    totalIncome: centsToNumber(g.incomeCents),
    items: g.items,
  }))
})

const buildMobileDetailPayload = () => {
  const payload: Record<string, any> = {
    month: query.month,
    category: query.category || undefined,
    name: query.name || undefined,
    statisticsScope: query.statisticsScope,
    excludeFilteredOut: query.excludeFilteredOut,
    sort: ['detailDate,desc', 'id,desc'],
    privacyMode: privacyStore.isPrivacyMode,
  }
  if (query.statisticsScope === 'FAMILY_EXTERNAL') {
    payload.familyMemberIds = query.familyMemberIds.length
      ? query.familyMemberIds
      : userOptions.value.map((item) => String(item.value))
  } else if (query.userId) {
    payload.userId = query.userId
  }
  return payload
}

const loadData = async () => {
  loading.value = true
  try {
    privacyStore.ensureValid()
    const requestPayload = buildMobileDetailPayload() as any
    const [detailRes, statisticsRes] = await Promise.all([
      listMobileDetail(requestPayload),
      getDetailStatistics(requestPayload),
    ])

    details.value = detailRes.data
    // 与默认结构合并，避免后端个别字段缺失时模板取值为 undefined
    statistics.value = { ...createDefaultStatistics(), ...statisticsRes.data }
  } catch (error) {
    // 加载失败时回退为 0 结构，保证统计不残留上一次数据，也不影响列表展示
    statistics.value = createDefaultStatistics()
    mobileToast.error(error instanceof Error && error.message ? error.message : '加载明细失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const openMonthPicker = () => {
  syncMonthPickerValue(query.month)
  monthPickerVisible.value = true
}

const handleMonthPickerCancel = () => {
  monthPickerVisible.value = false
}

const handleMonthPickerConfirm = (value: string | number) => {
  const selectedMonth = dayjs(String(value)).format('YYYY-MM')

  monthPickerVisible.value = false
  if (!selectedMonth || selectedMonth === query.month) {
    syncMonthPickerValue(query.month)
    return
  }

  query.month = selectedMonth
  syncMonthPickerValue(selectedMonth)
  loadData()
}

const shiftMonth = (step: number) => {
  if (step > 0 && isCurrentMonth.value) return
  query.month = dayjs(`${query.month}-01`).add(step, 'month').format('YYYY-MM')
  syncMonthPickerValue(query.month)
  loadData()
}

const toggleFilterPanel = () => {
  filterVisible.value = !filterVisible.value
}

const resetFilters = () => {
  resetMonthToCurrent()
  query.category = ''
  query.userId = currentUserId.value
  query.statisticsScope = 'ACTUAL'
  query.familyMemberIds = userOptions.value.map((item) => String(item.value))
  query.excludeFilteredOut = false
  query.name = ''
  loadData()
}

const handleFamilyExternalMode = () => {
  if (query.statisticsScope === 'FAMILY_EXTERNAL') return
  query.statisticsScope = 'FAMILY_EXTERNAL'
  query.userId = ''
  if (!query.familyMemberIds.length && userOptions.value.length) {
    query.familyMemberIds = userOptions.value.map((item) => String(item.value))
  }
  loadData()
}

const toggleFamilyMemberChip = (memberId: string) => {
  const exists = query.familyMemberIds.includes(memberId)
  if (exists && query.familyMemberIds.length <= 1) {
    mobileToast.warning('至少保留勾选一位家庭成员')
    return
  }
  query.familyMemberIds = exists
    ? query.familyMemberIds.filter((id) => id !== memberId)
    : [...query.familyMemberIds, memberId]
  loadData()
}

const toggleExcludeFilteredOut = () => {
  query.excludeFilteredOut = !query.excludeFilteredOut
  loadData()
}

const handleUserFilterChange = (userId: string) => {
  if (query.statisticsScope !== 'FAMILY_EXTERNAL' && query.userId === userId) return
  query.statisticsScope = 'ACTUAL'
  query.userId = userId
  loadData()
}

const handleFilterPanelUserChange = () => {
  if (query.statisticsScope === 'FAMILY_EXTERNAL') {
    query.statisticsScope = 'ACTUAL'
  }
}

const handleCategoryFilterChange = (category: string) => {
  query.category = query.category === category ? '' : category
  loadData()
}

const openItemActions = (item: DetailResp) => {
  activeDetail.value = item
  actionPopupVisible.value = true
}

const handleRowClick = (item: DetailResp) => {
  openItemActions(item)
}

const closeActionPopup = () => {
  actionPopupVisible.value = false
  activeDetail.value = null
}

const handleEditActiveDetail = () => {
  const current = activeDetail.value
  if (!current || !canEditActiveDetail.value) return
  closeActionPopup()
  mittBus.emit('mobile-detail-edit-open', current.id)
}

const handleOpenLinkReimburse = async () => {
  const current = activeDetail.value
  if (!current || !canLinkReimburseActiveDetail.value) return
  transferTargetDetail.value = current
  closeActionPopup()
  await nextTick()
  reimburseModalRef.value?.open()
}

const handleOpenLinkAdvance = async () => {
  const current = activeDetail.value
  if (!current || !canLinkAdvanceActiveDetail.value) return
  transferTargetDetail.value = current
  closeActionPopup()
  await nextTick()
  linkAdvanceModalRef.value?.open()
}

const handleOpenLinkRefund = async () => {
  const current = activeDetail.value
  if (!current || !canLinkRefundActiveDetail.value) return
  transferTargetDetail.value = current
  closeActionPopup()
  await nextTick()
  refundLinkModalRef.value?.open(current)
}

const handleOpenViewRefund = async () => {
  const current = activeDetail.value
  if (!current || !hasActiveRefundRelation(current)) return
  transferTargetDetail.value = current
  closeActionPopup()
  await nextTick()
  refundLinkModalRef.value?.openView(current)
}

const handleOpenViewReimburseGroup = async () => {
  const current = activeDetail.value
  if (!current?.linkedDetailId) return
  closeActionPopup()
  await nextTick()
  reimburseGroupViewModalRef.value?.open(current)
}

const handleOpenLinkTransfer = async () => {
  const current = activeDetail.value
  if (!current || !canLinkTransferActiveDetail.value) return
  transferTargetDetail.value = current
  closeActionPopup()
  await nextTick()
  internalTransferModalRef.value?.open(current)
}

const handleOpenViewTransfer = async () => {
  const current = activeDetail.value
  if (!current?.transferId) return
  transferTargetDetail.value = current
  closeActionPopup()
  await nextTick()
  internalTransferModalRef.value?.openView(current)
}

const handleUnlinkActiveTransfer = () => {
  const current = activeDetail.value
  if (!current?.transferId || !canUnlinkTransferActiveDetail.value) return
  closeActionPopup()
  Modal.warning({
    title: '解除内部转账',
    content: `是否确定解除「${current.name}」的内部转账关联？双边原始流水将保留。`,
    hideCancel: false,
    maskClosable: false,
    onBeforeOk: async () => {
      try {
        await unlinkInternalTransfer({ detailId: current.id })
        mobileToast.success('已解除内部转账关联')
        await loadData()
        return true
      } catch {
        return false
      }
    },
  })
}

const handleDeleteActiveDetail = () => {
  const current = activeDetail.value
  if (!current || !canDeleteActiveDetail.value) return

  closeActionPopup()
  Modal.warning({
    title: '删除明细',
    content: `是否确定删除明细「${current.name}」？`,
    okButtonProps: { status: 'danger' },
    hideCancel: false,
    maskClosable: false,
    onBeforeOk: async () => {
      try {
        const res = await deleteDetail(current.id)
        if (res.success) {
          mobileToast.success('删除成功')
          await loadData()
        }
        return res.success
      } catch {
        return false
      }
    },
  })
}

const handleExitPrivacy = () => {
  if (!privacyStore.isPrivacyMode) {
    return
  }

  privacyStore.exitPrivacyMode()
  mobileToast.success('已退出隐私模式')
}

const formatNumber = (value: number) => numberFormatter.format(Number(value || 0))
const formatListAmount = (value: number) => {
  const amountText = Number(value || 0).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
  return `${value >= 0 ? '+' : '-'}${amountText.replace('-', '')}`
}
const formatBalanceNumber = (value: number) => `${value < 0 ? '-' : ''}¥${formatNumber(Math.abs(value))}`
const formatGroupSummary = (group: DetailGroup) => {
  const parts: string[] = []
  if (group.totalIncome > 0) {
    parts.push(`<span class="summary-income">收 ¥${formatNumber(group.totalIncome)}</span>`)
  }
  if (group.totalExpense > 0) {
    parts.push(`<span class="summary-expense">支 ¥${formatNumber(group.totalExpense)}</span>`)
  }
  return parts.join('  ')
}

const findPaymentMethodItem = (value: string) =>
  bkPaymentMethod.value.find((item) => String(item.value) === String(value))

const paymentMethodLabel = (value: string) => {
  if (!value) return '默认'
  return findPaymentMethodItem(value)?.label || value
}

const paymentMethodTheme = (value: string) => {
  const extra = findPaymentMethodItem(value)?.extra || 'default'
  return extra === 'error' ? 'danger' : extra
}

type MobileReimburseTagTheme = 'default' | 'primary' | 'success' | 'warning' | 'danger'

interface MobileReimburseTag {
  key: string
  label: string
  theme: MobileReimburseTagTheme
}

interface MobileLinkedDetailInfoItem {
  key: string
  label: string
  value: string
}

/**
 * 为移动端明细补充报销语义标签。
 *
 * 垫付方等待的是对方报销，因此使用“待报销/已报销”；报销他人方等待的是
 * 对方垫付明细关联，因此只能使用“待关联/已关联”。状态只依据当前明细的
 * 业务角色和真实关联 ID 判断，不以前端自行推断的 isReimbursed 覆盖角色语义。
 */
const buildReimburseTags = (detail?: DetailResp | null): MobileReimburseTag[] => {
  if (!detail) return []
  const tags: MobileReimburseTag[] = []
  const isAdvance = Number(detail.isAdvance) === 1
  const isReimburseOther = Number(detail.isReimburseOther) === 1
  const hasLinkedDetail = !!detail.linkedDetailId

  if (isAdvance) {
    tags.push({ key: 'advance-role', label: '垫付', theme: 'warning' })
    if (hasLinkedDetail) {
      tags.push({
        key: 'advance-status',
        label: detail.reimbursePeerSummary || '已报销',
        theme: 'success',
      })
    } else if (detail.refundStatus !== 'FULL') {
      tags.push({
        key: 'advance-status',
        label: '待报销',
        theme: 'warning',
      })
    }
  } else if (isReimburseOther) {
    tags.push({ key: 'reimburse-role', label: '报销他人', theme: 'primary' })
    tags.push({
      key: 'reimburse-status',
      label: hasLinkedDetail ? (detail.reimbursePeerSummary || '已关联') : '待关联',
      theme: hasLinkedDetail ? 'success' : 'default',
    })
  } else if (detail.transferId) {
    tags.push({
      key: 'transfer-status',
      label:
        detail.transferPeerSummary
        || (detail.transferDirection === 'OUT' ? '内部转出' : '内部转入'),
      theme: 'primary',
    })
  }
  const refundMeta = resolveRefundTagMeta(detail)
  if (refundMeta) {
    tags.push({
      key: 'refund-status',
      label: refundMeta.label,
      theme: detail.refundStatus === 'PARTIAL' ? 'danger' : 'primary',
    })
  }
  if (detail.excludedInScope) {
    tags.push({
      key: 'scope-excluded',
      label: '已抵消',
      theme: 'default',
    })
  }
  return tags
}

/** 将关联说明拆成对象/明细/日期三行，便于移动端纵向阅读。 */
const buildLinkedDetailInfo = (detail?: DetailResp | null): MobileLinkedDetailInfoItem[] => {
  if (!detail?.linkedDetailId) return []
  return [
    {
      key: 'user',
      label: '关联对象',
      value: detail.linkedUserNickname || '未识别',
    },
    {
      key: 'detail',
      label: '关联明细',
      value: detail.linkedDetailName || '未识别',
    },
    {
      key: 'date',
      label: '关联日期',
      value: detail.linkedDetailDate || '未识别',
    },
  ]
}

// const isNecessaryLabel = (value: number) => (Number(value) === 1 ? '必要' : '非必要')

// const isNecessaryTheme = (value: number) => (Number(value) === 1 ? 'success' : 'default')

const subjectCategoryTheme = (value: string) => {
  if (value === 'expense' || value === '1') return 'danger'
  if (value === 'income' || value === '2') return 'success'
  return 'default'
}

const subjectCategoryClass = (value: string) => {
  if (value === 'expense' || value === '1') return 'is-expense'
  if (value === 'income' || value === '2') return 'is-income'
  return 'is-neutral'
}

watch(
  () => privacyStore.isPrivacyMode,
  (value, oldValue) => {
    if (value === oldValue || loading.value) {
      return
    }
    loadData()
  },
)

onMounted(async () => {
  query.userId = currentUserId.value
  resetMonthToCurrent()
  await loadUserOptions()
  query.familyMemberIds = userOptions.value.map((item) => String(item.value))
  await loadData()
  syncBackTopVisible()
  window.addEventListener('scroll', syncBackTopVisible, { passive: true })
  mittBus.on('mobile-detail-refresh', loadData)
})

onUnmounted(() => {
  window.removeEventListener('scroll', syncBackTopVisible)
  mittBus.off('mobile-detail-refresh', loadData)
})
</script>

<style scoped lang="scss">
.mobile-detail-page {
  position: relative;
  min-height: 100%;
  padding-bottom: calc(0.32rem + env(safe-area-inset-bottom));
  overflow-x: hidden;
  background: linear-gradient(180deg, #f7f1e7 0%, #f3eee6 100%);
}

.mobile-detail-hero {
  //padding: 12px 16px 28px;
  padding: 6px 8px 10px 8px;
  background: linear-gradient(180deg, #f9d86d 0%, #f2c338 100%);
  border-radius: 0 0 20px 20px;
  box-shadow: inset 0 -1px 0 rgba(255, 255, 255, 0.25);
}

.mobile-detail-hero__headline {
  text-align: center;
}

.mobile-detail-hero__title {
  margin: 0;
  color: #3a2607;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.mobile-detail-hero__subtitle {
  margin: 4px 0 0;
  color: rgba(58, 38, 7, 0.72);
  font-size: 12px;
  font-weight: 600;
}

.mobile-detail-hero__bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  padding-right: 146px;
}

.mobile-detail-hero__member-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}

.mobile-detail-hero__member-bar::-webkit-scrollbar {
  display: none;
}

.mobile-detail-hero__member-caption {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  color: #6b4a0d;
}

.mobile-detail-hero__member-pill {
  flex-shrink: 0;
  padding: 4px 10px;
  border: 1px solid rgba(107, 74, 13, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.25);
  color: #6b4a0d;
  font-size: 12px;
  font-weight: 600;
}

.mobile-detail-hero__member-pill.is-selected {
  background: rgba(255, 255, 255, 0.88);
  border-color: rgba(107, 74, 13, 0.45);
  color: #3a2607;
}

.mobile-detail-hero__chip-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mobile-detail-hero__chip-group--users {
  flex: 1;
  min-width: 0;
  overflow-x: auto;
  padding-bottom: 2px;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
}

.mobile-detail-hero__chip-group--users::-webkit-scrollbar {
  display: none;
}

.mobile-detail-hero__chip-group--category {
  flex-shrink: 0;
}

.mobile-detail-hero__chip,
.mobile-detail-hero__month-nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  //height: 34px;
  padding: 8px 8px;
  border: none;
  border-radius: 14px;
  background: rgba(255, 248, 223, 0.34);
  color: #6b4a0d;
  font-size: 14px;
  font-weight: 700;
  white-space: nowrap;
  backdrop-filter: blur(8px);
}

.mobile-detail-hero__month-nav {
  height: 34px;
  padding: 0 8px;
  border-radius: 14px;
}

.mobile-detail-hero__chip.is-active {
  background: rgba(255, 255, 255, 0.8);
  color: #47300b;
  box-shadow: 0 8px 16px rgba(103, 73, 12, 0.08);
}

.mobile-detail-hero__chip--compact {
  //min-width: 34px;
  padding: 8px 10px;
}

.mobile-detail-hero__month-strip {
  position: relative;
  display: grid;
  grid-template-columns: minmax(max-content, 72px) minmax(max-content, 1fr) minmax(max-content, 72px) auto;
  gap: 10px;
  align-items: center;
  margin-top: 6px;
}

.mobile-detail-hero__month-category {
  gap: 6px;
}

.mobile-detail-hero__month-nav {
  font-size: 13px;
  font-weight: 700;
}

.mobile-detail-hero__month-nav:disabled {
  opacity: 0.4;
}

.mobile-detail-hero__month-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 34px;
  min-height: 34px;
  padding: 0 4px;
  box-sizing: border-box;
  border: none;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.3);
  color: #3a2607;
}

.mobile-detail-hero__month-text {
  font-size: 14px;
  white-space: nowrap;
  font-weight: 800;
  line-height: 1.1;
}

.mobile-month-picker-popup {
  overflow: hidden;
  background: #fff;
  border-radius: 0.32rem 0.32rem 0 0;
  padding-bottom: calc(env(safe-area-inset-bottom) + 0.24rem);
  box-shadow: 0 -0.08rem 0.32rem rgba(15, 23, 42, 0.08);
}

.mobile-month-picker-popup :deep(.t-picker) {
  background: transparent;
}

.mobile-detail-hero__summary {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 8px;
  overflow: hidden;
}

/* 单组口径（实际 / 全部）：口径标签在上，三项金额在下 */
.mobile-detail-hero__summary-row {
  min-width: 0;
}

.summary-placeholder {
  width: 3em;
  max-width: 100%;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.6);
}

strong.summary-placeholder,
.mobile-detail-hero__summary-caption.summary-placeholder {
  width: 5em;
}

/* 口径标签，条数并入其中，避免单独占用金额格宽度 */
.mobile-detail-hero__summary-caption {
  display: block;
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 800;
  color: #6b5426;
}

/* 三项金额：收入 / 支出 / 结余，三等分 */
.mobile-detail-hero__summary-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  overflow: hidden;
}

.mobile-detail-hero__summary-item {
  min-width: 0;
  padding: 8px 10px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.24);
  color: #6b5426;
  overflow: hidden;
}

/* 实际口径为重点：背景略深，字号维持 */
.mobile-detail-hero__summary-row--actual .mobile-detail-hero__summary-item {
  background: rgba(255, 255, 255, 0.32);
}

/* 全部口径弱化：标签颜色更淡 */
.mobile-detail-hero__summary-row--total .mobile-detail-hero__summary-caption {
  font-weight: 700;
  color: rgba(107, 84, 38, 0.6);
}

/* 全部口径弱化：背景更浅、内边距更紧凑 */
.mobile-detail-hero__summary-row--total .mobile-detail-hero__summary-item {
  padding: 6px 10px;
  background: rgba(255, 255, 255, 0.14);
}

.mobile-detail-hero__summary-row--total .mobile-detail-hero__summary-item span {
  font-size: 11px;
  color: rgba(107, 84, 38, 0.7);
}

/* 全部口径弱化：金额字号更小，优先保证「实际」行完整可读 */
.mobile-detail-hero__summary-row--total .mobile-detail-hero__summary-item strong {
  font-size: 13px;
}

.mobile-detail-hero__summary-item span {
  display: block;
  margin-bottom: 2px;
  font-size: 12px;
  font-weight: 700;
}

.mobile-detail-hero__summary-item strong {
  display: block;
  font-size: 16px;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;
}

.mobile-detail-hero__summary-item .is-income {
  color: var(--amount-income-primary);
}

.mobile-detail-hero__summary-item .is-expense {
  color: var(--amount-expense-primary);
}

.mobile-detail-shortcuts {
  position: relative;
  z-index: 2;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin: -36px 16px 0;
  padding: 16px 12px;
  background: rgba(255, 255, 255, 0.96);
  border-radius: 26px;
  box-shadow: 0 16px 28px rgba(65, 45, 11, 0.08);
}

.mobile-detail-shortcuts__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 0;
  border: none;
  background: transparent;
  color: #7d7062;
  font-size: 11px;
  font-weight: 700;
}

.mobile-detail-shortcuts__item.is-active {
  color: #53380f;
}

.mobile-detail-shortcuts__item.is-active .mobile-detail-shortcuts__icon {
  background: rgba(244, 202, 84, 0.22);
  color: #7a5100;
}

.mobile-detail-shortcuts__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 16px;
  background: #f5f1ea;
  color: inherit;
  font-size: 20px;
}

.mobile-detail-filter {
  margin: 16px;
  padding: 18px 16px;
  background: rgba(255, 255, 255, 0.94);
  border-radius: 26px;
  box-shadow: 0 12px 24px rgba(65, 45, 11, 0.06);
}

.mobile-detail-filter__grid {
  display: grid;
  gap: 14px;
}

.mobile-detail-filter__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.mobile-detail-filter__actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.mobile-detail-filter__btn {
  height: 44px;
  border-radius: 16px;
  font-size: 14px;
  font-weight: 700;
}

.mobile-detail-filter__btn.is-ghost {
  border: 1px solid rgba(83, 56, 15, 0.12);
  background: #fff;
  color: #5d4a2a;
}

.mobile-detail-filter__btn.is-primary {
  border: none;
  background: linear-gradient(180deg, #f7d45e 0%, #efbc2e 100%);
  color: #3a2607;
}

.mobile-detail-ledger {
  //margin: 12px 16px 0;
  margin: 6px 0 0;
}

.mobile-detail-ledger__header {
  position: absolute;
  z-index: 3;
  top: 18px;
  right: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0;
}

.mobile-detail-ledger__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mobile-detail-ledger__title {
  margin: 0;
  color: #312111;
  font-size: 20px;
  font-weight: 800;
}

.mobile-detail-ledger__action {
  //height: 36px;
  padding: 8px 12px;
  border: none;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.9);
  color: #5d4a2a;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 10px 18px rgba(65, 45, 11, 0.05);
}

.mobile-detail-ledger__action.is-warning {
  background: rgba(255, 242, 205, 0.95);
  color: #9a5f00;
}

.mobile-detail-group-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.mobile-detail-group {
  display: block;
  width: 100%;
  clear: both;
}

.mobile-detail-group__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  //margin-bottom: 6px;
  padding: 8px;
  //border: 1px solid red;
  background: rgba(255, 255, 255, 0.98);
  border-bottom: 1px solid rgba(93, 74, 42, 0.06);
}

.mobile-detail-group__date-line {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1;
  min-width: 0;
}

.mobile-detail-group__title {
  margin: 0;
  color: #88827b;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.mobile-detail-group__week {
  margin: 0;
  color: #9f9990;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.mobile-detail-group__summary {
  flex-shrink: 0;
  margin: 0;
  color: #a19a90;
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  text-align: right;
}

.mobile-detail-group__summary :deep(.summary-income) {
  color: var(--amount-income-primary);
}

.mobile-detail-group__summary :deep(.summary-expense) {
  color: var(--amount-expense-primary);
}

.mobile-detail-group__panel {
  width: 100%;
  box-sizing: border-box;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.98);
  //border-radius: 20px;
  box-shadow: 0 8px 18px rgba(65, 45, 11, 0.04);
}

.mobile-detail-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid rgba(93, 74, 42, 0.06);
}

.mobile-detail-row:last-child {
  border-bottom: none;
}

.mobile-detail-row.is-clickable {
  cursor: pointer;
}

.mobile-detail-row.is-excluded {
  opacity: 0.62;
}

.mobile-detail-row.is-hidden {
  position: relative;
  background: rgba(255, 255, 255, 0.98);
}

.mobile-detail-row.is-hidden::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 4px;
  border-radius: 999px;
  background: linear-gradient(180deg, rgba(242, 194, 73, 0.88) 0%, rgba(226, 161, 55, 0.56) 100%);
}

.mobile-detail-row.is-hidden::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(247, 211, 107, 0.1) 0%, rgba(255, 255, 255, 0) 34%);
  pointer-events: none;
}

.mobile-detail-row.is-hidden > * {
  position: relative;
  z-index: 1;
}

.mobile-detail-row__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 700;
}

.mobile-detail-row__badge :deep(.bookkeeping-subject-icon) {
  width: 15px;
  height: 15px;
}

.mobile-detail-row__badge :deep(.t-icon),
.mobile-detail-row__badge :deep(.svg-icon) {
  font-size: 15px;
}

.mobile-detail-row__badge.is-expense {
  background: var(--amount-expense-bg);
  color: var(--amount-expense-primary);
}

.mobile-detail-row__badge.is-income {
  background: var(--amount-income-bg);
  color: var(--amount-income-primary);
}

.mobile-detail-row__badge.is-neutral {
  background: #f2f2f2;
  color: #666;
}

.mobile-detail-row__content {
  min-width: 0;
  flex: 1;
  display: flex;
  align-items: flex-start;
  gap: 10px;
}

.mobile-detail-row__leading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  flex: 0 0 42px;
  gap: 6px;
  min-width: 42px;
}

.mobile-detail-row__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}

.mobile-detail-row__title {
  margin: 0;
  width: 100%;
  min-width: 0;
  color: #403a35;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mobile-detail-row__tag-strip {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  flex-wrap: wrap;
  overflow: visible;
}

.mobile-detail-row__payment-tag {
  flex: 0 1 auto;
  min-width: 0;
}

.mobile-detail-row__tag {
  flex: 0 1 auto;
  min-width: 0;
}

.mobile-detail-row__tag-strip :deep(.t-tag) {
  flex: 0 1 auto;
  min-width: 0;
}

.mobile-detail-row__tag-strip :deep(.t-tag__text) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-detail-row__create__user {
  margin: 0;
  width: 100%;
  color: #8a6b2f;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.3;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mobile-detail-row__privacy {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  height: 20px;
  padding: 0 8px;
  border-radius: 999px;
  background: rgba(244, 174, 74, 0.18);
  color: #9a5f00;
  font-size: 11px;
  font-weight: 700;
}

.mobile-detail-row__desc {
  display: none;
}

.mobile-detail-row__aside {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  flex-shrink: 0;
  margin-left: auto;
  text-align: right;
}

.mobile-detail-row__net-hint {
  font-size: 11px;
  line-height: 1.2;
  color: #d95a1b;
  font-weight: 600;
  white-space: nowrap;
}

.mobile-detail-row__amount {
  min-width: 64px;
  font-size: 17px;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
}

.mobile-detail-row__amount.is-income {
  color: var(--amount-income-primary);
}

.mobile-detail-row__amount.is-expense {
  color: var(--amount-expense-primary);
}

.mobile-detail-row__more {
  display: none;
}

.mobile-detail-empty {
  padding: 48px 20px;
  background: rgba(255, 255, 255, 0.84);
  //border-radius: 26px;
  text-align: center;
  box-shadow: 0 12px 20px rgba(65, 45, 11, 0.05);
}

.mobile-detail-empty__title {
  margin: 0;
  color: #3c2a16;
  font-size: 18px;
  font-weight: 800;
}

.mobile-detail-empty__desc {
  margin: 10px 0 0;
  color: #8a7a68;
  font-size: 14px;
  line-height: 1.6;
}

.mobile-detail-back-top {
  position: fixed;
  right: 0;
  bottom: calc(1.42rem + env(safe-area-inset-bottom));
  z-index: 24;
  display: inline-flex;
  align-items: center;
  gap: 0.08rem;
  border: none;
  border-radius: 999rem 0 0 999rem;
  padding: 0.2rem 0.24rem 0.2rem 0.18rem;
  color: #8b5e00;
  background: linear-gradient(135deg, rgba(255, 252, 244, 0.98) 0%, rgba(248, 218, 123, 0.96) 100%);
  box-shadow: 0 0.18rem 0.38rem rgba(130, 90, 22, 0.16);
}

.mobile-detail-back-top::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid rgba(197, 138, 18, 0.18);
  border-right: none;
  border-radius: inherit;
  pointer-events: none;
}

.mobile-detail-back-top__icon {
  position: relative;
  z-index: 1;
  font-size: 0.44rem;
  line-height: 1;
}

.mobile-detail-back-top__text {
  position: relative;
  z-index: 1;
  width: auto;
  min-width: 2em;
  font-size: 0.24rem;
  font-weight: 700;
  line-height: 1.2;
}

.mobile-bottom-sheet {
  height: 100vh;
  height: 100dvh;
  padding: 0;
  box-sizing: border-box;
}

.mobile-bottom-sheet__panel {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  max-height: 100vh;
  max-height: 100dvh;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: calc(20px + env(safe-area-inset-top)) 16px calc(24px + env(safe-area-inset-bottom));
  box-sizing: border-box;
  border-radius: 0;
  background:
    radial-gradient(circle at top right, rgba(249, 216, 109, 0.25) 0%, transparent 36%),
    linear-gradient(180deg, #fffdf8 0%, #f8f3eb 100%);
  box-shadow: none;
}

.mobile-bottom-sheet__header {
  margin-bottom: 14px;
}

.mobile-bottom-sheet__eyebrow {
  margin: 0 0 6px;
  color: #9a6b00;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.mobile-bottom-sheet__title {
  margin: 0;
  color: #342413;
  font-size: 22px;
  font-weight: 800;
}

.mobile-bottom-sheet__meta {
  //margin: 8px 0 0;
  color: #8a7a68;
  font-size: 16px;
  //line-height: 1.6;
  font-weight: 700;
  //text-align: right;
}

.mobile-bottom-sheet__stack {
  display: grid;
  grid-template-columns: 1fr 1fr;
  flex-shrink: 0;
  gap: 12px;
  margin-top: 14px;
  padding-top: 8px;
  background: linear-gradient(180deg, rgba(255, 246, 230, 0) 0%, rgba(255, 246, 230, 0.86) 26%, rgba(255, 246, 230, 1) 100%);
}

.mobile-bottom-sheet__detail-card {
  margin-bottom: 12px;
  padding: 14px 16px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: inset 0 0 0 1px rgba(83, 56, 15, 0.08);
}

.mobile-bottom-sheet__detail-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 0;
}

.mobile-bottom-sheet__detail-row span {
  flex-shrink: 0;
  color: #8a7a68;
  font-size: 18px;
  line-height: 1.5;
}

.mobile-bottom-sheet__detail-row strong {
  min-width: 0;
  color: #3b2a16;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.5;
  text-align: right;
  word-break: break-all;
}

.mobile-bottom-sheet__linked-detail-box {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  width: min(100%, 260px);
  text-align: right;
}

.mobile-bottom-sheet__linked-detail-item {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.mobile-bottom-sheet__linked-detail-label {
  color: #9a8666;
  font-size: 13px;
  font-style: normal;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
}

.mobile-bottom-sheet__linked-detail-value {
  color: #3b2a16;
  font-size: 15px;
  font-style: normal;
  font-weight: 700;
  line-height: 1.45;
  word-break: break-word;
}

.mobile-bottom-sheet__detail-tag-wrap {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  min-width: 0;
}

.mobile-bottom-sheet__detail-tag-wrap--multi {
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.mobile-bottom-sheet__detail-tag {
  max-width: 100%;
}

.mobile-bottom-sheet__detail-tag-wrap :deep(.t-tag) {
  max-width: 100%;
}

.mobile-bottom-sheet__detail-tag-wrap :deep(.t-tag__text) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-bottom-sheet__detail-row .is-income {
  color: var(--amount-income-primary);
}

.mobile-bottom-sheet__detail-row .is-expense {
  color: var(--amount-expense-primary);
}

.mobile-bottom-sheet__readonly-tip {
  margin: 0 0 12px;
  color: #8a7a68;
  font-size: 12px;
  line-height: 1.6;
}

.mobile-bottom-sheet__action {
  //min-height: 58px;
  //border-radius: 18px;
  font-size: 16px;
  font-weight: 700;
}

.mobile-bottom-sheet__action :deep(.t-button__content) {
  font-size: 16px;
  font-weight: 700;
}

.mobile-bottom-sheet__action--primary {
  --td-button-primary-border-color: transparent;
  --td-button-primary-active-border-color: transparent;
  --td-button-primary-disabled-border-color: transparent;
  border: none !important;
  background: linear-gradient(135deg, #f7cf4b 0%, #efbc2e 100%);
  color: #5c3d00;
  box-shadow: 0 0.08rem 0.22rem rgba(239, 188, 46, 0.22);
}

.mobile-bottom-sheet__action--primary::after {
  border-color: transparent !important;
}

.mobile-bottom-sheet__action--danger {
  background: rgba(255, 255, 255, 0.92);
  color: #bf452c;
  box-shadow: 0 0.08rem 0.2rem rgba(65, 45, 11, 0.04);
  //border: none !important;
}

.mobile-bottom-sheet__action--danger::after {
  border-color: rgba(146, 97, 0, 0.14) !important;
}

.mobile-bottom-sheet__action--danger :deep(.t-button__content) {
  color: #bf452c;
}

.mobile-bottom-sheet__actions {
  margin-top: 18px;
}

.mobile-bottom-sheet__cancel {
  width: 100%;
  height: 48px;
  margin-top: 14px;
  border: none;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.94);
  color: #5d4a2a;
  font-size: 15px;
  font-weight: 700;
}

.text-deleted {
  text-decoration: line-through;
  opacity: 0.6;
  color: #999;
}
</style>

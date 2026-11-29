<script setup>
import { computed, onMounted, ref } from 'vue'
import { supabase } from '../../utils/supabase'
import { confirmAction, showAlert, showErrorDialog, showSuccess } from '../../utils/sweetAlert'

const orders = ref([])
const loading = ref(true)
const workingId = ref(null)
const statusFilter = ref('reviewable')
const errorMessage = ref('')

const authFetch = async (url, options = {}) => {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.access_token) throw new Error('Administrator session is unavailable.')
  return $fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${session.access_token}`,
    },
  })
}

const refundOf = order => order.order_refund_requests?.[0] || null
const buyerOf = order => Array.isArray(order.buyer) ? order.buyer[0] : order.buyer
const sellerItems = order => (order.order_items || []).filter(item => item.seller_id)
const hasPurchaseConflict = order => order.status === 'paid' && order.purchase_conflict === true
const conflictReason = order => order.purchase_conflict_reason || 'Another paid order already grants access to this product. Reconcile the duplicate payment and refund it; do not release the payout hold.'
const holdDeadline = (order) => {
  const timestamps = sellerItems(order)
    .map(item => item.available_for_payout_at)
    .filter(Boolean)
    .map(value => new Date(value).getTime())
    .filter(Number.isFinite)
  return timestamps.length ? new Date(Math.min(...timestamps)) : null
}
const canStartRefund = order => order.status === 'paid'
  && !['manual_action_required', 'submitted', 'succeeded'].includes(refundOf(order)?.status)
  && (
    hasPurchaseConflict(order)
    || sellerItems(order).length === 0
    || sellerItems(order).some(item => ['pending', 'held', 'released', 'refund_review'].includes(item.payout_status))
  )
const isOnHold = order => hasPurchaseConflict(order)
  || sellerItems(order).some(item => item.payout_status === 'refund_review')
  || (
    order.status === 'paid'
    && refundOf(order)
    && !['cancelled', 'succeeded'].includes(refundOf(order).status)
  )
const canReleaseHold = order => !order.purchase_conflict && isOnHold(order)
  && !['submitted', 'succeeded'].includes(refundOf(order)?.status)
const productNames = order => (order.order_items || []).map(item => item.product?.name).filter(Boolean).join(', ') || 'Digital product'
const reviewStatus = order => refundOf(order)?.status?.replace('_', ' ') || order.status
const reviewStatusClass = order => order.status === 'refunded'
  ? 'bg-primary/10 text-primary'
  : isOnHold(order)
    ? 'bg-warning/10 text-warning'
    : 'bg-success/10 text-success'
const downloadedItems = order => (order.order_items || []).filter(item => item.is_downloaded)
const downloadSummary = (order) => {
  const downloaded = downloadedItems(order)
  const lifetimeDownloads = (order.order_items || []).reduce((total, item) => total + Math.max(0, Number(item.download_count) || 0), 0)
  const latest = downloaded.map(item => item.downloaded_at).filter(Boolean).sort().at(-1)
  return `${lifetimeDownloads} lifetime download${lifetimeDownloads === 1 ? '' : 's'}${latest ? ` · ${formatDateTime(latest)}` : ''}`
}

const filteredOrders = computed(() => orders.value.filter((order) => {
  if (statusFilter.value === 'all') return true
  if (statusFilter.value === 'on_hold') return isOnHold(order)
  if (statusFilter.value === 'purchase_conflicts') return hasPurchaseConflict(order)
  if (statusFilter.value === 'refunded') return order.status === 'refunded'
  return canStartRefund(order) || isOnHold(order)
}))

const formatIDR = value => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(value) || 0)
const formatDateTime = value => value ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '-'
const deadlineLabel = (order) => {
  const deadline = holdDeadline(order)
  if (!deadline) return '-'
  const remaining = deadline.getTime() - Date.now()
  if (remaining <= 0) return 'Eligible for the next automatic run'
  const hours = Math.ceil(remaining / 3600000)
  return `${Math.floor(hours / 24)}d ${hours % 24}h remaining`
}

const loadOrders = async () => {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await authFetch('/api/admin/orders')
    orders.value = response.orders || []
  } catch (error) {
    errorMessage.value = error?.data?.statusMessage || error.message || 'Orders could not be loaded.'
  } finally {
    loading.value = false
  }
}

const requestRefund = async (order) => {
  if (!canStartRefund(order) && refundOf(order)?.status !== 'failed') return
  const currentReason = refundOf(order)?.reason || (hasPurchaseConflict(order) ? conflictReason(order) : '')
  const dialog = await showAlert({
    icon: 'warning',
    title: `Review order #${order.order_number}`,
    text: hasPurchaseConflict(order)
      ? `A duplicate payment was received without granting additional product access. Request a full ${formatIDR(order.total_amount)} refund; the payout cannot be released.`
      : `A full ${formatIDR(order.total_amount)} refund will be requested. Unpaid earnings will be held; earnings already sent will become a seller balance adjustment after the refund succeeds.`,
    input: 'textarea',
    inputValue: currentReason,
    inputLabel: hasPurchaseConflict(order) ? 'Duplicate payment refund reason' : 'Product quality issue',
    inputPlaceholder: 'Describe the issue clearly for the audit record...',
    inputAttributes: {
      maxlength: '1000',
      'aria-label': 'Refund reason',
    },
    showCancelButton: true,
    cancelButtonText: 'Keep order',
    confirmButtonText: currentReason ? 'Retry refund' : 'Hold & refund',
    confirmButtonColor: 'rgb(var(--color-danger))',
    focusCancel: true,
    inputValidator: (value) => {
      const length = String(value || '').trim().length
      if (length < 5) return 'Please describe the issue in at least 5 characters.'
      if (length > 1000) return 'The reason cannot exceed 1,000 characters.'
      return undefined
    },
  })
  if (!dialog.isConfirmed) return
  const reason = String(dialog.value || '').trim()

  workingId.value = order.id
  errorMessage.value = ''
  try {
    const result = await authFetch(`/api/admin/orders/${order.id}/refund`, {
      method: 'POST',
      body: { reason: reason.trim() },
    })
    await loadOrders()
    await showSuccess(
      result.status === 'manual_action_required' ? 'Refund requires manual action' : 'Refund submitted',
      result.message || 'The order remains in financial review until Xendit confirms the refund.',
    )
  } catch (error) {
    await showErrorDialog('Refund could not be submitted', error?.data?.statusMessage || error.message || 'Refund review could not be created.')
  } finally {
    workingId.value = null
  }
}

const releaseHold = async (order) => {
  if (!canReleaseHold(order)) return
  const confirmed = await confirmAction({
    title: 'Release refund hold?',
    text: `Order #${order.order_number} will return to its correct payout state. Unpaid earnings can re-enter the automatic queue; an already paid earning remains released.`,
    confirmButtonText: 'Release hold',
  })
  if (!confirmed) return
  workingId.value = order.id
  errorMessage.value = ''
  try {
    await authFetch(`/api/admin/orders/${order.id}/refund-hold`, { method: 'DELETE' })
    await loadOrders()
    await showSuccess('Refund review released', `Order #${order.order_number} has returned to its correct payout state.`)
  } catch (error) {
    await showErrorDialog('Hold could not be released', error?.data?.statusMessage || error.message || 'Refund hold could not be released.')
  } finally {
    workingId.value = null
  }
}

onMounted(loadOrders)
</script>

<template>
  <div class="mx-auto w-full max-w-[1600px] font-sans">
    <header class="flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div class="max-w-3xl">
        <p class="mb-2 text-sm font-medium text-primary">Order operations</p>
        <h1 class="text-2xl font-semibold tracking-tight text-text-main sm:text-3xl">Quality review & refunds</h1>
        <p class="mt-2 text-sm leading-6 text-text-muted">Review a quality claim before the three-day payout window closes. Orders placed on hold are excluded from automatic payouts.</p>
      </div>
      <button type="button" class="inline-flex min-h-11 w-full items-center justify-center rounded-ui-sm border border-border bg-surface px-4 text-sm font-semibold text-text-main transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto" :disabled="loading" @click="loadOrders">
        {{ loading ? 'Refreshing...' : 'Refresh orders' }}
      </button>
    </header>

    <p v-if="errorMessage" role="alert" class="mt-5 rounded-ui-sm border border-danger/30 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">{{ errorMessage }}</p>
    <nav aria-label="Filter orders" class="mt-5 -mb-px flex max-w-full gap-5 overflow-x-auto border-b border-border">
      <button
        v-for="filter in ['reviewable', 'purchase_conflicts', 'on_hold', 'refunded', 'all']"
        :key="filter"
        type="button"
        class="shrink-0 border-b-2 px-1 py-3 text-sm font-medium capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        :class="statusFilter === filter ? 'border-primary text-primary' : 'border-transparent text-text-muted hover:text-text-main'"
        :aria-pressed="statusFilter === filter"
        @click="statusFilter = filter"
      >{{ filter.replaceAll('_', ' ') }}</button>
    </nav>

    <div v-if="loading" role="status" aria-live="polite" class="mt-5 rounded-ui-md border border-border bg-surface px-5 py-10 text-center text-sm text-text-muted">Loading orders...</div>
    <div v-else-if="filteredOrders.length === 0" class="mt-5 rounded-ui-md border border-dashed border-border px-5 py-12 text-center">
      <p class="font-medium text-text-main">No orders to show</p>
      <p class="mt-1 text-sm text-text-muted">There are no orders matching this filter.</p>
    </div>
    <div v-else class="mt-5 overflow-hidden rounded-ui-md border border-border bg-surface">
      <div class="divide-y divide-border xl:hidden">
        <article v-for="order in filteredOrders" :key="`mobile-${order.id}`" class="space-y-4 p-4 sm:p-5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="font-semibold tabular-nums text-text-main">#{{ order.order_number }}</p>
              <p class="mt-1 text-xs text-text-muted">{{ formatDateTime(order.paid_at) }}</p>
            </div>
            <span class="shrink-0 rounded-ui-xs px-2 py-1 text-xs font-medium capitalize" :class="reviewStatusClass(order)">{{ reviewStatus(order) }}</span>
          </div>
          <dl class="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3 text-sm">
            <div class="min-w-0"><dt class="text-xs text-text-muted">Buyer</dt><dd class="mt-1 truncate font-medium text-text-main">{{ buyerOf(order)?.full_name || 'Buyer' }}</dd></div>
            <div class="min-w-0"><dt class="text-xs text-text-muted">Amount</dt><dd class="mt-1 font-semibold tabular-nums text-text-main">{{ formatIDR(order.total_amount) }}</dd></div>
            <div class="col-span-2 min-w-0"><dt class="text-xs text-text-muted">Products</dt><dd class="mt-1 break-words text-text-main">{{ productNames(order) }}</dd><p class="mt-1 text-xs" :class="downloadedItems(order).length ? 'text-success' : 'text-text-muted'">{{ downloadSummary(order) }}</p></div>
            <div class="col-span-2"><dt class="text-xs text-text-muted">Payout window</dt><dd class="mt-1 font-medium" :class="isOnHold(order) ? 'text-warning' : 'text-text-main'">{{ isOnHold(order) ? 'Paused for review' : deadlineLabel(order) }}</dd><p class="mt-1 text-xs text-text-muted">{{ formatDateTime(holdDeadline(order)) }}</p></div>
          </dl>
          <p v-if="refundOf(order)?.reason" class="border-l-2 border-border pl-3 text-sm leading-5 text-text-muted">{{ refundOf(order).reason }}</p>
          <div v-if="hasPurchaseConflict(order)" class="rounded-ui-sm border border-danger/30 bg-danger/5 p-3 text-sm leading-5 text-danger"><p class="font-semibold">Duplicate payment — refund required</p><p class="mt-1">{{ conflictReason(order) }}</p><p class="mt-1 font-medium">No additional download allowance was granted. Payout remains blocked.</p></div>
          <div class="flex flex-wrap gap-2">
            <button v-if="canStartRefund(order)" type="button" class="min-h-11 flex-1 rounded-ui-sm bg-danger px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50" :disabled="workingId === order.id" @click="requestRefund(order)">{{ workingId === order.id ? 'Processing...' : 'Review & refund' }}</button>
            <template v-else-if="isOnHold(order)">
              <a v-if="['manual_action_required', 'submitted'].includes(refundOf(order)?.status)" href="https://dashboard.xendit.co/transactions" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 flex-1 items-center justify-center rounded-ui-sm bg-primary px-3 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface">Open Xendit</a>
              <button v-if="refundOf(order)?.status === 'failed'" type="button" class="min-h-11 flex-1 rounded-ui-sm bg-danger px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50" :disabled="workingId === order.id" @click="requestRefund(order)">Retry refund</button>
              <button v-if="canReleaseHold(order)" type="button" class="min-h-11 flex-1 rounded-ui-sm border border-border px-3 py-2 text-sm font-medium text-text-main transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50" :disabled="workingId === order.id" @click="releaseHold(order)">Release hold</button>
            </template>
          </div>
        </article>
      </div>
      <div class="hidden overflow-x-auto xl:block">
        <table class="w-full min-w-[1120px] text-left">
          <thead class="border-b border-border bg-bg-alt/50 text-xs font-medium text-text-muted">
            <tr><th scope="col" class="whitespace-nowrap px-4 py-3">Order</th><th scope="col" class="px-4 py-3">Buyer</th><th scope="col" class="px-4 py-3">Product</th><th scope="col" class="whitespace-nowrap px-4 py-3">Amount</th><th scope="col" class="whitespace-nowrap px-4 py-3">Payout window</th><th scope="col" class="px-4 py-3">Review status</th><th scope="col" class="px-4 py-3 text-right">Action</th></tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="order in filteredOrders" :key="order.id" class="align-top transition-colors hover:bg-bg-alt/40">
              <td class="whitespace-nowrap px-4 py-4"><p class="font-medium tabular-nums text-text-main">#{{ order.order_number }}</p><p class="mt-1 text-xs text-text-muted">{{ formatDateTime(order.paid_at) }}</p></td>
              <td class="px-4 py-4"><p class="font-medium text-text-main">{{ buyerOf(order)?.full_name || 'Buyer' }}</p><p class="mt-1 text-xs text-text-muted">{{ buyerOf(order)?.email || '-' }}</p></td>
              <td class="max-w-64 px-4 py-4 text-sm text-text-main"><p class="break-words">{{ productNames(order) }}</p><p class="mt-1 text-xs" :class="downloadedItems(order).length ? 'text-success' : 'text-text-muted'">{{ downloadSummary(order) }}</p></td>
              <td class="whitespace-nowrap px-4 py-4 font-medium tabular-nums text-text-main">{{ formatIDR(order.total_amount) }}</td>
              <td class="whitespace-nowrap px-4 py-4"><p class="text-sm font-medium" :class="isOnHold(order) ? 'text-warning' : 'text-text-main'">{{ isOnHold(order) ? 'Paused for review' : deadlineLabel(order) }}</p><p class="mt-1 text-xs text-text-muted">{{ formatDateTime(holdDeadline(order)) }}</p></td>
              <td class="px-4 py-4">
                <span class="inline-flex rounded-ui-xs px-2 py-1 text-xs font-medium capitalize" :class="reviewStatusClass(order)">{{ reviewStatus(order) }}</span>
                <div v-if="hasPurchaseConflict(order)" class="mt-2 max-w-64 rounded-ui-sm border border-danger/30 bg-danger/5 p-3 text-xs leading-5 text-danger"><p class="font-semibold">Duplicate payment — refund required</p><p class="mt-1">{{ conflictReason(order) }}</p><p class="mt-1 font-medium">No additional download allowance. Payout blocked.</p></div>
                <p v-if="refundOf(order)?.reason" class="mt-2 max-w-64 border-l-2 border-border pl-2 text-xs leading-5 text-text-muted">{{ refundOf(order).reason }}</p>
                <p v-if="refundOf(order)?.provider_failure_code" class="mt-1 text-xs text-danger">{{ refundOf(order).provider_failure_code }}</p>
              </td>
              <td class="whitespace-nowrap px-4 py-4 text-right">
                <button v-if="canStartRefund(order)" type="button" class="min-h-10 rounded-ui-sm bg-danger px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50" :disabled="workingId === order.id" @click="requestRefund(order)">{{ workingId === order.id ? 'Processing...' : 'Review & refund' }}</button>
                <div v-else-if="isOnHold(order)" class="flex justify-end gap-2">
                  <a v-if="['manual_action_required', 'submitted'].includes(refundOf(order)?.status)" href="https://dashboard.xendit.co/transactions" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-10 items-center rounded-ui-sm bg-primary px-3 py-2 text-sm font-medium text-white transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface">Open Xendit</a>
                  <button v-if="refundOf(order)?.status === 'failed'" type="button" class="min-h-10 rounded-ui-sm bg-danger px-3 py-2 text-sm font-medium text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-50" :disabled="workingId === order.id" @click="requestRefund(order)">Retry refund</button>
                  <button v-if="canReleaseHold(order)" type="button" class="min-h-10 rounded-ui-sm border border-border px-3 py-2 text-sm font-medium text-text-main transition hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50" :disabled="workingId === order.id" @click="releaseHold(order)">Release hold</button>
                </div>
                <span v-else class="text-sm text-text-muted">No action</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

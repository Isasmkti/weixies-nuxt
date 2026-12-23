<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getCurrentSeller } from '../../../../services/sellerService'
import { sGetSellerProduct, sUpdateSellerProduct } from '../../../../services/sellerProductsService'
import ProductEditor from '../../../../components/products/ProductEditor.vue'

const route = useRoute()
const router = useRouter()
const sellerId = ref(null)
const product = ref(null)
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')

onMounted(async () => {
  try {
    const seller = await getCurrentSeller()
    if (!seller?.id) throw new Error('Seller profile was not found.')
    sellerId.value = seller.id
    product.value = await sGetSellerProduct(route.params.id, seller.id)
    if (!product.value) throw new Error('Product not found or you do not have access to it.')
  } catch (error) {
    errorMessage.value = error.message || 'Unable to load product.'
  } finally {
    loading.value = false
  }
})

const save = async (payload) => {
  if (!sellerId.value) {
    errorMessage.value = 'Seller profile was not found.'
    return
  }

  saving.value = true
  errorMessage.value = ''
  try {
    await sUpdateSellerProduct(route.params.id, sellerId.value, payload)
    await router.push('/seller/products')
  } catch (error) {
    errorMessage.value = error.message || 'Unable to update product.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <main class="px-4 py-6 sm:px-6 sm:py-9">
    <div v-if="loading" class="mx-auto flex min-h-64 max-w-6xl items-center justify-center rounded-ui-lg border border-border bg-surface text-sm font-medium text-text-muted" role="status">
      Loading product details...
    </div>
    <div v-else-if="errorMessage && !product" class="mx-auto max-w-6xl rounded-ui-sm border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
      {{ errorMessage }}
    </div>
    <ProductEditor
      v-else-if="product"
      mode="seller"
      :initial-product="product"
      :submitting="saving"
      :error="errorMessage"
      back-to="/seller/products"
      back-label="My products"
      @save="save"
    />
  </main>
</template>

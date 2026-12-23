<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductsStore } from '../../../../stores/productsStore'
import { sGetById } from '../../../../services/productsService'
import ProductEditor from '../../../../components/products/ProductEditor.vue'

const route = useRoute()
const router = useRouter()
const productsStore = useProductsStore()
const product = ref(null)
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')

onMounted(async () => {
  try {
    product.value = await sGetById(route.params.id)
    if (!product.value) throw new Error('Product was not found.')
  } catch (error) {
    errorMessage.value = error.message || 'Failed to load product details.'
  } finally {
    loading.value = false
  }
})

const save = async (payload) => {
  saving.value = true
  errorMessage.value = ''
  try {
    await productsStore.updateProduct(route.params.id, payload)
    await router.push('/admin')
  } catch (error) {
    errorMessage.value = error.message || 'Failed to save product.'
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
      mode="admin"
      :initial-product="product"
      :submitting="saving"
      :error="errorMessage"
      back-to="/admin"
      back-label="Back to admin"
      @save="save"
    />
  </main>
</template>

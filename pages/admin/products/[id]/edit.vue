<template>
  <div class="mx-auto w-full max-w-4xl font-sans">
    <header class="mb-6 flex items-center gap-4">
      <NuxtLink to="/admin" aria-label="Back to admin" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-ui-sm text-text-muted transition hover:bg-bg-alt hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
      </NuxtLink>
      <div>
        <p class="text-sm font-medium text-primary">Product editor</p>
        <h1 class="text-2xl font-semibold tracking-tight text-text-main sm:text-3xl">{{ isEditMode ? 'Edit product' : 'Create product' }}</h1>
      </div>
    </header>

    <div class="rounded-ui-lg border border-border bg-surface p-4 shadow-elevation-1 sm:p-6">
      <form class="space-y-6" @submit.prevent="handleSubmit">
        <nav aria-label="Product sections" class="-mb-px flex max-w-full gap-5 overflow-x-auto border-b border-border">
          <button
            v-for="section in sections"
            :key="section.id"
            type="button"
            class="shrink-0 border-b-2 px-1 py-3 text-sm font-medium text-text-main transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            :class="activeSection === section.id ? 'border-primary' : 'border-transparent'"
            :aria-pressed="activeSection === section.id"
            @click="activeSection = section.id"
          >
            {{ section.label }}
          </button>
        </nav>

        <p v-if="error" role="alert" class="rounded-ui-sm border border-danger/30 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">
          {{ error }}
        </p>

        <section v-show="activeSection === 'details'" aria-label="Product details" class="space-y-5">
          <label class="block">
            <span class="mb-2 block text-sm font-medium text-text-main">Product name</span>
            <input
              v-model="form.name"
              type="text"
              required
              :disabled="loading || activeSection !== 'details'"
              class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 text-sm text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="e.g. Premium wireless headphones"
            >
          </label>

          <label class="block">
            <span class="mb-2 block text-sm font-medium text-text-main">Slug</span>
            <input
              v-model="form.slug"
              type="text"
              :disabled="loading || activeSection !== 'details'"
              class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="e.g. premium-wireless-headphones"
            >
            <span class="mt-1.5 block text-xs text-text-muted">Used in the product URL.</span>
          </label>

          <AdminProductCategoryPicker v-model="form.categoryIds" />

          <label class="block">
            <span class="mb-2 block text-sm font-medium text-text-main">Description</span>
            <textarea
              v-model="form.description"
              rows="5"
              required
              :disabled="loading || activeSection !== 'details'"
              class="w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 text-sm leading-6 text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="Describe what buyers receive and how they can use it."
            />
          </label>

          <label class="block max-w-sm">
            <span class="mb-2 block text-sm font-medium text-text-main">Base price (Rp)</span>
            <input
              v-model.number="form.price"
              type="number"
              step="1"
              min="1"
              required
              :disabled="loading || activeSection !== 'details'"
              class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 text-sm text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60"
              placeholder="0"
            >
          </label>
        </section>

        <section v-show="activeSection === 'specifications'" aria-label="Product specifications">
          <ProductSpecificationsEditor v-model="form.specs" :disabled="loading || activeSection !== 'specifications'" />
        </section>

        <section v-show="activeSection === 'licenses'" aria-label="Product licenses">
          <ProductLicensesEditor v-model="form.licenses" :base-price="form.price" :disabled="loading || activeSection !== 'licenses'" />
        </section>

        <section v-show="activeSection === 'media'" aria-label="Product images and file" class="space-y-6">
          <ProductImageUploader v-model="form.images" input-name="admin-main-image" :disabled="loading || activeSection !== 'media'" @changed="imagesDirty = true" />
          <div>
            <label for="product-zip" class="mb-2 block text-sm font-medium text-text-main">{{ currentRelease ? 'Upload new version' : 'Product ZIP file' }}</label>
            <input
              id="product-zip"
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              :required="!existingZipFile"
              :disabled="loading || activeSection !== 'media'"
              class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2 text-sm text-text-main file:mr-3 file:rounded-ui-xs file:border-0 file:bg-bg-alt file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60"
              @change="handleZipChange"
            >
            <p class="mt-1.5 text-xs leading-5 text-text-muted">Uploading a ZIP publishes version {{ nextVersion }} with a fresh 3-download allowance for every eligible buyer. Maximum size: 200 MB.</p>
            <p v-if="zipFile" class="mt-2 text-sm font-medium text-text-main">Selected for version {{ nextVersion }}: {{ zipFile.name }}</p>
            <p v-else-if="currentRelease" class="mt-2 text-sm text-text-muted">Current version {{ currentRelease.version }}: {{ currentRelease.file_name }}</p>
          </div>
        </section>

        <div class="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <button type="submit" :disabled="loading" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-ui-md bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-wait disabled:opacity-60">
            <svg v-if="loading" class="h-4 w-4 animate-spin motion-reduce:animate-none" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            {{ loading ? 'Saving...' : isEditMode ? 'Save changes' : 'Create product' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductsStore } from '../../../../stores/productsStore'
import { useCategoriesStore } from '../../../../stores/categoriesStore'
import { sGetById } from '../../../../services/productsService'
import AdminProductCategoryPicker from '../../../../components/products/AdminProductCategoryPicker.vue'
import ProductImageUploader from '../../../../components/products/ProductImageUploader.vue'
import ProductSpecificationsEditor from '../../../../components/products/ProductSpecificationsEditor.vue'
import ProductLicensesEditor from '../../../../components/products/ProductLicensesEditor.vue'
import { createDefaultProductLicense } from '../../../../utils/productLicenses'
import { validateProductSubmission, validateProductZip } from '../../../../utils/productSubmission'
import { latestProductRelease, nextProductVersion, pendingProductRelease } from '../../../../utils/productVersions'

const route = useRoute()
const router = useRouter()
const productsStore = useProductsStore()
const categoriesStore = useCategoriesStore()

const isEditMode = computed(() => !!route.params.id)
const loading = ref(false)
const error = ref(null)
const activeSection = ref('details')
const sections = [
    { id: 'details', label: 'Details' },
    { id: 'specifications', label: 'Specifications' },
    { id: 'licenses', label: 'Licenses' },
    { id: 'media', label: 'Images & file' },
]

const form = ref({
    name: '',
    description: '',
    price: 0,
    slug: '',
    images: [],
    categoryIds: [], // Array of category UUIDs
    specs: [],
    licenses: [createDefaultProductLicense(0)]
})
const zipFile = ref(null)
const existingZipFile = ref(null)
const productFiles = ref([])
const currentRelease = computed(() => latestProductRelease(productFiles.value))
const nextVersion = computed(() => nextProductVersion(productFiles.value))
const imagesDirty = ref(false)

const handleZipChange = (event) => {
    const file = event.target.files?.[0] ?? null
    try {
        validateProductZip(file)
    } catch (err) {
        event.target.value = ''
        error.value = err.message
        zipFile.value = null
        return
    }
    error.value = null
    zipFile.value = file
}

onMounted(async () => {
    // Always load categories
    categoriesStore.fetchCategories()

    if (isEditMode.value) {
        loading.value = true
        try {
            const product = await sGetById(route.params.id)
            if (product) {
                form.value = {
                    name: product.name,
                    description: product.description,
                    price: product.price,
                    slug: product.slug,
                    images: product.product_images ? [...product.product_images].sort((a,b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0)) : [],
                    categoryIds: product.product_categories ? product.product_categories.map(pc => pc.category_id) : [],
                    specs: product.product_specs ? [...product.product_specs].sort((a, b) => Number(a.sort_order) - Number(b.sort_order)) : [],
                    licenses: product.product_licenses?.length
                        ? [...product.product_licenses].sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
                        : [createDefaultProductLicense(product.price)]
                }
                productFiles.value = product.product_files || []
                existingZipFile.value = currentRelease.value || pendingProductRelease(productFiles.value)
                imagesDirty.value = false
            }
        } catch (err) {
            error.value = 'Failed to load product details'
            console.error(err)
        } finally {
            loading.value = false
        }
    }
})

const handleSubmit = async () => {
    loading.value = true
    error.value = null

    try {
        validateProductSubmission(
            { ...form.value, zipFile: zipFile.value },
            { hasExistingZip: Boolean(existingZipFile.value) },
        )
        const payload = {
            ...form.value,
            syncImages: !isEditMode.value || imagesDirty.value,
            zipFile: zipFile.value
        }

        if (isEditMode.value) {
            await productsStore.updateProduct(route.params.id, payload)
        } else {
            await productsStore.createProduct(payload)
        }
        router.push('/admin')
    } catch (err) {
        error.value = err.message || 'Failed to save product'
    } finally {
        loading.value = false
    }
}
</script>

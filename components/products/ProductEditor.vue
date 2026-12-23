<script setup>
import { computed, ref, watch } from 'vue'
import { useCategoriesStore } from '../../stores/categoriesStore'
import { createProductSlug } from '../../services/sellerProductsService'
import { createDefaultProductLicense } from '../../utils/productLicenses'
import { validateProductSubmission, validateProductZip } from '../../utils/productSubmission'
import { latestProductRelease, nextProductVersion, pendingProductRelease } from '../../utils/productVersions'
import ProductCategoryPicker from './ProductCategoryPicker.vue'
import ProductImageUploader from './ProductImageUploader.vue'
import ProductSpecificationsEditor from './ProductSpecificationsEditor.vue'
import ProductLicensesEditor from './ProductLicensesEditor.vue'

const props = defineProps({
  initialProduct: { type: Object, default: null },
  mode: { type: String, default: 'admin' },
  submitting: { type: Boolean, default: false },
  error: { type: String, default: '' },
  backTo: { type: String, required: true },
  backLabel: { type: String, required: true },
})

const emit = defineEmits(['save'])
const categoriesStore = useCategoriesStore()

const sections = [
  { id: 'details', label: 'Product details', description: 'Name, description, price and categories' },
  { id: 'specifications', label: 'Specifications', description: 'The details buyers need to know' },
  { id: 'licenses', label: 'License tiers', description: 'Pricing and permitted usage' },
  { id: 'media', label: 'Images & file', description: 'Listing visuals and downloadable ZIP' },
]

const activeSection = ref('details')
const zipFile = ref(null)
const imagesDirty = ref(false)
const validationError = ref('')
const form = ref(createForm())

function createForm(product = null) {
  const price = Number(product?.price) || 0
  return {
    name: product?.name || '',
    slug: product?.slug || '',
    description: product?.description || '',
    price,
    images: product?.product_images
      ? [...product.product_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
      : [],
    categoryIds: product?.product_categories?.map((item) => item.category_id) || [],
    specs: product?.product_specs
      ? [...product.product_specs]
        .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
        .map((spec) => ({ ...spec, _key: `saved-spec-${spec.id}` }))
      : [],
    licenses: product?.product_licenses?.length
      ? [...product.product_licenses]
        .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
        .map((license) => ({ ...license }))
      : [createDefaultProductLicense(price)],
  }
}

watch(() => props.initialProduct, (product) => {
  form.value = createForm(product)
  zipFile.value = null
  imagesDirty.value = false
  validationError.value = ''
}, { immediate: true })

const isSeller = computed(() => props.mode === 'seller')
const productFiles = computed(() => props.initialProduct?.product_files || [])
const currentRelease = computed(() => latestProductRelease(productFiles.value))
const pendingRelease = computed(() => pendingProductRelease(productFiles.value))
const existingRelease = computed(() => pendingRelease.value || currentRelease.value)
const nextVersion = computed(() => nextProductVersion(productFiles.value))
const activeSectionData = computed(() => sections.find((section) => section.id === activeSection.value))
const statusLabel = computed(() => {
  const status = props.initialProduct?.status
  if (!status) return ''
  return {
    draft: 'Draft',
    pending_review: 'In review',
    published: 'Published',
    suspended: 'Suspended',
  }[status] || status.replaceAll('_', ' ')
})

const sectionDisabled = (id) => props.submitting || activeSection.value !== id

const handleZipChange = (event) => {
  const file = event.target.files?.[0] || null
  validationError.value = ''
  try {
    validateProductZip(file)
  } catch (error) {
    event.target.value = ''
    zipFile.value = null
    validationError.value = error.message
    return
  }
  zipFile.value = file
}

const submit = () => {
  validationError.value = ''
  const payload = {
    ...form.value,
    slug: form.value.slug.trim() || createProductSlug(form.value.name),
    specs: form.value.specs
      .map((spec) => ({
        spec_name: String(spec.spec_name || '').trim(),
        spec_value: String(spec.spec_value || '').trim(),
      }))
      .filter((spec) => spec.spec_name || spec.spec_value),
    syncImages: !props.initialProduct || imagesDirty.value,
    zipFile: zipFile.value,
  }

  try {
    validateProductSubmission(payload, { hasExistingZip: Boolean(existingRelease.value) })
    emit('save', payload)
  } catch (error) {
    validationError.value = error.message
  }
}

categoriesStore.fetchCategories()
</script>

<template>
  <div class="mx-auto w-full max-w-6xl font-poppins">
    <header class="mb-7">
      <NuxtLink :to="backTo" class="inline-flex min-h-10 items-center gap-2 rounded-lg text-sm font-semibold text-text-muted transition hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
        <svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m10 19-7-7m0 0 7-7m-7 7h18" />
        </svg>
        {{ backLabel }}
      </NuxtLink>
      <div class="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary">{{ isSeller ? 'Seller workspace' : 'Catalog management' }}</p>
          <h1 class="mt-2 text-3xl font-semibold tracking-tight text-text-main sm:text-4xl">Edit product</h1>
          <p class="mt-2 max-w-2xl text-sm leading-6 text-text-muted">
            {{ isSeller ? 'Update your listing and submit the changes for review.' : 'Update product information, licensing and downloadable content.' }}
          </p>
        </div>
        <span v-if="statusLabel" class="inline-flex min-h-8 items-center rounded-full border border-border bg-surface px-3 text-xs font-semibold text-text-muted">
          {{ statusLabel }}
        </span>
      </div>
    </header>

    <form class="overflow-hidden rounded-ui-lg border border-border bg-surface shadow-elevation-1" @submit.prevent="submit">
      <div class="border-b border-border bg-bg/50 p-4 sm:p-6">
        <nav class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" aria-label="Product editor sections">
          <button
            v-for="(section, index) in sections"
            :key="section.id"
            type="button"
            :aria-pressed="activeSection === section.id"
            class="group flex min-h-[76px] items-start gap-3 rounded-ui-sm border px-3 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            :class="activeSection === section.id
              ? 'border-primary/40 bg-primary/5'
              : 'border-border bg-surface hover:border-primary/25 hover:bg-bg'"
            @click="activeSection = section.id"
          >
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums transition"
              :class="activeSection === section.id ? 'bg-primary text-white' : 'bg-bg-alt text-text-muted'"
            >
              {{ String(index + 1).padStart(2, '0') }}
            </span>
            <span class="min-w-0">
              <span class="block text-sm font-semibold text-text-main">{{ section.label }}</span>
              <span class="mt-1 block text-xs leading-4 text-text-muted">{{ section.description }}</span>
            </span>
          </button>
        </nav>
      </div>

      <div class="p-4 sm:p-7 lg:p-8">
        <div class="mb-6 border-b border-border pb-5">
          <p class="text-xs font-semibold uppercase tracking-[0.15em] text-text-muted">Product editor</p>
          <h2 class="mt-1 text-xl font-semibold text-text-main">{{ activeSectionData?.label }}</h2>
          <p class="mt-1 text-sm text-text-muted">{{ activeSectionData?.description }}</p>
        </div>

        <p v-if="error || validationError" role="alert" class="mb-5 rounded-ui-sm border border-danger/30 bg-danger/5 px-4 py-3 text-sm leading-5 text-danger">
          {{ error || validationError }}
        </p>

        <section v-show="activeSection === 'details'" aria-label="Product details" class="space-y-5">
          <div class="grid gap-5 md:grid-cols-2">
            <label class="block">
              <span class="mb-2 block text-sm font-semibold text-text-main">Product name</span>
              <input v-model.trim="form.name" type="text" required maxlength="160" :disabled="sectionDisabled('details')" placeholder="e.g. Premium design template" class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 text-sm text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60">
            </label>
            <label class="block">
              <span class="mb-2 block text-sm font-semibold text-text-main">Product URL slug</span>
              <input v-model.trim="form.slug" type="text" :disabled="sectionDisabled('details')" placeholder="Generated from the product name" class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 font-mono text-sm text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60">
              <span class="mt-1.5 block text-xs text-text-muted">Leave blank to generate it from the product name.</span>
            </label>
          </div>

          <label class="block">
            <span class="mb-2 block text-sm font-semibold text-text-main">Description</span>
            <textarea v-model.trim="form.description" rows="5" required :disabled="sectionDisabled('details')" placeholder="Describe what buyers receive and how they can use it." class="w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 text-sm leading-6 text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60" />
          </label>

          <div class="grid gap-5 md:grid-cols-2">
            <label class="block max-w-sm">
              <span class="mb-2 block text-sm font-semibold text-text-main">Base price (Rp)</span>
              <input v-model.number="form.price" type="number" step="1" min="1" required :disabled="sectionDisabled('details')" placeholder="0" class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2.5 text-sm text-text-main outline-none transition placeholder:text-text-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-60">
            </label>
          </div>

          <ProductCategoryPicker
            v-model="form.categoryIds"
            :disabled="sectionDisabled('details')"
            :allow-create="!isSeller"
          />
        </section>

        <section v-show="activeSection === 'specifications'" aria-label="Product specifications">
          <ProductSpecificationsEditor v-model="form.specs" :disabled="sectionDisabled('specifications')" />
        </section>

        <section v-show="activeSection === 'licenses'" aria-label="Product license tiers">
          <ProductLicensesEditor v-model="form.licenses" :base-price="form.price" :disabled="sectionDisabled('licenses')" />
        </section>

        <section v-show="activeSection === 'media'" aria-label="Product images and file" class="space-y-7">
          <ProductImageUploader v-model="form.images" input-name="product-main-image" :disabled="sectionDisabled('media')" @changed="imagesDirty = true" />

          <div class="border-t border-border pt-6">
            <div class="mb-3">
              <label for="product-zip" class="block text-sm font-semibold text-text-main">{{ currentRelease ? 'Upload a new version' : 'Product ZIP file' }}</label>
              <p class="mt-1 text-xs leading-5 text-text-muted">
                {{ isSeller
                  ? `A new ZIP will be reviewed before release. Version ${nextVersion} gives eligible buyers a fresh 3-download allowance. Maximum size: 200 MB.`
                  : `Uploading publishes version ${nextVersion} and gives eligible buyers a fresh 3-download allowance. Maximum size: 200 MB.` }}
              </p>
            </div>
            <input id="product-zip" type="file" accept=".zip,application/zip,application/x-zip-compressed" :required="!existingRelease" :disabled="sectionDisabled('media')" class="min-h-11 w-full rounded-ui-sm border border-border bg-bg px-3 py-2 text-sm text-text-main file:mr-3 file:rounded-ui-xs file:border-0 file:bg-bg-alt file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-60" @change="handleZipChange">
            <p v-if="zipFile" class="mt-2 text-sm font-medium text-text-main">Selected for version {{ nextVersion }}: {{ zipFile.name }}</p>
            <p v-if="pendingRelease" class="mt-2 text-sm font-medium text-warning">Pending review: {{ pendingRelease.file_name }}</p>
            <p v-if="currentRelease" class="mt-2 text-sm text-text-muted">Current version {{ currentRelease.version }}: {{ currentRelease.file_name }}</p>
            <p v-if="!existingRelease" class="mt-2 text-xs font-medium text-warning">A ZIP file is required before this product can be saved.</p>
          </div>
        </section>
      </div>

      <footer class="flex flex-col-reverse gap-3 border-t border-border bg-bg/40 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p class="text-xs leading-5 text-text-muted">Your changes are saved with the product's current review workflow.</p>
        <button type="submit" :disabled="submitting" class="inline-flex min-h-11 items-center justify-center gap-2 rounded-ui-md bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-wait disabled:opacity-60">
          <svg v-if="submitting" class="h-4 w-4 animate-spin motion-reduce:animate-none" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          {{ submitting ? 'Saving...' : isSeller ? 'Save and submit for review' : 'Save product changes' }}
        </button>
      </footer>
    </form>
  </div>
</template>

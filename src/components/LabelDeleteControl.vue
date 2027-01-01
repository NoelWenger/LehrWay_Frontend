<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
} from 'vue'

import { currentUser } from '@/services/auth'

import {
  json,
  request,
} from '@/services/lehrway-api'

import { confirmAction } from '@/composables/useConfirm'
import SearchableSelect from '@/components/SearchableSelect.vue'

interface Label {
  id: number
  name: string
  farbe: string
}

const props = defineProps<{
  disabled: boolean
  controlId: string
}>()

const emit = defineEmits<{
  deleted: []
  'busy-change': [busy: boolean]
}>()

const pageUserId = currentUser.value?.id

const labels = ref<Label[]>([])
const selectedId = ref<number | null>(null)

const loading = ref(false)
const saving = ref(false)

const error = ref('')
const success = ref('')

const selectedLabel = computed(() =>
  labels.value.find(
    label => label.id === selectedId.value,
  ),
)

async function loadLabels() {
  if (loading.value) return

  loading.value = true

  try {
    const rows = await request<Label[]>('/labels')

    labels.value = rows.map(label => ({
      ...label,
      id: Number(label.id),
    }))

    if (
      !labels.value.some(
        label => label.id === selectedId.value,
      )
    ) {
      selectedId.value = null
    }
  } finally {
    loading.value = false
  }
}

async function refreshLabels() {
  if (
    props.disabled ||
    saving.value ||
    loading.value
  ) {
    return
  }

  error.value = ''

  try {
    await loadLabels()
  } catch (cause) {
    error.value = cause instanceof Error
      ? cause.message
      : 'Labels konnten nicht geladen werden.'
  }
}

async function deleteLabel() {
  const label = selectedLabel.value

  if (
    !label ||
    props.disabled ||
    saving.value ||
    loading.value
  ) {
    return
  }

  error.value = ''
  success.value = ''

  saving.value = true
  emit('busy-change', true)

  try {
    const confirmed = await confirmAction({
      title: 'Label dauerhaft löschen?',
      message:
        `„${label.name}“ wird aus dem Labelkatalog und ` +
        'aus allen Klassen in sämtlichen Schuljahren entfernt. ' +
        'Bestehende Logs bleiben erhalten.',
      confirmLabel: 'Dauerhaft löschen',
      tone: 'danger',
    })

    if (!confirmed) return

    await request(
      `/labels/${label.id}`,
      json('DELETE', {
        expectedUserId: pageUserId,
      }),
    )

    labels.value = labels.value.filter(
      item => item.id !== label.id,
    )

    selectedId.value = null

    success.value =
      `Label „${label.name}“ wurde dauerhaft gelöscht.`

    emit('deleted')
  } catch (cause) {
    error.value = cause instanceof Error
      ? cause.message
      : 'Das Label konnte nicht gelöscht werden.'
  } finally {
    saving.value = false
    emit('busy-change', false)
  }
}

onMounted(refreshLabels)
</script>

<template>
  <section class="label-delete-control">
    <h3>Label dauerhaft löschen</h3>

    <p>
      Entfernt das Label aus allen Klassen
      und Schuljahren.
    </p>

    <form
      class="form-stack"
      @submit.prevent="deleteLabel"
    >
      <label :for="controlId">
        Label auswählen
      </label>

      <SearchableSelect
        :id="controlId"
        v-model="selectedId"
        placeholder="Label auswählen"
        :disabled="
          disabled ||
          saving ||
          loading
        "
        :options="labels.map(label => ({
          value: label.id,
          label: label.name,
        }))"
      />

      <button
        type="submit"
        class="danger-button"
        :disabled="
          disabled ||
          saving ||
          loading ||
          !selectedLabel
        "
      >
        {{
          saving
            ? 'Wird bearbeitet …'
            : 'Label dauerhaft löschen'
        }}
      </button>

      <button
        type="button"
        :disabled="
          disabled ||
          saving ||
          loading
        "
        @click="refreshLabels"
      >
        Labelliste aktualisieren
      </button>
    </form>

    <p
      v-if="loading"
      role="status"
    >
      Labels werden geladen …
    </p>

    <p v-else-if="!labels.length && !error">
      Keine Labels vorhanden.
    </p>

    <p
      v-if="error"
      class="error-message"
      role="alert"
    >
      {{ error }}
    </p>

    <p
      v-if="success"
      role="status"
    >
      {{ success }}
    </p>
  </section>
</template>

<style scoped>
.label-delete-control {
  margin: 24px 0;
  padding-top: 20px;
  border-top: 1px solid var(--lw-line, #d5ded6);
}

.label-delete-control p {
  font-size: 0.875rem;
}
</style>

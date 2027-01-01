<script setup lang="ts">
import {
  computed,
  onMounted,
  ref,
  watch,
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
  renamed: []
  'busy-change': [busy: boolean]
}>()

const pageUserId = currentUser.value?.id

const labels = ref<Label[]>([])
const selectedId = ref<number | null>(null)
const editedName = ref('')

const loading = ref(false)
const saving = ref(false)

const error = ref('')
const success = ref('')

const selectedLabel = computed(() =>
  labels.value.find(
    label => label.id === selectedId.value,
  ),
)

const blocked = computed(
  () =>
    props.disabled ||
    saving.value ||
    loading.value,
)

watch(
  () => [
    selectedLabel.value?.id,
    selectedLabel.value?.name,
  ],
  () => {
    editedName.value = selectedLabel.value?.name ?? ''
  },
  { immediate: true },
)

function errorText(cause: unknown) {
  return cause instanceof Error
    ? cause.message
    : 'Die Labeländerung konnte nicht gespeichert werden.'
}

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
  if (blocked.value) return

  error.value = ''

  try {
    await loadLabels()
  } catch (cause) {
    error.value = errorText(cause)
  }
}

function setSaving(value: boolean) {
  saving.value = value
  emit('busy-change', value)
}

async function renameLabel() {
  const label = selectedLabel.value

  if (!label || blocked.value) return

  const name = editedName.value.trim()

  error.value = ''
  success.value = ''

  if (
    !name ||
    Array.from(name).length > 50
  ) {
    error.value =
      'Bitte einen Labelnamen mit 1 bis 50 Zeichen eingeben.'
    return
  }

  if (name === label.name) return

  setSaving(true)

  try {
    const result = await request<{
      changed: boolean
      label: Label
    }>(
      `/labels/${label.id}`,
      json('PATCH', {
        name,
        expectedName: label.name,
        expectedUserId: pageUserId,
      }),
    )

    labels.value = labels.value
      .map(item =>
        item.id === label.id
          ? result.label
          : item,
      )
      .sort((a, b) =>
        a.name.localeCompare(
          b.name,
          'de-CH',
        ),
      )

    success.value =
      `Label wurde in „${result.label.name}“ umbenannt.`

    if (result.changed) {
      emit('renamed')
    }
  } catch (cause) {
    error.value = errorText(cause)
  } finally {
    setSaving(false)
  }
}

async function deleteLabel() {
  const label = selectedLabel.value

  if (!label || blocked.value) return

  error.value = ''
  success.value = ''

  setSaving(true)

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
    error.value = errorText(cause)
  } finally {
    setSaving(false)
  }
}

onMounted(() => {
  void loadLabels().catch(cause => {
    error.value = errorText(cause)
  })
})
</script>

<template>
  <section class="label-delete-control">
    <h3>Labels verwalten</h3>

    <p>
      Namensänderungen gelten für alle Klassen
      und Schuljahre.
    </p>

    <label :for="controlId">
      Label auswählen
    </label>

    <SearchableSelect
      :id="controlId"
      v-model="selectedId"
      placeholder="Label auswählen"
      :disabled="blocked"
      :options="labels.map(label => ({
        value: label.id,
        label: label.name,
      }))"
    />

    <form
      v-if="selectedLabel"
      class="form-stack label-rename-form"
      @submit.prevent="renameLabel"
    >
      <label :for="controlId + '-name'">
        Labelname
      </label>

      <input
        :id="controlId + '-name'"
        v-model="editedName"
        type="text"
        maxlength="50"
        :disabled="blocked"
        required
      >

      <button
        type="submit"
        class="primary-button"
        :disabled="
          blocked ||
          !editedName.trim() ||
          editedName.trim() === selectedLabel.name
        "
      >
        Namen speichern
      </button>

      <button
        type="button"
        class="danger-button"
        :disabled="blocked"
        @click="deleteLabel"
      >
        Label dauerhaft löschen
      </button>
    </form>

    <button
      type="button"
      class="label-refresh-button"
      :disabled="blocked"
      @click="refreshLabels"
    >
      Labelliste aktualisieren
    </button>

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
      class="label-success"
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

.label-rename-form {
  margin-top: 14px;
}

.label-refresh-button {
  margin-top: 12px;
}

.label-success {
  color: var(--lw-accent, #205447);
}
</style>

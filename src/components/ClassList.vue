<script setup lang="ts">
import { ref, watch } from 'vue'
import type { SchoolClass } from '@/types/lehrway'

const props = defineProps<{
  classes: SchoolClass[]
  totalCount: number
  selectedClassId: number | null
  disabled: boolean
  searching: boolean
  limit: number
  expanded: boolean
  hiddenClassCount: number
}>()

const emit = defineEmits<{
  select: [id: number]
  'change-limit': [limit: number]
  'toggle-expanded': []
}>()

const draftLimit = ref(String(props.limit))
const limitError = ref('')

watch(
  () => props.limit,
  value => {
    draftLimit.value = String(value)
    limitError.value = ''
  },
)

function commitLimit() {
  if (props.disabled) return

  const value = Number(draftLimit.value)

  if (
    !draftLimit.value.trim() ||
    !Number.isSafeInteger(value) ||
    value < 1
  ) {
    limitError.value =
      'Bitte eine ganze Zahl ab 1 eingeben.'
    return
  }

  limitError.value = ''
  draftLimit.value = String(value)

  emit('change-limit', value)
}

function updateDraft(event: Event) {
  draftLimit.value =
    (event.target as HTMLInputElement).value

  limitError.value = ''
}
</script>

<template>
  <div
    v-if="totalCount"
    class="class-list"
  >
    <div class="class-list-toolbar">
      <span
        class="class-list-count"
        role="status"
      >
        {{
          searching
            ? `${classes.length} Treffer`
            : `${classes.length} von ${totalCount} Klassen`
        }}
      </span>

      <label
        v-if="!searching"
        class="class-list-limit"
        for="class-list-limit"
      >
        <span>Anzeigen</span>

        <input
          id="class-list-limit"
          type="number"
          min="1"
          step="1"
          inputmode="numeric"
          :value="draftLimit"
          :disabled="disabled"
          :aria-invalid="
            limitError ? true : undefined
          "
          :aria-describedby="
            limitError
              ? 'class-list-limit-error'
              : undefined
          "
          @input="updateDraft"
          @change="commitLimit"
          @keydown.enter.prevent="commitLimit"
        >
      </label>
    </div>

    <p
      v-if="limitError"
      id="class-list-limit-error"
      class="error-message"
      role="alert"
    >
      {{ limitError }}
    </p>

    <ul
      id="sidebar-class-list"
      class="item-list"
    >
      <li
        v-for="klasse in classes"
        :key="klasse.id"
      >
        <button
          type="button"
          class="list-button"
          :class="{
            selected: selectedClassId === klasse.id,
          }"
          :disabled="disabled"
          @click="
            !disabled && emit('select', klasse.id)
          "
        >
          {{ klasse.name }}
        </button>
      </li>
    </ul>

    <button
      v-if="!searching && hiddenClassCount > 0"
      type="button"
      class="class-list-expand"
      :disabled="disabled"
      :aria-expanded="expanded"
      aria-controls="sidebar-class-list weekly-class-rows"
      @click="
        !disabled && emit('toggle-expanded')
      "
    >
      <span>
        {{
          expanded
            ? 'Weniger anzeigen'
            : `${hiddenClassCount} weitere ${hiddenClassCount === 1 ? 'Klasse' : 'Klassen'}`
        }}
      </span>

      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        :class="{
          'is-expanded': expanded,
        }"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.class-list {
  min-width: 0;
  margin-top: 18px;
}

.class-list-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.class-list-count {
  color: var(--lw-muted, #68746f);
  font-size: 12px;
}

.class-list .class-list-limit {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  font-size: 12px;
}

.class-list .class-list-limit input {
  width: 76px;
  min-height: 32px;
  margin: 0;
  padding: 5px 8px;
  font-size: 12px;
}

.class-list .item-list {
  margin: 10px 0;
}

.class-list .class-list-expand {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  width: 100%;
  margin: 0;
  padding: 10px 12px;

  border: 1px solid var(--lw-line, #dfe5df);
  background: var(--lw-surface-soft, #f7f8f6);
  color: var(--lw-accent, #205447);
  box-shadow: none;

  font-size: 12px;
}

.class-list-expand svg {
  flex-shrink: 0;
  width: 18px;
  height: 18px;

  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.class-list-expand svg.is-expanded {
  transform: rotate(180deg);
}

.class-list .error-message {
  margin: 8px 0;
  font-size: 12px;
}
</style>

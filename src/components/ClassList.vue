<script setup lang="ts">
import { computed, ref, watch } from 'vue'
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
  favoriteIds: number[]
  favoritesReady: boolean
}>()

const emit = defineEmits<{
  select: [id: number]
  'change-limit': [limit: number]
  'toggle-expanded': []
  'toggle-favorite': [id: number]
}>()

const favoriteSet = computed(
  () => new Set(props.favoriteIds),
)

const minimumLimit = computed(
  () => Math.max(1, props.favoriteIds.length),
)

const draftLimit = ref(String(props.limit))
const limitError = ref('')

watch(
  () => props.limit,
  value => {
    draftLimit.value = String(value)
    limitError.value = ''
  },
)

function restoreLimit(event?: Event) {
  draftLimit.value = String(props.limit)

  const input = event?.target as HTMLInputElement | null

  if (input) {
    input.value = draftLimit.value
  }
}

function commitLimit(event?: Event) {
  if (props.disabled) return

  const value = Number(draftLimit.value)

  if (
    !draftLimit.value.trim() ||
    !Number.isSafeInteger(value) ||
    value < 1
  ) {
    limitError.value =
      'Bitte eine ganze Zahl ab 1 eingeben.'

    restoreLimit(event)
    return
  }

  if (value < props.favoriteIds.length) {
    limitError.value =
      `Du hast ${props.favoriteIds.length} Favoriten. ` +
      'Entferne zuerst Sterne, um weniger Klassen anzuzeigen.'

    restoreLimit(event)
    return
  }

  limitError.value = ''
  draftLimit.value = String(value)

  emit('change-limit', value)
}

function updateDraft(event: Event) {
  const input = event.target as HTMLInputElement
  const value = Number(input.value)

  if (
    input.value.trim() &&
    Number.isFinite(value) &&
    value < minimumLimit.value
  ) {
    limitError.value = props.favoriteIds.length > 0
      ? `Entferne zuerst Favoriten, um weniger als ${minimumLimit.value} Klassen anzuzeigen.`
      : 'Bitte eine ganze Zahl ab 1 eingeben.'

    restoreLimit(event)
    return
  }

  draftLimit.value = input.value
  limitError.value = ''
}
</script>

<template>
  <div v-if="totalCount" class="class-list">
    <div class="class-list-toolbar">
      <span class="class-list-count" role="status">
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
          :min="minimumLimit"
          step="1"
          inputmode="numeric"
          :value="draftLimit"
          :disabled="disabled"
          :aria-invalid="limitError ? true : undefined"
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

    <p class="class-list-hint">
      {{ favoriteIds.length }} von {{ limit }}
      Favoritenplätzen belegt.
      Sterne halten Klassen in beiden Ansichten vorne.
    </p>

    <p
      v-if="limitError"
      id="class-list-limit-error"
      class="error-message"
      role="alert"
    >
      {{ limitError }}
    </p>

    <ul id="sidebar-class-list" class="item-list">
      <li
        v-for="klasse in classes"
        :key="klasse.id"
        class="class-list-row"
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

        <button
          type="button"
          class="favorite-star"
          :class="{
            'is-favorite': favoriteSet.has(klasse.id),
          }"
          :disabled="disabled || !favoritesReady"
          :aria-pressed="favoriteSet.has(klasse.id)"
          :aria-label="`${klasse.name}: ${
            favoriteSet.has(klasse.id)
              ? 'Favorit entfernen'
              : 'Als Favorit markieren'
          }`"
          :title="
            favoriteSet.has(klasse.id)
              ? 'Favorit entfernen'
              : 'Als Favorit markieren'
          "
          @click="
            !disabled &&
            favoritesReady &&
            emit('toggle-favorite', klasse.id)
          "
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="m12 3 2.78 5.63L21 9.54l-4.5 4.39 1.06 6.2L12 17.2l-5.56 2.93 1.06-6.2L3 9.54l6.22-.91Z"
            />
          </svg>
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
      @click="!disabled && emit('toggle-expanded')"
    >
      <span>
        {{
          expanded
            ? 'Weniger anzeigen'
            : `${hiddenClassCount} weitere ${
              hiddenClassCount === 1
                ? 'Klasse'
                : 'Klassen'
            }`
        }}
      </span>

      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        :class="{ 'is-expanded': expanded }"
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

.class-list-count,
.class-list-hint {
  color: var(--lw-muted, #68746f);
  font-size: 12px;
}

.class-list-hint {
  margin: 10px 0;
  line-height: 1.5;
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

.class-list .class-list-row {
  display: flex;
  align-items: center;
  gap: 6px;
}

.class-list-row .list-button {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.class-list .favorite-star,
.class-list .favorite-star:hover,
.class-list .favorite-star:active {
  display: grid;
  place-items: center;
  flex: 0 0 40px;
  width: 40px;
  height: 40px;
  min-height: 0;
  margin: 0;
  padding: 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--lw-accent, #205447);
  box-shadow: none;
}

.favorite-star svg {
  width: 23px;
  height: 23px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linejoin: round;
}

.favorite-star.is-favorite svg {
  fill: currentColor;
}

.class-list .favorite-star:focus {
  outline: none;
}

.class-list .favorite-star:focus-visible {
  outline: 2px solid var(--lw-accent, #205447);
  outline-offset: 2px;
}

.class-list .favorite-star:disabled {
  opacity: 0.45;
  cursor: default;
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

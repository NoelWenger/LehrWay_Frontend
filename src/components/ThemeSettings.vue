<script setup lang="ts">
import { computed } from 'vue'

import {
  themeMode,
  resolvedTheme,
  themeOwner,
  themeReady,
  themeLoading,
  themeSaving,
  themeError,
  themeMessage,
  saveTheme,
  reloadTheme,
} from '@/services/theme'

const props = defineProps<{
  userId: number
  disabled: boolean
}>()

const options = [
  {
    value: 'light' as const,
    title: 'Hell',
    detail: 'Helle Flächen und dunkle Schrift.',
  },
  {
    value: 'dark' as const,
    title: 'Dunkel',
    detail: 'Dunkle Flächen und helle Schrift.',
  },
  {
    value: 'system' as const,
    title: 'Automatisch',
    detail: 'Folgt der Einstellung deines Geräts.',
  },
]

const blocked = computed(
  () =>
    props.disabled ||
    themeOwner.value !== props.userId ||
    !themeReady.value ||
    themeLoading.value ||
    themeSaving.value,
)
</script>

<template>
  <section
    class="panel theme-settings"
    aria-labelledby="theme-settings-title"
  >
    <h2 id="theme-settings-title">
      Darstellung
    </h2>

    <p
      id="theme-settings-help"
      class="help-text"
    >
      Deine Auswahl wird für dein Konto auf allen Geräten gespeichert.
      Änderungen werden sofort angezeigt und automatisch gespeichert.
    </p>

    <fieldset
      class="theme-options"
      :disabled="blocked"
      aria-describedby="theme-settings-help"
    >
      <legend>Darstellungsmodus auswählen</legend>

      <label
        v-for="option in options"
        :key="option.value"
        class="theme-option"
      >
        <input
          type="radio"
          name="appearance-mode"
          :value="option.value"
          :checked="themeMode === option.value"
          @change="saveTheme(option.value)"
        >

        <span>
          <strong>{{ option.title }}</strong>
          <small>{{ option.detail }}</small>
        </span>
      </label>
    </fieldset>

    <p class="help-text">
      Aktuell: {{ resolvedTheme === 'dark' ? 'Dunkel' : 'Hell' }}.
      Bei „Automatisch“ werden Änderungen der Geräteeinstellung direkt übernommen.
    </p>

    <p
      v-if="themeLoading || themeSaving"
      class="help-text"
      role="status"
    >
      {{
        themeSaving
          ? 'Darstellung wird gespeichert...'
          : 'Darstellung wird geladen...'
      }}
    </p>

    <p
      v-else-if="themeMessage"
      class="theme-success"
      role="status"
    >
      {{ themeMessage }}
    </p>

    <div
      v-if="themeError"
      class="theme-error"
    >
      <p
        class="error-message"
        role="alert"
      >
        {{ themeError }}
      </p>

      <button
        type="button"
        :disabled="disabled || themeLoading || themeSaving"
        @click="reloadTheme"
      >
        Einstellung erneut laden
      </button>
    </div>
  </section>
</template>

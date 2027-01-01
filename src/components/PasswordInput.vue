<script setup lang="ts">
import { ref, watch } from 'vue'

defineOptions({
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    id: string
    modelValue: string
    autocomplete?: string
    placeholder?: string
    disabled?: boolean
    required?: boolean
    visibilityLabel?: string
  }>(),
  {
    autocomplete: 'current-password',
    placeholder: '',
    disabled: false,
    required: false,
    visibilityLabel: 'Passwort',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const visible = ref(false)

function updateValue(event: Event) {
  const input = event.target as HTMLInputElement

  emit('update:modelValue', input.value)
}

watch(
  () => props.disabled,
  disabled => {
    if (disabled) {
      visible.value = false
    }
  },
)
</script>

<template>
  <div class="password-field">
    <input
      v-bind="$attrs"
      :id="id"
      :value="modelValue"
      :type="visible ? 'text' : 'password'"
      :autocomplete="autocomplete"
      :placeholder="placeholder"
      :disabled="disabled"
      :required="required"
      :spellcheck="false"
      autocapitalize="off"
      @input="updateValue"
    >

    <button
      type="button"
      class="password-toggle"
      :disabled="disabled"
      :aria-controls="id"
      :aria-pressed="visible"
      :aria-label="
        `${visibilityLabel} ${
          visible ? 'verbergen' : 'anzeigen'
        }`
      "
      :title="
        `${visibilityLabel} ${
          visible ? 'verbergen' : 'anzeigen'
        }`
      "
      @pointerdown.prevent
      @click="visible = !visible"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"
        />

        <circle
          cx="12"
          cy="12"
          r="3"
        />

        <path
          v-if="visible"
          d="m3 3 18 18"
        />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.password-field {
  position: relative;
  width: 100%;
  min-width: 0;
}

.password-field input {
  box-sizing: border-box;
  width: 100%;
  padding-right: 58px;
}

/* Zusätzliches Augensymbol von Microsoft Edge ausblenden. */
.password-field input::-ms-reveal {
  display: none;
}

.password-field input::-ms-clear {
  display: none;
}

.password-field .password-toggle {
  position: absolute;
  top: 50%;
  right: 6px;
  transform: translateY(-50%);

  display: inline-flex;
  align-items: center;
  justify-content: center;

  width: 44px;
  height: 44px;
  min-height: 44px;
  margin: 0;
  padding: 10px;

  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--lw-accent, #205447);
  box-shadow: none;

  cursor: pointer;
}

.password-field button.password-toggle,
.password-field button.password-toggle:hover:not(:disabled),
.password-field button.password-toggle:focus,
.password-field button.password-toggle:active {
  appearance: none;
  border: 0;
  background: transparent;
  box-shadow: none;
  outline: none;
}

.password-field button.password-toggle:focus-visible {
  outline: 2px solid var(--lw-accent, #205447);
  outline-offset: 1px;
}

.password-field .password-toggle:disabled {
  opacity: 0.5;
  cursor: default;
}

.password-toggle svg {
  display: block;
  width: 22px;
  height: 22px;

  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>

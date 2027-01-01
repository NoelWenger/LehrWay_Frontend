<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  password: string
}>()

const length = computed(
  () => Array.from(props.password).length,
)

const bytes = computed(
  () => new TextEncoder().encode(props.password).length,
)

const message = computed(() => {
  if (bytes.value > 72) {
    return 'Zu lang: höchstens 72 UTF-8-Bytes.'
  }

  if (length.value < 8) {
    return 'Mindestens 8 Zeichen erforderlich.'
  }

  if (!props.password.trim()) {
    return 'Bitte mehr als nur Leerzeichen verwenden.'
  }

  return ''
})

const level = computed(() => {
  if (message.value) return 0

  const simple =
    /^(.)\1+$/u.test(props.password) ||
    /^\d+$/.test(props.password) ||
    /(password|passwort|qwerty|123456|abcdef)/i.test(
      props.password,
    )

  if (simple || length.value < 12) return 1
  if (length.value < 15) return 2
  if (length.value < 20) return 3

  return 4
})

const label = computed(
  () => [
    'Zu kurz oder ungültig',
    'Schwach',
    'Mittel',
    'Gut',
    'Sehr gut',
  ][level.value],
)
</script>

<template>
  <div
    class="password-strength"
    :class="`strength-${level}`"
  >
    <template v-if="password">
      <div class="strength-heading">
        <strong>
          Passwortstärke: {{ label }}
        </strong>

        <span>
          {{ length }} Zeichen · {{ bytes }}/72 Bytes
        </span>
      </div>

      <div
        class="strength-bars"
        aria-hidden="true"
      >
        <span
          v-for="part in 4"
          :key="part"
          :class="{ filled: part <= level }"
        />
      </div>

      <p
        v-if="message"
        class="strength-error"
      >
        {{ message }}
      </p>
    </template>

    <p class="strength-note">
      Mindestens 8 Zeichen. Empfehlenswert sind mindestens
      15 Zeichen, zum Beispiel eine eigene Passphrase.
      Die Anzeige ist eine einfache Orientierung anhand
      von Länge und Mustern.
    </p>
  </div>
</template>

<style scoped>
.password-strength {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.5;
  --strength-color: #ad4740;
}

.strength-heading {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 5px;
}

.strength-heading span,
.strength-note {
  color: var(--lw-muted, #68746f);
}

.strength-bars {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 5px;
  margin: 8px 0;
}

.strength-bars span {
  height: 5px;
  border-radius: 4px;
  background: #e4e9e5;
}

.strength-bars .filled {
  background: var(--strength-color);
}

.strength-2 {
  --strength-color: #a07820;
}

.strength-3 {
  --strength-color: #3c8058;
}

.strength-4 {
  --strength-color: #205447;
}

.strength-note,
.strength-error {
  margin: 6px 0 0;
}

.strength-error {
  color: var(--lw-danger, #a13232);
}
</style>

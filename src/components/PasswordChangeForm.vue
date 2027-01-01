<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import PasswordInput from '@/components/PasswordInput.vue'
import PasswordStrength from '@/components/PasswordStrength.vue'

import {
  ApiError,
  json,
  request,
} from '@/services/lehrway-api'

const props = defineProps<{
  userId: number
  disabled: boolean
}>()

const emit = defineEmits<{
  'busy-change': [value: boolean]
  changed: []
}>()

const currentPassword = ref('')
const newPassword = ref('')
const newPasswordConfirm = ref('')

const saving = ref(false)
const error = ref('')

function clearFields() {
  currentPassword.value = ''
  newPassword.value = ''
  newPasswordConfirm.value = ''
}

async function changePassword() {
  if (props.disabled || saving.value) return

  error.value = ''

  if (
    Array.from(newPassword.value).length < 8 ||
    !newPassword.value.trim()
  ) {
    error.value =
      'Das neue Passwort benötigt mindestens 8 Zeichen ' +
      'und darf nicht nur aus Leerzeichen bestehen.'
    return
  }

  if (
    new TextEncoder()
      .encode(newPassword.value)
      .length > 72
  ) {
    error.value =
      'Das neue Passwort darf höchstens 72 UTF-8-Bytes lang sein.'
    return
  }

  if (
    newPassword.value !==
    newPasswordConfirm.value
  ) {
    error.value =
      'Die neuen Passwörter stimmen nicht überein.'
    return
  }

  saving.value = true
  emit('busy-change', true)

  try {
    const result = await request<{
      success: boolean
    }>(
      '/profil/passwort',
      json('POST', {
        currentPassword: currentPassword.value,
        newPassword: newPassword.value,
        newPasswordConfirm: newPasswordConfirm.value,
        expectedUserId: props.userId,
      }),
    )

    if (!result?.success) {
      throw new ApiError(
        502,
        'Keine gültige Bestätigung erhalten. ' +
        'Prüfe bei der nächsten Anmeldung, welches Passwort gespeichert wurde.',
      )
    }

    clearFields()
    emit('changed')
  } catch (cause) {
    currentPassword.value = ''

    error.value = cause instanceof ApiError
      ? cause.message
      : 'Das Passwort konnte nicht geändert werden.'
  } finally {
    saving.value = false
    emit('busy-change', false)
  }
}

onBeforeUnmount(clearFields)
</script>

<template>
  <section
    class="panel password-change"
    aria-labelledby="password-change-title"
  >
    <h2 id="password-change-title">
      Passwort ändern
    </h2>

    <p class="password-info">
      Nach dem Speichern werden alle Sitzungen deines
      Kontos beendet. Melde dich danach mit dem neuen
      Passwort an.
    </p>

    <form
      class="password-change-form"
      @submit.prevent="changePassword"
    >
      <div>
        <label for="profile-current-password">
          Aktuelles Passwort
        </label>

        <PasswordInput
          id="profile-current-password"
          v-model="currentPassword"
          autocomplete="current-password"
          :disabled="disabled || saving"
          required
        />
      </div>

      <div>
        <label for="profile-new-password">
          Neues Passwort
        </label>

        <PasswordInput
          id="profile-new-password"
          v-model="newPassword"
          autocomplete="new-password"
          :disabled="disabled || saving"
          required
        />

        <PasswordStrength :password="newPassword" />
      </div>

      <div>
        <label for="profile-repeat-password">
          Neues Passwort wiederholen
        </label>

        <PasswordInput
          id="profile-repeat-password"
          v-model="newPasswordConfirm"
          autocomplete="new-password"
          visibility-label="Passwortwiederholung"
          :disabled="disabled || saving"
          required
        />
      </div>

      <p
        v-if="error"
        class="password-change-error"
        role="alert"
      >
        {{ error }}
      </p>

      <button
        type="submit"
        class="primary-button"
        :disabled="disabled || saving"
      >
        {{
          saving
            ? 'Passwort wird geändert...'
            : 'Passwort ändern'
        }}
      </button>
    </form>
  </section>
</template>

<style scoped>
.password-change {
  grid-column: 1 / -1;
}

.password-info {
  margin: 0 0 22px;
  max-width: 650px;
  color: var(--lw-muted, #68746f);
  font-size: 13px;
  line-height: 1.6;
}

.password-change-form {
  display: grid;
  gap: 18px;
  max-width: 560px;
}

.password-change-form label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
}

.password-change-form > button {
  justify-self: start;
  width: auto;
  margin: 0;
}

.password-change-error {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid #ecd1ce;
  border-radius: 10px;
  background: var(--lw-danger-soft, #fff2f0);
  color: var(--lw-danger, #a13232);
  font-size: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
</style>

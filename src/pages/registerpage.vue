<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import Footer from '@/components/Footer.vue'
import PasswordInput from '@/components/PasswordInput.vue'

const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')
const passwordConfirm = ref('')

const submitting = ref(false)
const errorMessage = ref('')
const passwordConfirmError = ref('')

const API_URL = '/api'

const handleRegister = async () => {
  if (submitting.value) return

  errorMessage.value = ''
  passwordConfirmError.value = ''

  if (password.value !== passwordConfirm.value) {
    passwordConfirmError.value =
      'Die Passwörter stimmen nicht überein.'

    return
  }

  submitting.value = true

  try {
    const response = await fetch(
      `${API_URL}/register`,
      {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Lehrway-Request': '1',
        },
        body: JSON.stringify({
          username: username.value.trim(),
          email: email.value,
          password: password.value,
        }),
      },
    )

    const data = await response.json()

    if (response.ok && data.success) {
      await router.push({
        path: '/',
        query: {
          registered: '1',
        },
      })
    } else {
      errorMessage.value =
        data.message ||
        'Registrierung fehlgeschlagen. Bitte versuche es erneut.'
    }
  } catch (error) {
    console.error(
      'Fehler bei der Registrierung:',
      error,
    )

    errorMessage.value =
      'Registrierung nicht möglich. Bitte prüfe deine Verbindung und versuche es erneut.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-shell page-auth">
    <header class="site-header">
      <div class="header-inner">
        <h1 class="brand">
          Lehr<span>way</span>
        </h1>
      </div>
    </header>

    <main class="page-main">
      <div class="auth-card">
        <h2>Registrierung</h2>

        <form
          :aria-busy="submitting"
          @submit.prevent="handleRegister"
          @input="errorMessage = ''"
        >
          <div class="form-group">
            <label for="register-username">
              Anzeigename
            </label>

            <input
              id="register-username"
              v-model.trim="username"
              type="text"
              autocomplete="nickname"
              placeholder="z. B. Kenan"
              maxlength="50"
              :disabled="submitting"
              required
            >
          </div>

          <div class="form-group">
            <label for="register-email">
              E-Mail:
            </label>

            <input
              id="register-email"
              v-model="email"
              type="email"
              autocomplete="email"
              placeholder="example@examplemail.ch"
              :disabled="submitting"
              required
            >
          </div>

          <div class="form-group">
            <label for="register-password">
              Passwort:
            </label>

            <PasswordInput
              id="register-password"
              v-model="password"
              autocomplete="new-password"
              placeholder="Passwort"
              :disabled="submitting"
              required
              @input="passwordConfirmError = ''"
            />
          </div>

          <div class="form-group">
            <label for="register-password-confirm">
              Passwort wiederholen:
            </label>

            <PasswordInput
              id="register-password-confirm"
              v-model="passwordConfirm"
              autocomplete="new-password"
              placeholder="Passwort wiederholen"
              visibility-label="Passwortwiederholung"
              :disabled="submitting"
              :aria-invalid="
                passwordConfirmError
                  ? true
                  : undefined
              "
              :aria-describedby="
                passwordConfirmError
                  ? 'password-confirm-error'
                  : undefined
              "
              required
              @input="passwordConfirmError = ''"
            />

            <p
              v-if="passwordConfirmError"
              id="password-confirm-error"
              class="auth-field-error"
              role="alert"
            >
              {{ passwordConfirmError }}
            </p>
          </div>

          <p
            v-if="errorMessage"
            class="auth-feedback auth-feedback-error"
            role="alert"
          >
            {{ errorMessage }}
          </p>

          <button
            type="submit"
            :disabled="submitting"
          >
            {{
              submitting
                ? 'Wird registriert …'
                : 'Registrieren'
            }}
          </button>
        </form>

        <p class="auth-link">
          Du hast bereits ein Konto?

          <RouterLink to="/">
            Hier einloggen
          </RouterLink>
        </p>
      </div>
    </main>

    <Footer />
  </div>
</template>

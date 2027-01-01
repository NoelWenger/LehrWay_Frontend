<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'

import Footer from '@/components/Footer.vue'
import PasswordInput from '@/components/PasswordInput.vue'
import PasswordStrength from '@/components/PasswordStrength.vue'

import {
  ApiError,
  request,
  json,
} from '@/services/lehrway-api'

const router = useRouter()

const username = ref('')
const email = ref('')
const password = ref('')
const passwordConfirm = ref('')

const submitting = ref(false)
const errorMessage = ref('')
const passwordConfirmError = ref('')

async function handleRegister() {
  if (submitting.value) return

  errorMessage.value = ''
  passwordConfirmError.value = ''

  if (
    Array.from(password.value).length < 8 ||
    !password.value.trim()
  ) {
    errorMessage.value =
      'Das Passwort benötigt mindestens 8 Zeichen ' +
      'und darf nicht nur aus Leerzeichen bestehen.'
    return
  }

  if (
    new TextEncoder()
      .encode(password.value)
      .length > 72
  ) {
    errorMessage.value =
      'Das Passwort darf höchstens 72 UTF-8-Bytes lang sein.'
    return
  }

  if (password.value !== passwordConfirm.value) {
    passwordConfirmError.value =
      'Die Passwörter stimmen nicht überein.'
    return
  }

  submitting.value = true

  try {
    const data = await request<{
      success: boolean
    }>(
      '/register',
      json('POST', {
        username: username.value.trim(),
        email: email.value,
        password: password.value,
      }),
    )

    if (!data?.success) {
      throw new ApiError(
        502,
        'Der Server hat keine gültige Registrierungsbestätigung geliefert. ' +
        'Prüfe vor einem erneuten Versuch, ob das Konto bereits erstellt wurde.',
      )
    }

    await router.push({
      path: '/',
      query: {
        registered: '1',
      },
    })
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.message
      : 'Die Registrierung konnte nicht abgeschlossen werden. Bitte versuche es erneut.'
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

            <PasswordStrength :password="password" />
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

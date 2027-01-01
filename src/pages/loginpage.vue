<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import Footer from '@/components/Footer.vue'
import PasswordInput from '@/components/PasswordInput.vue'

import {
  currentUser,
  type SessionUser,
} from '@/services/auth'

import {
  ApiError,
  request,
  json,
} from '@/services/lehrway-api'

const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const submitting = ref(false)
const errorMessage = ref('')

const showRegistrationSuccess = ref(
  route.query.registered === '1',
)

const showPasswordSuccess = ref(
  route.query.passwordChanged === '1',
)

async function handleLogin() {
  if (submitting.value) return

  errorMessage.value = ''
  showRegistrationSuccess.value = false
  showPasswordSuccess.value = false
  submitting.value = true

  try {
    const data = await request<{
      success: boolean
      user?: SessionUser
    }>(
      '/login',
      json('POST', {
        email: email.value,
        password: password.value,
      }),
    )

    const user = data?.user

    if (
      !data?.success ||
      !user ||
      !Number.isSafeInteger(user.id) ||
      user.id <= 0 ||
      typeof user.username !== 'string' ||
      typeof user.email !== 'string' ||
      !['user', 'admin'].includes(user.rolle)
    ) {
      throw new ApiError(
        502,
        'Der Server hat keine gültige Anmeldebestätigung geliefert.',
      )
    }

    currentUser.value = user

    try {
      localStorage.removeItem('user')
    } catch {
      // Browserspeicher ist optional.
    }

    await router.push('/home')
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.message
      : 'Die Anmeldung konnte nicht abgeschlossen werden. Bitte versuche es erneut.'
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
        <h2>Login</h2>

        <p
          v-if="showPasswordSuccess"
          class="auth-feedback auth-feedback-success"
          role="status"
        >
          Dein Passwort wurde geändert.
          Bitte melde dich mit dem neuen Passwort an.
        </p>

        <p
          v-if="showRegistrationSuccess"
          class="auth-feedback auth-feedback-success"
          role="status"
        >
          Dein Konto wurde erstellt.
          Bitte bestätige deine E-Mail-Adresse über den Link
          in der Mail. Prüfe auch den Spamordner.
        </p>

        <form
          :aria-busy="submitting"
          @submit.prevent="handleLogin"
          @input="errorMessage = ''"
        >
          <div class="form-group">
            <label for="login-email">
              E-Mail:
            </label>

            <input
              id="login-email"
              v-model="email"
              type="email"
              autocomplete="username"
              placeholder="example@examplemail.ch"
              :disabled="submitting"
              required
            >
          </div>

          <div class="form-group">
            <label for="login-password">
              Passwort:
            </label>

            <PasswordInput
              id="login-password"
              v-model="password"
              autocomplete="current-password"
              placeholder="Passwort"
              :disabled="submitting"
              required
            />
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
                ? 'Wird angemeldet …'
                : 'Einloggen'
            }}
          </button>
        </form>

        <p class="auth-link">
          <RouterLink to="/email-bestaetigen">
            Bestätigungs-Mail erneut anfordern
          </RouterLink>
        </p>

        <p class="auth-link">
          Noch kein Konto?

          <RouterLink to="/register">
            Hier registrieren
          </RouterLink>
        </p>
      </div>
    </main>

    <Footer />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import Footer from '@/components/Footer.vue'
import PasswordInput from '@/components/PasswordInput.vue'

import {
  ApiError,
  request,
  json,
} from '@/services/lehrway-api'

const route = useRoute()
const router = useRouter()

const token = ref('')
const password = ref('')
const email = ref('')

const confirming = ref(false)
const sending = ref(false)
const confirmed = ref(false)

const errorMessage = ref('')
const mailMessage = ref('')

const busy = computed(
  () => confirming.value || sending.value,
)

const hasToken = computed(
  () => /^[a-f0-9]{64}$/.test(token.value),
)

watch(
  () => route.hash,
  hash => {
    if (!hash) return

    token.value = hash.slice(1)
    password.value = ''
    confirmed.value = false
    errorMessage.value = ''

    // Link-Geheimnis aus der sichtbaren Adresse entfernen.
    void router.replace({
      path: route.path,
      query: route.query,
      hash: '',
    })
  },
  {
    immediate: true,
  },
)

async function confirmEmail() {
  if (busy.value || !hasToken.value) return

  confirming.value = true
  errorMessage.value = ''

  try {
    const data = await request<{
      success: boolean
    }>(
      '/email-bestaetigung/bestaetigen',
      json('POST', {
        token: token.value,
        password: password.value,
      }),
    )

    if (!data?.success) {
      throw new Error('Ungültige Antwort')
    }

    confirmed.value = true
    token.value = ''
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.message
      : 'Die Bestätigung konnte nicht abgeschlossen werden.'
  } finally {
    password.value = ''
    confirming.value = false
  }
}

async function resend() {
  if (busy.value) return

  sending.value = true
  errorMessage.value = ''
  mailMessage.value = ''

  try {
    const data = await request<{
      success: boolean
      message: string
    }>(
      '/email-bestaetigung/anfordern',
      json('POST', {
        email: email.value,
      }),
    )

    if (
      !data?.success ||
      typeof data.message !== 'string'
    ) {
      throw new Error('Ungültige Antwort')
    }

    mailMessage.value = data.message
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.message
      : 'Die Mail konnte nicht angefordert werden.'
  } finally {
    sending.value = false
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
      <div class="auth-card confirmation-card">
        <h2>E-Mail bestätigen</h2>

        <p
          v-if="confirmed"
          class="auth-feedback auth-feedback-success"
          role="status"
        >
          Deine E-Mail-Adresse ist bestätigt.
          Du kannst dich jetzt anmelden.
        </p>

        <template v-else>
          <form
            v-if="hasToken"
            :aria-busy="busy"
            @submit.prevent="confirmEmail"
          >
            <p>
              Gib das Passwort ein, das du bei deiner
              Registrierung gewählt hast.
            </p>

            <div class="form-group">
              <label for="confirmation-password">
                Passwort aus der Registrierung
              </label>

              <PasswordInput
                id="confirmation-password"
                v-model="password"
                autocomplete="current-password"
                :disabled="busy"
                required
              />
            </div>

            <button
              type="submit"
              :disabled="busy"
            >
              {{
                confirming
                  ? 'Wird bestätigt …'
                  : 'E-Mail-Adresse bestätigen'
              }}
            </button>
          </form>

          <p v-else>
            Öffne den Link aus deiner Bestätigungs-Mail.
            Du kannst hier auch eine neue Mail anfordern.
          </p>

          <section class="resend-section">
            <h3>Neue Bestätigungs-Mail</h3>

            <p>
              Warte mindestens eine Minute zwischen Anforderungen.
              Es gilt nur der neueste Link.
            </p>

            <form
              :aria-busy="busy"
              @submit.prevent="resend"
            >
              <div class="form-group">
                <label for="confirmation-email">
                  E-Mail-Adresse deines Lehrway-Kontos
                </label>

                <input
                  id="confirmation-email"
                  v-model.trim="email"
                  type="email"
                  autocomplete="email"
                  maxlength="100"
                  :disabled="busy"
                  required
                >
              </div>

              <button
                type="submit"
                :disabled="busy"
              >
                {{
                  sending
                    ? 'Wird angefordert …'
                    : 'Bestätigungs-Mail anfordern'
                }}
              </button>
            </form>
          </section>
        </template>

        <p
          v-if="errorMessage"
          class="auth-feedback auth-feedback-error"
          role="alert"
        >
          {{ errorMessage }}
        </p>

        <p
          v-if="mailMessage"
          class="auth-feedback auth-feedback-success"
          role="status"
        >
          {{ mailMessage }}
        </p>

        <p class="auth-link">
          <RouterLink to="/">
            Zum Login
          </RouterLink>
        </p>
      </div>
    </main>

    <Footer />
  </div>
</template>

<style scoped>
.confirmation-card p {
  line-height: 1.6;
}

.resend-section {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #dce5df;
}

.resend-section h3 {
  margin: 0 0 0.75rem;
}

.confirmation-card .auth-feedback {
  margin-top: 1.5rem;
}
</style>

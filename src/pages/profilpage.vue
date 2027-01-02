<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRouter } from 'vue-router'

import Navbar from '@/components/Navbar.vue'
import Footer from '@/components/Footer.vue'
import PasswordChangeForm from '@/components/PasswordChangeForm.vue'
import ThemeSettings from '@/components/ThemeSettings.vue'
import { confirmAction } from '@/composables/useConfirm'

import {
  currentUser,
  logout as endLogin,
  type SessionUser,
} from '@/services/auth'

import {
  ApiError,
  json,
  request,
} from '@/services/lehrway-api'

interface UserProfile extends SessionUser {
  zuletzt_aktiv: string | null
}

const accountId = currentUser.value?.id
const router = useRouter()

const profile = ref<UserProfile | null>(null)
const username = ref('')

const loading = ref(false)
const saving = ref(false)
const loggingOut = ref(false)
const passwordSaving = ref(false)
const passwordChanged = ref(false)

const errorMessage = ref('')
const successMessage = ref('')
const logoutError = ref('')

const busy = computed(
  () =>
    loading.value ||
    saving.value ||
    loggingOut.value ||
    passwordSaving.value,
)

const changed = computed(
  () =>
    profile.value !== null &&
    username.value.trim() !== profile.value.username,
)

const roleLabel = computed(
  () => profile.value?.rolle === 'admin'
    ? 'Administrator'
    : 'Benutzer',
)

const lastLogin = computed(() => {
  if (!profile.value?.zuletzt_aktiv) {
    return 'Noch keine Anmeldung erfasst'
  }

  const date = new Date(profile.value.zuletzt_aktiv)

  if (!Number.isFinite(date.getTime())) {
    return 'Nicht verfügbar'
  }

  return new Intl.DateTimeFormat('de-CH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
})

watch(
  () => currentUser.value?.id,
  id => {
    if (
      id !== accountId &&
      !loggingOut.value &&
      !passwordChanged.value
    ) {
      profile.value = null
      successMessage.value = ''
      errorMessage.value =
        'Die Anmeldung hat sich geändert. Bitte lade die Seite neu.'
    }
  },
)

function applyProfile(value: UserProfile) {
  if (
    !accountId ||
    value?.id !== accountId ||
    currentUser.value?.id !== accountId
  ) {
    throw new ApiError(
      409,
      'Die Anmeldung hat sich geändert. Bitte lade die Seite neu.',
    )
  }

  profile.value = value
  username.value = value.username

  currentUser.value = {
    id: value.id,
    username: value.username,
    email: value.email,
    rolle: value.rolle,
  }
}

async function loadProfile() {
  if (busy.value) return

  loading.value = true
  errorMessage.value = ''
  successMessage.value = ''

  try {
    const result = await request<{
      profile: UserProfile
    }>(
      `/profil?expectedUserId=${accountId}`,
    )

    applyProfile(result.profile)
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.message
      : 'Dein Profil konnte nicht geladen werden.'
  } finally {
    loading.value = false
  }
}

function discardChanges() {
  if (!profile.value || busy.value) return

  username.value = profile.value.username
  errorMessage.value = ''
  successMessage.value = ''
}

async function saveProfile() {
  if (
    busy.value ||
    !profile.value ||
    !changed.value
  ) {
    return
  }

  const name = username.value.trim()

  errorMessage.value = ''
  successMessage.value = ''

  if (!name || Array.from(name).length > 50) {
    errorMessage.value =
      'Bitte einen Anzeigenamen mit 1 bis 50 Zeichen eingeben.'
    return
  }

  saving.value = true

  try {
    const result = await request<{
      profile: UserProfile
      changed: boolean
    }>(
      '/profil',
      json('PATCH', {
        username: name,
        expectedUsername: profile.value.username,
        expectedUserId: accountId,
      }),
    )

    applyProfile(result.profile)

    successMessage.value = result.changed
      ? 'Dein Anzeigename wurde gespeichert.'
      : 'Dein Profil ist bereits aktuell.'
  } catch (error) {
    errorMessage.value = error instanceof ApiError
      ? error.message
      : 'Dein Profil konnte nicht gespeichert werden.'
  } finally {
    saving.value = false
  }
}

async function logout() {
  if (busy.value) return

  loggingOut.value = true
  logoutError.value = ''

  try {
    const confirmed = await confirmAction({
      title: 'Abmelden?',
      message: changed.value
        ? 'Dein Anzeigename enthält ungespeicherte Änderungen. Diese werden beim Abmelden verworfen.'
        : 'Möchtest du dich wirklich abmelden? Du wirst zur Loginseite zurückgeleitet.',
      confirmLabel: 'Abmelden',
      cancelLabel: 'Abbrechen',
      tone: 'neutral',
    })

    if (!confirmed) return

    await endLogin()
    await router.replace('/')
  } catch (error) {
    logoutError.value = error instanceof ApiError
      ? error.message
      : 'Abmelden fehlgeschlagen. Bitte versuche es erneut.'
  } finally {
    loggingOut.value = false
  }
}

async function finishPasswordChange() {
  passwordChanged.value = true
  currentUser.value = null

  try {
    localStorage.removeItem('user')
  } catch {
    // Browserspeicher ist optional.
  }

  await router.replace({
    path: '/',
    query: {
      passwordChanged: '1',
    },
  })
}

onBeforeRouteLeave(() => {
  if (
    passwordSaving.value &&
    !passwordChanged.value
  ) {
    return false
  }
})

onMounted(loadProfile)
</script>

<template>
  <div class="page-shell page-profile">
    <Navbar />

    <div class="page-intro">
      <h1>Mein Profil</h1>
      <p>Deine persönlichen Angaben und Kontoinformationen.</p>
    </div>

    <main
      class="page-main profile-main"
      :aria-busy="busy"
    >
      <p
        v-if="loading"
        class="status-message"
        role="status"
      >
        Profil wird geladen...
      </p>

      <p
        v-if="errorMessage"
        class="status-message error"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <p
        v-if="successMessage"
        class="profile-success"
        role="status"
      >
        {{ successMessage }}
      </p>

      <template v-if="profile">
        <section
          class="panel profile-edit"
          aria-labelledby="profile-edit-title"
        >
          <div class="profile-heading">
            <span
              class="profile-avatar"
              aria-hidden="true"
            >
              {{ profile.username.charAt(0).toUpperCase() }}
            </span>

            <div>
              <h2 id="profile-edit-title">
                Persönliche Angaben
              </h2>
              <p>So erscheinst du in Lehrway.</p>
            </div>
          </div>

          <form
            class="profile-form"
            @submit.prevent="saveProfile"
          >
            <label for="profile-username">
              Anzeigename
            </label>

            <input
              id="profile-username"
              v-model="username"
              type="text"
              autocomplete="nickname"
              maxlength="50"
              :disabled="busy"
              required
              aria-describedby="profile-name-help"
            >

            <p
              id="profile-name-help"
              class="profile-note"
            >
              1 bis 50 Zeichen.
              Der Anzeigename muss eindeutig sein.
            </p>

            <div class="profile-actions">
              <button
                type="submit"
                class="primary-button"
                :disabled="busy || !changed"
              >
                {{
                  saving
                    ? 'Wird gespeichert...'
                    : 'Änderungen speichern'
                }}
              </button>

              <button
                type="button"
                :disabled="busy || !changed"
                @click="discardChanges"
              >
                Verwerfen
              </button>
            </div>
          </form>
        </section>

        <section
          class="panel"
          aria-labelledby="profile-account-title"
        >
          <h2 id="profile-account-title">
            Dein Konto
          </h2>

          <dl class="profile-details">
            <div>
              <dt>E-Mail-Adresse</dt>
              <dd>{{ profile.email }}</dd>
            </div>

            <div>
              <dt>Rolle</dt>
              <dd>
                <span class="profile-role">
                  {{ roleLabel }}
                </span>
              </dd>
            </div>

            <div>
              <dt>Letzte Anmeldung</dt>
              <dd>{{ lastLogin }}</dd>
            </div>
          </dl>

          <p class="profile-note">
            Du meldest dich weiterhin mit deiner
            E-Mail-Adresse an.
          </p>
        </section>
      </template>

      <ThemeSettings
        v-if="profile"
        :user-id="profile.id"
        :disabled="busy"
      />

      <PasswordChangeForm
        v-if="profile"
        :user-id="profile.id"
        :disabled="busy"
        @busy-change="passwordSaving = $event"
        @changed="finishPasswordChange"
      />

      <section
        class="panel profile-session"
        aria-labelledby="profile-session-title"
      >
        <div>
          <h2 id="profile-session-title">
            Sitzung beenden
          </h2>

          <p class="profile-note">
            Melde dich ab, wenn du mit deiner Arbeit fertig bist.
          </p>
        </div>

        <button
          type="button"
          class="profile-logout-button"
          :disabled="busy"
          @click="logout"
        >
          {{
            loggingOut
              ? 'Abmeldung...'
              : 'Abmelden'
          }}
        </button>

        <p
          v-if="logoutError"
          class="profile-logout-error"
          role="alert"
        >
          {{ logoutError }}
        </p>
      </section>

      <button
        v-if="errorMessage"
        type="button"
        class="profile-reload"
        :disabled="busy"
        @click="loadProfile"
      >
        Profil neu laden
      </button>
    </main>

    <Footer />
  </div>
</template>

<style scoped>
.page-profile .profile-main {
  max-width: 1160px;
  grid-template-columns:
    minmax(0, 1.2fr)
    minmax(0, 1fr);
}

.profile-main > .status-message,
.profile-success,
.profile-reload {
  grid-column: 1 / -1;
}

.profile-heading {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 24px;
}

.profile-heading h2 {
  margin: 0 0 5px;
}

.profile-heading p,
.profile-note {
  margin: 0;
  color: var(--lw-muted, #68746f);
  font-size: 13px;
  line-height: 1.6;
}

.profile-avatar {
  display: grid;
  place-items: center;
  flex: 0 0 52px;
  height: 52px;
  border: 1px solid #cbded2;
  border-radius: 50%;
  background: #edf4ed;
  color: var(--lw-accent, #205447);
  font-size: 23px;
}

.profile-form {
  display: grid;
  gap: 10px;
}

.profile-form label {
  margin: 0;
  font-weight: 600;
}

.profile-form input {
  width: 100%;
  margin: 0;
}

.profile-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
}

.profile-actions button {
  width: auto;
  margin: 0;
  padding: 10px 15px;
}

.profile-details {
  display: grid;
  gap: 0;
  margin: 20px 0;
}

.profile-details > div {
  padding: 14px 0;
  border-bottom: 1px solid var(--lw-line, #dfe5df);
}

.profile-details > div:first-child {
  padding-top: 0;
}

.profile-details dt {
  margin-bottom: 7px;
  color: var(--lw-muted, #68746f);
  font-size: 12px;
}

.profile-details dd {
  margin: 0;
  overflow-wrap: anywhere;
}

.profile-role {
  display: inline-block;
  padding: 5px 10px;
  border-radius: 7px;
  background: #e8f1eb;
  color: var(--lw-accent, #205447);
  font-size: 13px;
  font-weight: 600;
}

.profile-success {
  margin: 0;
  padding: 12px 16px;
  border: 1px solid #c8dfcf;
  border-radius: 12px;
  background: #edf6ef;
  color: #205447;
  font-size: 13px;
}

.page-profile .profile-reload {
  justify-self: start;
  width: auto;
  margin: 0;
}

.profile-session {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.profile-session h2 {
  margin: 0 0 7px;
}

.page-profile .profile-logout-button {
  width: auto;
  margin: 0;
  padding: 10px 18px;
  border: 1px solid #dbb5b0;
  background: var(--lw-surface, #fff);
  color: var(--lw-danger, #a13232);
  box-shadow: none;
}

.page-profile .profile-logout-button:hover:not(:disabled) {
  background: var(--lw-danger-soft, #fff2f0);
}

.profile-logout-error {
  flex-basis: 100%;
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

@media (max-width: 760px) {
  .page-profile .profile-main {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

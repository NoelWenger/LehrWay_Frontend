<script setup lang="ts">
import {
  computed,
  onMounted,
  reactive,
  ref,
} from 'vue'

import Navbar from '@/components/Navbar.vue'
import Footer from '@/components/Footer.vue'

import {
  currentUser,
  type SessionUser,
} from '@/services/auth'

import {
  ApiError,
  json,
  request,
} from '@/services/lehrway-api'

import { confirmAction } from '@/composables/useConfirm'

type Rolle = 'user' | 'admin'

interface Benutzer {
  id: number
  username: string
  email: string
  rolle: Rolle | 'unbestaetigt'
  zuletzt_aktiv: string | null
}

// Konto, mit dem diese Seite ursprünglich geöffnet wurde.
const pageUserId = currentUser.value?.id

const users = ref<Benutzer[]>([])
const loading = ref(false)
const creating = ref(false)
const changingId = ref<number | null>(null)
const accessChanged = ref(false)

const busy = computed(() =>
  loading.value ||
  creating.value ||
  changingId.value !== null,
)

const error = ref('')
const success = ref('')

const form = reactive({
  username: '',
  email: '',
  password: '',
  rolle: 'user' as Rolle,
})

const rollen: { value: Rolle; label: string }[] = [
  {
    value: 'user',
    label: 'Benutzer',
  },
  {
    value: 'admin',
    label: 'Administrator',
  },
]

function message(cause: unknown, fallback: string) {
  return cause instanceof Error
    ? cause.message
    : fallback
}

async function checkAccess() {
  let user: SessionUser

  try {
    const result = await request<{
      user: SessionUser
    }>('/me')

    user = result.user
    currentUser.value = user
  } catch (cause) {
    if (
      cause instanceof ApiError &&
      cause.status === 401
    ) {
      currentUser.value = null
      accessChanged.value = true
      users.value = []
    }

    throw cause
  }

  if (
    user.id !== pageUserId ||
    user.rolle !== 'admin'
  ) {
    accessChanged.value = true
    users.value = []

    throw new Error(
      'Deine Anmeldung oder Berechtigung hat sich geändert. ' +
      'Bitte lade die Seite neu.',
    )
  }
}

async function adminRequest(
  path: string,
  method: string,
  data: object = {},
) {
  // Auch nach dem Bestätigungsdialog erneut prüfen.
  await checkAccess()

  try {
    return await request(
      path,
      json(method, {
        ...data,
        expectedUserId: pageUserId,
      }),
    )
  } catch (cause) {
    if (
      cause instanceof ApiError &&
      [401, 403, 409].includes(cause.status)
    ) {
      await checkAccess().catch(() => {})
    }

    throw cause
  }
}

async function loadUsers() {
  if (busy.value || accessChanged.value) return

  loading.value = true
  error.value = ''

  try {
    await checkAccess()

    const result = await request<{
      users: Benutzer[]
    }>('/benutzer')

    users.value = result.users
  } catch (cause) {
    error.value = message(
      cause,
      'Benutzer konnten nicht geladen werden.',
    )
  } finally {
    loading.value = false
  }
}

async function createUser() {
  if (busy.value || accessChanged.value) return

  error.value = ''
  success.value = ''
  creating.value = true

  try {
    await adminRequest(
      '/benutzer',
      'POST',
      { ...form },
    )

    Object.assign(form, {
      username: '',
      email: '',
      password: '',
      rolle: 'user',
    })

    success.value = 'Benutzer wurde erstellt.'
  } catch (cause) {
    error.value = message(
      cause,
      'Benutzer konnte nicht erstellt werden.',
    )
  } finally {
    creating.value = false
  }

  if (success.value) {
    await loadUsers()
  }
}

async function changeRole(
  user: Benutzer,
  event: Event,
) {
  const select = event.target as HTMLSelectElement
  const rolle = select.value as Rolle

  select.value = user.rolle

  if (
    rolle === user.rolle ||
    busy.value ||
    accessChanged.value
  ) {
    return
  }

  changingId.value = user.id
  error.value = ''
  success.value = ''

  try {
    const label = rollen.find(
      item => item.value === rolle,
    )?.label ?? rolle

    const confirmed = await confirmAction({
      title: 'Rolle ändern?',
      message:
        `„${user.username}“ erhält die Rolle „${label}“.`,
      confirmLabel: 'Rolle speichern',
      tone: 'neutral',
    })

    if (!confirmed) return

    await adminRequest(
      `/benutzer/${user.id}/rolle`,
      'PUT',
      { rolle },
    )

    user.rolle = rolle

    success.value =
      `Die Rolle von „${user.username}“ wurde gespeichert.`
  } catch (cause) {
    error.value = message(
      cause,
      'Die Rolle konnte nicht geändert werden.',
    )
  } finally {
    select.value = user.rolle
    changingId.value = null
  }
}

async function deleteUser(user: Benutzer) {
  if (
    busy.value ||
    accessChanged.value ||
    user.id === pageUserId
  ) {
    return
  }

  changingId.value = user.id
  error.value = ''
  success.value = ''

  try {
    const confirmed = await confirmAction({
      title: 'Benutzer löschen?',
      message:
        `Das Konto „${user.username}“ wird dauerhaft gelöscht. ` +
        'Die bisherigen Logs bleiben mit dem gespeicherten ' +
        'Benutzernamen erhalten.',
      confirmLabel: 'Benutzer löschen',
      tone: 'danger',
    })

    if (!confirmed) return

    await adminRequest(
      `/benutzer/${user.id}`,
      'DELETE',
    )

    users.value = users.value.filter(
      item => item.id !== user.id,
    )

    success.value =
      `Benutzer „${user.username}“ wurde gelöscht. ` +
      'Die Logs bleiben erhalten.'
  } catch (cause) {
    error.value = message(
      cause,
      'Benutzer konnte nicht gelöscht werden.',
    )
  } finally {
    changingId.value = null
  }
}

onMounted(loadUsers)
</script>

<template>
  <div class="page-shell page-users">
    <Navbar />

    <main class="page-main users-main">
      <div class="users-heading">
        <div>
          <h1>Admin</h1>

          <p>
            Benutzer erstellen, Rollen verwalten
            und Konten löschen.
          </p>
        </div>

        <button
          type="button"
          :disabled="busy || accessChanged"
          @click="loadUsers"
        >
          Aktualisieren
        </button>
      </div>

      <p
        v-if="error"
        class="error-message"
        role="alert"
      >
        {{ error }}
      </p>

      <p
        v-if="success"
        class="users-success"
        role="status"
      >
        {{ success }}
      </p>

      <p v-if="accessChanged">
        Bitte lade die Seite neu, um mit deiner aktuellen
        Anmeldung weiterzuarbeiten.

        <RouterLink to="/home">
          Zum Wochenplan
        </RouterLink>
      </p>

      <template v-if="!accessChanged">
        <section
          class="users-panel"
          aria-labelledby="create-user-title"
        >
          <h2 id="create-user-title">
            Benutzer erstellen
          </h2>

          <form
            class="users-form"
            @submit.prevent="createUser"
          >
            <fieldset :disabled="busy">
              <label for="new-username">
                Benutzername
              </label>

              <input
                id="new-username"
                v-model="form.username"
                maxlength="50"
                autocomplete="off"
                required
              >

              <label for="new-email">
                E-Mail
              </label>

              <input
                id="new-email"
                v-model="form.email"
                type="email"
                maxlength="100"
                autocomplete="off"
                required
              >

              <label for="new-password">
                Passwort
              </label>

              <input
                id="new-password"
                v-model="form.password"
                type="password"
                minlength="8"
                autocomplete="new-password"
                aria-describedby="password-hint"
                required
              >

              <small id="password-hint">
                Mindestens 8 Zeichen;
                höchstens 72 UTF-8-Bytes.
              </small>

              <label for="new-role">
                Rolle
              </label>

              <select
                id="new-role"
                v-model="form.rolle"
              >
                <option
                  v-for="rolle in rollen"
                  :key="rolle.value"
                  :value="rolle.value"
                >
                  {{ rolle.label }}
                </option>
              </select>

              <button
                type="submit"
                class="primary-button"
              >
                {{
                  creating
                    ? 'Wird erstellt …'
                    : 'Benutzer erstellen'
                }}
              </button>
            </fieldset>
          </form>
        </section>

        <section
          class="users-panel"
          aria-labelledby="users-title"
          :aria-busy="loading"
        >
          <h2 id="users-title">
            Benutzer ({{ users.length }})
          </h2>

          <p>
            Mehrere Administratoren sind möglich.
            Deine eigene Rolle und dein eigenes Konto
            sind hier geschützt.
          </p>

          <p
            v-if="loading"
            role="status"
          >
            Benutzer werden geladen …
          </p>

          <div
            v-if="users.length"
            class="users-table-wrap"
          >
            <table>
              <thead>
              <tr>
                <th scope="col">Benutzername</th>
                <th scope="col">E-Mail</th>
                <th scope="col">Rolle</th>
                <th scope="col">Letzte Anmeldung</th>
                <th scope="col">Aktion</th>
              </tr>
              </thead>

              <tbody>
              <tr
                v-for="user in users"
                :key="user.id"
              >
                <td>
                  {{ user.username }}

                  <strong v-if="user.id === pageUserId">
                    (du)
                  </strong>
                </td>

                <td>
                  {{ user.email }}
                </td>

                <td>
                  <select
                    :value="user.rolle"
                    :aria-label="`Rolle von ${user.username}`"
                    :disabled="
                        user.id === pageUserId ||
                        busy
                      "
                    @change="changeRole(user, $event)"
                  >
                    <option
                      v-if="user.rolle === 'unbestaetigt'"
                      value="unbestaetigt"
                      disabled
                    >
                      Freigabe ausstehend
                    </option>

                    <option
                      v-for="rolle in rollen"
                      :key="rolle.value"
                      :value="rolle.value"
                    >
                      {{ rolle.label }}
                    </option>
                  </select>
                </td>

                <td>
                  {{
                    user.zuletzt_aktiv
                      ? new Date(
                        user.zuletzt_aktiv,
                      ).toLocaleString('de-CH')
                      : 'Noch nie'
                  }}
                </td>

                <td>
                  <button
                    type="button"
                    class="danger-button"
                    :disabled="
                        user.id === pageUserId ||
                        busy
                      "
                    :aria-label="
                        `Benutzer ${user.username} löschen`
                      "
                    @click="deleteUser(user)"
                  >
                    Benutzer löschen
                  </button>
                </td>
              </tr>
              </tbody>
            </table>
          </div>

          <p v-else-if="!loading && !error">
            Keine Benutzer vorhanden.
          </p>
        </section>
      </template>
    </main>

    <Footer />
  </div>
</template>

<style scoped>
.users-main {
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  box-sizing: border-box;
}

.users-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.users-heading h1 {
  margin-bottom: 8px;
}

.users-panel {
  margin-bottom: 24px;
  padding: 24px;
  background: #fff;
  border: 1px solid #d5ded6;
  border-radius: 16px;
}

.users-form {
  max-width: 520px;
}

.users-form fieldset {
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 0;
  border: 0;
}

.users-form input,
.users-form select {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
}

.users-form button {
  margin-top: 8px;
}

.users-success {
  padding: 12px 16px;
  background: #e8f1e9;
  color: #205447;
  border-radius: 8px;
}

.users-table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 12px;
  border-bottom: 1px solid #d5ded6;
  text-align: left;
}

th {
  background: #edf3ed;
  color: #205447;
}

td select {
  min-width: 180px;
}

@media (max-width: 600px) {
  .users-panel {
    padding: 16px;
  }
}
</style>

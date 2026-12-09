<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Navbar from '@/components/Navbar.vue'
import Footer from '@/components/Footer.vue'

type Rolle = 'unbestaetigt' | 'user' | 'admin'

interface Benutzer {
  id: number
  username: string
  email: string
  rolle: Rolle
  zuletzt_aktiv: string | null
}

const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '')

const users = ref<Benutzer[]>([])
const currentRole = ref<Rolle | null>(null)
const loading = ref(true)
const error = ref('')

function getError(err: unknown, standard: string) {
  return err instanceof Error ? err.message : standard
}

async function loadCurrentUser() {
  try {
    const response = await fetch(`${apiBase}/me`, {
      credentials: 'include',
      headers: {
        'X-Lehrway-Request': '1',
      },
    })

    if (!response.ok) return
    const data = await response.json()
    currentRole.value = data?.user?.rolle ?? null
  } catch {
    currentRole.value = null
  }
}

async function loadUsers() {
  loading.value = true
  error.value = ''

  try {
    await loadCurrentUser()

    const response = await fetch(`${apiBase}/benutzer`, {
      credentials: 'include',
      headers: {
        'X-Lehrway-Request': '1',
      },
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Benutzer konnten nicht geladen werden.')
    }

    users.value = data.users || []
  } catch (err) {
    error.value = getError(err, 'Benutzer konnten nicht geladen werden.')
  } finally {
    loading.value = false
  }
}

async function changeRole(user: Benutzer, event: Event) {
  const rolle = (event.target as HTMLSelectElement).value as Rolle
  error.value = ''

  try {
    const response = await fetch(`${apiBase}/benutzer/${user.id}/rolle`, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Lehrway-Request': '1',
      },
      body: JSON.stringify({
        rolle,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Die Rolle konnte nicht geändert werden.')
    }

    user.rolle = rolle
  } catch (err) {
    error.value = getError(err, 'Die Rolle konnte nicht geändert werden.')
    await loadUsers()
  }
}

onMounted(loadUsers)
</script>

<template>
  <div class="page-shell">
    <Navbar :rolle="currentRole" />

    <div class="page-intro">
      <h1>Benutzerverwaltung</h1>
      <p>Hier kannst du Benutzer freischalten und ihre Rollen verwalten.</p>
    </div>

    <main class="page-main">
      <section class="panel">
        <p v-if="loading">Benutzer werden geladen...</p>

        <p v-if="error" class="error">
          {{ error }}
        </p>

        <div v-if="!loading && users.length" class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Benutzername</th>
                <th>E-Mail</th>
                <th>Rolle</th>
                <th>Letzte Aktivität</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="user in users"
                :key="user.id"
                :class="{ offen: user.rolle === 'unbestaetigt' }"
              >
                <td>{{ user.username }}</td>
                <td>{{ user.email }}</td>

                <td>
                  <select :value="user.rolle" @change="changeRole(user, $event)">
                    <option value="unbestaetigt">Unbestätigt</option>
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>

                <td>
                  {{ user.zuletzt_aktiv || '-' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p v-else-if="!loading">Keine Benutzer vorhanden.</p>
      </section>
    </main>

    <Footer />
  </div>
</template>

<style scoped>
.page-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: #f6f8fc;
  color: #172033;
  font-family: Inter, system-ui, Arial, sans-serif;
}

.page-intro {
  width: 100%;
  max-width: 1440px;
  box-sizing: border-box;
  margin: 0 auto;
  padding: 36px 32px 18px;
}

.page-intro h1 {
  font-size: 36px;
  font-weight: 800;
  margin: 0 0 8px;
  letter-spacing: -1px;
}

.page-intro p {
  color: #64748b;
  font-size: 16px;
  margin: 0;
}

.page-main {
  flex: 1;
  width: 100%;
  max-width: 1440px;
  box-sizing: border-box;
  margin: 0 auto;
  padding: 16px 32px 48px;
}

.panel {
  padding: 24px;
  background: white;
  border: 1px solid #e6eaf0;
  border-radius: 16px;
  box-shadow: 0 5px 22px rgba(15, 23, 42, 0.035);
}

.table-wrapper {
  width: 100%;
  overflow-x: auto;
}

table {
  width: 100%;
  min-width: 600px;
  border-collapse: collapse;
}

th,
td {
  padding: 12px;
  border-bottom: 1px solid #e2e8f0;
  text-align: left;
}

thead th {
  background: #eff6ff;
  color: #1e40af;
}

tr.offen td {
  background: #fff7ed;
}

select {
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: white;
  font-family: inherit;
}

select:focus {
  outline: none;
  border-color: #2563eb;
}

.error {
  color: #c62828;
}

@media (max-width: 700px) {
  .page-intro {
    padding: 28px 18px 16px;
  }

  .page-intro h1 {
    font-size: 28px;
  }

  .page-main {
    padding: 16px 18px 32px;
  }

  .panel {
    padding: 16px;
  }
}
</style>

<script setup>
import { onMounted, ref } from 'vue'

const users = ref([])
const loading = ref(true)
const error = ref('')

async function loadUsers() {
  loading.value = true
  error.value = ''

  try {
    const response = await fetch('/api/benutzer', {
      credentials: 'include',
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Benutzer konnten nicht geladen werden.')
    }

    users.value = data.users || []
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function changeRole(user, rolle) {
  error.value = ''

  try {
    const response = await fetch(`/api/benutzer/${user.id}/rolle`, {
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
    error.value = err.message
    await loadUsers()
  }
}

onMounted(loadUsers)
</script>

<template>
  <main>
    <h1>Benutzerverwaltung</h1>

    <p>Hier kannst du Benutzer freischalten und ihre Rollen verwalten.</p>

    <p v-if="loading">Benutzer werden geladen...</p>

    <p v-if="error" class="error">
      {{ error }}
    </p>

    <table v-if="!loading && users.length">
      <thead>
        <tr>
          <th>Benutzername</th>
          <th>E-Mail</th>
          <th>Rolle</th>
          <th>Letzte Aktivität</th>
        </tr>
      </thead>

      <tbody>
        <tr v-for="user in users" :key="user.id">
          <td>{{ user.username }}</td>
          <td>{{ user.email }}</td>

          <td>
            <select :value="user.rolle" @change="changeRole(user, $event.target.value)">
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

    <p v-else-if="!loading">Keine Benutzer vorhanden.</p>
  </main>
</template>

<style scoped>
main {
  padding: 24px;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

th,
td {
  padding: 12px;
  border-bottom: 1px solid #ddd;
  text-align: left;
}

.error {
  color: #c62828;
}
</style>

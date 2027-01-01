<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import {
  currentUser,
  loadCurrentUser,
} from '@/services/auth'

import UserMenu from '@/components/UserMenu.vue'

const route = useRoute()

const isAdmin = computed(
  () => currentUser.value?.rolle === 'admin',
)

async function refreshUser() {
  try {
    await loadCurrentUser()
  } catch (error) {
    console.error(
      'Benutzerstatus konnte nicht geladen werden:',
      error,
    )
  }
}

onMounted(refreshUser)

watch(
  () => route.fullPath,
  refreshUser,
)
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <RouterLink
        to="/home"
        class="brand"
      >
        Lehr<span>way</span>
      </RouterLink>

      <nav
        class="site-nav"
        aria-label="Hauptnavigation"
      >
        <RouterLink
          to="/home"
          class="nav-link"
        >
          Wochenplan
        </RouterLink>

        <RouterLink
          to="/lehrgang"
          class="nav-link"
        >
          Lehrgänge
        </RouterLink>

        <RouterLink
          to="/logs"
          class="nav-link"
        >
          Logs
        </RouterLink>

        <RouterLink
          v-if="isAdmin"
          to="/benutzer"
          class="nav-link"
        >
          Admin
        </RouterLink>
      </nav>

      <UserMenu />
    </div>
  </header>
</template>

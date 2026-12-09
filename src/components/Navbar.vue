<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { request } from '../services/lehrway-api'
import UserMenu from '@/components/UserMenu.vue'

const route = useRoute()
const isAdmin = ref(false)

async function loadRole() {
  try {
    const data = await request<{
      user?: { rolle?: string; role?: string }
      rolle?: string
      role?: string
    }>('/me')

    const rawRole =
      data?.user?.rolle ??
      data?.user?.role ??
      data?.rolle ??
      data?.role ??
      ''

    isAdmin.value = String(rawRole).trim().toLowerCase() === 'admin'
  } catch {
    isAdmin.value = false
  }
}

onMounted(loadRole)
watch(() => route.fullPath, loadRole)
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <router-link to="/home" class="brand">
        Lehr<span>way</span>
      </router-link>

      <nav class="site-nav" aria-label="Hauptnavigation">
        <RouterLink to="/home" class="nav-link">
          Wochenplan
        </RouterLink>

        <RouterLink to="/lehrgang" class="nav-link">
          Lehrgänge
        </RouterLink>

        <RouterLink to="/logs" class="nav-link">
          Logs
        </RouterLink>

        <RouterLink v-if="isAdmin" to="/benutzer" class="nav-link">
          Benutzer
        </RouterLink>
      </nav>

      <UserMenu />
    </div>
  </header>
</template>

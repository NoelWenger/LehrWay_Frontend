<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'

type Rolle = 'unbestaetigt' | 'user' | 'admin' | null | undefined

const props = defineProps<{
  rolle?: Rolle
}>()

const router = useRouter()
const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api').replace(/\/+$/, '')

const isAdmin = computed(() => props.rolle === 'admin')

async function handleLogout() {
  try {
    await fetch(`${apiBase}/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-Lehrway-Request': '1',
      },
    })
  } finally {
    localStorage.removeItem('lehrway_user')
    await router.push('/login')
  }
}
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <router-link to="/home" class="brand">Lehr<span>way</span></router-link>

      <nav class="site-nav" aria-label="Hauptnavigation">
        <router-link to="/home" class="nav-link">Wochenplan</router-link>
        <router-link to="/lehrgang" class="nav-link">Lehrgänge</router-link>
        <router-link to="/logs" class="nav-link">Änderungsverlauf</router-link>
        <router-link v-if="isAdmin" to="/benutzer" class="nav-link">Benutzer</router-link>
        <button type="button" class="nav-link nav-logout" @click="handleLogout">Abmelden</button>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  background: white;
  border-bottom: 1px solid #e6eaf0;
  box-shadow: 0 2px 12px rgba(15, 23, 42, 0.04);
}

.header-inner {
  max-width: 1440px;
  margin: 0 auto;
  padding: 18px 32px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}

.brand {
  color: #172033;
  text-decoration: none;
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -1px;
}

.brand span {
  color: #2563eb;
}

.site-nav {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.nav-link {
  padding: 11px 18px;
  border-radius: 10px;
  color: #475569;
  text-decoration: none;
  font-weight: 600;
  background: transparent;
  border: none;
  font-family: inherit;
  font-size: 15px;
  cursor: pointer;
  transition: 0.2s ease;
}

.nav-link:hover {
  background: #eff6ff;
  color: #1d4ed8;
}

.nav-link.router-link-active {
  background: #2563eb;
  color: white;
}

.nav-logout {
  color: #b91c1c;
}

.nav-logout:hover {
  background: #fef2f2;
  color: #991b1b;
}

@media (max-width: 700px) {
  .header-inner {
    flex-direction: column;
    padding: 18px;
  }

  .site-nav {
    justify-content: center;
  }
}
</style>

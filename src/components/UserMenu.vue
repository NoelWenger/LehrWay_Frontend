<script setup lang="ts">
import { computed } from 'vue'
import { currentUser } from '@/services/auth'

const username = computed(
  () => currentUser.value?.username ?? '',
)
</script>

<template>
  <RouterLink
    v-if="username"
    to="/profil"
    class="user-menu profile-link"
    :aria-label="`Mein Profil: ${username}`"
  >
    <span
      class="user-avatar"
      aria-hidden="true"
    >
      {{ username.charAt(0).toUpperCase() }}
    </span>

    <span class="user-name">
      {{ username }}
    </span>
  </RouterLink>
</template>

<style scoped>
.profile-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;

  min-height: 42px;
  padding: 4px 8px 4px 5px;

  border: 1px solid transparent;
  border-radius: 8px;
  color: var(--lw-text, #21312b);

  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.profile-link:hover,
.profile-link.router-link-active {
  border-color: var(--lw-line, #dfe5df);
  background: var(--lw-surface-soft, #f7f8f6);
}

.profile-link:focus-visible {
  outline: 2px solid var(--lw-accent, #205447);
  outline-offset: 3px;
}
</style>

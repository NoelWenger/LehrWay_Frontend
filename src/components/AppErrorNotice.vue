<script setup lang="ts">
import {
  appError,
  clearAppError,
} from '@/services/app-errors'

function reloadPage() {
  window.location.reload()
}
</script>

<template>
  <section
    v-if="appError"
    class="app-error-notice"
    role="alert"
    aria-labelledby="app-error-title"
  >
    <div>
      <strong id="app-error-title">
        Etwas ist schiefgelaufen
      </strong>

      <p>{{ appError }}</p>
    </div>

    <div class="app-error-actions">
      <button
        type="button"
        @click="reloadPage"
      >
        Seite neu laden
      </button>

      <button
        type="button"
        @click="clearAppError"
      >
        Schließen
      </button>
    </div>
  </section>
</template>

<style scoped>
.app-error-notice {
  position: fixed;
  z-index: 10000;
  right: 20px;
  bottom: 20px;
  left: 20px;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  max-width: 820px;
  margin: 0 auto;
  padding: 18px 20px;

  border: 1px solid #ecd1ce;
  border-radius: 14px;
  background: #fff7f6;
  color: #8c302b;
  box-shadow: 0 8px 28px rgb(0 0 0 / 12%);
}

.app-error-notice p {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.app-error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  flex-shrink: 0;
}

.app-error-actions button {
  width: auto;
  margin: 0;
  padding: 8px 12px;

  border: 1px solid #d9aaa5;
  background: #fff;
  color: #8c302b;
  box-shadow: none;

  font-size: 12px;
}

@media (max-width: 600px) {
  .app-error-notice {
    align-items: flex-start;
    flex-direction: column;
    right: 12px;
    left: 12px;
    bottom: 12px;
  }
}
</style>

<script setup>
defineProps({
  message: { type: String, required: true },
});

defineEmits(['dismiss']);
</script>

<template>
  <div class="error-banner" role="alert">
    <span class="error-banner__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path
          d="M12 8.5v5M12 16.6v.2"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
        />
        <path
          d="M10.3 4.9 3.2 17.1a1.9 1.9 0 0 0 1.6 2.9h14.4a1.9 1.9 0 0 0 1.6-2.9L13.7 4.9a1.9 1.9 0 0 0-3.4 0Z"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
        />
      </svg>
    </span>
    <div class="error-banner__copy">
      <p class="error-banner__title">That change was not saved</p>
      <p class="error-banner__message">{{ message }}</p>
    </div>
    <button
      type="button"
      class="error-banner__close"
      aria-label="Dismiss error message"
      @click="$emit('dismiss')"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m7 7 10 10M17 7 7 17"
          stroke="currentColor"
          stroke-width="1.9"
          stroke-linecap="round"
        />
      </svg>
    </button>
  </div>
</template>

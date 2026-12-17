<script setup>
import { computed, nextTick, ref } from 'vue';
import { useTaskStore } from '../stores/tasks.js';
import { MAX_TITLE_LENGTH, validateTitle } from '../utils/validateTitle.js';

const store = useTaskStore();

const title = ref('');
const message = ref('');
const inputEl = ref(null);

const remaining = computed(() => MAX_TITLE_LENGTH - title.value.length);
const showCounter = computed(() => title.value.length > 0 && remaining.value <= 30);

function clearMessage() {
  if (message.value) message.value = '';
}

async function focusInput() {
  await nextTick();
  inputEl.value?.focus();
}

async function submit() {
  message.value = '';

  // Immediate, local validation: a blank title never reaches the API.
  const check = validateTitle(title.value);
  if (check.error) {
    message.value = check.error;
    await focusInput();
    return;
  }

  const result = await store.addTask(title.value);

  if (result.ok) {
    title.value = '';
    await focusInput();
    return;
  }

  if (result.validation) {
    message.value = result.validation;
  } else if (result.error) {
    // The store banner explains the failure. Keep the draft so nothing is lost.
    await focusInput();
  }
}
</script>

<template>
  <section class="composer" aria-labelledby="composer-label">
    <div class="composer__top">
      <label id="composer-label" class="composer__label" for="new-task">
        Add a task
      </label>
      <span class="composer__hint">Press Enter to add</span>
    </div>

    <form class="composer__form" novalidate @submit.prevent="submit">
      <div class="composer__row">
        <div class="composer__field" :class="{ 'has-error': message }">
          <svg class="composer__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 5v14M5 12h14"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
            />
          </svg>
          <input
            id="new-task"
            ref="inputEl"
            v-model="title"
            type="text"
            name="title"
            autocomplete="off"
            :maxlength="MAX_TITLE_LENGTH"
            placeholder="What needs doing?"
            :disabled="store.pendingCreate"
            :aria-invalid="message ? 'true' : 'false'"
            :aria-describedby="message ? 'composer-error' : undefined"
            @input="clearMessage"
          />
        </div>

        <button class="add-btn" type="submit" :disabled="store.pendingCreate">
          <span v-if="store.pendingCreate" class="spinner" aria-hidden="true"></span>
          <span>{{ store.pendingCreate ? 'Adding…' : 'Add task' }}</span>
          <svg
            v-if="!store.pendingCreate"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 12h13M12.5 6.5 18 12l-5.5 5.5"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <div v-if="message || showCounter" class="composer__foot">
        <p v-if="message" id="composer-error" class="field-message" role="alert">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" />
            <path
              d="M12 7.5v5.5M12 16.2v.3"
              stroke="currentColor"
              stroke-width="1.9"
              stroke-linecap="round"
            />
          </svg>
          {{ message }}
        </p>
        <span v-if="showCounter" class="composer__count">{{ remaining }} left</span>
      </div>
    </form>
  </section>
</template>

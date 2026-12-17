<script setup>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useTaskStore } from '../stores/tasks.js';
import TaskItem from './TaskItem.vue';

const store = useTaskStore();
const { filteredTasks, loading, loadError, filter, counts } = storeToRefs(store);

const emptyState = computed(() => {
  if (filter.value === 'active') {
    if (counts.value.all === 0) {
      return {
        title: 'A fresh page.',
        text: 'Your list is empty. Add your first task above and it will appear here.',
      };
    }
    return {
      title: 'Nothing left to do.',
      text: 'Every task on your list is complete. Take a moment to enjoy the quiet.',
    };
  }

  if (filter.value === 'completed') {
    return {
      title: 'Nothing checked off yet.',
      text:
        counts.value.active === 0
          ? 'Add a task, then tick it off when it is done — finished tasks are kept here.'
          : 'Finish a task and tick it off. It will be kept here for reference.',
    };
  }

  return {
    title: 'A fresh page.',
    text: 'Your list is empty. Add your first task above and take it one step at a time.',
  };
});

const footerCount = computed(() => {
  const shown = filteredTasks.value.length;
  const total = counts.value.all;
  return shown === total ? `${total} ${total === 1 ? 'task' : 'tasks'}` : `${shown} of ${total} tasks`;
});
</script>

<template>
  <section class="list-panel" :class="{ 'list-panel--empty': !loading && !loadError && filteredTasks.length === 0 }" aria-label="Task list">
    <!-- Loading state -->
    <div v-if="loading" class="skeleton-list" role="status" aria-live="polite">
      <span class="sr-only">Loading your tasks…</span>
      <div v-for="n in 3" :key="n" class="skeleton-row" aria-hidden="true">
        <span class="skeleton skeleton--circle"></span>
        <div class="skeleton__lines">
          <span class="skeleton skeleton--title" :style="{ width: `${64 - n * 9}%` }"></span>
          <span class="skeleton skeleton--meta"></span>
        </div>
      </div>
    </div>

    <!-- Initial load failed -->
    <div v-else-if="loadError" class="state-block" role="alert">
      <span class="state-block__icon state-block__icon--error" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M7.5 17.5h9.2a3.8 3.8 0 0 0 .6-7.55A5.8 5.8 0 0 0 6.4 8.7a4.4 4.4 0 0 0 1.1 8.8Z"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <path d="m9.5 6 5 5M14.5 6l-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        </svg>
      </span>
      <h2 class="state-block__title">We couldn’t load your tasks.</h2>
      <p class="state-block__text">{{ loadError }}</p>
      <button type="button" class="add-btn add-btn--compact" @click="store.loadTasks()">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M19 12a7 7 0 1 1-2.1-5M19 4.5V9h-4.5"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>Try again</span>
      </button>
    </div>

    <!-- Empty state for the current filter -->
    <div v-else-if="filteredTasks.length === 0" class="empty" role="status">
      <svg class="empty__art" viewBox="0 0 180 140" fill="none" aria-hidden="true">
        <circle cx="128" cy="37" r="23" fill="#E7B964" />
        <circle cx="128" cy="37" r="34" stroke="#1E2923" stroke-opacity=".18" stroke-dasharray="2 6" />
        <ellipse cx="90" cy="124" rx="56" ry="6" fill="#1E2923" fill-opacity=".08" />
        <g transform="rotate(-4 90 76)">
          <rect x="52" y="28" width="78" height="92" rx="11" fill="#FFFDF8" stroke="#1E2923" stroke-opacity=".22" stroke-width="1.5" />
          <circle cx="73" cy="55" r="7" stroke="#2E6652" stroke-width="1.8" />
          <path d="m69.6 55.2 2.4 2.4 4.2-4.8" stroke="#2E6652" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M88 55h25" stroke="#1E2923" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round" />
          <circle cx="73" cy="78" r="7" stroke="#1E2923" stroke-opacity=".28" stroke-width="1.8" />
          <path d="M88 78h19" stroke="#1E2923" stroke-opacity=".22" stroke-width="2.4" stroke-linecap="round" />
          <circle cx="73" cy="101" r="7" stroke="#1E2923" stroke-opacity=".28" stroke-width="1.8" />
          <path d="M88 101h13" stroke="#1E2923" stroke-opacity=".22" stroke-width="2.4" stroke-linecap="round" />
        </g>
      </svg>
      <h2 class="empty__title">{{ emptyState.title }}</h2>
      <p class="empty__text">{{ emptyState.text }}</p>
    </div>

    <!-- One list, filtered in place -->
    <template v-else>
      <TransitionGroup name="task" tag="ul" class="task-list">
        <TaskItem v-for="task in filteredTasks" :key="task.id" :task="task" />
      </TransitionGroup>

      <footer class="list-panel__foot">
        <span class="list-panel__count">
          Showing <strong>{{ footerCount }}</strong>
        </span>
        <span class="list-panel__saved">
          <span class="list-panel__saved-dot" aria-hidden="true"></span>
          Saved in SQLite
        </span>
      </footer>
    </template>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useTaskStore } from '../stores/tasks.js';

const store = useTaskStore();
const { counts, loading, loadError } = storeToRefs(store);

const RADIUS = 50;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// The numbers in `counts` are only meaningful once the load has succeeded.
const isReady = computed(() => !loading.value && !loadError.value);

const percent = computed(() =>
  !isReady.value || counts.value.all === 0
    ? 0
    : Math.round((counts.value.completed / counts.value.all) * 100)
);

const dashOffset = computed(() => CIRCUMFERENCE * (1 - percent.value / 100));

const ringLabel = computed(() => {
  if (isReady.value) {
    return `${percent.value}% of tasks complete: ${counts.value.completed} of ${counts.value.all}`;
  }
  return loading.value ? 'Loading task progress' : 'Task progress unavailable while the server is offline';
});

const message = computed(() => {
  if (loading.value) {
    return {
      title: 'Reading your list…',
      text: 'Your progress will appear as soon as your tasks arrive.',
    };
  }
  if (loadError.value) {
    return {
      title: 'Overview offline.',
      text: 'We could not read your list, so there is no progress to show yet.',
    };
  }

  const { all, active, completed } = counts.value;
  if (all === 0) {
    return {
      title: 'A clean slate.',
      text: 'Add a task whenever you are ready. Your progress will show up here.',
    };
  }
  if (completed === all) {
    return {
      title: 'All clear.',
      text: 'Every task is complete. Nothing is waiting for you.',
    };
  }
  if (completed === 0) {
    return {
      title: 'Room to begin.',
      text: 'Nothing is checked off yet. Start with the smallest next step.',
    };
  }
  return {
    title: 'Nice momentum.',
    text: `You have finished ${completed} of ${all} tasks. ${active} ${active === 1 ? 'is' : 'are'} still waiting.`,
  };
});

const pad = (value) => String(value).padStart(2, '0');
</script>

<template>
  <div class="rail-stack">
    <section class="progress-card" aria-labelledby="progress-title">
      <div class="progress-card__head">
        <p class="progress-card__eyebrow">At a glance</p>
        <span class="progress-card__badge">This list</span>
      </div>

      <div class="ring-wrap">
        <svg
          class="ring"
          viewBox="0 0 128 128"
          role="img"
          :aria-label="ringLabel"
        >
          <circle cx="64" cy="64" :r="RADIUS" class="ring__track" />
          <circle
            cx="64"
            cy="64"
            :r="RADIUS"
            class="ring__value"
            :stroke-dasharray="CIRCUMFERENCE"
            :stroke-dashoffset="dashOffset"
            transform="rotate(-90 64 64)"
          />
        </svg>
        <div class="ring__center" aria-hidden="true">
          <span v-if="isReady" class="ring__number">{{ percent }}<small>%</small></span>
          <span v-else class="ring__number ring__number--muted">—</span>
          <span class="ring__label">{{ isReady ? 'complete' : 'waiting' }}</span>
        </div>
      </div>

      <h2 id="progress-title" class="progress-card__title">{{ message.title }}</h2>
      <p class="progress-card__text">{{ message.text }}</p>

      <dl class="stat-grid">
        <div class="stat">
          <dt>Active</dt>
          <dd>{{ isReady ? pad(counts.active) : '—' }}</dd>
        </div>
        <div class="stat">
          <dt>Completed</dt>
          <dd>{{ isReady ? pad(counts.completed) : '—' }}</dd>
        </div>
      </dl>
    </section>

    <section class="local-card" aria-labelledby="local-title">
      <span class="local-card__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <ellipse cx="12" cy="6.2" rx="7.2" ry="2.8" stroke="currentColor" stroke-width="1.7" />
          <path
            d="M4.8 6.2v5.6c0 1.55 3.22 2.8 7.2 2.8s7.2-1.25 7.2-2.8V6.2M4.8 11.8v5.6c0 1.55 3.22 2.8 7.2 2.8s7.2-1.25 7.2-2.8v-5.6"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
          />
        </svg>
      </span>
      <div>
        <h3 id="local-title" class="local-card__title">Quiet by design</h3>
        <p class="local-card__text">
          No account, no cloud. Your tasks live in a SQLite file on this computer.
        </p>
      </div>
    </section>
  </div>
</template>

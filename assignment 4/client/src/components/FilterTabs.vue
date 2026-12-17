<script setup>
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useTaskStore } from '../stores/tasks.js';

const store = useTaskStore();
const { filter, counts } = storeToRefs(store);

const filters = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
];

const total = computed(() => counts.value.all);
const pad = (value) => String(value).padStart(2, '0');
</script>

<template>
  <div class="filters">
    <div class="filters__tabs" role="group" aria-label="Filter tasks">
      <button
        v-for="item in filters"
        :key="item.id"
        type="button"
        class="filter-tab"
        :class="{ 'is-active': filter === item.id }"
        :aria-pressed="filter === item.id ? 'true' : 'false'"
        :disabled="total === 0 && filter !== item.id"
        @click="store.setFilter(item.id)"
      >
        <span>{{ item.label }}</span>
        <span class="filter-tab__count" aria-hidden="true">{{ pad(counts[item.id]) }}</span>
      </button>
    </div>

    <span class="filters__hint">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M7 6h10M9 12h6M11 18h2"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
        />
      </svg>
      Newest first
    </span>
  </div>
</template>

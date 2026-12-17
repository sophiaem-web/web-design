<script setup>
import { onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useTaskStore } from './stores/tasks.js';
import AppHeader from './components/AppHeader.vue';
import TaskComposer from './components/TaskComposer.vue';
import FilterTabs from './components/FilterTabs.vue';
import ErrorBanner from './components/ErrorBanner.vue';
import TaskList from './components/TaskList.vue';
import ProgressPanel from './components/ProgressPanel.vue';

const store = useTaskStore();
const { error } = storeToRefs(store);

onMounted(() => {
  store.loadTasks();
});
</script>

<template>
  <div class="page">
    <div class="paper-grain" aria-hidden="true"></div>

    <AppHeader />

    <main class="shell">
      <section class="intro" aria-labelledby="page-title">
        <div class="intro__copy">
          <p class="eyebrow">
            <span class="eyebrow__line" aria-hidden="true"></span>
            Personal task list
          </p>
          <h1 id="page-title" class="intro__title">
            A clearer view of <em>what’s next.</em>
          </h1>
          <p class="intro__lede">
            Capture it, finish it, or let it wait. Daymark keeps the list simple and keeps your
            tasks on this computer.
          </p>
        </div>

        <div class="intro__stamp" aria-hidden="true">
          <svg viewBox="0 0 140 140" fill="none">
            <defs>
              <path
                id="stamp-path"
                d="M 70,70 m -51,0 a 51,51 0 1,1 102,0 a 51,51 0 1,1 -102,0"
              />
            </defs>
            <circle cx="70" cy="70" r="68" stroke="currentColor" stroke-width="1" opacity=".45" />
            <circle
              cx="70"
              cy="70"
              r="40"
              stroke="currentColor"
              stroke-width="1"
              stroke-dasharray="1.5 5"
              opacity=".6"
            />
            <text
              fill="currentColor"
              font-size="9.6"
              font-weight="700"
              letter-spacing="2.1"
              font-family="Manrope Variable, Manrope, sans-serif"
            >
              <textPath href="#stamp-path" startOffset="0" textLength="316" lengthAdjust="spacing">
                ONE THING AT A TIME · DAYMARK · ONE THING AT A TIME ·
              </textPath>
            </text>
            <circle cx="70" cy="70" r="15" fill="#E4B45C" />
            <path d="M45 76h50" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
            <path d="M54 85h32" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".5" />
          </svg>
        </div>
      </section>

      <div class="workspace">
        <section class="workspace__main" aria-label="Tasks">
          <TaskComposer />
          <FilterTabs />
          <ErrorBanner v-if="error" :message="error" @dismiss="store.clearError()" />
          <TaskList />
        </section>

        <aside class="workspace__rail" aria-label="Overview">
          <ProgressPanel />
        </aside>
      </div>
    </main>

    <footer class="site-footer">
      <span>Daymark · A local-first to-do app</span>
      <span>Vue 3 · Pinia · Express · SQLite</span>
    </footer>
  </div>
</template>

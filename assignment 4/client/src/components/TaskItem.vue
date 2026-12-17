<script setup>
import { computed, nextTick, ref } from 'vue';
import { useTaskStore } from '../stores/tasks.js';
import { MAX_TITLE_LENGTH } from '../utils/validateTitle.js';

const props = defineProps({
  task: {
    type: Object,
    required: true,
  },
});

const store = useTaskStore();

const isEditing = ref(false);
const draft = ref('');
const editError = ref('');
const editInput = ref(null);
const renameButton = ref(null);

const pendingAction = computed(() => store.pending[props.task.id] || '');
const isPending = computed(() => Boolean(pendingAction.value));
const isCompleted = computed(() => props.task.completed);

const toggleLabel = computed(() =>
  isCompleted.value
    ? `Mark “${props.task.title}” as active`
    : `Mark “${props.task.title}” as complete`
);

async function toggle() {
  if (isPending.value) return;
  await store.toggleTask(props.task.id);
}

async function remove() {
  if (isPending.value) return;
  await store.removeTask(props.task.id);
}

async function startEditing() {
  if (store.busy) return;
  draft.value = props.task.title;
  editError.value = '';
  isEditing.value = true;
  await nextTick();
  editInput.value?.focus();
  editInput.value?.select();
}

async function focusRenameButton() {
  await nextTick();
  renameButton.value?.focus();
}

async function cancelEdit() {
  if (isPending.value) return;
  isEditing.value = false;
  editError.value = '';
  await focusRenameButton();
}

async function saveEdit() {
  if (isPending.value) return;

  const result = await store.renameTask(props.task.id, draft.value);

  if (result.ok) {
    isEditing.value = false;
    editError.value = '';
    await focusRenameButton();
    return;
  }

  if (result.busy) return;

  if (result.validation) {
    // Local validation failed: stay in edit mode, keep the draft and list unchanged.
    editError.value = result.validation;
    await nextTick();
    editInput.value?.focus();
    return;
  }

  if (result.error) {
    // The request failed. Close the editor so the last saved title is visible;
    // ErrorBanner explains what happened.
    isEditing.value = false;
    editError.value = '';
    await focusRenameButton();
  }
}
</script>

<template>
  <li
    class="task"
    :class="{
      'is-completed': task.completed,
      'is-editing': isEditing,
      'is-pending': isPending,
    }"
    :aria-busy="isPending ? 'true' : 'false'"
  >
    <form v-if="isEditing" class="task-edit" novalidate @submit.prevent="saveEdit">
      <div class="task-edit__field">
        <input
          ref="editInput"
          v-model="draft"
          class="task-edit__input"
          type="text"
          name="title"
          autocomplete="off"
          :maxlength="MAX_TITLE_LENGTH"
          :disabled="isPending"
          :aria-label="`New title for “${task.title}”`"
          :aria-invalid="editError ? 'true' : 'false'"
          :aria-describedby="editError ? `edit-error-${task.id}` : undefined"
          @input="editError = ''"
          @keydown.esc.prevent="cancelEdit"
        />
        <p
          v-if="editError"
          :id="`edit-error-${task.id}`"
          class="task-edit__error"
          role="alert"
        >
          {{ editError }}
        </p>
      </div>

      <div class="task-edit__actions">
        <button type="submit" class="text-btn text-btn--primary" :disabled="isPending">
          <span v-if="isPending" class="spinner spinner--dark" aria-hidden="true"></span>
          <span>{{ isPending ? 'Saving…' : 'Save' }}</span>
        </button>
        <button type="button" class="text-btn" :disabled="isPending" @click="cancelEdit">
          Cancel
        </button>
      </div>
    </form>

    <template v-else>
      <button
        type="button"
        class="check"
        role="checkbox"
        :aria-checked="task.completed ? 'true' : 'false'"
        :aria-label="toggleLabel"
        :aria-disabled="store.busy ? 'true' : 'false'"
        @click="toggle"
      >
        <span v-if="pendingAction === 'toggle'" class="spinner spinner--tiny" aria-hidden="true"></span>
        <svg v-else viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="m5.5 12.5 4.2 4.2L18.5 7.8"
            stroke="currentColor"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>

      <div class="task__body">
        <p class="task__title">{{ task.title }}</p>
        <p class="task__meta">
          {{ task.completed ? 'Completed' : 'Active' }}
        </p>
      </div>

      <div class="task__actions">
        <button
          ref="renameButton"
          type="button"
          class="icon-btn"
          :disabled="store.busy"
          :aria-label="`Rename “${task.title}”`"
          title="Rename task"
          @click="startEditing"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4.5 19.5h4l10.2-10.2a2.2 2.2 0 0 0 0-3.1l-.9-.9a2.2 2.2 0 0 0-3.1 0L4.5 15.5v4Z"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <path
              d="m13.4 6.6 4 4"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            />
          </svg>
        </button>

        <button
          type="button"
          class="icon-btn icon-btn--danger"
          :disabled="store.busy"
          :aria-label="`Delete “${task.title}”`"
          title="Delete task"
          @click="remove"
        >
          <span v-if="pendingAction === 'delete'" class="spinner spinner--dark spinner--tiny" aria-hidden="true"></span>
          <svg v-else viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M4.5 7h15M9.5 7V5.2c0-.7.5-1.2 1.2-1.2h2.6c.7 0 1.2.5 1.2 1.2V7M6.8 7l.8 11.1c.1 1 .9 1.7 1.9 1.7h5c1 0 1.8-.7 1.9-1.7L17.2 7"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
            <path
              d="M10.3 10.8v5.2M13.7 10.8v5.2"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </div>
    </template>
  </li>
</template>

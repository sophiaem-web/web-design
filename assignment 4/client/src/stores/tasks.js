/**
 * Pinia task store — the single source of truth for task state in the SPA.
 *
 * All mutations are pessimistic: the store waits for the API to confirm a
 * change before updating `tasks`. If a request fails, `tasks` still holds
 * the last saved state and `error` explains what went wrong to the user.
 */
import { defineStore } from 'pinia';
import * as api from '../services/api.js';
import { validateTitle } from '../utils/validateTitle.js';

const FILTERS = ['all', 'active', 'completed'];

function shorten(text, max = 34) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function withoutKey(object, key) {
  const next = { ...object };
  delete next[key];
  return next;
}

export const useTaskStore = defineStore('tasks', {
  state: () => ({
    tasks: [], // tasks as last confirmed by the server, newest first
    filter: 'all', // 'all' | 'active' | 'completed'
    loading: false, // initial / retry load in progress
    loadError: '', // shown when the list itself could not be fetched
    error: '', // banner for a failed add / rename / toggle / delete
    pendingCreate: false,
    pending: {}, // { [taskId]: 'rename' | 'toggle' | 'delete' }
  }),

  getters: {
    activeTasks: (state) => state.tasks.filter((task) => !task.completed),

    completedTasks: (state) => state.tasks.filter((task) => task.completed),

    counts() {
      return {
        all: this.tasks.length,
        active: this.activeTasks.length,
        completed: this.completedTasks.length,
      };
    },

    /** The visible list after applying the current filter. */
    filteredTasks(state) {
      if (state.filter === 'active') return state.tasks.filter((task) => !task.completed);
      if (state.filter === 'completed') return state.tasks.filter((task) => task.completed);
      return state.tasks;
    },

    /** True while any create or task-level request is in flight. */
    busy(state) {
      return state.pendingCreate || Object.keys(state.pending).length > 0;
    },
  },

  actions: {
    setFilter(filter) {
      if (FILTERS.includes(filter)) this.filter = filter;
    },

    clearError() {
      this.error = '';
    },

    /** Replace a task with the server's confirmed copy. */
    replaceTask(updated) {
      this.tasks = this.tasks.map((task) => (task.id === updated.id ? updated : task));
    },

    async loadTasks() {
      this.loading = true;
      this.loadError = '';
      this.error = '';
      try {
        const payload = await api.fetchTasks();
        this.tasks = payload.data;
      } catch (err) {
        this.loadError = err.message;
      } finally {
        this.loading = false;
      }
    },

    async addTask(rawTitle) {
      if (this.pendingCreate) return { ok: false, busy: true };

      const check = validateTitle(rawTitle);
      if (check.error) return { ok: false, validation: check.error };

      this.error = '';
      this.pendingCreate = true;

      try {
        const payload = await api.createTask(check.title);
        this.tasks = [payload.data, ...this.tasks];
        // A new task is active; leave the Completed view so it is visible.
        if (this.filter === 'completed') this.filter = 'all';
        return { ok: true, task: payload.data };
      } catch (err) {
        this.error = `Couldn't add “${shorten(check.title)}”. ${err.message} Your saved list is unchanged.`;
        return { ok: false, error: true };
      } finally {
        this.pendingCreate = false;
      }
    },

    async renameTask(id, rawTitle) {
      if (this.pending[id]) return { ok: false, busy: true };

      const current = this.tasks.find((task) => task.id === id);
      if (!current) return { ok: false, missing: true };

      const check = validateTitle(rawTitle);
      if (check.error) return { ok: false, validation: check.error };

      // Nothing to save when the title did not actually change.
      if (check.title === current.title) return { ok: true, unchanged: true };

      this.error = '';
      this.pending = { ...this.pending, [id]: 'rename' };

      try {
        const payload = await api.updateTask(id, { title: check.title });
        this.replaceTask(payload.data);
        return { ok: true, task: payload.data };
      } catch (err) {
        this.error = `Couldn't rename “${shorten(current.title)}”. ${err.message} The last saved title is still shown.`;
        return { ok: false, error: true };
      } finally {
        this.pending = withoutKey(this.pending, id);
      }
    },

    async toggleTask(id) {
      if (this.pending[id]) return { ok: false, busy: true };

      const current = this.tasks.find((task) => task.id === id);
      if (!current) return { ok: false, missing: true };

      const nextCompleted = !current.completed;
      const verb = nextCompleted ? 'mark' : 'return';
      const state = nextCompleted ? 'complete' : 'to active';

      this.error = '';
      this.pending = { ...this.pending, [id]: 'toggle' };

      try {
        const payload = await api.updateTask(id, { completed: nextCompleted });
        this.replaceTask(payload.data);
        return { ok: true, task: payload.data };
      } catch (err) {
        this.error = `Couldn't ${verb} “${shorten(current.title)}” ${state}. ${err.message} The task was left as it was.`;
        return { ok: false, error: true };
      } finally {
        this.pending = withoutKey(this.pending, id);
      }
    },

    async removeTask(id) {
      if (this.pending[id]) return { ok: false, busy: true };

      const current = this.tasks.find((task) => task.id === id);
      if (!current) return { ok: false, missing: true };

      this.error = '';
      this.pending = { ...this.pending, [id]: 'delete' };

      try {
        await api.deleteTask(id);
        this.tasks = this.tasks.filter((task) => task.id !== id);
        return { ok: true };
      } catch (err) {
        this.error = `Couldn't delete “${shorten(current.title)}”. ${err.message} The task is still in your list.`;
        return { ok: false, error: true };
      } finally {
        this.pending = withoutKey(this.pending, id);
      }
    },
  },
});

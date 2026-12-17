<script setup>
const formattedDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date());
</script>

<template>
  <header class="topbar">
    <div class="brand" aria-label="Daymark">
      <span class="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <circle cx="20" cy="19" r="7.5" fill="#E4B45C" />
          <path d="M8 24h24" stroke="#FFF9ED" stroke-width="2.4" stroke-linecap="round" />
          <path d="M12 29h16" stroke="#FFF9ED" stroke-width="2.4" stroke-linecap="round" opacity=".55" />
        </svg>
      </span>
      <span class="brand__text">
        <span class="brand__name">Daymark</span>
        <span class="brand__tag">A calmer to-do list</span>
      </span>
    </div>

    <div class="topbar__meta">
      <span class="topbar__date">{{ formattedDate }}</span>
      <span class="local-pill">
        <span class="local-pill__dot" aria-hidden="true"></span>
        Local workspace
      </span>
    </div>
  </header>
</template>

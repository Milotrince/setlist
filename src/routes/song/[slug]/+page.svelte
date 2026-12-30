<script lang="ts">
  import StoreControl from "$lib/components/StoreControl.svelte";
  import {
    fontSizeStore,
    columnsStore,
    transposeStore,
    scrollSpeedStore,
    sharpStore,
    instrumentTuningStore,
    lyricsOnlyStore,
    languagesStore,
  } from "$lib/stores.js";
  import { onMount } from "svelte";
  export let data;

  let editable = false;

  let fontSize: number;
  fontSizeStore.subscribe((value) => {
    fontSize = value;
  });
  let columns: number;
  columnsStore.subscribe((value) => {
    columns = value;
  });
  let scrollSpeed: number;
  scrollSpeedStore.subscribe((value) => {
    scrollSpeed = value;
  });
  let sharp: boolean;
  sharpStore.subscribe((value) => {
    sharp = value;
  });
  let tuning: string;
  instrumentTuningStore.subscribe((value) => {
    tuning = value;
  });

  const tunings = [
    "EADGBE",
    "DADGBE",
    "DGCFAD",
    "DGDGBD",
    "CGCGCE",
    "GCEA",
  ];

  const languages = ["en", "jp", "kr", "ch", "fr"];

  function setTuning(value: string) {
    instrumentTuningStore.set(value.trim() || "EADGBE");
  }

  function onTuningSelectChange(event: Event) {
    const target = event.currentTarget as HTMLSelectElement;
    setTuning(target.value);
  }

  let scroll = false;
  let scrollId: number;
  let accumulatedScroll: number = 0;
  function scrollPage() {
    if (scroll) {
      accumulatedScroll += scrollSpeed;
      const scrollAmount = Math.floor(accumulatedScroll);
      window.scrollBy(0, scrollAmount);
      accumulatedScroll -= scrollAmount;
    }
    scrollId = requestAnimationFrame(scrollPage);
  }
  onMount(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === " " && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA" && document.activeElement?.tagName !== "SELECT") {
        scroll = !scroll;
        event.preventDefault();
      }
    };
    
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      if (scrollTop + windowHeight >= documentHeight || scrollTop <= 0) {
        scroll = false;
      }
    };

    window.addEventListener("keydown", handleKeydown);
    window.addEventListener("scroll", handleScroll);
    scrollId = requestAnimationFrame(scrollPage);
    return () => {
      window.removeEventListener("keydown", handleKeydown);
      window.removeEventListener("scroll", handleScroll);
      scroll = false;
      cancelAnimationFrame(scrollId);
    };
  });
</script>

<svelte:head>
  <title>{data.meta.title}</title>
  <meta property="og:type" content="article" />
  <meta property="og:title" content={data.meta.title} />
</svelte:head>

<div class="controls">
  <StoreControl
    label="columns"
    store={columnsStore}
    minus={(n) => Math.max(0, n - 1)}
    plus={(n) => Math.min(5, n + 1)}
    reset={1}
  ></StoreControl>
  <StoreControl
    label="fontsize"
    store={fontSizeStore}
    minus={(n) => parseFloat(Math.max(0.4, n - 0.2).toFixed(1))}
    plus={(n) => parseFloat(Math.min(5.0, n + 0.2).toFixed(1))}
    reset={1}
  ></StoreControl>
  <StoreControl
    label="transpose"
    store={transposeStore}
    minus={(n) => n - 1}
    plus={(n) => n + 1}
    reset={0}
  >
    <button on:click={() => sharpStore.update((b) => !b)}
      >{sharp ? "#" : "♭"}</button
    >
  </StoreControl>
  <StoreControl
    label="scroll"
    store={scrollSpeedStore}
    minus={(n) => parseFloat(Math.max(0, n - 0.1).toFixed(1))}
    plus={(n) => parseFloat(Math.min(5.0, n + 0.1).toFixed(1))}
    reset={0.1}
  >
    <button on:click={() => (scroll = !scroll)}>{scroll ? "⏸︎" : "▸"}</button>
  </StoreControl>
  <div class="control">
    <div class="label">tuning</div>
    <select value={tuning} on:change={onTuningSelectChange}>
      {#each tunings as t}
        <option value={t}>{t}</option>
      {/each}
    </select>
  </div>
  {#if data.meta.romanized}
    <div class="control">
      <div class="label">languages</div>
      <div class="languages">
        {#each languages as language}
          <label>
            <input type="checkbox" value={language} bind:group={$languagesStore} />
            {language}
          </label>
        {/each}
      </div>
    </div>
  {/if}
  <div class="control">
    <div class="label">lyrics only</div>
    <button
      class="lyrics-toggle"
      aria-pressed={$lyricsOnlyStore}
      on:click={() => lyricsOnlyStore.update((b) => !b)}
      >{$lyricsOnlyStore ? "on" : "off"}</button
    >
  </div>
</div>

<article>
  <hgroup>
    <h1>
      {data.meta.title} <span style="font-weight: normal">by</span>
      <a class="artist" href={`/artist/${data.meta.artistSlug}`}
        >{data.meta.artist}</a
      >
    </h1>
  </hgroup>

  <div>
    tags:
    {#each data.meta.tags as tag}
      <a href={"/tag/" + tag}>{tag}</a>,&nbsp;
    {/each}
  </div>

  <div class={`song ${$languagesStore.map((language) => `reads-${language}`).join(" ")}`} class:lyrics-only={$lyricsOnlyStore} style={`font-size: ${fontSize}rem; column-count: ${columns}`}>
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div class:editing={editable} on:dblclick={() => (editable = !editable)} contenteditable={editable}>
      <svelte:component this={data.content} />
    </div>
  </div>
</article>

<style lang="sass">
  .controls
    display: grid
    gap: 5px
    margin: 20px 0 28px
    font-size: 16px
    :global(.control)
      display: flex
      align-items: center
      gap: 6px
    :global(.label)
      width: 90px
      text-align: right
    :global(.value)
      width: 28px
      text-align: center
    :global(button), select
      min-width: 30px
      height: 26px
      padding: 0 6px
      font-size: inherit
    // Line up with the buttons, which come after the value.
    select, .lyrics-toggle, .languages
      margin-left: 34px
    .languages
      display: flex
      flex-wrap: wrap
      gap: 4px 12px
      label
        display: flex
        align-items: center
        gap: 4px
      input
        margin: 0
    .lyrics-toggle
      min-width: 44px
  .artist
    text-decoration-color: $primary
  .editing
    color: var(--subtext)
</style>

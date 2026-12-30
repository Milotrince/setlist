<script lang="ts">
  import { derived, writable } from "svelte/store";
  import { songs, tags } from "$lib/songsQuery";
  import SongList from "$lib/components/SongList.svelte";
  import TagsInput from "$lib/components/TagsInput.svelte";

  let showOptions = true;

  const searchQuery = writable("");
  const includeTags = writable([]);
  const excludeTags = writable([]);

  const displaySongs = derived(
    [searchQuery, includeTags, excludeTags],
    ([$searchQuery, $includeTags, $excludeTags]) =>
      songs.filter((song) => {
        const matchesQuery =
          song.title.toLowerCase().includes($searchQuery.toLowerCase()) ||
          song.artist.toLowerCase().includes($searchQuery.toLowerCase());

        const matchesIncludeTags =
          $includeTags.length === 0 ||
          song.tags.some((tag) => $includeTags.includes(tag));

        const matchesExcludeTags = !$excludeTags.some((tag) =>
          song.tags.includes(tag)
        );

        return matchesQuery && matchesIncludeTags && matchesExcludeTags;
      })
  );

  const genreOrder = [
    "rock",
    "indie",
    "folk",
    "country",
    "pop",
    "kpop",
    "jpop",
    "cpop",
    "r&b",
    "funk & disco",
    "electronic",
    "reggae",
    "jazz",
    "classical",
    "soundtrack",
    "christmas",
  ];
  // Genres missing from genreOrder go last.
  const genres = [...new Set([...genreOrder, ...songs.map((song) => song.genre)])];

  $: groups = genres
    .map((genre) => ({
      genre,
      songs: $displaySongs.filter((song) => song.genre === genre),
    }))
    .filter((group) => group.songs.length);
</script>

<svelte:head>
  <title>setlist</title>
  <meta property="og:title" content="setlist" />
</svelte:head>

<p>
  <span class="small">search</span>
  <input
    class="search"
    type="text"
    placeholder="title or artist..."
    bind:value={$searchQuery}
  />
  <button on:click={() => (showOptions = !showOptions)}>▾</button>
</p>
{#if showOptions}
  <div style="margin-left: 12px;">
    <div style="margin-bottom: 4px">
      <span class="small">include tags</span>
      <div style="display: inline-block">
        <TagsInput
          bind:tags={$includeTags}
          autoComplete={tags}
          onlyAutocomplete={true}
          onlyUnique={true}
          minChars={1}
        />
      </div>
    </div>
    <div>
      <span class="small">exclude tags</span>
      <div style="display: inline-block">
        <TagsInput
          bind:tags={$excludeTags}
          autoComplete={tags}
          onlyAutocomplete={true}
          onlyUnique={true}
          minChars={1}
        />
      </div>
    </div>
  </div>
{/if}
<div class="groups">
  {#each groups as { genre, songs } (genre)}
    <section>
      <h2>{genre}</h2>
      <SongList {songs}></SongList>
    </section>
  {/each}
</div>

<style lang="sass">
  .search
    width: 240px
  @media (min-width: 769px)
    .search
      width: 400px
  .groups
    columns: 450px
    column-gap: 16px
    margin-top: 20px
  section
    break-inside: avoid
  h2
    font-size: 1em
    line-height: 22px
    margin: 0
    + :global(ul)
      margin: 8px 0 20px
  .small
    font-size: 0.8em
</style>

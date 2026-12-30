<script lang="ts">
  export let songs
</script>

<ul>
  {#each songs as song}
    <li>
      <a href={`/song/${song.slug}`}>{song.title}</a> by
      <a class="artist" href={`/artist/${song.artistSlug}`}>{song.artist}</a>
    </li>
  {/each}
</ul>

<style lang="sass">
  ul
    line-height: 22px
    padding-left: 4px
    list-style-position: inside
  li
    white-space: nowrap
    overflow: hidden
    text-overflow: ellipsis
  .artist
    text-decoration-color: $primary
</style>

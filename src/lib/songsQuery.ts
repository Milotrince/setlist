import { toKebabCase } from "$lib/helpers.js";

const glob_import =
  import.meta.glob<{
    default: SvelteComponent;
    metadata: Record<string, any>;
  }>("$lib/songs/*.md", {
    eager: true,
  }) || {};

const { compare } = new Intl.Collator("en", { numeric: true });

// Ignore a leading "The", and a second spelling such as the one in "Kirinji / キリンジ".
const artistSortKey = (artist: string) => artist.split(" / ")[0].replace(/^the /i, "");

export const songs = Object.entries(glob_import)
  .map((s) => ({
    slug: s[0].split("/").pop()?.split(".")[0],
    artistSlug: toKebabCase(s[1].metadata.artist),
    ...s[1].metadata,
  }))
  .sort(
    (a, b) =>
      compare(artistSortKey(a.artist), artistSortKey(b.artist)) || compare(String(a.title), String(b.title)),
  );

export const tags = [...new Set(songs.flatMap(song => song.tags))];

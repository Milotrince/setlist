import { isChordLine, markMusic } from "./lyricLines.js";
import { PAD, pairScripts } from "./scripts.js";

export function songPreprocessor(fileRegex = /\/songs\/.*\.md$/) {
  return {
    markup({ content, filename }) {
      if (!fileRegex.test(filename)) {
        return {
          code: content
        };
      }

      const delimiter = '---\n';
      const text = content.split(delimiter);
      var song = text.slice(2).join(delimiter);

      // Lyrics-only mode hides whatever is inside .music.
      // The languages setting hides either .romanized or .original for each language.
      const lines = pairScripts(song, isChordLine);
      const paired = lines.some(({ show }) => show);
      song = markMusic(lines.map(({ text }) => text).join("\n"))
        .map(({ text, heading, music, hidden }, i) => {
          const classes = [hidden && "music", lines[i].show].filter(Boolean).join(" ");
          if (classes) return `<span class="${classes}">${text}\n</span>`;
          if (heading && music) return `${heading}<span class="music">${text.slice(heading.length)}</span>\n`;
          return `${text}\n`;
        })
        .join("")
        .replace(new RegExp(`${PAD}+`, "g"), (pad) => `<span class="pad">${" ".repeat(pad.length)}</span>`);

      const sectionRegex = /\[.+?\]/g;
      song = song.replace(sectionRegex, (match) => `<b>${match}</b>`);

      const chordRegex = /(?<!N\.)\b([A-G][#b]?([A-G]|[#b]|[1-9]|sus|Maj|maj|min|add|aug|dim|m|M|\/)*)(?:\b|(?<=#))(?![\w|'])/g
      song = song.replace(chordRegex, (match) => `<Chord chord="${match}" />`);

      // Draw frets 10 to 20 in a chord shape, e.g. x8⑽89x, as one narrow number.
      song = song.replace(/[⑽-⒇]/g, (match) => `<span class="fret"><span>${match.charCodeAt(0) - 0x247d + 10}</span></span>`);

      content = [
        text[0],
        delimiter,
        paired ? `${text[1]}romanized: true\n` : text[1],
        delimiter,
        "<script> import Chord from '../components/Chord.svelte'; </script>",
        "<pre>",
        song,
        "</pre>",
      ].join("\n");

      return {
        code: content
      };
    }
  };
}

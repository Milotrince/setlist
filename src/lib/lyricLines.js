// A chord name, or a slash and its bass note on their own.
const CHORD = /^\/?[A-G][#b]?(?:[A-G]|[#b]|\d|sus|Maj|maj|min|a?dd|aug|dim|m|M|\/|\+|-|\*|\([^)]*\))*$/;
const SHAPE = /^[A-G]\S*\s+[\dxX()⑽-⒇]{6,8}(?:\s|$)/;
const TAB = /^\s*(?:[A-Ga-g][#b]?|\d)?\s*\|.*-{2}|-{4,}.*\||^\s*[A-Ga-g]\|/;
const HEADING = /^\[(?! )[^\]]*\]/;
// Notes that appear next to chords, such as "capo 2" or "repeat twice".
const NOTE = /^(?:\d+|NC|c|no|capo|fill|fade|repeat|twice|strumming|outro)$/i;

function isMusic(text) {
  if (TAB.test(text) || SHAPE.test(text)) return true;
  // Labels, tab legends, separators, and rows of beats or bar numbers.
  if (/^(?:Chords:?$|Chords: |Riff \d+:|\|\s|-{3,}$)/.test(text) || /^[\sx\d]*[x\d][\sx\d]*$/.test(text)) return true;
  const tokens = text
    .replace(/\((?:[^()]|\([^()]*\))*\)/g, (group) => (/^\([A-G]/.test(group) ? group.slice(1, -1) : " "))
    .replace(/\bN\.C\.?/g, "A")
    .replace(/\b(?:x\s?\d+|\d+\s?x)\b|[|,;:%~↓↑_.…\\[\]]|->|(^|\s)[-–/x*]+(?=\s|$)/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  return tokens.some((token) => CHORD.test(token)) && tokens.every((token) => CHORD.test(token) || NOTE.test(token));
}

/** Whether a line has chords and nothing else. */
export function isChordLine(text) {
  return /[A-G]/.test(text) && !text.includes("|") && !HEADING.test(text) && !SHAPE.test(text) && isMusic(text);
}

/** Split a song into lines, each with the text that lyrics-only mode hides. */
export function markMusic(song) {
  const lines = song.split("\n").map((text) => {
    const heading = text.match(HEADING)?.[0];
    const rest = heading ? text.slice(heading.length) : text;
    return { text, heading, music: isMusic(rest), hidden: false };
  });

  const sections = [];
  for (const line of lines) {
    if (line.heading || !sections.length) sections.push([]);
    sections.at(-1).push(line);
  }
  // A heading's own text only counts as lyrics beyond a repeat count or a note in parentheses.
  const hasLyrics = (section) =>
    section.some((line) => !line.music && (line.heading ? line.text.slice(line.heading.length).replace(/\(.*\)|x\d+/g, "") : line.text).trim());
  const hasMusic = (section) => section.some((line) => line.music);
  const names = (test) => new Set(sections.filter(test).map((section) => section[0].heading));
  const sung = names(hasLyrics);
  const played = names(hasMusic);

  for (const section of sections) {
    const name = section[0].heading;
    const instrumental = !hasLyrics(section) && !sung.has(name) && played.has(name);
    for (const line of section) line.hidden = instrumental || (line.music && !line.heading);
  }

  // Hide blank lines that would double up once the music is gone.
  let blank = true;
  for (const line of lines) {
    if (line.hidden) continue;
    const empty = !line.text.trim();
    if (empty && blank) line.hidden = true;
    blank = empty;
  }
  return lines;
}

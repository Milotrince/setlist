// Pairs lyrics in their original script with romanized lyrics, and carries the chords from one to the other.

const INITIALS = "g kk n d tt r m b pp s ss _ j jj ch k t p h".split(" ").map((s) => s.replace("_", ""));
const VOWELS = "a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i".split(" ");
// For each final: how it sounds when it closes a syllable, and the part that carries over to a following vowel.
const FINALS = [
  ["", ""], ["k", "g"], ["k", "kk"], ["k", "g s"], ["n", "n"], ["n", "n j"], ["n", "n"], ["t", "d"], ["l", "r"],
  ["k", "l g"], ["m", "l m"], ["l", "l b"], ["l", "l s"], ["l", "l t"], ["p", "l p"], ["l", "r"], ["m", "m"],
  ["p", "b"], ["p", "p s"], ["t", "s"], ["t", "ss"], ["ng", "ng"], ["t", "j"], ["t", "ch"], ["k", "k"], ["t", "t"],
  ["p", "p"], ["t", ""],
];
const H_FINALS = [6, 15, 27];
const ASPIRATED = { g: "k", d: "t", j: "ch", b: "p" };
const NASAL = { k: "ng", t: "n", p: "m" };

const FOREIGN = /[ぁ-ヿ一-鿿가-힣]/;
const isHangul = (char) => char >= "가" && char <= "힣";
const isWide = (char) => /[\u1100-\u115f\u2e80-\u303e\u3041-\ua4cf\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60\uffe0-\uffe6]/.test(char);
const width = (text) => [...text].reduce((sum, char) => sum + (isWide(char) ? 2 : 1), 0);

/** Romanize each character of a Korean line by its pronunciation (Revised Romanization). */
export function romanizeHangul(text) {
  const chars = [...text.replace(/꽃잎/g, "꼰닢")];
  const parts = chars.map((char) => {
    if (!isHangul(char)) return { other: char };
    const code = char.charCodeAt(0) - 0xac00;
    return { initial: INITIALS[Math.floor(code / 588)], vowel: VOWELS[Math.floor((code % 588) / 28)], final: code % 28 };
  });
  parts.forEach((part, i) => {
    if (part.other) return;
    const next = parts[i + 1];
    let [closed, carried] = FINALS[part.final];
    if (next && !next.other && part.final) {
      if (next.initial === "") {
        if (carried !== "ng") {
          const pieces = carried.split(" ");
          let moved = pieces.pop();
          closed = pieces.join("").replace("g", "k");
          if (next.vowel === "i" && moved === "d") moved = "j";
          if (next.vowel === "i" && moved === "t") moved = "ch";
          next.initial = moved;
        }
      } else if (H_FINALS.includes(part.final)) {
        closed = { 6: "n", 15: "l", 27: "" }[part.final];
        if (part.final === 27 && next.initial === "n") closed = "n";
        if (part.final === 27 && next.initial === "s") next.initial = "ss";
        next.initial = ASPIRATED[next.initial] ?? next.initial;
        if (closed === "l" && next.initial === "n") next.initial = "l";
      } else if (next.initial === "h" && NASAL[closed]) {
        next.initial = part.final === 22 || part.final === 5 ? "ch" : closed;
        closed = "";
      } else if (/^[nm]$/.test(next.initial) && NASAL[closed]) {
        closed = NASAL[closed];
      } else if (next.initial === "r") {
        if (NASAL[closed]) closed = NASAL[closed];
        if (closed === "n" && part.final === 4) closed = "l";
        next.initial = closed === "l" ? "l" : "n";
      } else if (closed === "l" && next.initial === "n") {
        next.initial = "l";
      }
    }
    part.closed = closed;
  });
  return parts.map((part) => part.other ?? part.initial + part.vowel + part.closed);
}

const KANA = {};
const addKana = (kana, romaji) => kana.split(" ").forEach((k, i) => (KANA[k] = romaji.split(" ")[i].split("/")));
addKana("あ い う え お か き く け こ さ し す せ そ た ち つ て と", "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to");
addKana("な に ぬ ね の は ひ ふ へ ほ ま み む め も や ゆ よ ら り る れ ろ", "na ni nu ne no ha/wa hi fu he/e ho ma mi mu me mo ya yu yo ra ri ru re ro");
addKana("わ を ん が ぎ ぐ げ ご ざ じ ず ぜ ぞ だ ぢ づ で ど ば び ぶ べ ぼ", "wa o/wo n/m ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo");
addKana("ぱ ぴ ぷ ぺ ぽ ゔ ぁ ぃ ぅ ぇ ぉ ゃ ゅ ょ", "pa pi pu pe po vu a i u e o ya yu yo");

/** Romaji spellings of one unit of Japanese text, or null if it is a kanji. */
function spellings(unit) {
  const kana = [...unit].map((c) => (c >= "ァ" && c <= "ヴ" ? String.fromCharCode(c.charCodeAt(0) - 0x60) : c));
  if (kana[0] === "っ") return ["", "t", "k", "s", "p"];
  if (kana[0] === "ー") return ["", "a", "i", "u", "e", "o"];
  const first = KANA[kana[0]];
  if (!first) return null;
  if (!kana[1]) return first;
  const second = KANA[kana[1]][0];
  return first.map((s) => (/(sh|ch|j)i$/.test(s) ? s.slice(0, -1) + second.replace("y", "") : s.slice(0, -1) + second));
}

function distance(a, b) {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** Find where each character of the original starts in its romanization. */
export function align(original, romanized) {
  const chars = [...original];
  const roman = romanized.toLowerCase();
  const words = [...roman.matchAll(/[^\s,.?!]+/g)];
  const han = chars.filter((char) => /[一-鿿]/.test(char));
  if (!/[ぁ-ヿ가-힣]/.test(original) && han.length === words.length) {
    let word = 0;
    return { cost: 0, starts: chars.map((char) => (/[一-鿿]/.test(char) ? words[word++] : words[word] ?? { index: roman.length }).index) };
  }

  const units = [];
  const hangul = /[가-힣]/.test(original) ? romanizeHangul(original) : null;
  chars.forEach((char, i) => {
    if (/[ゃゅょぁぃぅぇぉャュョァィゥェォ]/.test(char) && units.length) units.at(-1).text += char;
    else units.push({ text: char, at: i });
  });
  const costOf = (unit, segment) => {
    const letters = segment.replace(/[^a-z0-9]/g, "");
    const gap = /\S\s+\S/.test(segment) ? 0.4 : 0;
    if (/[a-z0-9]/i.test(unit.text)) return distance(unit.text.toLowerCase(), letters) * 2 + gap;
    if (hangul && isHangul(unit.text)) return distance(hangul[unit.at], letters) + gap;
    const options = spellings(unit.text);
    if (options) return Math.min(...options.map((option) => distance(option, letters))) + gap;
    if (/[一-鿿々]/.test(unit.text)) return (letters.length ? Math.abs(letters.length - 3) * 0.15 : 1.5) + gap;
    return letters.length * 2;
  };
  const best = [Array(roman.length + 1).fill(Infinity)];
  best[0][0] = 0;
  const from = [];
  units.forEach((unit, i) => {
    best.push(Array(roman.length + 1).fill(Infinity));
    from.push([]);
    for (let end = 0; end <= roman.length; end++) {
      for (let start = Math.max(0, end - 12); start <= end; start++) {
        if (best[i][start] === Infinity) continue;
        const cost = best[i][start] + costOf(unit, roman.slice(start, end));
        if (cost < best[i + 1][end]) [best[i + 1][end], from[i][end]] = [cost, start];
      }
    }
  });
  const starts = Array(chars.length);
  let end = roman.length;
  for (let i = units.length - 1; i >= 0; i--) {
    end = from[i][end] ?? 0;
    starts[units[i].at] = end + roman.slice(end).search(/\S|$/);
  }
  for (let i = 0; i < starts.length; i++) starts[i] ??= starts[i - 1];
  return { cost: best.at(-1)[roman.length], starts };
}

// Stands for a space that only makes room for a chord.
export const PAD = "\ue000";

/** Write a line of chords above `chars`, each at the index of the character it belongs to. */
function layOut(chords, chars) {
  let above = "";
  let text = "";
  let next = 0;
  for (const { name, index } of chords) {
    text += chars.slice(next, index).join("");
    next = Math.max(next, index);
    if (above) text += PAD.repeat(Math.max(0, above.length + 1 - width(text)));
    above = above.padEnd(width(text)) + name;
  }
  return { chords: above, text: text + chars.slice(next).join("") };
}

/** Move the chords above `from` to `to`, where starts[i] is the index in `from` of character i of `to`. */
function moveChords(chordLine, from, to, starts) {
  const chars = [...from];
  const columns = chars.map((_, i) => width(chars.slice(0, i).join("")));
  const chords = [...chordLine.matchAll(/\S+/g)].map((match) => {
    let source = columns.findLastIndex((column) => column <= match.index);
    if (match.index >= width(from)) source = chars.length;
    while (source < chars.length && chars[source] === " ") source++;
    let index = source >= chars.length ? to.length : Math.max(0, starts.findLastIndex((start) => start <= source));
    while (index > 0 && starts[index] === starts[index - 1] && source < chars.length) index--;
    while (index < to.length && /\s/.test(to[index])) index++;
    return { name: match[0], index };
  });
  return layOut(chords, to);
}

/** The language of a lyric: "kr", "jp" or "ch". */
function languageOf(original, romanized) {
  if (/[가-힣]/.test(original)) return "kr";
  if (/[ぁ-ヿ]/.test(original)) return "jp";
  // Without kana, tell Chinese from kanji by its pinyin, where every word is a single syllable.
  const words = romanized.toLowerCase().match(/[a-zü]+/g) ?? [];
  return words.every((word) => word.match(/[aeiouü]+/g)?.length === 1) ? "ch" : "jp";
}

/**
 * Pair every lyric with its other script. A line that starts with ">" is the line before it in the other script.
 * Korean lines without one are romanized.
 * Returns lines of { text, show }, where show is the script and language of a line that has two versions,
 * such as "romanized jp".
 */
export function pairScripts(song, isChordLine) {
  const source = song.split("\n");
  const lines = [];
  const pair = (text, startsOf) => {
    const lyric = lines.pop();
    const foreignFirst = FOREIGN.test(lyric.text);
    const language = foreignFirst ? languageOf(lyric.text, text) : languageOf(text, lyric.text);
    const [primary, secondary] = foreignFirst ? ["original", "romanized"] : ["romanized", "original"];
    const above = lines.at(-1);
    const chords = above && !above.show && isChordLine(above.text) ? above : null;
    lines.push({ text: lyric.text, show: `${primary} ${language}` });
    if (chords) {
      chords.show = `${primary} ${language}`;
      const moved = moveChords(chords.text, lyric.text, [...text], startsOf(lyric.text, primary));
      lines.push({ text: moved.chords, show: `${secondary} ${language}` });
      text = moved.text;
    }
    lines.push({ text, show: `${secondary} ${language}` });
  };
  source.forEach((text, i) => {
    if (text.startsWith("> ")) {
      const other = text.slice(2);
      pair(other, (lyric, primary) => {
        if (primary === "romanized") return align(other, lyric).starts;
        const { starts } = align(lyric, other);
        return [...other].map((_, k) => Math.max(0, starts.findLastIndex((start) => start <= k)));
      });
      return;
    }
    lines.push({ text });
    if (!/[가-힣]/.test(text) || text.startsWith("[") || source[i + 1]?.startsWith("> ")) return;
    const parts = romanizeHangul(text);
    pair(parts.join(""), () => parts.flatMap((part, k) => Array(part.length).fill(k)));
  });
  return lines;
}

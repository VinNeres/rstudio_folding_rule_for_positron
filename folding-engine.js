'use strict';

const REGION = 'region';
const COMMENT = 'comment';

function addRange(ranges, start, end, kind = REGION) {
  if (start >= 0 && end > start) {
    ranges.push({ start, end, kind });
  }
}

function sectionLevel(text) {
  if (/^\s*#'/.test(text)) {
    return null;
  }

  const section = /^\s*(#+).*?\s(?:-{4,}|={4,}|#{4,})\s*$/.exec(text);
  if (section) {
    return section[1].length;
  }

  const ruler = /^\s*(#{5,})\s*$/.exec(text);
  return ruler ? 1 : null;
}

function collectRoxygen(lines, offset, ranges) {
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^\s*#'/.test(lines[index])) {
      continue;
    }

    const start = index;
    while (index + 1 < lines.length && /^\s*#'/.test(lines[index + 1])) {
      index += 1;
    }
    addRange(ranges, offset + start, offset + index, COMMENT);
  }
}

function rawStringStart(text, index) {
  const match = /^[rR](["'])(-*)([([{])/.exec(text.slice(index));
  if (!match) {
    return null;
  }

  const closing = { '(': ')', '[': ']', '{': '}' }[match[3]];
  return {
    length: match[0].length,
    closing: `${closing}${match[2]}${match[1]}`,
  };
}

function scanBraces(lines, offset, ranges) {
  const stack = [];
  let quote = null;
  let escaped = false;
  let rawClosing = null;
  let continuedBlock = null;

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const text = lines[lineIndex];

    for (let index = 0; index < text.length; index += 1) {
      if (rawClosing) {
        if (text.startsWith(rawClosing, index)) {
          index += rawClosing.length - 1;
          rawClosing = null;
        }
        continue;
      }

      const character = text[index];

      if (quote) {
        if (escaped) {
          escaped = false;
        } else if (character === '\\') {
          escaped = true;
        } else if (character === quote) {
          quote = null;
        }
        continue;
      }

      if (character === '#') {
        break;
      }

      const raw = rawStringStart(text, index);
      if (raw) {
        rawClosing = raw.closing;
        index += raw.length - 1;
        continue;
      }

      if (character === '"' || character === "'" || character === '`') {
        quote = character;
        escaped = false;
      } else if (character === '{') {
        stack.push(continuedBlock?.start ?? offset + lineIndex);
        continuedBlock = null;
      } else if (character === '}') {
        const start = stack.pop();
        if (start !== undefined) {
          const remainder = text.slice(index + 1);
          if (/^\s*else\b/.test(remainder)) {
            continuedBlock = { start, end: offset + lineIndex };
          } else {
            addRange(ranges, start, offset + lineIndex);
          }
        }
      }
    }

    if (continuedBlock) {
      addRange(ranges, continuedBlock.start, continuedBlock.end);
      continuedBlock = null;
    }
    escaped = false;
  }
}

function collectSections(lines, offset, ranges) {
  const stack = [];

  for (let index = 0; index < lines.length; index += 1) {
    const level = sectionLevel(lines[index]);
    if (level === null) {
      continue;
    }

    while (stack.length && stack.at(-1).level >= level) {
      const section = stack.pop();
      addRange(ranges, offset + section.start, offset + index - 1);
    }
    stack.push({ start: index, level });
  }

  while (stack.length) {
    const section = stack.pop();
    addRange(ranges, offset + section.start, offset + lines.length - 1);
  }
}

function computeRRanges(lines, offset = 0) {
  const ranges = [];
  collectSections(lines, offset, ranges);
  collectRoxygen(lines, offset, ranges);
  scanBraces(lines, offset, ranges);
  return ranges;
}

function fenceStart(text) {
  const match = /^\s*(`{3,}|~{3,})(?:\s*\{([^}]*)\}|\s*([\w+-]+))?/.exec(text);
  if (!match) {
    return null;
  }

  const language = (match[2] || match[3] || '')
    .trim()
    .split(/[\s,]+/, 1)[0]
    .toLowerCase();

  return { character: match[1][0], length: match[1].length, language };
}

function isFenceEnd(text, fence) {
  const marker = fence.character === '`' ? '`' : '~';
  return new RegExp(`^\\s*${marker}{${fence.length},}\\s*$`).test(text);
}

function collectMarkdownHeadings(lines, excluded, ranges) {
  const stack = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (excluded.has(index)) {
      continue;
    }

    const match = /^\s{0,3}(#{1,6})\s+\S/.exec(lines[index]);
    if (!match) {
      continue;
    }

    const level = match[1].length;
    while (stack.length && stack.at(-1).level >= level) {
      const heading = stack.pop();
      addRange(ranges, heading.start, index - 1);
    }
    stack.push({ start: index, level });
  }

  while (stack.length) {
    const heading = stack.pop();
    addRange(ranges, heading.start, lines.length - 1);
  }
}

function computeMarkdownRanges(lines) {
  const ranges = [];
  const excluded = new Set();

  if (lines[0]?.trim() === '---') {
    for (let index = 1; index < lines.length; index += 1) {
      excluded.add(index);
      if (/^\s*(?:---|\.\.\.)\s*$/.test(lines[index])) {
        addRange(ranges, 0, index);
        excluded.add(0);
        break;
      }
    }
  }

  for (let index = 0; index < lines.length; index += 1) {
    if (excluded.has(index)) {
      continue;
    }

    const fence = fenceStart(lines[index]);
    if (!fence) {
      continue;
    }

    const start = index;
    excluded.add(index);
    while (index + 1 < lines.length) {
      index += 1;
      excluded.add(index);
      if (isFenceEnd(lines[index], fence)) {
        break;
      }
    }

    addRange(ranges, start, index);
    if (fence.language === 'r' && index > start + 1) {
      ranges.push(...computeRRanges(lines.slice(start + 1, index), start + 1));
    }
  }

  collectMarkdownHeadings(lines, excluded, ranges);
  return ranges;
}

function normalizeRanges(ranges) {
  const unique = new Map();
  for (const range of ranges) {
    unique.set(`${range.start}:${range.end}:${range.kind}`, range);
  }

  return [...unique.values()].sort(
    (left, right) => left.start - right.start || right.end - left.end,
  );
}

function computeFoldingRanges(lines, languageId = 'r') {
  const markdown = ['rmd', 'rmarkdown', 'quarto'].includes(languageId.toLowerCase());
  return normalizeRanges(markdown ? computeMarkdownRanges(lines) : computeRRanges(lines));
}

module.exports = {
  computeFoldingRanges,
  sectionLevel,
};

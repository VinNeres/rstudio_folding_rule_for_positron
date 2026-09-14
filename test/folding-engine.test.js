'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { computeFoldingRanges, sectionLevel } = require('../folding-engine');

function regions(source, language = 'r') {
  return computeFoldingRanges(source.split('\n'), language);
}

test('recognizes all RStudio section delimiters', () => {
  assert.equal(sectionLevel('# Section ----'), 1);
  assert.equal(sectionLevel('## Subsection ===='), 2);
  assert.equal(sectionLevel('### Detail ####'), 3);
  assert.equal(sectionLevel('########'), 1);
});

test('creates hierarchical section ranges', () => {
  assert.deepEqual(
    regions('# Parent ----\nx <- 1\n## Child ----\ny <- 2\n# Next ----\nz <- 3'),
    [
      { start: 0, end: 3, kind: 'region' },
      { start: 2, end: 3, kind: 'region' },
      { start: 4, end: 5, kind: 'region' },
    ],
  );
});

test('ignores braces in strings and comments', () => {
  assert.deepEqual(
    regions('text <- "{"\nvalue <- 1 # }\nfn <- function() {\n  "}"\n}'),
    [{ start: 2, end: 4, kind: 'region' }],
  );
});

test('processes closing and opening braces in lexical order', () => {
  assert.deepEqual(regions('if (x) {\n  a()\n} else {\n  b()\n}'), [
    { start: 0, end: 4, kind: 'region' },
  ]);
});

test('does not lose a braced if followed by an unbraced else', () => {
  assert.deepEqual(regions('if (x) {\n  a()\n} else b()'), [
    { start: 0, end: 2, kind: 'region' },
  ]);
});

test('ignores braces in multiline raw strings', () => {
  const source = 'text <- r"(\n{not a block}\n)"\nfn <- function() {\n  1\n}';
  assert.deepEqual(regions(source), [{ start: 3, end: 5, kind: 'region' }]);
});

test('folds contiguous roxygen blocks', () => {
  assert.deepEqual(regions("#' Title\n#' Details\nfn <- function() {}"), [
    { start: 0, end: 1, kind: 'comment' },
  ]);
});

test('folds YAML, Markdown headings, and fenced chunks', () => {
  const source = [
    '---',
    'title: Test',
    '---',
    '# Heading',
    'text',
    '## Child',
    '```{r}',
    'fn <- function() {',
    '  1',
    '}',
    '```',
    '# Next',
    'end',
  ].join('\n');

  assert.deepEqual(regions(source, 'quarto'), [
    { start: 0, end: 2, kind: 'region' },
    { start: 3, end: 10, kind: 'region' },
    { start: 5, end: 10, kind: 'region' },
    { start: 6, end: 10, kind: 'region' },
    { start: 7, end: 9, kind: 'region' },
    { start: 11, end: 12, kind: 'region' },
  ]);
});

test('does not parse braces in prose or non-R chunks', () => {
  const source = '# Title\nText { not R }\n```{python}\nif x: {\n}\n```';
  assert.deepEqual(regions(source, 'rmd'), [
    { start: 0, end: 5, kind: 'region' },
    { start: 2, end: 5, kind: 'region' },
  ]);
});

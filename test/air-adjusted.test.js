'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const executable = path.join(
  root,
  'air-adjusted',
  'bin',
  'windows-x64',
  'air-adjusted.exe',
);
const inputPath = path.join(root, 'air-adjusted', 'fixtures', 'compact-vectors-input.R');
const expectedPath = path.join(
  root,
  'air-adjusted',
  'fixtures',
  'compact-vectors-expected.R',
);

function normalize(text) {
  return text.replaceAll('\r\n', '\n');
}

function format(source) {
  return execFileSync(
    executable,
    ['format', '--stdin-file-path', inputPath, '--no-color'],
    { cwd: root, input: source, encoding: 'utf8' },
  );
}

test(
  'adjusted Air fills c() vectors and is idempotent',
  { skip: process.platform !== 'win32' || !fs.existsSync(executable) },
  () => {
    const input = fs.readFileSync(inputPath, 'utf8');
    const expected = fs.readFileSync(expectedPath, 'utf8');
    const firstPass = format(input);

    assert.equal(normalize(firstPass), normalize(expected));
    assert.equal(normalize(format(firstPass)), normalize(expected));
  },
);

test(
  'adjusted Air keeps a short c() vector flat',
  { skip: process.platform !== 'win32' || !fs.existsSync(executable) },
  () => {
    assert.equal(format('x <- c(1,2,3)\n'), 'x <- c(1, 2, 3)\n');
  },
);

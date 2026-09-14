# RStudio Folding Rules + Adjusted Air

An extension for Visual Studio Code and Positron that provides RStudio-style
folding for R, R Markdown, and Quarto, plus an optional adjusted Air formatter
for compact `c()` vectors.

## Folding

The folding provider supports:

- hierarchical R sections such as `# Section ----` and `## Subsection ====`;
- all RStudio trailing delimiters: `----`, `====`, and `####`;
- braced regions, while ignoring braces in strings and comments;
- contiguous Roxygen blocks;
- YAML, headings, and fenced chunks in R Markdown and Quarto;
- R folding inside R code chunks without interpreting Markdown as R.

Select this extension as the folding provider in your settings:

```jsonc
"[r]": {
  "editor.defaultFoldingRangeProvider": "vinneres.rstudio-folding"
},
"[quarto]": {
  "editor.defaultFoldingRangeProvider": "vinneres.rstudio-folding"
}
```

## Adjusted Air

The extension includes an optional Windows x64 build of Air 0.11.0. When
`c()` is listed under Air's `table` setting, this build packs as many vector
elements as fit on each line instead of placing one element on every line.

```r
x <- c("one", "two", "three", "four", "five")
```

Longer vectors are wrapped greedily with multiple elements per line.

After installing the extension, run the following commands from the Command
Palette:

1. `RStudio Folding: Configure Bundled Adjusted Air`
2. `RStudio Folding: Initialize Adjusted Air in Workspace`
3. `Air: Restart Server`

The initialization command creates an `air.toml` with:

```toml
[format]
line-width = 120
persistent-line-breaks = false
table = ["c"]
```

It never overwrites an existing `air.toml`. The adjusted formatter currently
requires the official Air extension and supports Windows x64. Folding remains
available on every supported platform. A project-level `air.toml` takes
precedence over the user-level configuration, so existing project files must
also include `table = ["c"]` to enable compact vectors.

Implementation, source provenance, rebuilding instructions, and the upstream
license are documented in [`air-adjusted/README.md`](./air-adjusted/README.md).

## Installation

Install the generated `.vsix` with `Extensions: Install from VSIX...`, or copy
the extension directory into the VS Code/Positron extensions directory and
reload the editor.

Typical extension directories:

- VS Code on Windows: `%USERPROFILE%\.vscode\extensions`
- Positron on Windows: `%USERPROFILE%\.positron\extensions`
- VS Code on Linux/macOS: `~/.vscode/extensions`
- Positron on Linux/macOS: `~/.positron/extensions`

## Development

```powershell
npm.cmd test
npm.cmd run check
```

The folding engine is a pure JavaScript module, so its tests do not require an
Extension Development Host. The adjusted Air tests execute the bundled binary
and verify both expected output and idempotence.

## License

The extension is licensed under MIT. The adjusted Air binary is derived from
Air, also licensed under MIT; its upstream license is retained separately.

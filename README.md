# RStudio Folding for VS Code & Positron IDE

This simple, lightweight extension replicates the exact code folding rules from RStudio inside Visual Studio Code and Positron IDE.

It provides a more familiar and efficient folding experience for R, R Markdown, and Quarto users who prefer RStudio's hierarchical folding logic.

## Features

This extension correctly implements the following RStudio-style folding rules:

-   **Hierarchical Section Folding**: Creates top-level foldable regions for section headers (e.g., `# Section Name ----`) and hash rulers (`#####...`). A section fold contains all code until the next section header.
-   **Code Block / Brace Folding**: Folds code inside curly braces `{}`, such as function definitions, loops, and `if/else` blocks.
-   **Roxygen Comment Folding**: Folds multi-line `#'` Roxygen comment blocks.

## Installation

This extension is not on the marketplace and must be installed locally. The process is the same for both **VS Code** and **Positron IDE**.

1.  **Download the Code**
    Download or clone this repository to your local machine. You should have a folder containing `extension.js` and `package.json`.

2.  **Find Your Extensions Folder**
    Navigate to the extensions directory on your computer:
    -   **Windows:** `%USERPROFILE%\.vscode\extensions`
    -   **macOS:** `~/.vscode/extensions`
    -   **Linux:** `~/.vscode/extensions`

**You may need to change `.vscode` to `.positron` for it to work properly**

3.  **Copy the Extension Folder**
    Copy the entire extension folder (e.g., `rstudio-folding-main`) into the extensions directory you found in the previous step.

4.  **Reload the Editor**
    Close and reopen VS Code or Positron IDE, or open the Command Palette (`Ctrl+Shift+P`) and run the **`Developer: Reload Window`** command.

## Activation

To ensure this extension's rules are used instead of the default ones, you must add the following configuration to your `settings.json` file.

1.  Open your settings file:
    -   Go to **File > Preferences > Settings**.
    -   Click the "Open Settings (JSON)" icon in the top-right corner.

2.  Add the following snippet to your `settings.json`. If you already have an `"[r]"` section, just add the `"editor.defaultFoldingRangeProvider"` line inside it.

    ```json
    "[r]": {
      // This line forces the editor to use this extension's folding rules for R files.
      "editor.defaultFoldingRangeProvider": "vinneres.rstudio-folding"
    }
    ```

## Usage

Once installed and configured, simply open any R (`.R`), R Markdown (`.Rmd`), or Quarto (`.qmd`) file. The folding icons in the editor's gutter will now follow RStudio's behavior.

## License

[MIT](./LICENSE)
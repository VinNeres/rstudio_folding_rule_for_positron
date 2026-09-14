# Adjusted Air

This directory contains a reproducible, narrowly scoped fork of Air 0.11.0.
It changes `table = ["c"]` into a compact fill layout for `c()` calls: arguments
are packed greedily up to `line-width`, without table-alignment padding. Other
Air formatting rules and other table-formatted functions remain unchanged.

The Windows x64 binary is included in `bin/windows-x64`. Its source is the
official Air repository pinned at commit
`ec3674d0a884a21aca4917ef710624b0fe21f4f7`, plus
`patches/0001-compact-c-table.patch`. Air is distributed under the MIT license;
see `AIR-LICENSE`. The binary checksum is recorded in `SHA256SUMS`.

## Use

Run these commands from the Positron Command Palette:

1. `RStudio Folding: Configure Bundled Adjusted Air`
2. `RStudio Folding: Initialize Adjusted Air in Workspace`
3. `Air: Restart Server`

The workspace command creates this configuration without overwriting an
existing `air.toml`:

```toml
[format]
line-width = 120
persistent-line-breaks = false
table = ["c"]
```

## Build

On Windows, run `./air-adjusted/build.ps1`. The script clones the pinned Air
source, applies the patch, builds a release executable, and copies it into the
extension. It uses Rtools when available, otherwise the MSVC toolchain.

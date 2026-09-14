param(
  [string]$OutputPath = (Join-Path $PSScriptRoot 'bin\windows-x64\air-adjusted.exe')
)

$ErrorActionPreference = 'Stop'
$upstreamCommit = 'ec3674d0a884a21aca4917ef710624b0fe21f4f7'
$buildRoot = Join-Path ([System.IO.Path]::GetTempPath()) "air-adjusted-$([guid]::NewGuid())"
$patch = Join-Path $PSScriptRoot 'patches\0001-compact-c-table.patch'

git clone https://github.com/posit-dev/air.git $buildRoot
git -C $buildRoot checkout $upstreamCommit
git -C $buildRoot apply $patch

$cargo = Join-Path $env:USERPROFILE '.cargo\bin\cargo.exe'
if (!(Test-Path -LiteralPath $cargo)) {
  throw 'cargo.exe was not found. Install Rust before building adjusted Air.'
}

$rtoolsCandidates = @(
  'C:\rtools45\x86_64-w64-mingw32.static.posix\bin',
  'C:\rtools44\x86_64-w64-mingw32.static.posix\bin'
)
$rtools = $rtoolsCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if ($rtools) {
  & (Join-Path $env:USERPROFILE '.cargo\bin\rustup.exe') toolchain install 1.94-x86_64-pc-windows-gnu --profile minimal
  $env:PATH = "$rtools;$env:PATH"
  & $cargo +1.94-x86_64-pc-windows-gnu build --manifest-path (Join-Path $buildRoot 'Cargo.toml') -p air --release
} else {
  & $cargo +1.94 build --manifest-path (Join-Path $buildRoot 'Cargo.toml') -p air --release
}

$source = Join-Path $buildRoot 'target\release\air.exe'
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $OutputPath) | Out-Null
Copy-Item -LiteralPath $source -Destination $OutputPath -Force
Write-Output "Built adjusted Air from $upstreamCommit at $OutputPath"

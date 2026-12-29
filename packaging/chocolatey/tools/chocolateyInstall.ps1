$ErrorActionPreference = 'Stop'

# Refresh PATH so freshly installed nodejs-lts dependency is immediately available
if (Get-Command Update-SessionEnvironment -ErrorAction SilentlyContinue) {
  Update-SessionEnvironment
} else {
  $env:Path = [System.Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [System.Environment]::GetEnvironmentVariable('Path', 'User')
}

$npmCmd = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (-not $npmCmd) {
  $npmCmd = (Get-Command npm -ErrorAction SilentlyContinue).Source
}
if (-not $npmCmd) {
  foreach ($cand in @(
    (Join-Path $env:ProgramFiles 'nodejs\npm.cmd'),
    (Join-Path ${env:ProgramFiles(x86)} 'nodejs\npm.cmd')
  )) {
    if ($cand -and (Test-Path $cand)) {
      $npmCmd = $cand
      break
    }
  }
}
if (-not $npmCmd) {
  throw 'npm.cmd was not found on PATH. Ensure nodejs-lts (>= 22.0.0) is installed.'
}

$npmPackage = '@anjishnusengupta/ny-cli@8.3.2'
Write-Host "Installing $npmPackage globally via $npmCmd..."
& $npmCmd install -g $npmPackage --no-audit --no-fund
if ($LASTEXITCODE -ne 0) {
  throw "Failed to install $npmPackage via npm (exit code $LASTEXITCODE)."
}

Write-Host "Run 'ny-cli' to start watching anime!"

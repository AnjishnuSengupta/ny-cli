$ErrorActionPreference = 'Stop'

$npmCmd = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (-not $npmCmd) {
  $npmCmd = (Get-Command npm -ErrorAction SilentlyContinue).Source
}
if (-not $npmCmd) {
  Write-Warning 'npm was not found on PATH; skipping global npm uninstall.'
  return
}

$npmPackage = '@anjishnusengupta/ny-cli'
Write-Host "Uninstalling $npmPackage via $npmCmd..."
& $npmCmd uninstall -g $npmPackage
if ($LASTEXITCODE -ne 0) {
  Write-Warning "npm uninstall returned exit code $LASTEXITCODE"
}

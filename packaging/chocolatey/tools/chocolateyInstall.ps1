$ErrorActionPreference = 'Stop'

$packageName = 'ny-cli'
$npmPackage  = '@anjishnusengupta/ny-cli@8.2.0'

Write-Host "Installing $npmPackage globally via npm..."
& npm install -g $npmPackage --no-audit --no-fund
if ($LASTEXITCODE -ne 0) {
  throw "Failed to install $npmPackage via npm (exit code $LASTEXITCODE)."
}

Write-Host "Run 'ny-cli' to start watching anime!"

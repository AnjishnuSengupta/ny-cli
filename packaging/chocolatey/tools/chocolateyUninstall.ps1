$ErrorActionPreference = 'Stop'

$npmPackage = '@anjishnusengupta/ny-cli'

Write-Host "Uninstalling $npmPackage via npm..."
& npm uninstall -g $npmPackage
if ($LASTEXITCODE -ne 0) {
  Write-Warning "npm uninstall returned exit code $LASTEXITCODE"
}

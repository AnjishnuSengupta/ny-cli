# NY-CLI Windows Installation Script
# Universal installer for Windows (PowerShell)
# Usage: irm https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.ps1 | iex

param(
    [string]$Target = "latest"
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "  ███╗   ██╗██╗   ██╗       ██████╗██╗     ██╗" -ForegroundColor Magenta
Write-Host "  ████╗  ██║╚██╗ ██╔╝      ██╔════╝██║     ██║" -ForegroundColor Magenta
Write-Host "  ██╔██╗ ██║ ╚████╔╝ █████╗██║     ██║     ██║" -ForegroundColor Magenta
Write-Host "  ██║╚██╗██║  ╚██╔╝  ╚════╝██║     ██║     ██║" -ForegroundColor Magenta
Write-Host "  ██║ ╚████║   ██║         ╚██████╗███████╗██║" -ForegroundColor Magenta
Write-Host "  ╚═╝  ╚═══╝   ╚═╝          ╚═════╝╚══════╝╚═╝" -ForegroundColor Magenta
Write-Host ""
Write-Host "       ⟨ Your Gateway to Anime Streaming ⟩" -ForegroundColor Cyan
Write-Host "       ─────────────────────────────────────" -ForegroundColor DarkGray
Write-Host "            www.nyanime.qd.je" -ForegroundColor DarkGray
Write-Host ""

# 1. Check Node.js and npm
Write-Host "Checking Node.js & npm..." -ForegroundColor Cyan

$hasNode = Get-Command node -ErrorAction SilentlyContinue
if (-not $hasNode) {
    Write-Host "Node.js is not installed. Attempting automatic installation..." -ForegroundColor Yellow
    $nodeInstalled = $false
    if (Get-Command winget -ErrorAction SilentlyContinue) {
        & winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
        if ($LASTEXITCODE -eq 0) { $nodeInstalled = $true }
    } elseif (Get-Command choco -ErrorAction SilentlyContinue) {
        & choco install nodejs-lts -y
        if ($LASTEXITCODE -eq 0) { $nodeInstalled = $true }
    } elseif (Get-Command scoop -ErrorAction SilentlyContinue) {
        & scoop install nodejs-lts
        if ($LASTEXITCODE -eq 0) { $nodeInstalled = $true }
    }
    if ($nodeInstalled) {
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
    } else {
        Write-Error "Please install Node.js >= 20.18.0 from https://nodejs.org"
        exit 1
    }
}

try {
    $nodeVer = & node -e 'console.log(process.versions.node)'
    $parts = $nodeVer.Split('.')
    $major = [int]$parts[0]
    $minor = [int]$parts[1]
    if ($major -lt 20 -or ($major -eq 20 -and $minor -lt 18)) {
        Write-Error "Node.js >= 20.18.0 is required (found v$nodeVer). Please update Node.js."
        exit 1
    }
    Write-Host "✓ Node.js v$nodeVer" -ForegroundColor Green
} catch {
    Write-Error "Failed to verify Node.js version."
    exit 1
}

$hasNpm = Get-Command npm -ErrorAction SilentlyContinue
if (-not $hasNpm) {
    Write-Error "npm is not available in PATH."
    exit 1
}
$npmVer = & npm -v
Write-Host "✓ npm v$npmVer" -ForegroundColor Green

# 2. Check & install mpv and ffmpeg via winget if available
Write-Host "`nChecking Media Tools (mpv & ffmpeg)..." -ForegroundColor Cyan

$hasMpv = Get-Command mpv -ErrorAction SilentlyContinue
if (-not $hasMpv -and (Get-Command winget -ErrorAction SilentlyContinue)) {
    Write-Host "Installing mpv via winget..." -ForegroundColor Cyan
    $installed = $false
    try {
        & winget install -e --id shinchiro.mpv --accept-source-agreements --accept-package-agreements
        if ($LASTEXITCODE -eq 0) { $installed = $true }
    } catch {}

    if (-not $installed) {
        try {
            & winget install -e --id io.mpv --accept-source-agreements --accept-package-agreements
            if ($LASTEXITCODE -eq 0) { $installed = $true }
        } catch {}
    }

    if (-not $installed) {
        try {
            & winget install -e --id mpv.net --accept-source-agreements --accept-package-agreements
            if ($LASTEXITCODE -eq 0) { $installed = $true }
        } catch {}
    }

    if ($installed) {
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
        Write-Host "✓ mpv installed" -ForegroundColor Green
    } else {
        Write-Host "⚠ mpv installation failed or skipped (you can install mpv manually from https://mpv.io)" -ForegroundColor Yellow
    }
} elseif ($hasMpv) {
    Write-Host "✓ mpv is already installed" -ForegroundColor Green
} else {
    Write-Host "⚠ mpv not detected (install via 'winget install shinchiro.mpv' for video playback)" -ForegroundColor Yellow
}

$hasFfmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
if (-not $hasFfmpeg -and (Get-Command winget -ErrorAction SilentlyContinue)) {
    Write-Host "Installing ffmpeg via winget..." -ForegroundColor Cyan
    try {
        & winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements
        if ($LASTEXITCODE -eq 0) {
            $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
            Write-Host "✓ ffmpeg installed" -ForegroundColor Green
        } else {
            Write-Host "⚠ ffmpeg installation failed or skipped (you can install ffmpeg manually)" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "⚠ ffmpeg installation failed or skipped (you can install ffmpeg manually)" -ForegroundColor Yellow
    }
} elseif ($hasFfmpeg) {
    Write-Host "✓ ffmpeg is already installed" -ForegroundColor Green
} elseif (Get-Command choco -ErrorAction SilentlyContinue) {
    & choco install ffmpeg -y | Out-Null
} elseif (Get-Command scoop -ErrorAction SilentlyContinue) {
    & scoop install ffmpeg | Out-Null
} else {
    Write-Host "⚠ ffmpeg not detected (install via 'winget install Gyan.FFmpeg' for stream downloading)" -ForegroundColor Yellow
}

# 3. Install ny-cli via npm
$target = if ($Target) { $Target } elseif ($args.Count -gt 0) { $args[0] } else { "latest" }

if ($target -eq "latest" -and (Test-Path ".\package.json")) {
    $content = Get-Content ".\package.json" -Raw -ErrorAction SilentlyContinue
    if ($content -match '"@anjishnusengupta/ny-cli"') {
        $pkgSpec = "."
    } else {
        $pkgSpec = "@anjishnusengupta/ny-cli@latest"
    }
} elseif ($target -match '^[.\\/]' -or $target -match '\.tgz$') {
    $pkgSpec = $target
} elseif ($target -match '^v\d') {
    $cleanVer = $target.Substring(1)
    $pkgSpec = "@anjishnusengupta/ny-cli@$cleanVer"
} elseif ($target -match '^@anjishnusengupta/ny-cli') {
    $pkgSpec = $target
} else {
    $pkgSpec = "@anjishnusengupta/ny-cli@$target"
}

if ($pkgSpec -eq "@anjishnusengupta/ny-cli@latest") {
    try {
        $npmVerStr = (& npm view @anjishnusengupta/ny-cli version 2>$null | Out-String).Trim()
        $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/AnjishnuSengupta/ny-cli/releases/latest" -TimeoutSec 5 -ErrorAction Stop
        $ghTag = ($rel.tag_name -replace '^v', '')
        $tgzAsset = $rel.assets | Where-Object { $_.name -like "*.tgz" } | Select-Object -First 1
        if ($ghTag -and $tgzAsset -and (-not $npmVerStr -or ([version]$ghTag -gt [version]$npmVerStr))) {
            $pkgSpec = $tgzAsset.browser_download_url
        }
    } catch {}
}

Write-Host "`nInstalling ny-cli ($pkgSpec) via npm..." -ForegroundColor Cyan
& npm install -g --no-fund --no-audit "$pkgSpec"

if ($LASTEXITCODE -ne 0) {
    Write-Error "npm install -g failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}
Write-Host "✓ ny-cli package installed successfully" -ForegroundColor Green

# 4. Refresh environment PATH and persist if needed
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
$npmPrefix = (& npm prefix -g 2>$null).Trim()
$npmBin = Join-Path $npmPrefix ""
if ($env:Path -notlike "*$npmBin*") {
    $env:Path = "$npmBin;$env:Path"
}

try {
    $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
    if ($userPath -notlike "*$npmPrefix*") {
        $newUserPath = if ($userPath) { "$userPath;$npmPrefix" } else { $npmPrefix }
        [System.Environment]::SetEnvironmentVariable("Path", $newUserPath, "User")
    }
} catch {}

# 5. Run diagnostics (prefer .cmd shim so PowerShell ExecutionPolicy never blocks ny-cli.ps1)
Write-Host "`nRunning diagnostics (ny-cli --doctor)..." -ForegroundColor Cyan
$cmdShim = Join-Path $npmPrefix "ny-cli.cmd"
if (Test-Path $cmdShim) {
    & $cmdShim --doctor
} elseif (Get-Command ny-cli -ErrorAction SilentlyContinue) {
    & ny-cli --doctor
} else {
    Write-Host "⚠ ny-cli is installed at $npmPrefix. Please ensure your npm global directory is in PATH." -ForegroundColor Yellow
}

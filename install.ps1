# NY-CLI Windows Installation Script
# Universal installer for Windows (PowerShell 5.1+ / PowerShell 7+)
# Usage: irm https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.ps1 | iex

param(
    [string]$Target = "latest"
)

$ErrorActionPreference = "Stop"

try {
    [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
} catch {}

function Refresh-SessionPath {
    $machine = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
    $user = [System.Environment]::GetEnvironmentVariable("Path", "User")
    $parts = @($machine, $user) | Where-Object { $_ -and $_.Trim() -ne "" }
    if ($parts.Count -gt 0) {
        $env:Path = ($parts -join ";")
    }
}

function Resolve-NpmCommand {
    $cmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    $fallback = Get-Command npm -ErrorAction SilentlyContinue
    if ($fallback) { return $fallback.Source }
    foreach ($candidate in @(
        (Join-Path $env:ProgramFiles "nodejs\npm.cmd"),
        (Join-Path ${env:ProgramFiles(x86)} "nodejs\npm.cmd")
    )) {
        if ($candidate -and (Test-Path $candidate)) { return $candidate }
    }
    return $null
}

function Compare-SemVerSimple {
    param([string]$Left, [string]$Right)
    $l = (($Left -replace '^v', '') -replace '-.*$', '').Trim().Split('.')
    $r = (($Right -replace '^v', '') -replace '-.*$', '').Trim().Split('.')
    for ($i = 0; $i -lt 3; $i++) {
        $lv = 0
        $rv = 0
        if ($i -lt $l.Count) { [void][int]::TryParse($l[$i], [ref]$lv) }
        if ($i -lt $r.Count) { [void][int]::TryParse($r[$i], [ref]$rv) }
        if ($lv -gt $rv) { return 1 }
        if ($lv -lt $rv) { return -1 }
    }
    return 0
}

function Install-WithFallbacks {
    param(
        [string]$Label,
        [string[]]$WingetIds = @(),
        [string]$ChocoPkg = "",
        [string]$ScoopPkg = ""
    )

    if ($WingetIds.Count -gt 0 -and (Get-Command winget -ErrorAction SilentlyContinue)) {
        foreach ($id in $WingetIds) {
            Write-Host "Trying to install $Label via winget ($id)..." -ForegroundColor Cyan
            try {
                & winget install -e --id $id --accept-source-agreements --accept-package-agreements
                if ($LASTEXITCODE -eq 0) {
                    Refresh-SessionPath
                    return $true
                }
                Write-Host "[WARN] winget failed for $id (exit code $LASTEXITCODE); trying next fallback..." -ForegroundColor Yellow
            } catch {
                Write-Host "[WARN] winget threw for ${id}: $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }
    }

    if ($ChocoPkg -and (Get-Command choco -ErrorAction SilentlyContinue)) {
        Write-Host "Trying to install $Label via Chocolatey ($ChocoPkg)..." -ForegroundColor Cyan
        try {
            & choco install $ChocoPkg -y --no-progress
            if ($LASTEXITCODE -eq 0) {
                Refresh-SessionPath
                return $true
            }
            Write-Host "[WARN] choco failed for $ChocoPkg (exit code $LASTEXITCODE); trying next fallback..." -ForegroundColor Yellow
        } catch {
            Write-Host "[WARN] choco threw for ${ChocoPkg}: $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }

    if ($ScoopPkg -and (Get-Command scoop -ErrorAction SilentlyContinue)) {
        Write-Host "Trying to install $Label via Scoop ($ScoopPkg)..." -ForegroundColor Cyan
        try {
            & scoop install $ScoopPkg
            if ($LASTEXITCODE -eq 0) {
                Refresh-SessionPath
                return $true
            }
            Write-Host "[WARN] scoop failed for $ScoopPkg (exit code $LASTEXITCODE)." -ForegroundColor Yellow
        } catch {
            Write-Host "[WARN] scoop threw for ${ScoopPkg}: $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }

    return $false
}

Write-Host ""
Write-Host "  ============================================" -ForegroundColor Magenta
Write-Host "                   NY-CLI" -ForegroundColor Magenta
Write-Host "        Your Gateway to Anime Streaming" -ForegroundColor Cyan
Write-Host "               www.nyanime.qd.je" -ForegroundColor DarkGray
Write-Host "  ============================================" -ForegroundColor Magenta
Write-Host ""

# 1. Check & install Node.js >= 22 and npm
Write-Host "Checking Node.js and npm..." -ForegroundColor Cyan

$hasNode = Get-Command node -ErrorAction SilentlyContinue
if (-not $hasNode) {
    Write-Host "Node.js is not installed. Attempting automatic installation..." -ForegroundColor Yellow
    $nodeInstalled = Install-WithFallbacks -Label "Node.js LTS" -WingetIds @("OpenJS.NodeJS.LTS") -ChocoPkg "nodejs-lts" -ScoopPkg "nodejs-lts"
    if (-not $nodeInstalled -and -not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Error "Failed to install Node.js automatically. Please install Node.js >= 22.0.0 from https://nodejs.org"
        exit 1
    }
}

try {
    $nodeVer = (& node -e "console.log(process.versions.node)" | Out-String).Trim()
    if (-not $nodeVer) {
        throw "node returned an empty version string"
    }
    $major = 0
    [void][int]::TryParse($nodeVer.Split('.')[0], [ref]$major)
    if ($major -lt 22) {
        Write-Error "Node.js >= 22.0.0 is required (found v$nodeVer). Please update Node.js from https://nodejs.org"
        exit 1
    }
    Write-Host "[OK] Node.js v$nodeVer" -ForegroundColor Green
} catch {
    Write-Error "Failed to verify Node.js version: $($_.Exception.Message)"
    exit 1
}

$npmCmd = Resolve-NpmCommand
if (-not $npmCmd) {
    Write-Error "npm is not available in PATH. Restart your terminal or install Node.js LTS from https://nodejs.org"
    exit 1
}
$npmVer = (& $npmCmd -v 2>$null | Out-String).Trim()
Write-Host "[OK] npm v$npmVer ($npmCmd)" -ForegroundColor Green

# 2. Check & install mpv and ffmpeg with full winget -> choco -> scoop fallbacks
Write-Host "`nChecking Media Tools (mpv and ffmpeg)..." -ForegroundColor Cyan

$hasMpv = Get-Command mpv -ErrorAction SilentlyContinue
if ($hasMpv) {
    Write-Host "[OK] mpv is already installed" -ForegroundColor Green
} else {
    $mpvInstalled = Install-WithFallbacks -Label "mpv" -WingetIds @("shinchiro.mpv", "io.mpv", "mpv.net") -ChocoPkg "mpvio" -ScoopPkg "mpv"
    if ($mpvInstalled) {
        Write-Host "[OK] mpv installed" -ForegroundColor Green
    } else {
        Write-Host "[WARN] mpv not installed automatically. Install via 'scoop install mpv', 'winget install shinchiro.mpv', or https://mpv.io" -ForegroundColor Yellow
    }
}

$hasFfmpeg = Get-Command ffmpeg -ErrorAction SilentlyContinue
if ($hasFfmpeg) {
    Write-Host "[OK] ffmpeg is already installed" -ForegroundColor Green
} else {
    $ffmpegInstalled = Install-WithFallbacks -Label "ffmpeg" -WingetIds @("Gyan.FFmpeg") -ChocoPkg "ffmpeg" -ScoopPkg "ffmpeg"
    if ($ffmpegInstalled) {
        Write-Host "[OK] ffmpeg installed" -ForegroundColor Green
    } else {
        Write-Host "[WARN] ffmpeg not installed automatically. Install via 'scoop install ffmpeg' or 'winget install Gyan.FFmpeg' for downloads" -ForegroundColor Yellow
    }
}

# 3. Resolve package specifier
$resolvedTarget = if ($Target) { $Target } elseif ($args.Count -gt 0) { $args[0] } else { "latest" }
$isLocalRepo = $false
if ($resolvedTarget -eq "latest" -and (Test-Path ".\package.json")) {
    try {
        $pkgObj = Get-Content ".\package.json" -Raw -ErrorAction Stop | ConvertFrom-Json
        if ($pkgObj.name -eq "@anjishnusengupta/ny-cli") {
            $isLocalRepo = $true
        }
    } catch {}
}

if ($isLocalRepo) {
    $pkgSpec = "."
} elseif ($resolvedTarget -match '^[.\\/]' -or $resolvedTarget -match '\.tgz$') {
    $pkgSpec = $resolvedTarget
} elseif ($resolvedTarget -match '^v\d') {
    $cleanVer = $resolvedTarget.Substring(1)
    $pkgSpec = "@anjishnusengupta/ny-cli@$cleanVer"
} elseif ($resolvedTarget -match '^@anjishnusengupta/ny-cli') {
    $pkgSpec = $resolvedTarget
} else {
    $pkgSpec = "@anjishnusengupta/ny-cli@$resolvedTarget"
}

if ($pkgSpec -eq "@anjishnusengupta/ny-cli@latest") {
    try {
        $npmVerStr = (& $npmCmd view @anjishnusengupta/ny-cli version 2>$null | Out-String).Trim()
        $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/AnjishnuSengupta/ny-cli/releases/latest" -TimeoutSec 6 -ErrorAction Stop
        $ghTag = ($rel.tag_name -replace '^v', '').Trim()
        $tgzAsset = $rel.assets | Where-Object { $_.name -like "*.tgz" } | Select-Object -First 1
        if ($ghTag -and $tgzAsset -and (-not $npmVerStr -or ((Compare-SemVerSimple $ghTag $npmVerStr) -gt 0))) {
            $pkgSpec = $tgzAsset.browser_download_url
        }
    } catch {}
}

# 4. Install ny-cli globally via npm.cmd
Write-Host "`nInstalling ny-cli ($pkgSpec) via npm..." -ForegroundColor Cyan
& $npmCmd install -g --no-fund --no-audit "$pkgSpec"
if ($LASTEXITCODE -ne 0) {
    Write-Error "npm install -g failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}
Write-Host "[OK] ny-cli package installed successfully" -ForegroundColor Green

# 5. Refresh environment PATH and persist npm global prefix if missing
Refresh-SessionPath
$npmPrefixRaw = (& $npmCmd prefix -g 2>$null | Out-String)
$npmPrefix = if ($npmPrefixRaw) { ($npmPrefixRaw -split "`r?`n" | Where-Object { $_.Trim() -ne "" } | Select-Object -Last 1).Trim() } else { "" }

if ($npmPrefix) {
    if ($env:Path -notlike "*$npmPrefix*") {
        $env:Path = "$npmPrefix;$env:Path"
    }
    try {
        $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
        if (-not $userPath -or $userPath -notlike "*$npmPrefix*") {
            $newUserPath = if ($userPath) { "$userPath;$npmPrefix" } else { $npmPrefix }
            [System.Environment]::SetEnvironmentVariable("Path", $newUserPath, "User")
        }
    } catch {}
}

# 6. Run diagnostics (prefer .cmd shim so PowerShell ExecutionPolicy never blocks ny-cli.ps1)
Write-Host "`nRunning diagnostics (ny-cli --doctor)..." -ForegroundColor Cyan
$cmdShim = if ($npmPrefix) { Join-Path $npmPrefix "ny-cli.cmd" } else { "" }
if ($cmdShim -and (Test-Path $cmdShim)) {
    & $cmdShim --doctor
} elseif (Get-Command ny-cli.cmd -ErrorAction SilentlyContinue) {
    & ny-cli.cmd --doctor
} elseif (Get-Command ny-cli -ErrorAction SilentlyContinue) {
    & ny-cli --doctor
} else {
    Write-Host "[WARN] ny-cli was installed at '$npmPrefix'. Open a new terminal or add that folder to your PATH." -ForegroundColor Yellow
}

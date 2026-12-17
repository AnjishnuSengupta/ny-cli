#!/bin/sh
# NY-CLI Installation Script
# Universal installer for Linux, macOS, BSD, and Termux
# Usage: curl -fsSL https://raw.githubusercontent.com/AnjishnuSengupta/ny-cli/main/install.sh | sh

set -e

# ═══════════════════════════════════════════════════════════════════════════════
# COLORS & BANNER
# ═══════════════════════════════════════════════════════════════════════════════
RED='\033[1;31m'
GREEN='\033[1;32m'
YELLOW='\033[1;33m'
CYAN='\033[1;36m'
MAGENTA='\033[1;35m'
WHITE='\033[1;37m'
DIM='\033[2m'
RESET='\033[0m'

printf "\n"
printf "${MAGENTA}"
printf "  ███╗   ██╗██╗   ██╗       ██████╗██╗     ██╗\n"
printf "  ████╗  ██║╚██╗ ██╔╝      ██╔════╝██║     ██║\n"
printf "  ██╔██╗ ██║ ╚████╔╝ █████╗██║     ██║     ██║\n"
printf "  ██║╚██╗██║  ╚██╔╝  ╚════╝██║     ██║     ██║\n"
printf "  ██║ ╚████║   ██║         ╚██████╗███████╗██║\n"
printf "  ╚═╝  ╚═══╝   ╚═╝          ╚═════╝╚══════╝╚═╝\n"
printf "${RESET}\n"
printf "${DIM}${CYAN}       ⟨ Your Gateway to Anime Streaming ⟩${RESET}\n"
printf "${DIM}       ─────────────────────────────────────${RESET}\n"
printf "${DIM}            www.nyanime.qd.je${RESET}\n"
printf "\n"

TARGET="${1:-latest}"

# Determine npm package specifier
resolve_latest_pkg_spec() {
    npm_ver="$(npm view @anjishnusengupta/ny-cli version 2>/dev/null || true)"
    gh_json=""
    if command -v curl >/dev/null 2>&1; then
        gh_json="$(curl -fsSL --max-time 4 "https://api.github.com/repos/AnjishnuSengupta/ny-cli/releases/latest" 2>/dev/null || true)"
    elif command -v wget >/dev/null 2>&1; then
        gh_json="$(wget -qO- --timeout=4 "https://api.github.com/repos/AnjishnuSengupta/ny-cli/releases/latest" 2>/dev/null || true)"
    fi
    if [ -n "$gh_json" ] && command -v node >/dev/null 2>&1; then
        gh_tgz="$(printf '%s' "$gh_json" | NODE_NPM_VER="$npm_ver" node -e '
          try {
            const rel = JSON.parse(require("fs").readFileSync(0, "utf8"));
            const tag = String(rel.tag_name || "").replace(/^v/, "");
            const asset = (rel.assets || []).find((a) => /\.tgz$/.test(a.name || ""));
            const npmVer = (process.env.NODE_NPM_VER || "").trim();
            const cmp = (a, b) => {
              const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
              const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
              for (let i = 0; i < 3; i++) {
                if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
              }
              return 0;
            };
            if (tag && asset?.browser_download_url && (!npmVer || cmp(tag, npmVer) > 0)) {
              process.stdout.write(asset.browser_download_url);
            }
          } catch {}
        ' 2>/dev/null || true)"
        if [ -n "$gh_tgz" ]; then
            printf '%s' "$gh_tgz"
            return
        fi
    fi
    printf '%s' "@anjishnusengupta/ny-cli@latest"
}

if [ "$TARGET" = "latest" ] && [ -f "./package.json" ] && grep -q '"@anjishnusengupta/ny-cli"' ./package.json 2>/dev/null; then
    PKG_SPEC="."
else
    case "$TARGET" in
        */*|*.tgz|*.tar.gz)
            PKG_SPEC="$TARGET"
            ;;
        @anjishnusengupta/ny-cli*)
            PKG_SPEC="$TARGET"
            ;;
        v*)
            PKG_SPEC="@anjishnusengupta/ny-cli@${TARGET#v}"
            ;;
        latest)
            PKG_SPEC="@anjishnusengupta/ny-cli@latest"
            ;;
        *)
            PKG_SPEC="@anjishnusengupta/ny-cli@$TARGET"
            ;;
    esac
fi

# ═══════════════════════════════════════════════════════════════════════════════
# USER & PRIVILEGE DETECTION
# ═══════════════════════════════════════════════════════════════════════════════
CURRENT_UID="$(id -u 2>/dev/null || echo 1)"
if [ "$CURRENT_UID" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
    REAL_USER="$SUDO_USER"
    REAL_HOME="$(getent passwd "$SUDO_USER" 2>/dev/null | cut -d: -f6 || true)"
    if [ -z "$REAL_HOME" ] && command -v dscl >/dev/null 2>&1; then
        REAL_HOME="$(dscl . -read "/Users/$SUDO_USER" NFSHomeDirectory 2>/dev/null | awk '{print $2}' || true)"
    fi
    if [ -z "$REAL_HOME" ]; then
        REAL_HOME="/home/$SUDO_USER"
    fi
    REAL_GROUP="$(id -gn "$SUDO_USER" 2>/dev/null || echo "$SUDO_USER")"
else
    REAL_USER="$(id -un 2>/dev/null || echo "${USER:-user}")"
    REAL_HOME="${HOME:-/tmp}"
    REAL_GROUP="$(id -gn "$REAL_USER" 2>/dev/null || echo "$REAL_USER")"
fi

# Prepend common user/Homebrew/version-manager bins so non-login shells find node/brew
for extra_path in \
    "/opt/homebrew/bin" \
    "/usr/local/bin" \
    "/home/linuxbrew/.linuxbrew/bin" \
    "$REAL_HOME/.volta/bin" \
    "$REAL_HOME/.local/share/fnm/aliases/default/bin" \
    "$REAL_HOME/.fnm/aliases/default/bin" \
    "$REAL_HOME/.local/share/mise/shims" \
    "$REAL_HOME/.asdf/shims" \
    "$REAL_HOME/.local/bin"; do
    if [ -d "$extra_path" ]; then
        case ":$PATH:" in
            *":$extra_path:"*) ;;
            *) export PATH="$extra_path:$PATH" ;;
        esac
    fi
done

# Pick up nvm if installed and node isn't in PATH yet
if ! command -v node >/dev/null 2>&1 && [ -s "$REAL_HOME/.nvm/nvm.sh" ]; then
    NVM_DIR="$REAL_HOME/.nvm"
    export NVM_DIR
    . "$NVM_DIR/nvm.sh" >/dev/null 2>&1 || true
fi

run_elevated() {
    if [ "$CURRENT_UID" -eq 0 ]; then
        "$@"
    elif command -v sudo >/dev/null 2>&1; then
        sudo "$@"
    elif command -v doas >/dev/null 2>&1; then
        doas "$@"
    else
        "$@"
    fi
}

run_as_user() {
    if [ "$CURRENT_UID" -eq 0 ] && [ -n "${SUDO_USER:-}" ] && [ "$SUDO_USER" != "root" ]; then
        if command -v sudo >/dev/null 2>&1; then
            sudo -u "$SUDO_USER" "$@"
        elif command -v su >/dev/null 2>&1; then
            su - "$SUDO_USER" -c "$*"
        else
            "$@"
        fi
    else
        "$@"
    fi
}

# ═══════════════════════════════════════════════════════════════════════════════
# DETECT OS AND PACKAGE MANAGER (ANY LINUX / MACOS / BSD / TERMUX)
# ═══════════════════════════════════════════════════════════════════════════════
OS="unknown"
PKG_MANAGER="unknown"
IMMUTABLE_SYS=false
UNAME_SYS="$(uname -s 2>/dev/null || echo Unknown)"

if [ -n "${TERMUX_VERSION:-}" ] || [ -n "${PREFIX:-}" ] && command -v pkg >/dev/null 2>&1; then
    OS="termux"
    PKG_MANAGER="termux-pkg"
elif [ "$UNAME_SYS" = "Darwin" ]; then
    OS="macos"
    PKG_MANAGER="brew"
elif [ "$UNAME_SYS" = "FreeBSD" ]; then
    OS="freebsd"
    PKG_MANAGER="freebsd-pkg"
elif [ -r /etc/os-release ]; then
    . /etc/os-release
    ID_LOWER="$(printf '%s' "${ID:-unknown}" | tr '[:upper:]' '[:lower:]')"
    ID_LIKE_LOWER="$(printf '%s' "${ID_LIKE:-}" | tr '[:upper:]' '[:lower:]')"
    OS="$ID_LOWER"

    case "$ID_LOWER" in
        arch|manjaro|endeavouros|garuda|cachyos|artix|steamos)
            PKG_MANAGER="pacman"
            ;;
        fedora|rhel|centos|rocky|alma|nobara)
            if command -v rpm-ostree >/dev/null 2>&1 && ! command -v dnf >/dev/null 2>&1; then
                PKG_MANAGER="rpm-ostree"
                IMMUTABLE_SYS=true
            elif command -v dnf >/dev/null 2>&1; then
                PKG_MANAGER="dnf"
            elif command -v yum >/dev/null 2>&1; then
                PKG_MANAGER="yum"
            fi
            ;;
        bazzite|silverblue|kinoite)
            PKG_MANAGER="rpm-ostree"
            IMMUTABLE_SYS=true
            ;;
        debian|ubuntu|linuxmint|pop|elementary|zorin|kali|raspbian|neon|mx|parrot|deepin)
            PKG_MANAGER="apt"
            ;;
        opensuse*|suse*|sles)
            PKG_MANAGER="zypper"
            ;;
        alpine|postmarketos)
            PKG_MANAGER="apk"
            ;;
        void)
            PKG_MANAGER="xbps"
            ;;
        gentoo|funtoo)
            PKG_MANAGER="emerge"
            ;;
        nixos)
            PKG_MANAGER="nix"
            IMMUTABLE_SYS=true
            ;;
        solus)
            PKG_MANAGER="eopkg"
            ;;
        *)
            case "$ID_LIKE_LOWER" in
                *arch*) PKG_MANAGER="pacman" ;;
                *fedora*|*rhel*|*centos*)
                    if command -v dnf >/dev/null 2>&1; then PKG_MANAGER="dnf"; else PKG_MANAGER="yum"; fi
                    ;;
                *debian*|*ubuntu*) PKG_MANAGER="apt" ;;
                *suse*) PKG_MANAGER="zypper" ;;
                *alpine*) PKG_MANAGER="apk" ;;
            esac
            ;;
    esac
fi

# Generic package-manager fallback for uncommon or custom Linux distros
if [ "$PKG_MANAGER" = "unknown" ]; then
    if command -v apt-get >/dev/null 2>&1; then PKG_MANAGER="apt"
    elif command -v dnf >/dev/null 2>&1; then PKG_MANAGER="dnf"
    elif command -v yum >/dev/null 2>&1; then PKG_MANAGER="yum"
    elif command -v pacman >/dev/null 2>&1; then PKG_MANAGER="pacman"
    elif command -v zypper >/dev/null 2>&1; then PKG_MANAGER="zypper"
    elif command -v apk >/dev/null 2>&1; then PKG_MANAGER="apk"
    elif command -v xbps-install >/dev/null 2>&1; then PKG_MANAGER="xbps"
    elif command -v eopkg >/dev/null 2>&1; then PKG_MANAGER="eopkg"
    elif command -v brew >/dev/null 2>&1; then PKG_MANAGER="brew"
    fi
fi

# If system is immutable (NixOS/Silverblue) or has Linuxbrew, brew is preferred when present
if [ "$IMMUTABLE_SYS" = "true" ] && command -v brew >/dev/null 2>&1; then
    PKG_MANAGER="brew"
fi

printf "${DIM}Detected OS: ${OS} (${PKG_MANAGER})${RESET}\n"

APT_UPDATED=0

install_system_pkg() {
    pkg="$1"
    case "$PKG_MANAGER" in
        pacman)
            run_elevated pacman -S --noconfirm --needed "$pkg" 2>/dev/null
            ;;
        dnf)
            run_elevated dnf install -y "$pkg" 2>/dev/null
            ;;
        yum)
            run_elevated yum install -y "$pkg" 2>/dev/null
            ;;
        apt)
            if [ "$APT_UPDATED" -eq 0 ]; then
                APT_UPDATED=1
                run_elevated apt-get update -qq 2>/dev/null || true
            fi
            run_elevated env DEBIAN_FRONTEND=noninteractive apt-get install -y "$pkg" 2>/dev/null
            ;;
        zypper)
            run_elevated zypper --non-interactive install -y "$pkg" 2>/dev/null
            ;;
        apk)
            run_elevated apk add --no-cache "$pkg" 2>/dev/null
            ;;
        xbps)
            run_elevated xbps-install -Sy "$pkg" 2>/dev/null
            ;;
        eopkg)
            run_elevated eopkg install -y "$pkg" 2>/dev/null
            ;;
        termux-pkg)
            pkg install -y "$pkg" 2>/dev/null
            ;;
        freebsd-pkg)
            run_elevated pkg install -y "$pkg" 2>/dev/null
            ;;
        brew)
            if command -v brew >/dev/null 2>&1; then
                run_as_user brew install "$pkg" 2>/dev/null || brew install "$pkg" 2>/dev/null
            else
                return 1
            fi
            ;;
        *)
            return 1
            ;;
    esac
}

# ═══════════════════════════════════════════════════════════════════════════════
# PREREQUISITES: Node >= 20.18.0 and npm
# ═══════════════════════════════════════════════════════════════════════════════
printf "${CYAN}Checking Node.js & npm...${RESET}\n"

check_node_version() {
    command -v node >/dev/null 2>&1 && node -e '
      const [major, minor] = process.versions.node.split(".").map(Number);
      if (major < 20 || (major === 20 && minor < 18)) process.exit(1);
    ' 2>/dev/null
}

if ! command -v node >/dev/null 2>&1; then
    printf "${YELLOW}Node.js not found. Attempting to install Node.js...${RESET}\n"
    case "$PKG_MANAGER" in
        brew) install_system_pkg "node" || true ;;
        pacman) install_system_pkg "nodejs" && install_system_pkg "npm" || true ;;
        dnf|yum|zypper|apk|xbps) install_system_pkg "nodejs" && (command -v npm >/dev/null 2>&1 || install_system_pkg "npm") || true ;;
        termux-pkg) install_system_pkg "nodejs-lts" || install_system_pkg "nodejs" || true ;;
        freebsd-pkg) install_system_pkg "node" && install_system_pkg "npm" || true ;;
        apt) install_system_pkg "nodejs" && (command -v npm >/dev/null 2>&1 || install_system_pkg "npm") || true ;;
    esac
fi

if ! command -v node >/dev/null 2>&1; then
    printf "${RED}✗ Node.js is not installed.${RESET}\n"
    printf "  ny-cli requires Node.js >= 20.18.0.\n"
    printf "  Install via nvm/fnm or from https://nodejs.org, then re-run this installer.\n"
    exit 1
fi

if ! check_node_version; then
    printf "${RED}✗ Node.js >= 20.18.0 required (found $(node -v))${RESET}\n"
    printf "  Hint: install Node.js 22+ via fnm/nvm or your distro's NodeSource repository.\n"
    exit 1
fi
printf "${GREEN}✓ Node.js $(node -v)${RESET}\n"

if ! command -v npm >/dev/null 2>&1; then
    install_system_pkg "npm" || true
fi
if ! command -v npm >/dev/null 2>&1; then
    printf "${RED}✗ npm is not installed.${RESET}\n"
    exit 1
fi
printf "${GREEN}✓ npm $(npm -v)${RESET}\n"

# ═══════════════════════════════════════════════════════════════════════════════
# INSTALL MEDIA DEPENDENCIES (SEPARATE CALLS)
# ═══════════════════════════════════════════════════════════════════════════════
if command -v mpv >/dev/null 2>&1; then
    printf "${GREEN}✓ mpv is already installed${RESET}\n"
    MPV_STATUS="already installed"
else
    printf "${CYAN}Installing mpv...${RESET}\n"
    if install_system_pkg "mpv"; then
        printf "${GREEN}✓ mpv installed successfully${RESET}\n"
        MPV_STATUS="installed"
    else
        printf "${YELLOW}⚠ mpv installation skipped or failed (install manually for video playback)${RESET}\n"
        MPV_STATUS="not installed"
    fi
fi

if command -v ffmpeg >/dev/null 2>&1; then
    printf "${GREEN}✓ ffmpeg is already installed${RESET}\n"
    FFMPEG_STATUS="already installed"
else
    printf "${CYAN}Installing ffmpeg...${RESET}\n"
    if install_system_pkg "ffmpeg"; then
        printf "${GREEN}✓ ffmpeg installed successfully${RESET}\n"
        FFMPEG_STATUS="installed"
    else
        printf "${YELLOW}⚠ ffmpeg installation skipped or failed (install manually for downloads)${RESET}\n"
        FFMPEG_STATUS="not installed"
    fi
fi

# ═══════════════════════════════════════════════════════════════════════════════
# INSTALL NY-CLI VIA NPM (PREFER NEWER GITHUB RELEASE TARBALL WHEN NPM LAGS)
# ═══════════════════════════════════════════════════════════════════════════════
if [ "$TARGET" = "latest" ] && [ "$PKG_SPEC" = "@anjishnusengupta/ny-cli@latest" ]; then
    PKG_SPEC="$(resolve_latest_pkg_spec)"
fi

printf "\n${CYAN}Installing ${PKG_SPEC} via npm...${RESET}\n"

NPM_CACHE_TMP="$(mktemp -d "${TMPDIR:-/tmp}/ny-cli-npm.XXXXXX" 2>/dev/null || mktemp -d)"
cleanup_npm_tmp() {
    if [ -n "${NPM_CACHE_TMP:-}" ] && [ -e "$NPM_CACHE_TMP" ]; then
        rm -rf "$NPM_CACHE_TMP" 2>/dev/null || run_elevated rm -rf "$NPM_CACHE_TMP" 2>/dev/null || true
    fi
}
trap cleanup_npm_tmp EXIT INT TERM HUP
chmod 700 "$NPM_CACHE_TMP" 2>/dev/null || true
if [ "$CURRENT_UID" -eq 0 ] && [ -n "$REAL_USER" ] && [ "$REAL_USER" != "root" ]; then
    chown -R "$REAL_USER:$REAL_GROUP" "$NPM_CACHE_TMP" 2>/dev/null || true
fi

NPM_SUCCESS=false
GLOBAL_PREFIX="$(npm prefix -g 2>/dev/null || true)"
CAN_WRITE_GLOBAL=false
if [ -n "$GLOBAL_PREFIX" ] && { [ -w "$GLOBAL_PREFIX/lib/node_modules" ] || [ -w "$GLOBAL_PREFIX" ]; }; then
    CAN_WRITE_GLOBAL=true
fi

# Method 1: User-writable npm global prefix (nvm/fnm/homebrew/termux/custom prefix)
if [ "$CURRENT_UID" -ne 0 ] && [ "$CAN_WRITE_GLOBAL" = "true" ]; then
    if npm install -g --cache "$NPM_CACHE_TMP" --no-fund --no-audit "$PKG_SPEC"; then
        NPM_SUCCESS=true
        printf "${GREEN}✓ ny-cli package installed successfully (user environment)${RESET}\n"
    fi
fi

# Method 2: Global elevated install (system-wide), keeping cache isolated and cleaning up with elevation
if [ "$NPM_SUCCESS" = "false" ] && [ "$IMMUTABLE_SYS" != "true" ]; then
    if [ "$CURRENT_UID" -eq 0 ] || command -v sudo >/dev/null 2>&1 || command -v doas >/dev/null 2>&1; then
        if run_elevated env npm_config_cache="$NPM_CACHE_TMP" npm install -g --cache "$NPM_CACHE_TMP" --foreground-scripts --unsafe-perm=true --no-fund --no-audit "$PKG_SPEC"; then
            NPM_SUCCESS=true
            printf "${GREEN}✓ ny-cli package installed successfully (global)${RESET}\n"
        fi
        run_elevated rm -rf "$NPM_CACHE_TMP" 2>/dev/null || true
    fi
fi

# Method 3: Fallback to user ~/.local prefix (immutable distros, no sudo, restricted /usr)
if [ "$NPM_SUCCESS" = "false" ]; then
    printf "${YELLOW}Installing into user prefix ${REAL_HOME}/.local...${RESET}\n"
    mkdir -p "$NPM_CACHE_TMP" 2>/dev/null || NPM_CACHE_TMP="$(mktemp -d)"
    run_as_user mkdir -p "$REAL_HOME/.local" 2>/dev/null || true
    if run_as_user env npm_config_cache="$NPM_CACHE_TMP" npm install -g --prefix "$REAL_HOME/.local" --cache "$NPM_CACHE_TMP" --no-fund --no-audit "$PKG_SPEC"; then
        NPM_SUCCESS=true
        NPM_LOCAL_PREFIX="$REAL_HOME/.local"
        printf "${GREEN}✓ ny-cli package installed successfully in ${REAL_HOME}/.local${RESET}\n"
    fi
fi

cleanup_npm_tmp

if [ "$NPM_SUCCESS" = "false" ]; then
    printf "${RED}✗ npm install failed.${RESET}\n"
    printf "  Try installing to your user directory: npm install -g --prefix ~/.local ${PKG_SPEC}\n"
    exit 1
fi

# Summary of installation results
printf "\n${CYAN}════════════════ Installation Summary ════════════════${RESET}\n"
printf "  ${WHITE}ny-cli:${RESET}  ${GREEN}installed${RESET} (${PKG_SPEC})\n"
printf "  ${WHITE}mpv:${RESET}     ${DIM}${MPV_STATUS}${RESET}\n"
printf "  ${WHITE}ffmpeg:${RESET}  ${DIM}${FFMPEG_STATUS}${RESET}\n"
printf "${CYAN}═══════════════════════════════════════════════════════${RESET}\n\n"

# ═══════════════════════════════════════════════════════════════════════════════
# ENSURE NY-CLI ACCESSIBLE IN PATH ACROSS ALL DISTRIBUTIONS
# ═══════════════════════════════════════════════════════════════════════════════
NPM_PREFIX="${NPM_LOCAL_PREFIX:-$(npm prefix -g 2>/dev/null || true)}"
NPM_BIN="$NPM_PREFIX/bin"
USER_LOCAL_BIN="$REAL_HOME/.local/bin"

for p in "$NPM_BIN" "$USER_LOCAL_BIN" "/usr/local/bin"; do
    if [ -d "$p" ]; then
        case ":$PATH:" in
            *":$p:"*) ;;
            *) export PATH="$p:$PATH" ;;
        esac
    fi
done

INSTALLED_BIN=""
if [ -x "$NPM_BIN/ny-cli" ]; then
    INSTALLED_BIN="$NPM_BIN/ny-cli"
elif command -v ny-cli >/dev/null 2>&1; then
    INSTALLED_BIN="$(command -v ny-cli)"
elif [ -x "$USER_LOCAL_BIN/ny-cli" ]; then
    INSTALLED_BIN="$USER_LOCAL_BIN/ny-cli"
elif [ -x "/usr/local/bin/ny-cli" ]; then
    INSTALLED_BIN="/usr/local/bin/ny-cli"
elif [ -x "/usr/bin/ny-cli" ]; then
    INSTALLED_BIN="/usr/bin/ny-cli"
fi

if [ -n "$INSTALLED_BIN" ]; then
    if [ "$INSTALLED_BIN" != "/usr/local/bin/ny-cli" ] && [ -d "/usr/local/bin" ] && [ "$IMMUTABLE_SYS" != "true" ]; then
        run_elevated ln -sf "$INSTALLED_BIN" /usr/local/bin/ny-cli 2>/dev/null || true
    fi
    if [ "$INSTALLED_BIN" != "$USER_LOCAL_BIN/ny-cli" ]; then
        run_as_user mkdir -p "$USER_LOCAL_BIN" 2>/dev/null || true
        run_as_user ln -sf "$INSTALLED_BIN" "$USER_LOCAL_BIN/ny-cli" 2>/dev/null || true
        if [ "$CURRENT_UID" -eq 0 ] && [ -n "${REAL_USER:-}" ] && [ "$REAL_USER" != "root" ]; then
            chown -h "$REAL_USER:$REAL_GROUP" "$USER_LOCAL_BIN/ny-cli" "$USER_LOCAL_BIN" 2>/dev/null || true
        fi
    fi
fi

# Self-heal any directories in user home that might have been accidentally owned by root
if [ "$CURRENT_UID" -eq 0 ] && [ -n "${REAL_USER:-}" ] && [ "$REAL_USER" != "root" ]; then
    for udir in "$REAL_HOME/.config/ny-cli" "$REAL_HOME/.local/state/ny-cli" "$REAL_HOME/.local/share/ny-cli"; do
        if [ -e "$udir" ]; then
            chown -R "$REAL_USER:$REAL_GROUP" "$udir" 2>/dev/null || true
            chmod 700 "$udir" 2>/dev/null || true
            find "$udir" -type f -exec chmod 600 {} + 2>/dev/null || true
        fi
    done
fi

# ═══════════════════════════════════════════════════════════════════════════════
# RUN DOCTOR (ALWAYS AS USER, NEVER AS ROOT)
# ═══════════════════════════════════════════════════════════════════════════════
printf "${CYAN}Running diagnostics (ny-cli --doctor)...${RESET}\n"
if [ -n "$INSTALLED_BIN" ] && [ -x "$INSTALLED_BIN" ]; then
    run_as_user "$INSTALLED_BIN" --doctor || true
elif command -v ny-cli >/dev/null 2>&1; then
    run_as_user ny-cli --doctor || true
else
    printf "${YELLOW}⚠ ny-cli binary not in current PATH. Add ~/.local/bin or $NPM_BIN to your PATH.${RESET}\n"
fi

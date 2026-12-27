# ny-cli Packaging Assets

This directory contains packaging manifests, metadata, and guides for distributing `ny-cli` across Linux, macOS, and Windows **with minimal extra repositories**.

## Directory Structure

```text
../bucket/
└── ny-cli.json          # Windows Scoop manifest (hosted directly on main!)
../flake.nix             # Nix / NixOS flake (hosted directly on main!)
packaging/
├── copr/                # Fedora / RHEL / CentOS via Fedora COPR (RPM)
│   ├── ny-cli.spec      # RPM spec file
│   └── README.md        # COPR SCM webhook & build instructions
├── homebrew/            # macOS & Linux via AnjishnuSengupta/homebrew-tap
│   ├── Formula/
│   │   └── ny-cli.rb    # Local mirror of the tap formula
│   └── README.md        # Homebrew tap setup and audit guide
├── scoop/
│   └── README.md        # Scoop bucket usage & maintenance guide
└── README.md            # This file
```

## Supported Platforms

| Platform | Channel | Status | Source |
| :--- | :--- | :--- | :--- |
| **Cross-platform** | npm / npx | Live | `package.json` |
| **Arch Linux** | AUR (`yay` / `paru`) | Active | `PKGBUILD` + `aur-publish.yml` |
| **Debian / Ubuntu / Mint** | APT (`gh-pages`) + `.deb` | Active | `debian/` + `release.yml` |
| **Fedora / RHEL / Nobara / Amazon Linux** | COPR (`onepunchman/ny-cli`) + `.rpm` | Active (auto-rebuild webhook) | `packaging/copr/ny-cli.spec` |
| **macOS & Linuxbrew** | Homebrew Tap | Active (`AnjishnuSengupta/homebrew-tap`) | `packaging/homebrew/Formula/ny-cli.rb` |
| **Windows** | Scoop (direct from `ny-cli`) | Live on `main` (auto-updates via CI) | `bucket/ny-cli.json` |
| **Windows** | Chocolatey | Prepared (needs `choco push` account) | `packaging/chocolatey/` |
| **Nix / NixOS** | Nix Flake | Prepared (needs `npmDepsHash` from `nix build`) | `flake.nix` |

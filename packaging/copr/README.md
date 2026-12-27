# Fedora COPR Packaging Guide for ny-cli

This directory contains the RPM specification file for **`onepunchman/ny-cli`** on [Fedora Copr](https://copr.fedorainfracloud.org/coprs/onepunchman/ny-cli/), auto-rebuilt via GitHub webhook on every push/tag across `x86_64` and `aarch64`.

## User Installation

```bash
sudo dnf copr enable onepunchman/ny-cli
sudo dnf install ny-cli
```

## Enabled Chroots (14)

- **Fedora (Nobara, Ultramarine, Bazzite, etc.):** `fedora-43`, `fedora-44`, `fedora-45`, `fedora-rawhide` (`x86_64` + `aarch64`)
- **EPEL (RHEL, CentOS Stream, AlmaLinux, Rocky, Oracle Linux):** `epel-9`, `epel-10` (`x86_64` + `aarch64`)
- **Amazon Linux:** `amazonlinux-2023` (`x86_64` + `aarch64`)

## Maintenance

- `scripts/sync-version.js` and `scripts/check-versions.mjs` automatically keep `packaging/copr/ny-cli.spec` in sync with `package.json`.
- Build setting **`Enable internet access during builds`** must remain enabled (`npm install -g` fetches runtime dependencies).
- Direct `.rpm` packages are also attached to every [GitHub Release](https://github.com/AnjishnuSengupta/ny-cli/releases).

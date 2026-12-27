# Fedora COPR Packaging Guide for ny-cli

This directory contains the RPM specification file for building and maintaining `ny-cli` on Fedora, RHEL, CentOS Stream, Nobara, and compatible distributions using [Fedora Copr](https://copr.fedorainfracloud.org/).

> **Tip:** Direct `.rpm` packages are already published automatically on every [GitHub Release](https://github.com/AnjishnuSengupta/ny-cli/releases). Use COPR if you want `sudo dnf copr enable <username>/ny-cli && sudo dnf install ny-cli` with automatic updates.

## Recommended Setup (GitHub SCM Auto-Build)

1. Sign up for a Fedora Account at [src.fedoraproject.org](https://src.fedoraproject.org/).
2. Create a new project named **`ny-cli`** on [copr.fedorainfracloud.org](https://copr.fedorainfracloud.org/) with active chroots:
   - `fedora-41-x86_64`
   - `fedora-42-x86_64`
   - `fedora-rawhide-x86_64`
3. Under **Packages → Add Package → SCM**:
   - **Clone URL:** `https://github.com/AnjishnuSengupta/ny-cli.git`
   - **Spec File:** `packaging/copr/ny-cli.spec`
   - **Build SRPM with:** `rpkg`
   - Check **Auto-rebuild** and add the COPR **GitHub Webhook** in `ny-cli` → Settings → Webhooks so every `v*` tag triggers a rebuild automatically.

## Alternative CLI Setup (`copr-cli`)

```bash
sudo dnf install copr-cli rpm-build mock
# Configure API token at ~/.config/copr from https://copr.fedorainfracloud.org/api/

copr-cli create ny-cli \
  --chroot fedora-41-x86_64 \
  --chroot fedora-42-x86_64 \
  --chroot fedora-rawhide-x86_64 \
  --description "Terminal anime streaming client with artwork display and cloud sync" \
  --instructions "sudo dnf copr enable <username>/ny-cli && sudo dnf install ny-cli"

git archive --format=tar.gz --prefix=ny-cli-8.2.0/ -o ny-cli-8.2.0.tar.gz v8.2.0
rpmbuild -bs --define "_sourcedir $(pwd)" --define "_srcrpmdir $(pwd)" packaging/copr/ny-cli.spec
copr-cli build ny-cli ny-cli-8.2.0-*.src.rpm
```

## User Installation

```bash
sudo dnf copr enable <username>/ny-cli
sudo dnf install ny-cli
```

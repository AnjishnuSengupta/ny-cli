# Windows Scoop Bucket Guide for ny-cli

`ny-cli` hosts its Scoop manifest directly inside this repository at [`bucket/ny-cli.json`](../../bucket/ny-cli.json) — **no separate `scoop-bucket` repository is required.**

## User Installation

```powershell
scoop bucket add nyanime https://github.com/AnjishnuSengupta/ny-cli
scoop install nyanime/ny-cli
```

## Release Maintenance

When releasing a new version (e.g. `8.3.2`):
1. Compute the SHA-256 checksum of the published npm tarball:
   ```powershell
   (Invoke-WebRequest "https://github.com/AnjishnuSengupta/ny-cli/releases/download/v8.3.2/anjishnusengupta-ny-cli-8.3.2.tgz" -UseBasicParsing).RawContentStream | Get-FileHash -Algorithm SHA256
   ```
2. Update `version`, `url`, and `hash` in `bucket/ny-cli.json` (at the repository root).
3. Commit and push to `main`.

> **Note:** Because Scoop extracts the npm `.tgz` without running `npm install`, `bucket/ny-cli.json` includes a `post_install` hook that installs runtime dependencies (`npm install --omit=dev --no-audit --no-fund`) and generates a `ny-cli.cmd` wrapper shim.

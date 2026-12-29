# Windows Chocolatey Packaging Guide for ny-cli

This directory contains a ready-to-publish Chocolatey package wrapping `@anjishnusengupta/ny-cli` with `nodejs-lts` (>= 22.0.0) and `mpv` dependencies.

## Publishing (One-Time Account Required)

1. Create a free account at [community.chocolatey.org](https://community.chocolatey.org/account/Register) and copy your API key.
2. On Windows with Chocolatey installed:
   ```powershell
   cd packaging\chocolatey
   choco pack ny-cli.nuspec
   choco apikey --key <YOUR_API_KEY> --source https://push.chocolatey.org/
   choco push ny-cli.8.3.2.nupkg --source https://push.chocolatey.org/
   ```

## User Installation

Once approved on Chocolatey Community Repository:

```powershell
choco install ny-cli
```

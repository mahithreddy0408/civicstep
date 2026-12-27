# Third-Party Notices

This file documents third-party packages added for server-side audio duration validation (`backend/audio-duration.js`) via FFprobe. It is based on direct inspection of installed packages, `package-lock.json`, npm registry metadata, local binary output, and upstream URLs checked on 2026-12-26.

## Architectural Boundary & CivicStep Licensing

CivicStep invokes the `ffprobe` executable as a **separate external process** using Node.js `child_process.spawn` with `shell: false` (`backend/audio-duration.js`). It does **not** statically or dynamically link FFmpeg/FFprobe libraries into CivicStep's JavaScript codebase, nor does it import FFmpeg headers or source code.

Under the separation between a program invoking an independent CLI binary and a combined/linked work, CivicStep's own source code is **not** automatically GPL-licensed solely because it spawns `ffprobe`. However, **the wrapper package (`LGPL-2.1`) and the standalone `ffprobe` binaries (`GPL-3.0`) remain governed by their respective licenses**, and any **redistribution** of those binaries (for example, shipping them inside downloadable artifacts, container images, or self-hosted bundles) triggers GPL-3.0 / LGPL-2.1 distribution obligations for those components.

*(This document records technical and metadata facts for engineering review; it is not legal advice.)*

---

## 1. `@ffprobe-installer/ffprobe@2.1.2` (JavaScript Wrapper)

| Field | Verified Value |
| --- | --- |
| Package | `@ffprobe-installer/ffprobe` |
| Version | `2.1.2` (published `2023-08-25T23:15:20.872Z`) |
| Role | Platform-independent JavaScript wrapper resolving the platform binary path via `optionalDependencies` |
| Declared License | `LGPL-2.1` (from `package.json`) |
| Author / Attribution | Oliver Sayers (`<talk@savagecore.uk>`) |
| Repository | `https://github.com/SavageCore/node-ffprobe-installer` |
| Homepage | `https://github.com/SavageCore/node-ffprobe-installer#readme` |
| Pinned `gitHead` | `cd33e4582a2f7ed292031b7e2d6781657c84723d` |
| Integrity (npm) | `sha512-ZNvwk4f2magF42Zji2Ese16SMj9BS7Fui4kRjg6gTYTxY3gWZNpg85n4MIfQyI9nimHg4x/gT6FVkp/bBDuBwg==` |
| Install Script | None on the wrapper package itself |
| Bundled Files | `index.js`, `lib`, `package.json`, `README.md`, `tsconfig.json`, `types` (`fileCount: 7`, `unpackedSize: 10290`) |
| Bundled `LICENSE` File | **Missing** — not included in the npm tarball and HTTP `404` at `https://github.com/SavageCore/node-ffprobe-installer/raw/cd33e4582a2f7ed292031b7e2d6781657c84723d/LICENSE` (confirmed via GitHub API root listing) |
| Standard License Text Reference | `https://www.gnu.org/licenses/old-licenses/lgpl-2.1.en.html` |

### Distribution Notices (`LGPL-2.1`)
- Retain copyright notices and the `LGPL-2.1` license text when redistributing the wrapper package.
- If modifying the wrapper itself, provide the modified source under `LGPL-2.1` and indicate changes.

---

## 2. `@ffprobe-installer/linux-x64@5.2.0` (Linux x64 Binary — Vercel Target)

Installed automatically as an `optionalDependency` on `linux`/`x64` platforms and targeted by `vercel.json` (`functions["index.js"].includeFiles: "node_modules/@ffprobe-installer/linux-x64/**"`).

| Field | Verified Value |
| --- | --- |
| Package | `@ffprobe-installer/linux-x64` |
| Version | `5.2.0` (published `2023-08-25T22:59:53.142Z`) |
| Role | Standalone static `ffprobe` binary for Linux x64 |
| Declared License | `GPL-3.0` (from `package.json`; upstream page states "licensed under the GNU General Public License version 3") |
| Author / Upstream | `johnvansickle (https://www.johnvansickle.com)` |
| Homepage | `https://www.johnvansickle.com/ffmpeg/` |
| Binary Build Tag | `20230721-c2b3861` (from package metadata `ffprobe` field and wrapper `README.md`) |
| Wrapper `gitHead` | `5995efbea497186ece556c9fce0676bc60557deb` |
| Integrity (npm) | `sha512-D3UeqTLYPNs7pBWPLUYGehPdRVqU8eACox4OZy3pZUZatxye2YKlvBwEfaLdL1v2Z4FOAlLUhms0kY8m8kqSRA==` |
| Install Script | `"postinstall": "chmod u+x ffprobe"` (`hasInstallScript: true` in `package-lock.json`) |
| Bundled Files | `ffprobe`, `package.json`, `README.md` (`fileCount: 3`, `unpackedSize: 78926822`) |
| Bundled `LICENSE` File | **Missing** — not included in the npm tarball |
| Upstream FFmpeg Source Commit | `https://github.com/FFmpeg/FFmpeg/commit/c2b38619c081658b303d1669155803d2aebf3f6a` (committed `2023-07-21T19:18:02Z`, HTTP `200` verified) |
| Complete Corresponding Source Archive | **NOT VERIFIED / UNAVAILABLE** — see Compliance Blockers below |
| Standard License Text Reference | `https://www.gnu.org/licenses/gpl-3.0.en.html` |

---

## 3. `@ffprobe-installer/win32-x64@5.1.0` (Windows x64 Binary — Local Dev Only)

Installed automatically as an `optionalDependency` on `win32`/`x64` development machines. **Not** included in the Linux Vercel serverless function via `vercel.json`.

| Field | Verified Value |
| --- | --- |
| Package | `@ffprobe-installer/win32-x64` |
| Version | `5.1.0` |
| Role | Standalone static `ffprobe.exe` binary for local Windows x64 development/testing |
| Declared License | `GPL-3.0` (from `package.json`) |
| Author / Upstream | `GyanD <builds@gyan.dev> (https://github.com/GyanD)` |
| Homepage | `https://www.gyan.dev/ffmpeg/builds/` |
| Binary Build Tag | `20230213-2296078` (`ffprobe.exe -version` reports `2023-02-13-git-2296078397-essentials_build-www.gyan.dev`, `Copyright (c) 2007-2023 the FFmpeg developers`) |
| Build Configuration (`-version`) | `--enable-gpl --enable-version3 --enable-static` (plus bundled static codecs including `libx264`, `libx265`, `libxvid`, `libaom`, `libvpx`, `libmp3lame`, `libopus`, `libvorbis`, `libwebp`, `libopenjpeg`, `libass`, `gnutls`, `librubberband`, etc.; run `ffprobe.exe -version` for the complete flag list) |
| Integrity (npm) | `sha512-jMGYeAgkrdn4e2vvYt/qakgHRE3CPju4bn5TmdPfoAm1BlX1mY9cyMd8gf5vSzI8gH8Zq5WQAyAkmekX/8TSTg==` |
| Install Script | None |
| Bundled Files | `ffprobe.exe`, `package.json`, `README.md` |
| Bundled `LICENSE` File | **Missing** — not included in the npm tarball |
| Complete Corresponding Source Archive | **NOT VERIFIED** — no direct pinned source archive URL was confirmed during this audit; do not assume the rolling homepage hosts the `2023-02-13` build's source |
| Standard License Text Reference | `https://www.gnu.org/licenses/gpl-3.0.en.html` |

---

## Verified License-Compliance Blockers & Gaps

Do **not** treat `@ffprobe-installer/linux-x64@5.2.0` or `@ffprobe-installer/win32-x64@5.1.0` as having complete out-of-the-box redistribution compliance:

1. **Missing `LICENSE` / `COPYING` files in all three npm packages:**
   - `@ffprobe-installer/ffprobe@2.1.2` omits `LICENSE` in both its npm tarball and upstream repository commit `cd33e4582a2f7ed292031b7e2d6781657c84723d` (HTTP `404`).
   - `@ffprobe-installer/linux-x64@5.2.0` (`fileCount: 3`) omits a `LICENSE` / `COPYING` file and third-party library notices for statically linked codecs.
   - `@ffprobe-installer/win32-x64@5.1.0` (`fileCount: 3`) omits a `LICENSE` / `COPYING` file and third-party library notices.
2. **Unverified complete Corresponding Source for `@ffprobe-installer/linux-x64@5.2.0` (`20230721-c2b3861`):**
   - Although the base FFmpeg commit `c2b38619c081658b303d1669155803d2aebf3f6a` exists on GitHub, the upstream build site does **not** host the matching build snapshot or statically linked third-party library sources for `20230721-c2b3861`:
     - `https://www.johnvansickle.com/ffmpeg/` — does not list `20230721` or `c2b3861`.
     - `https://www.johnvansickle.com/ffmpeg/old-releases/` — does not list `20230721` or `c2b3861`.
     - `https://johnvansickle.com/ffmpeg/git-source/` — contains stale `2018-11-10` archives (e.g., `ffmpeg-git.tar.xz`).
     - `https://johnvansickle.com/ffmpeg/release-source/` — contains stale `2018-11-10` archives (e.g., `ffmpeg-4.1.tar.xz`).
   - Under `GPL-3.0`, if you **redistribute** the static `ffprobe` binary, you must supply the **Complete Corresponding Source** (exact FFmpeg source, build scripts/configuration, and all statically linked third-party libraries) or a compliant written offer. Upstream FFmpeg commit `c2b38619c081658b303d1669155803d2aebf3f6a` alone does **not** satisfy that requirement for a static binary containing third-party libraries.
3. **Unverified Corresponding Source for `@ffprobe-installer/win32-x64@5.1.0` (`2023-02-13-git-2296078397`):**
   - No archived complete source bundle URL matching this exact rolling build was confirmed in this audit.
4. **Operational check on Vercel (`postinstall`):**
   - `@ffprobe-installer/linux-x64@5.2.0` relies on `"postinstall": "chmod u+x ffprobe"` to set the executable bit if not already preserved by the tarball. Confirm after deployment that the bundled binary is executable in the Vercel function runtime (if `--ignore-scripts` is used during build, `spawn` could fail with `EACCES`).

## Remediation Options (If Binary Redistribution Is Required)

- **Hosted SaaS execution:** Pure server-side execution of `ffprobe` (without conveying the binary to users) generally does not trigger GPL-3.0 source distribution obligations, though publishing container images or downloadable bundles containing the binary does. Confirm deployment scope with legal counsel before commercial release.
- **For full GPL-3.0 redistribution compliance:** Replace the rolling prebuilt binary with either:
  1. An OS-packaged `ffmpeg`/`ffprobe` installed in a container runtime whose distro archives exact corresponding source packages (e.g., Debian/Ubuntu `apt` source packages), or
  2. A pinned FFmpeg release build for which you archive the full `LICENSE`/`COPYING` texts, build flags/scripts, and exact source tarballs for FFmpeg and every linked library.

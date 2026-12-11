# @nx.js/nsp

## 1.0.0-beta.8

## 1.0.0-beta.7

## 1.0.0-beta.6

## 1.0.0-beta.5

### Patch Changes

- Update the `terminal-image` dependency used for package build output rendering. ([#398](https://github.com/TooTallNate/nx.js/pull/398))

## 1.0.0-beta.4

## 1.0.0-beta.3

### Minor Changes

- feat: the slim bootstrap launcher now downloads a compatible nx.js runtime automatically when none is installed. When a slim app (NRO or NSP) can't find a shared runtime satisfying its `[runtime] version` requirement under `sdmc:/nx.js/`, the launcher queries the nx.js GitHub releases over HTTPS (via the Switch `ssl` service), picks the highest release that satisfies the requirement, downloads its `nxjs.nro` with an on-screen progress indicator, saves it as `sdmc:/nx.js/nxjs-v<version>.nro`, and continues launching — so a freshly-installed slim app "just works" on a network-connected console without manually installing the runtime first. If the download can't proceed (no network, no satisfying release), it falls back to the existing manual-install instructions screen. ([#371](https://github.com/TooTallNate/nx.js/pull/371))

### Patch Changes

- fix: slim apps now bake a `[runtime] version` requirement of `^<full version>` (e.g. `^1.0.0-beta.2`) into their `nxjs.ini` instead of `^<major>` (e.g. `^1`). The caret-on-major specifier would accept an _older_ shared runtime that predates—and therefore lacks—features the app was built against; caret-on-full-version means "at least the runtime this app was packaged with, or any newer compatible release". The bootstrap launcher's semver matcher also gained a prerelease-floor guard so a caret on a prerelease (e.g. `^1.0.0-beta.2`) correctly rejects an older prerelease of the same `x.y.z` (`1.0.0-beta.1`) rather than wrongly accepting it. ([#371](https://github.com/TooTallNate/nx.js/pull/371))

## 1.0.0-beta.2

### Major Changes

- feat: slim NSP packaging. `nxjs-nsp` now builds a **slim** NSP by default — its exefs `main` is a tiny forwarder (a patched nx-hbloader) that chainloads the shared runtime NRO from `sdmc:/nx.js/` (selected by the `[runtime] version` requirement in the app's `romfs/nxjs.ini`, default caret-on-major) and mounts the installed title's own RomFS (the app) into it — instead of embedding the full ~21 MB runtime NSO per title. Pass `--fat` (or `NXJS_FAT=1`) for a self-contained NSP. The runtime gained an `argv[1] == "nsp:"` entrypoint that mounts the app via `romfsMountFromCurrentProcess`. The `bootstrap/` launcher sources were reorganized into shared logic + `launcher-nro/` and `launcher-nsp/`; `@nx.js/nro`'s slim base path moved accordingly. `create-nxjs-app` flags both the `nro` and `nsp` scripts for the Fat packaging choice. ([#365](https://github.com/TooTallNate/nx.js/pull/365))

### Patch Changes

- fix: `Switch.Application.self` now resolves to the launched app (not the shared runtime) in slim packaging modes. It previously keyed off `$.argv[0]`, which for a slim NRO/NSP is the shared runtime NRO, so `self.name` reported `"nx.js"` instead of the app. The runtime now exposes `$.selfNroPath` (the app's `.nro` path for standalone/slim NRO apps, or `null` for installed titles so `self` resolves via the process's `ProgramId`), and the slim bootstrap launcher's NACP carries the proper author + title id so a slim app's `Application.self` (name/author/version/id) matches the fat build. Verified on-device across all four modes (fat/slim × NRO/NSP). ([#366](https://github.com/TooTallNate/nx.js/pull/366))

## 1.0.0-beta.1

## 1.0.0-beta.0

## 0.0.70

## 0.0.69

## 0.0.68

## 0.0.67

### Patch Changes

- refactor: use `@tootallnate/hacbrewpack` npm package instead of bundled emscripten WASM build ([`056a075`](https://github.com/TooTallNate/nx.js/commit/056a07507715fccb0e99050157a347083904fa8b))

## 0.0.66

### Patch Changes

- feat: automatically wrap `htmldoc/` contents into the `html-document/.htdocs/` structure required by the HtmlDocument NCA. Users just place files directly in `htmldoc/` — no manual nesting needed. ([#213](https://github.com/TooTallNate/nx.js/pull/213))

## 0.0.65

### Patch Changes

- Fix build issues related to package version updates ([#180](https://github.com/TooTallNate/nx.js/pull/180))

## 0.0.64

## 0.0.63

## 0.0.62

## 0.0.61

### Patch Changes

- Set debug flags properly for FW 19+ ([`ebcf4bc289c9befe03118f1ee444ad101fb1f6a5`](https://github.com/TooTallNate/nx.js/commit/ebcf4bc289c9befe03118f1ee444ad101fb1f6a5))

## 0.0.60

### Patch Changes

- Updated dependencies [[`e10c419ae8f205cf0ce00c2ea21546505eff5d1d`](https://github.com/TooTallNate/nx.js/commit/e10c419ae8f205cf0ce00c2ea21546505eff5d1d)]:
  - @nx.js/patch-nacp@2.0.0

## 0.0.59

### Patch Changes

- Updated dependencies [[`7f6e4d72bd1cfe0fc304f60766099aa442fb4ae4`](https://github.com/TooTallNate/nx.js/commit/7f6e4d72bd1cfe0fc304f60766099aa442fb4ae4)]:
  - @nx.js/patch-nacp@1.0.1

## 0.0.58

### Patch Changes

- Update "@tootallnate/nacp" to v0.1.0 ([`c6651d272c40ff2b6df1164b657c17fd536ac0bd`](https://github.com/TooTallNate/nx.js/commit/c6651d272c40ff2b6df1164b657c17fd536ac0bd))

- Update "terminal-image" to v3.0.0 ([`1a68790a39428ac48599073cf68f13feb783211b`](https://github.com/TooTallNate/nx.js/commit/1a68790a39428ac48599073cf68f13feb783211b))

- Update "jimp" to v1.6.0 ([`f0bb46f0c9acac94b208b11f716973fd280c0f03`](https://github.com/TooTallNate/nx.js/commit/f0bb46f0c9acac94b208b11f716973fd280c0f03))

- Support setting NACP metadata properties via the "nacp" object in `package.json` ([`e35eb23ef5b84542b9c4ce1ac9bceb64ee56ee84`](https://github.com/TooTallNate/nx.js/commit/e35eb23ef5b84542b9c4ce1ac9bceb64ee56ee84))

- Updated dependencies [[`c6651d272c40ff2b6df1164b657c17fd536ac0bd`](https://github.com/TooTallNate/nx.js/commit/c6651d272c40ff2b6df1164b657c17fd536ac0bd), [`e35eb23ef5b84542b9c4ce1ac9bceb64ee56ee84`](https://github.com/TooTallNate/nx.js/commit/e35eb23ef5b84542b9c4ce1ac9bceb64ee56ee84)]:
  - @nx.js/patch-nacp@1.0.0

## 0.0.57

## 0.0.56

## 0.0.55

## 0.0.54

### Patch Changes

- Use `package.json` "name" field to determine the output `.nro` file name ([`e9ebb7399c3de42c846d92be41d2a08bcf3f2020`](https://github.com/TooTallNate/nx.js/commit/e9ebb7399c3de42c846d92be41d2a08bcf3f2020))

- Updated dependencies [[`f918c7548efb9a3316e331b4a264f0d8d810613f`](https://github.com/TooTallNate/nx.js/commit/f918c7548efb9a3316e331b4a264f0d8d810613f)]:
  - @nx.js/patch-nacp@0.1.0

## 0.0.53

## 0.0.52

## 0.0.51

## 0.0.50

## 0.0.49

## 0.0.48

### Patch Changes

- Add "repository" and "homepage" fields to `package.json` ([`dfcedb338987565f93273e929b558a8214e32e06`](https://github.com/TooTallNate/nx.js/commit/dfcedb338987565f93273e929b558a8214e32e06))

## 0.0.47

### Patch Changes

- Update TypeScript to v5.5 ([#136](https://github.com/TooTallNate/nx.js/pull/136))

- Updated dependencies [[`cdd73da4ba0e3bd44be1c9a7664e741d1701d3d8`](https://github.com/TooTallNate/nx.js/commit/cdd73da4ba0e3bd44be1c9a7664e741d1701d3d8)]:
  - @nx.js/patch-nacp@0.0.4

## 0.0.46

## 0.0.45

## 0.0.44

### Patch Changes

- Fix publishing the `hacbrewpack.cjs` file ([`c1038aae429b711ef04158bb75c87028a088efe4`](https://github.com/TooTallNate/nx.js/commit/c1038aae429b711ef04158bb75c87028a088efe4))

## 0.0.43

### Patch Changes

- Updated dependencies [[`0dffe29ad101d6699af5353f1e4dfaeb85bf8fec`](https://github.com/TooTallNate/nx.js/commit/0dffe29ad101d6699af5353f1e4dfaeb85bf8fec)]:
  - @nx.js/patch-nacp@0.0.3

## 0.0.42

### Patch Changes

- Make the icon bigger ([`d6b3e5accb9a060ad3075252a9619481f4d4dd63`](https://github.com/TooTallNate/nx.js/commit/d6b3e5accb9a060ad3075252a9619481f4d4dd63))

- Updated dependencies [[`54d990bb3217ae325ff740851325ea62a607d271`](https://github.com/TooTallNate/nx.js/commit/54d990bb3217ae325ff740851325ea62a607d271)]:
  - @nx.js/patch-nacp@0.0.2

## 0.0.41

## 0.0.40

## 0.0.39

## 0.0.38

## 0.0.37

### Patch Changes

- Print default `icon.jpg` warning in yellow ([`92c771ac8a06b6f0c35529879cd300780e297f33`](https://github.com/TooTallNate/nx.js/commit/92c771ac8a06b6f0c35529879cd300780e297f33))

- Use WASM compiled `hacbrewpack` ([`88a684b53db6b8909a691d15749c0a4fe6e6544a`](https://github.com/TooTallNate/nx.js/commit/88a684b53db6b8909a691d15749c0a4fe6e6544a))

- Fix exit code when an error occurs ([`8477ba5e1ff866429af208b21775b6bd8bca1bbf`](https://github.com/TooTallNate/nx.js/commit/8477ba5e1ff866429af208b21775b6bd8bca1bbf))

- Add some formatting/coloring to the `hacbrewpack` command output ([`0d9f7a54e725c02c4968f64e113604d18ba4fb4c`](https://github.com/TooTallNate/nx.js/commit/0d9f7a54e725c02c4968f64e113604d18ba4fb4c))

- Print logo JPEG image size ([`6735e3d27db03069a89063d6c2f56d6895c2e476`](https://github.com/TooTallNate/nx.js/commit/6735e3d27db03069a89063d6c2f56d6895c2e476))

## 0.0.36

### Patch Changes

- Resize icon image to 256x256 and remove EXIF data ([`76ef87f20b2e1bb31a6b506ea4a30c9dfbeaf90d`](https://github.com/TooTallNate/nx.js/commit/76ef87f20b2e1bb31a6b506ea4a30c9dfbeaf90d))

- Ensure `runtime.js.map` file is uploaded in CI ([`e14ed3588db54eb7e0a906aae896fd90e4b3ae21`](https://github.com/TooTallNate/nx.js/commit/e14ed3588db54eb7e0a906aae896fd90e4b3ae21))

- Fix using project local `icon.jpg` file for NSP generation ([`692c8167f8ff34885c6968fbd665e9a00a162757`](https://github.com/TooTallNate/nx.js/commit/692c8167f8ff34885c6968fbd665e9a00a162757))

- Set a sensible default for `startupUserAccount` based on `localStorage` usage ([`98e04d3538f6ee644bf9567219aae8433553e9d3`](https://github.com/TooTallNate/nx.js/commit/98e04d3538f6ee644bf9567219aae8433553e9d3))

- Fix using custom icon when running within monorepo ([`d6e428dd490802f5ddd0418d0a0f1f496d4cf81a`](https://github.com/TooTallNate/nx.js/commit/d6e428dd490802f5ddd0418d0a0f1f496d4cf81a))

## 0.0.35

### Patch Changes

- Ensure `romfs` is published, take 2 ([`57f4120cd5d5924d046d6406f987831c1c25f59f`](https://github.com/TooTallNate/nx.js/commit/57f4120cd5d5924d046d6406f987831c1c25f59f))

## 0.0.34

### Patch Changes

- Ensure base `romfs` dir is published ([`fc4132c3ebe5fe766d7377368db1a25543e0e2b0`](https://github.com/TooTallNate/nx.js/commit/fc4132c3ebe5fe766d7377368db1a25543e0e2b0))

## 0.0.33

### Patch Changes

- Add `@nx.js/nsp` package ([#93](https://github.com/TooTallNate/nx.js/pull/93))

- Updated dependencies [[`a79ded8f5a2e242521c30cde71bdc381528b03d1`](https://github.com/TooTallNate/nx.js/commit/a79ded8f5a2e242521c30cde71bdc381528b03d1)]:
  - @nx.js/patch-nacp@0.0.1

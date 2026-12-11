# @nx.js/nro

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

- `nxjs-nro` now builds a **slim** NRO by default (a tiny launcher that chainloads a shared runtime installed at `sdmc:/nx.js/`), instead of a self-contained ~40 MB NRO. Pass `--fat` (or set `NXJS_FAT=1`) to embed the runtime as before. `--slim` / `NXJS_SLIM=1` are still accepted as no-ops. `create-nxjs-app` adds `--fat` to the generated `nro` script when the "Fat" packaging option is chosen. ([#364](https://github.com/TooTallNate/nx.js/pull/364))

### Minor Changes

- feat: slim app packaging via `nxjs-nro --slim` — builds a tiny launcher NRO (a few hundred KB) instead of embedding the full ~40 MB runtime; at boot it chainloads a shared runtime installed at `sdmc:/nx.js/nxjs-v<version>.nro`, selected by the `[runtime] version` semver requirement in the app's `romfs/nxjs.ini` (defaulting to caret-on-major). `create-nxjs-app` now prompts to package an app as slim or fat. ([#360](https://github.com/TooTallNate/nx.js/pull/360))

### Patch Changes

- fix: `Switch.Application.self` now resolves to the launched app (not the shared runtime) in slim packaging modes. It previously keyed off `$.argv[0]`, which for a slim NRO/NSP is the shared runtime NRO, so `self.name` reported `"nx.js"` instead of the app. The runtime now exposes `$.selfNroPath` (the app's `.nro` path for standalone/slim NRO apps, or `null` for installed titles so `self` resolves via the process's `ProgramId`), and the slim bootstrap launcher's NACP carries the proper author + title id so a slim app's `Application.self` (name/author/version/id) matches the fat build. Verified on-device across all four modes (fat/slim × NRO/NSP). ([#366](https://github.com/TooTallNate/nx.js/pull/366))

- fix: the slim bootstrap launcher (`bootstrap.nro`) now embeds the nx.js default icon (the same `icon.jpg` as `nxjs.nro`) instead of libnx's default, so slim apps without their own `icon.jpg` show the nx.js icon in the homebrew menu. ([#363](https://github.com/TooTallNate/nx.js/pull/363))

- feat: slim NSP packaging. `nxjs-nsp` now builds a **slim** NSP by default — its exefs `main` is a tiny forwarder (a patched nx-hbloader) that chainloads the shared runtime NRO from `sdmc:/nx.js/` (selected by the `[runtime] version` requirement in the app's `romfs/nxjs.ini`, default caret-on-major) and mounts the installed title's own RomFS (the app) into it — instead of embedding the full ~21 MB runtime NSO per title. Pass `--fat` (or `NXJS_FAT=1`) for a self-contained NSP. The runtime gained an `argv[1] == "nsp:"` entrypoint that mounts the app via `romfsMountFromCurrentProcess`. The `bootstrap/` launcher sources were reorganized into shared logic + `launcher-nro/` and `launcher-nsp/`; `@nx.js/nro`'s slim base path moved accordingly. `create-nxjs-app` flags both the `nro` and `nsp` scripts for the Fat packaging choice. ([#365](https://github.com/TooTallNate/nx.js/pull/365))

## 1.0.0-beta.1

## 1.0.0-beta.0

## 0.0.70

## 0.0.69

## 0.0.68

## 0.0.67

## 0.0.66

## 0.0.65

### Patch Changes

- Fix build issues related to package version updates ([#180](https://github.com/TooTallNate/nx.js/pull/180))

## 0.0.64

## 0.0.63

## 0.0.62

## 0.0.61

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

- Update "@tootallnate/nro" to v0.1.1 ([`1316c7866ba90bc44316a9ab0fd57c5ac76a868c`](https://github.com/TooTallNate/nx.js/commit/1316c7866ba90bc44316a9ab0fd57c5ac76a868c))

- Update "terminal-image" to v3.0.0 ([`1a68790a39428ac48599073cf68f13feb783211b`](https://github.com/TooTallNate/nx.js/commit/1a68790a39428ac48599073cf68f13feb783211b))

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

- Print logo JPEG image size ([`471ad673336325860fed605300eec07c6de372ae`](https://github.com/TooTallNate/nx.js/commit/471ad673336325860fed605300eec07c6de372ae))

## 0.0.36

### Patch Changes

- Ensure `runtime.js.map` file is uploaded in CI ([`e14ed3588db54eb7e0a906aae896fd90e4b3ae21`](https://github.com/TooTallNate/nx.js/commit/e14ed3588db54eb7e0a906aae896fd90e4b3ae21))

## 0.0.35

## 0.0.34

## 0.0.33

### Patch Changes

- Rename `nxjs-pack` to `@nx.js/nro` ([`c9c3e15c6f9532c49211acd09886b0e468f93b42`](https://github.com/TooTallNate/nx.js/commit/c9c3e15c6f9532c49211acd09886b0e468f93b42))

- Render app icon in the terminal ([`3ac5b4d01dc85584f3ae90bf5529d78851af775f`](https://github.com/TooTallNate/nx.js/commit/3ac5b4d01dc85584f3ae90bf5529d78851af775f))

- Add `@nx.js/patch-nacp` package ([`a79ded8f5a2e242521c30cde71bdc381528b03d1`](https://github.com/TooTallNate/nx.js/commit/a79ded8f5a2e242521c30cde71bdc381528b03d1))

- Updated dependencies [[`a79ded8f5a2e242521c30cde71bdc381528b03d1`](https://github.com/TooTallNate/nx.js/commit/a79ded8f5a2e242521c30cde71bdc381528b03d1)]:
  - @nx.js/patch-nacp@0.0.1

## 0.0.32

## 0.0.31

### Patch Changes

- Link package version to `nxjs-runtime` version ([`6e502b2f77ad819b19acfdfaa7394e607ce2f913`](https://github.com/TooTallNate/nx.js/commit/6e502b2f77ad819b19acfdfaa7394e607ce2f913))

## 0.0.28

### Patch Changes

- Pad the printed Title ID to 16 characters ([`741c91cc866e8e4af7c198e3ac4d195921f8df38`](https://github.com/TooTallNate/nx.js/commit/741c91cc866e8e4af7c198e3ac4d195921f8df38))

## 0.0.27

### Patch Changes

- Inject the `titleId` property from `package.json` into the packed NRO file ([`553231b87558f86eaa1a52c0eded6ce4d4031aee`](https://github.com/TooTallNate/nx.js/commit/553231b87558f86eaa1a52c0eded6ce4d4031aee))

- Add `.nacp` file to RomFS for usage with `localStorage` ([`9f0375db5870c9cf6f46bba4f138181edd3c8c1f`](https://github.com/TooTallNate/nx.js/commit/9f0375db5870c9cf6f46bba4f138181edd3c8c1f))

## 0.0.26

### Patch Changes

- Use the root-level `nxjs.nro` file when packing within the monorepo ([`b1c8c4c14858b5cded890e79479932b78686ddf1`](https://github.com/TooTallNate/nx.js/commit/b1c8c4c14858b5cded890e79479932b78686ddf1))

## 0.0.25

## 0.0.24

## 0.0.23

## 0.0.22

## 0.0.21

## 0.0.20

## 0.0.19

## 0.0.18

## 0.0.17

### Patch Changes

- Update `typescript` to v5.2.2 ([`7e03f10`](https://github.com/TooTallNate/nx.js/commit/7e03f10787a30087d40509fef563c1349bb9b860))

## 0.0.16

### Patch Changes

- Don't crash if there is no `romfs` directory ([`38b2129`](https://github.com/TooTallNate/nx.js/commit/38b212947896d0acf9d9bcaaf697bf9eb1a0858d))

## 0.0.15

### Patch Changes

- Add initial `nxjs-pack` command ([#11](https://github.com/TooTallNate/nx.js/pull/11))

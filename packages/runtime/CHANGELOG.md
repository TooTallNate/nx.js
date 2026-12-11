# @nx.js/runtime

## 1.0.0-beta.8

### Patch Changes

- fix: ship the bundled `@nx.js/inspect` fixes in `runtime.js`. `console.log()` and `inspect()` no longer print a repeated (non-circular) reference as `[Circular *n]`, and invalid `Date` objects print `Invalid Date` instead of throwing. ([#432](https://github.com/TooTallNate/nx.js/pull/432))

## 1.0.0-beta.7

### Patch Changes

- fix: aborting a `fetch()` no longer throws when body streams are locked ([#420](https://github.com/TooTallNate/nx.js/pull/420))

- fix: register the global `addEventListener` wrapper so keyboard events are delivered ([#419](https://github.com/TooTallNate/nx.js/pull/419))

- fix: `measureText()` now reports vertical `TextMetrics` fields instead of zero ([#414](https://github.com/TooTallNate/nx.js/pull/414))

- fix: `Socket#close()` no longer surfaces unhandled rejections on already-errored sockets ([#421](https://github.com/TooTallNate/nx.js/pull/421))

- fix: close the inline software keyboard applet at runtime teardown to prevent leaking sessions ([#423](https://github.com/TooTallNate/nx.js/pull/423))

- fix: reset the inline software keyboard cursor before each `show()` and allow clearing text ([#422](https://github.com/TooTallNate/nx.js/pull/422))

- fix: `navigator.userAgent` no longer throws when the application's NACP cannot be read ([#415](https://github.com/TooTallNate/nx.js/pull/415))

## 1.0.0-beta.6

### Patch Changes

- fix: cross-context canvas font size leakage — re-pin the shared FT_Face char_size at the start of `fillText()`, `strokeText()`, and `measureText()` ([#406](https://github.com/TooTallNate/nx.js/pull/406))

- feat: `Image`, `Audio`, and `Video` now resolve `globalThis.fetch` at call time, so embedder-installed `fetch` wrappers (e.g. custom URL schemes) are honored for `src` loads ([#404](https://github.com/TooTallNate/nx.js/pull/404))

- fix: `Video.play()` no longer rejects with `InvalidStateError` when called before `loadedmetadata` — playback is queued and the returned promise resolves once it actually begins, matching `HTMLMediaElement.play()`. A pending `play()` is rejected with `AbortError` by `pause()` or a superseding load, and with `NotSupportedError` on load failure ([#412](https://github.com/TooTallNate/nx.js/pull/412))

- fix: install WebGL2 `GL_CONSTANTS` with a single bulk `Object.defineProperties()` call per target instead of ~740 sequential `Object.defineProperty()` calls at module scope ([#405](https://github.com/TooTallNate/nx.js/pull/405))

## 1.0.0-beta.5

### Patch Changes

- fix: run emergency native teardown before V8 fatal/OOM exits so applet-mode homebrew does not leave hbmenu or bsdsocket corrupted ([#399](https://github.com/TooTallNate/nx.js/pull/399))

- fix: `fetch(new Request(url))` no longer throws "Body not allowed for GET or HEAD requests" ([#403](https://github.com/TooTallNate/nx.js/pull/403))

  When a bodyless `GET`/`HEAD` `Request` was passed back into the `Request`
  constructor (as `fetch()` does internally), the input `Request` object was
  treated as the body before extraction, so the GET/HEAD body guard saw the
  (always-truthy) wrapper object and wrongly threw. The guard now unwraps the
  real body from an input `Request`/`Body` before checking it.

## 1.0.0-beta.4

### Minor Changes

- perf: fast native fused read+decompress for `file.stream().pipeThrough(DecompressionStream)` ([#392](https://github.com/TooTallNate/nx.js/pull/392))

  Streaming a file through a `DecompressionStream` —
  `Switch.file(path).stream().pipeThrough(new DecompressionStream('zstd'))`, the
  pattern an NSZ/NSP installer uses — was dramatically slow (~0.6 MB/s on-device)
  and, in the memory-constrained applet regime, could exhaust the native heap and
  crash. The cost was per-chunk overhead: every chunk meant a separate `$.fread`
  thread-pool dispatch, a separate `$.decompressWrite` dispatch, the
  web-streams-polyfill pipe's ~10 promises, and several fresh `ArrayBuffer`s,
  plus the decoder's realloc-grow spikes.

  - New native **fused read+decompress** op: opens the file once and, per pull,
    reads a chunk AND decompresses it into a fixed reused buffer in the _same_
    thread-pool dispatch — no polyfill pipe, no per-chunk read/decompress split,
    no realloc spikes. Supports all `DecompressionStream` formats (zstd, gzip,
    deflate, deflate-raw).
  - The `file.stream().pipeThrough(new DecompressionStream(...))` pattern detects
    this combination and routes to the fused path **transparently** — no app
    code change. Any other source/transform pair keeps the existing behavior.
  - Per-pull output size and `FsFile.stream()`'s default chunk size are gated by
    memory regime (larger in the application regime, conservative in applet) so
    the win is safe in both.

  Measured on-device with a 595 MB NSZ decompression (`file → zstd → AES-CTR →
sink`):

  - Application regime: **~1030s → ~21s** (~28 MB/s, ~49×) — at parity with the
    native DBI installer.
  - Applet regime: completes in **~120s** (was ~1030s after the prior OOM fix),
    staying within the native-heap budget.
  - Pure decompression (no AES, e.g. gzip `fetch().body`): **~10 MB/s** in applet
    (~16× the previous 64 KiB-chunk path).

- feat: `Gamepad.id` now reports the controller's real hardware identity. On firmware 5.0.0+ it is the device name plus the controller's serial number (e.g. `"Nintendo Switch Pro Controller (XAW10012345678)"`), queried from the `hid:sys` service. The serial is resolved lazily and cached — it is never read on the input-polling hot path, and is invalidated only when a controller connects or disconnects. When the serial is unavailable (older firmware, no serial, or a system error) `id` falls back to the previous unique-per-slot `"switch-gamepad-<index>"` string. ([#374](https://github.com/TooTallNate/nx.js/pull/374))

  Additionally, the global `gamepadconnected` and `gamepaddisconnected` events now fire when controllers are connected to or disconnected from the system (previously the `GamepadEvent` type existed but was never dispatched).

- feat: WebGL2 rendering context for the screen canvas (`screen.getContext('webgl2')`), backed by a real OpenGL ES 3 context (EGL + Mesa/nouveau) on the Switch GPU. Implements the WebGL2 core API surface (shaders, buffers, VAOs, textures, framebuffers, uniforms, queries, samplers, sync objects, transform feedback, uniform buffers, instanced drawing), the standard `WebGL*` object classes, and the full WebGL enum constant set. The `"webgl"` (WebGL 1) context id and WebGL extensions are not implemented. ([#390](https://github.com/TooTallNate/nx.js/pull/390))

- feat: configurable libuv worker thread pool via `[threadpool]` in `nxjs.ini`, with applet-safe defaults ([#386](https://github.com/TooTallNate/nx.js/pull/386))

  The libuv worker pool (which services every async native op — fs, crypto,
  compression, image decode, dns) previously initialized lazily with upstream
  defaults of 4 threads × 8 MiB stacks. In applet mode that 32 MiB commit could
  not be satisfied next to the JIT code arena, so the **first async operation
  hard-aborted the process** (skipping the applet exit handshake and
  destabilizing the system until reboot).

  - New `[threadpool]` section in `nxjs.ini`: `size` (worker count) and
    `stack_size` (per-worker stack, 256 KiB floor / 32 MiB cap). Defaults:
    2 workers × 1 MiB in applet mode, 4 × 1 MiB in application mode. Effective
    values are exposed on `$.config.threadpool`. Requires `switch-libuv`
    ≥ 1.52.1-3 (adds the `UV_THREADPOOL_STACK_SIZE` env var).
  - Native-heap back-pressure for high-rate async allocators: after each async
    op, if the native malloc heap is running low the runtime fires a V8
    `MemoryPressureNotification(kCritical)` to reclaim unreferenced external
    `ArrayBuffer` backing stores. Without it, a tight async loop (e.g. reading a
    `DecompressionStream` chunk by chunk) let external buffers pile up faster
    than V8's GC scheduled around its tiny managed heap, exhausting the
    ~30 MiB free applet native heap in seconds. Verified on-device: a full
    594 MB streaming zstd decompression that previously OOM'd at ~8 MB now runs
    to completion in applet mode.
  - Async after-work callbacks no longer crash when they fire during teardown
    (e.g. `Switch.exit()` / HOME pressed mid-operation): the callback captures
    the queuing context and falls back to it (or drops the result) instead of
    entering an empty `v8::Context` (a Data Abort at 0x0 in `Context::Enter()`).
  - Applet+JIT memory reserve raised 64 → 96 MiB (V8 max heap ~41 MiB) for the
    opt-in `[v8] jit = on` applet case (the default applet regime is jitless).
  - V8 fatal errors / OOMs now log diagnostics to `nxjs-debug.log` and exit
    cleanly back to hbmenu instead of aborting (which poisoned the system in
    applet mode).
  - `Switch.memoryUsage()` gains `externalMemory` and `nativeHeapTotal` /
    `nativeHeapArena` / `nativeHeapUsed` / `nativeHeapFree` (newlib mallinfo)
    fields for diagnosing native memory pressure.

- feat: add the `Video` element for video playback, backed by a new FFmpeg media pipeline ([#382](https://github.com/TooTallNate/nx.js/pull/382))

  `new Video()` provides an `HTMLVideoElement`-like API (since nx.js has no DOM,
  the app explicitly draws each frame via `ctx.drawImage(video, …)`, like
  rendering a `<video>` onto a `<canvas>`). Supports any container/codec FFmpeg
  software-decodes (WebM VP8/VP9, MP4/MKV H.264/H.265, AV1, …), with audio
  tracks played through the Web Audio engine and A/V sync slaved to the audio
  clock. Includes keyframe seeking, gapless looping, and
  `getVideoPlaybackQuality()`.

  `decodeAudioData()` and the `Audio` element are now also backed by FFmpeg
  (replacing the vendored dr_mp3/dr_wav/stb_vorbis decoders), so every
  FFmpeg-supported audio format works: MP3, WAV, OGG Vorbis, Opus, FLAC,
  AAC/M4A, and more.

- feat: implement the Web Audio API (`AudioContext`, `OfflineAudioContext`, `AudioBuffer`, `AudioBufferSourceNode`, `GainNode`, `StereoPannerNode`, `AudioParam` automation, `decodeAudioData()`) ([#381](https://github.com/TooTallNate/nx.js/pull/381))

  Audio is now processed by a native graph engine on a dedicated real-time render
  thread (128-frame quanta, like browsers), streamed to the Switch `audren`
  service via double-buffered wavebufs. The `Audio` element is re-implemented on
  top of the new engine.

- feat: implement the Web Bluetooth API (`navigator.bluetooth`) for BLE GATT client communication ([#383](https://github.com/TooTallNate/nx.js/pull/383))

  `requestDevice()`, `BluetoothDevice`, `BluetoothRemoteGATTServer` /
  `Service` / `Characteristic`, `BluetoothCharacteristicProperties`, and
  `BluetoothUUID` — backed by the Switch's application-facing `btm.u` + `bt`
  services. Supports service-UUID-based scanning, GATT discovery, reads,
  writes (with/without response), notifications (with automatic CCCD writes),
  browser-style ATT MTU negotiation, `gattserverdisconnected` events, and an
  nx.js `deviceId` extension for connecting to devices by known address
  (including devices that advertise no service UUIDs).

  Verified end-to-end on real hardware by printing a label on a Niimbot D11
  label printer using the same Web Bluetooth code paths as a Chrome web app.

- feat: implement initial WebUSB support (`navigator.usb`) backed by libnx `usb:hs` ([#397](https://github.com/TooTallNate/nx.js/pull/397))

  Includes USB device discovery by descriptor filters, opening/closing devices,
  claiming interfaces, bulk `transferIn()` / `transferOut()`, control
  `controlTransferIn()`, and device reset. Adds a `webusb-rcm` example that sends
  fusee/hekate-style RCM payloads to a v1 Nintendo Switch in RCM mode.

### Patch Changes

- fix: prevent `AmbientLightSensor.start()` from leaking timers when called multiple times. `start()` is now a no-op while already active, and `stop()` resets the timeout handle so `activated` correctly returns `false` afterward. ([#395](https://github.com/TooTallNate/nx.js/pull/395))

- fix: `atob()` and `btoa()` now operate on binary strings (Latin-1, one byte per character) per the WHATWG spec, instead of round-tripping through UTF-8. Previously `btoa()` UTF-8-encoded its input (so a character like `\xff` became two bytes), and `atob()` decoded the bytes as UTF-8 (mangling any byte ≥ 0x80 into U+FFFD), which broke using `atob()` to recover raw bytes — e.g. a base64 decoder built on `atob()` failed for any byte over 127. Now every byte value 0–255 round-trips through `btoa()`/`atob()`, `btoa()` throws `InvalidCharacterError` for characters above 0xFF, and both throw a DOMException-named `InvalidCharacterError` on bad input (matching Chrome). `atob()` also implements the WHATWG forgiving-base64 decode directly (strips ASCII whitespace, accepts unpadded input, rejects `length % 4 == 1`) instead of the stricter mbedtls decoder. Adds conformance tests verified against Chrome (40 assertions, identical in both engines). ([#376](https://github.com/TooTallNate/nx.js/pull/376))

- fix: accept duck-typed `BufferSource` objects (e.g. `ArrayBufferStruct`) in native APIs ([#393](https://github.com/TooTallNate/nx.js/pull/393))

  `NX_GetBufferSource` — used by every native API that takes a `BufferSource`
  (service IPC dispatch, crypto, compression, fs, image, …) — only handled real
  `ArrayBuffer` / `ArrayBufferView` values after the V8 migration. It dropped the
  QuickJS-era fallback that duck-typed any object exposing
  `{ buffer, byteOffset, byteLength }`.

  `@nx.js/util`'s `ArrayBufferStruct` (used pervasively by `@nx.js/ncm`,
  `@nx.js/install-title`, and others to describe IPC structs) is a plain JS class
  that only _implements_ the `ArrayBufferView` shape — it is not a real V8
  `ArrayBufferView`. So passing one silently read as a null/empty buffer, which
  produced malformed service requests that the kernel rejected by closing the
  session (`KernelError_ConnectionClosed`, `2001-0123`). This broke, among other
  things, NCM content-storage commands (`deletePlaceHolder`, `register`, `has`,
  …) and therefore title installation.

  Restored the duck-typed fallback (honoring `byteOffset`/`byteLength`, clamped to
  the backing buffer). Verified on-device: a full NSZ title install now completes
  and the title appears on the HOME menu.

- fix: `drawImage()` type confusion between wrapped Canvas and Image sources ([#384](https://github.com/TooTallNate/nx.js/pull/384))

  All wrapped native objects share one ObjectTemplate, so `drawImage()`
  duck-typed every source as an `nx_image_t` — a canvas source aliased its
  `surface_dirty`/`gpu` flags with the image's `cached_sk_image` slot, turning
  a bool into a dereferenced pointer (a crash in the console present path,
  which draws the terminal canvas every frame in console-only apps). Both
  structs now carry a leading magic discriminator validated by
  `nx_get_image()`/`nx_get_canvas()`, and canvas sources are drawn through the
  proper `SkSurface::makeImageSnapshot()` path (which keeps a stable SkImage
  identity while the surface is unchanged, so the GPU texture cache stays
  effective).

- fix: `console.canvas` now keeps updating after an app takes over the screen with `screen.getContext('2d')`. Previously, once the app owned the screen the runtime stopped rendering the console terminal, so an app compositing `console.canvas` itself (e.g. `ctx.drawImage(console.canvas, ...)`) — especially when it cached the canvas reference once — saw it frozen at the last auto-presented frame. The per-frame present now still renders the terminal (without blitting it) while the app owns the screen, and accessing `console.canvas` renders any pending output on demand, so composited console output stays live. ([#372](https://github.com/TooTallNate/nx.js/pull/372))

- perf: stop re-rendering the on-screen console every frame once an app owns the screen, unless the app has read `console.canvas`. After `Screen.getContext('2d')` the per-frame `presentConsole()` re-rasterized the entire (now invisible) console text canvas any frame that `console.*` output had marked it dirty — an app logging every frame (e.g. per-tick telemetry) paid that cost every frame for pixels nobody sees. Apps that composite the console themselves are unaffected: reading `console.canvas` (even once, cached) marks the console as observed, and the per-frame render then continues exactly as before so a cached canvas reference stays live. ([#378](https://github.com/TooTallNate/nx.js/pull/378))

- fix: set `eglSwapInterval(1)` on the GPU screen surface so presentation locks to one buffer-swap per vblank (at whatever rate the display refreshes). Previously no interval was set, leaving the driver default undefined. Also: `eglMakeCurrent` failure during GPU screen init is now detected and fails over to the raster path (it was previously unchecked, so later GL/Ganesh setup could proceed against no current context), and an `eglSwapInterval` failure is logged but non-fatal. ([#379](https://github.com/TooTallNate/nx.js/pull/379))

- fix: memoize the wrapped `SkImage` for decoded images so repeat `drawImage()` of the same source no longer re-uploads its pixels to the GPU every call. Previously each `drawImage(image, …)` rebuilt a fresh `SkImage` from the raw pixels, giving every call a new image identity that defeated Ganesh's GPU texture cache (a full source re-upload per draw — measured ~8 ms for a 1024² source, ~25 ms for 2048², regardless of destination size), and at high draw counts (e.g. ~10k tiles/frame) the per-call pixel copy also exhausted the single-threaded GC. The `SkImage` is now built once and cached on the image (a stable identity Ganesh can cache the upload for), released when the image is freed, and invalidated when its pixels are written in place (e.g. IR-camera updates). ([#373](https://github.com/TooTallNate/nx.js/pull/373))

- fix: default to the jitless interpreter in the applet regime again (`[v8] jit = auto`). The JIT's 64 MiB code-range minimum is dual-mapped by libnx jitCreate to ~128 MiB of real memory — a third of the applet grant — leaving so little slack that the console's canvas terminal (and other multi-MiB allocations) degrade or fail. Jitless keeps the full canvas-terminal experience reliably working in applet mode; apps that want JIT performance there can opt in with `[v8] jit = on`. Application mode is unchanged (full JIT). ([#389](https://github.com/TooTallNate/nx.js/pull/389))

- feat: new `[renderer] gpu_cache` nxjs.ini key to set the Ganesh GPU resource-cache budget (MiB). Skia's own default is ~96 MiB; a texture-heavy app whose per-frame working set exceeds that thrashes the cache (LRU-evict + re-upload of textures still needed the next frame). Values: `auto` (default — 512 MiB in full-memory Application mode, Skia default in tight-RAM applet mode so a big cache cannot starve Mesa), `default` (always Skia default), or an explicit MiB number (0-4096). ([#380](https://github.com/TooTallNate/nx.js/pull/380))

- fix: harden display bring-up and large allocations against the applet memory cliff. The applet regime (~380 MiB grant) leaves little slack once V8 + the runtime are up, yet the raster framebuffer needs ~11.2 MiB at init time. This pre-funds the display path (a process-lifetime nvdrv reference taken at boot to avoid an nvservices hang in the nvdrv close→reopen, plus a ~12 MiB "display parachute" released right before `framebufferCreate`), checks the `framebufferCreate`/`framebufferMakeLinear` results (black-screen fallback instead of a `memcpy(NULL)` crash), and switches `getSystemFont`/`getImageData` to checked allocations + `ArrayBuffer::NewBackingStore` so an out-of-memory condition throws a catchable error instead of fatally aborting the process (the console then gracefully falls back to the libnx PrintConsole). ([#388](https://github.com/TooTallNate/nx.js/pull/388))

## 1.0.0-beta.3

### Minor Changes

- feat: enable the V8 JIT by default in applet mode too. Previously applet mode (the low-memory regime) ran the jitless interpreter; it now runs full JIT in both regimes, which substantially speeds up JS execution in applet mode. This is safe now that the JIT code-arena headroom is regime-gated (applet reserves the 64 MiB code-range minimum, leaving room for the heap/canvas/sockets) — verified stable across the example apps on-device in applet mode. Applet mode still uses CPU raster rendering (chosen independently of JIT). Force the interpreter with `[v8] jit = off` in `nxjs.ini`. ([#369](https://github.com/TooTallNate/nx.js/pull/369))

  WebAssembly, which needs extra JIT code-arena headroom that applet mode can't afford by default, now fails fast with an explicit, actionable error (pointing at `[v8] wasm = on` / `code_headroom_mb`) instead of a cryptic `CompileError` or crash when used without that headroom (or when JIT is disabled). It works out of the box in application mode.

### Patch Changes

- fix: forcing full V8 JIT in applet mode (`[v8] jit = on` in `nxjs.ini`) no longer crashes with a "Fatal OOM: Zone". The JIT memory reserve was a fixed 180 MiB — an application-mode figure dominated by the GPU/Mesa stack — which underflowed the applet regime's ~137 MiB of free RAM and collapsed the V8 heap to the 32 MiB floor, far too small for the JIT/WebAssembly compiler. The reserve is now regime-aware: applet mode (no GPU; raster) reserves only the 64 MiB JIT code range plus headroom, leaving a usable (~70+ MiB) heap, so full JIT — and therefore WebAssembly, which requires a code-generation backend — works in applet mode. ([#369](https://github.com/TooTallNate/nx.js/pull/369))

- fix: `CanvasRenderingContext2D.clip(path)` now honors a `Path2D` argument. Previously `clip()` always clipped against the context's current path and treated its first argument only as the fill rule, so `clip(path)` / `clip(path, fillRule)` had no clipping effect (drawing outside the Path2D was not clipped). It now clips against the supplied `Path2D` (baked through the current transform, like `fill(path)`), without disturbing the context's current path, and applies the optional `evenodd`/`nonzero` fill rule. ([#368](https://github.com/TooTallNate/nx.js/pull/368))

## 1.0.0-beta.2

### Minor Changes

- feat: support an explicit entrypoint via `argv[1]` — launch the nx.js runtime with a `.js` file (run directly) or an app `.nro` (its embedded RomFS is mounted as `romfs:` and `romfs:/main.js` is run). The runtime's own files are now mounted under `nxjs:` so `romfs:` always refers to the app. This is the foundation for a thin "bootstrap" launcher that keeps a single shared nx.js runtime on the SD card. ([#355](https://github.com/TooTallNate/nx.js/pull/355))

- feat: canvas-backed `console` — `console.log`/`warn`/`error` now render to the screen via a headless xterm.js terminal drawn with Canvas2D in the bundled Geist Mono font (ANSI colors, UTF-8, scrollback with `console.scrollUp`/`scrollDown` + touch-drag, plus `console.canvas` and isolated `new Console()` instances), falling back to the native libnx console when no font/display is available; this also fixes the GPU-mode `console.log` crash (it no longer tears down EGL). The on-screen "Runtime initialization failed" message now shows the underlying error + stack. ([#357](https://github.com/TooTallNate/nx.js/pull/357))

- feat: configurable on-screen `console` — `Console` now accepts terminal styling options (theme colors, `fontSize`, `lineHeight`, `scrollback`, `cursorStyle`, `cursorOpacity`) via its constructor, and the global `console` exposes a settable `console.options` to apply them before the first log (the terminal is created lazily). The console can also be themed **declaratively** via a `[console]` section in `nxjs.ini` (`font_size`, `cursor_style`, `background`/`foreground`/`cursor`, and the full `black`..`bright_white` ANSI palette), exposed on `$.config.console`; the global console seeds its options from it (an explicit `console.options =` assignment overrides). The canvas terminal renderer now honors the **full** xterm ANSI palette (`black`..`brightWhite`, not just `background`/`foreground`/`cursor`) and supports `block`/`underline`/`bar` cursor styles. Also fixes thin background seams between cells by snapping the monospace cell advance to a whole pixel. ([#367](https://github.com/TooTallNate/nx.js/pull/367))

- feat: native ES module `import` resolution — the runtime now resolves static `import` and filesystem `await import()` against `romfs:`/`sdmc:`/`nxjs:` (relative and absolute-URL specifiers; bare specifiers throw), with a module cache for referential stability/cycles and correct per-module `import.meta.url`/`import.meta.main`. Top-level await is supported. Enables unbundled multi-file apps and app-level lazy loading (JSON/asset and remote `http(s):`/`data:` imports are not yet supported). ([#356](https://github.com/TooTallNate/nx.js/pull/356))

- feat: optional `nxjs.ini` config file (read next to the entrypoint, before V8 init) lets an app override V8 JIT mode + flags (`[v8] jit/flags`), the V8 heap limit (`[memory] heap_limit`, clamped to what fits), the renderer (`[renderer] mode = auto|cpu|gpu`), and the libnx socket config (`[socket]` fields incl. `service_type`); effective values are exposed on `$.config`, and any value that can't be honored is logged to `nxjs-debug.log` with the reason. ([#359](https://github.com/TooTallNate/nx.js/pull/359))

- feat: slim NSP packaging. `nxjs-nsp` now builds a **slim** NSP by default — its exefs `main` is a tiny forwarder (a patched nx-hbloader) that chainloads the shared runtime NRO from `sdmc:/nx.js/` (selected by the `[runtime] version` requirement in the app's `romfs/nxjs.ini`, default caret-on-major) and mounts the installed title's own RomFS (the app) into it — instead of embedding the full ~21 MB runtime NSO per title. Pass `--fat` (or `NXJS_FAT=1`) for a self-contained NSP. The runtime gained an `argv[1] == "nsp:"` entrypoint that mounts the app via `romfsMountFromCurrentProcess`. The `bootstrap/` launcher sources were reorganized into shared logic + `launcher-nro/` and `launcher-nsp/`; `@nx.js/nro`'s slim base path moved accordingly. `create-nxjs-app` flags both the `nro` and `nsp` scripts for the Fat packaging choice. ([#365](https://github.com/TooTallNate/nx.js/pull/365))

### Patch Changes

- fix: `Switch.Application.self` now resolves to the launched app (not the shared runtime) in slim packaging modes. It previously keyed off `$.argv[0]`, which for a slim NRO/NSP is the shared runtime NRO, so `self.name` reported `"nx.js"` instead of the app. The runtime now exposes `$.selfNroPath` (the app's `.nro` path for standalone/slim NRO apps, or `null` for installed titles so `self` resolves via the process's `ProgramId`), and the slim bootstrap launcher's NACP carries the proper author + title id so a slim app's `Application.self` (name/author/version/id) matches the fat build. Verified on-device across all four modes (fat/slim × NRO/NSP). ([#366](https://github.com/TooTallNate/nx.js/pull/366))

- chore: clean up all C++ compile warnings — consume the `[[nodiscard]]` results of V8 `Maybe::To()`/`MaybeLocal::ToLocal()` in audio/crypto/service (defaulting on failure), replace a truncating `strncpy` with `snprintf`, value-initialize the `sk_sp`-containing font-face struct with placement-new instead of `memset`, and suppress unavoidable third-party header warnings (Skia's `clang::reinitializes` attribute, V8's `GetIsolate()` strict-aliasing type-pun). The device build is now warning-free. ([#361](https://github.com/TooTallNate/nx.js/pull/361))

- fix: the GPU screen renderer now blits the canvas into the EGL back buffer with `SkBlendMode::kSrc` instead of the default `kSrcOver`, so transparent/partially-transparent pixels fully replace the (double-buffered, stale) back buffer each frame instead of blending it through and looking additive — matching the CPU raster path. ([#358](https://github.com/TooTallNate/nx.js/pull/358))

- fix: size the V8 heap per memory regime — in application mode from the real committable arena (up to 512 MiB) instead of the misleading free-memory figure, and in applet mode from actual free RAM — so memory-heavy JS no longer fatally OOMs in application mode while applet mode stays correctly bounded. ([#353](https://github.com/TooTallNate/nx.js/pull/353))

## 1.0.0-beta.1

### Patch Changes

- fix: build the published runtime against switch-v8 15.0.243-6, which raises `String::kMaxLength` back to the full limit so JS bundles larger than 1 MiB can be compiled. ([#351](https://github.com/TooTallNate/nx.js/pull/351))

- fix: never hard-crash the console from native bindings — route data-driven failures (invalid-UTF-8 names, hostile getters, allocation failures) into catchable JS errors instead of aborting the process. ([#350](https://github.com/TooTallNate/nx.js/pull/350))

- fix: fail gracefully with a clear error instead of hard-crashing (V8 `OS::Abort`) when the entrypoint source exceeds V8's maximum string length. ([#349](https://github.com/TooTallNate/nx.js/pull/349))

## 1.0.0-beta.0

### Major Changes

- nx.js v1: re-platform the runtime onto V8 + libuv and Skia. ([#340](https://github.com/TooTallNate/nx.js/pull/340))

  This is the first v1 (beta) release. The JavaScript engine moves from QuickJS to
  **V8** (full JIT, driven by **libuv**), and the Canvas 2D backend moves from
  Cairo to **Skia**. These are deep, breaking changes to the runtime internals and
  native ABI, hence the major bump.

  Highlights:

  - **Engine: QuickJS → V8 + libuv.** Full JIT in application mode; jitless in
    applet mode. Memory is gated on the process memory grant (`TotalMemorySize`)
    so application mode correctly runs full JIT and applet mode runs jitless.

  - **Canvas 2D: Cairo → Skia.** The entire `CanvasRenderingContext2D`
    implementation — paths, transforms, paint state, text (HarfBuzz + Skia),
    shadows, gradients, images, `ImageData`, `isPointIn*`, and PNG/JPEG/WebP
    encode — now renders on Skia. Cairo and pixman are fully removed.
    `Switch.version` drops `cairo`/`pixman` and adds `skia` (the Skia milestone).

  - **GPU-accelerated screen.** The screen canvas is backed by a GPU `SkSurface`
    over the EGL window (Skia Ganesh GL), presented with `eglSwapBuffers`, with a
    raster + libnx-framebuffer fallback. The renderer is chosen per memory regime:
    GPU + 4× MSAA in application mode, raster in applet mode. Compositing uses a
    persistent surface (no double-buffer flicker), and the `+` button is routed
    through the JS frame handler so `preventDefault()` is honored.

  - **Correctness fixes** surfaced by the new V8 + Skia conformance harnesses:
    - `DOMException` is imported from the polyfill instead of the global, so
      esbuild no longer renames it to `DOMException2` and registers it under the
      wrong name (affected crypto, websocket, fetch, audio, performance,
      canvas-gradient, abort-controller).
    - `ctx.ellipse()` / `Path2D.ellipse()` fill correctly (the non-uniform scale
      was previously applied twice, collapsing the ellipse interior).
    - `roundRect()` renders all corners correctly via Skia's native `SkRRect`
      (a corner arc previously swept ~270° backwards, carving out a wedge).

  Validated on hardware in both memory regimes, and against Chrome via the
  TAP and pixel-diff canvas conformance test suites.

### Patch Changes

- fix: canvas paths now bake in the current transform at build time. Per the HTML Canvas spec, each path segment (`moveTo`, `lineTo`, `arc`, `arcTo`, `ellipse`, `rect`, `roundRect`, bezier/quadratic curves) captures the transform (CTM) in effect when it is added, independent of the transform when the path is later filled, stroked, clipped, or hit-tested. Previously the path was stored in user space and the CTM was applied only at draw time, so building a path under one transform and using it under another (e.g. `rect(); translate(); fill()`) drew in the wrong place and `isPointInPath`/`isPointInStroke` returned wrong results. Paths are now stored in device space; fill/clip draw under identity and stroke maps back through the transform so the pen still scales (matching Chrome). Adds `path-transform` conformance + image fixtures verified against Chrome. ([#344](https://github.com/TooTallNate/nx.js/pull/344))

- fix: reimplement `Path2D` natively on a Skia `SkPath`, which fixes `addPath(path, transform)` ignoring the `DOMMatrix` argument. ([#346](https://github.com/TooTallNate/nx.js/pull/346))

- fix: restore the global `queueMicrotask()` function (a native QuickJS builtin that was missing under V8), implemented via `Isolate::EnqueueMicrotask` with callback exceptions reported through the global `error` event. ([#348](https://github.com/TooTallNate/nx.js/pull/348))

- fix: right-size the socket transfer-memory pool and plug fd leaks on failed connects, `Socket.close()`, and failed WebSocket handshakes so concurrent `fetch()`/redirect/WebSocket workloads no longer fail with "No buffer space available" (ENOBUFS). ([#347](https://github.com/TooTallNate/nx.js/pull/347))

- fix: size each socket's read buffer to the configured `tcp_rx_buf_size` (and release it eagerly on close) so opening many sockets no longer exhausts the native ArrayBuffer pool in applet mode. ([#347](https://github.com/TooTallNate/nx.js/pull/347))

- fix: link the [ada](https://github.com/ada-url/ada) URL parser from the `switch-ada` portlib instead of vendoring its amalgamation, upgrading it from 2.9.2 to **3.4.4**. `Switch.version.ada` is now reported dynamically from ada's `ADA_VERSION` (was hard-coded). The upgrade fixes a URL parsing bug with surrogate / noncharacter code points in the path and query (a previously-skipped WHATWG URL test now passes). ([#342](https://github.com/TooTallNate/nx.js/pull/342))

## 0.0.70

### Patch Changes

- feat: add `Switch.memoryUsage()` — thin passthrough of QuickJS `JS_ComputeMemoryUsage()` ([#294](https://github.com/TooTallNate/nx.js/pull/294))

- docs: address documentation audit findings ([`8ccae5e`](https://github.com/TooTallNate/nx.js/commit/8ccae5eb220c490b590be41c15747676efbe88be))

  - Fix Save Data concept example to use the synchronous `Switch.readFileSync` /
    `Switch.writeFileSync` APIs (the previous example referenced a non-existent
    `Switch.writeFile`).
  - Add a `/runtime/concepts` index page so the Concepts section header in the
    sidebar no longer 404s.
  - Backfill TSDoc descriptions on `SaveData` properties, `RequestInit` fields
    (with explicit honored / ignored notes for the Switch runtime), and the
    `Versions` interface.
  - Convert the libnx-style `///<` and `/* … */` comments throughout
    `@nx.js/constants` (`FsSaveDataType`, `FsSaveDataSpaceId`, `Button`,
    `HidNpadButton`, `AppletType`, `OperationMode`, errno constants, etc.) to
    TSDoc so the auto-generated reference renders meaningful descriptions
    instead of `-`.
  - Fix `kluer` → `kleur` typo on the Console rendering page.

- Add async `Switch.mkdir()` function for non-blocking directory creation ([#333](https://github.com/TooTallNate/nx.js/pull/333))

- Add async `Switch.readDir()` returning an `AsyncIterable<Switch.DirEntry>` for streaming directory listing ([#337](https://github.com/TooTallNate/nx.js/pull/337))

- Add async `Switch.writeFile()` function for non-blocking file writes ([#332](https://github.com/TooTallNate/nx.js/pull/332))

## 0.0.69

### Patch Changes

- Add `Switch.version.pixman` to expose the pixman library version ([`a638b77`](https://github.com/TooTallNate/nx.js/commit/a638b7780d5048f6e1b996fa299601cb640d7220))

- Fix `Blob` constructor to lowercase the `type` option per the W3C FileAPI spec. Fix `File.lastModified` to use `Date.now()` as default instead of unnecessary `new Date()` conversion. ([#284](https://github.com/TooTallNate/nx.js/pull/284))

- Add Canvas 2D shadow support (`shadowBlur`, `shadowColor`, `shadowOffsetX`, `shadowOffsetY`) ([#255](https://github.com/TooTallNate/nx.js/pull/255))

- feat: implement `toDataURL()` and `toBlob()` on Canvas, and `convertToBlob()` on OffscreenCanvas ([#256](https://github.com/TooTallNate/nx.js/pull/256))

- Add `%i` (integer) and `%f` (float) format specifiers to console, and apply group indentation to `log`, `warn`, `error`, `debug`, and `trace` methods ([#306](https://github.com/TooTallNate/nx.js/pull/306))

- Fix EventTarget/Event spec conformance gaps: ([#285](https://github.com/TooTallNate/nx.js/pull/285))

  - `stopImmediatePropagation()` now works (sets flag checked by `dispatchEvent`)
  - `stopPropagation()` is now a no-op instead of throwing
  - `composedPath()` returns `[target]` instead of throwing
  - `initEvent()` performs basic re-initialization instead of throwing
  - `timeStamp` is set to `performance.now()` at event creation time
  - `composed` option from `EventInit` is now respected
  - `signal` option on `addEventListener` auto-removes listener when aborted

- Fix AbortController/AbortSignal spec conformance: default abort reason is now a `DOMException` with name `"AbortError"`, and implement `AbortSignal.abort()`, `AbortSignal.timeout()`, and `AbortSignal.any()` static methods. ([#283](https://github.com/TooTallNate/nx.js/pull/283))

- fix: clone AES contexts per-operation in async crypto workers to prevent thread-unsafe sharing ([#253](https://github.com/TooTallNate/nx.js/pull/253))

- Fix Body mixin spec conformance issues: ([#286](https://github.com/TooTallNate/nx.js/pull/286))

  - Throw `TypeError` when body is consumed more than once (`bodyUsed` check in all consumption methods)
  - Make `bodyUsed` reflect stream disturbance (returns `true` when body stream is locked)
  - Fix `bufferSourceToArrayBuffer` slice offset bug for TypedArrays with non-zero `byteOffset`
  - Fix FormData serialization: multipart boundary delimiters now correctly use `--` prefix per RFC 2046
  - Fix FormData parsing: search for `--boundary` delimiter instead of raw boundary string

- fix: add overflow checks to canvas and image buffer allocations ([#246](https://github.com/TooTallNate/nx.js/pull/246))

- fix: roundRect scaling bug, font_string leak, and finalizer null-check ([#248](https://github.com/TooTallNate/nx.js/pull/248))

- fix: prevent segfault when using CanvasRenderingContext2D text methods after resizing OffscreenCanvas ([#319](https://github.com/TooTallNate/nx.js/pull/319))

- Add missing standard `console` methods (`assert`, `count`, `countReset`, `dir`, `dirxml`, `group`, `groupCollapsed`, `groupEnd`, `table`, `time`, `timeEnd`, `timeLog`, `clear`, `info`) and fix `crypto.randomUUID()` to only allocate 16 bytes instead of 31. Add `QuotaExceededError` for `crypto.getRandomValues()` when byte length exceeds 65536. Fix `SubtleCrypto.decrypt()` to normalize the algorithm parameter consistently with `encrypt()`. ([#287](https://github.com/TooTallNate/nx.js/pull/287))

- Fix high-severity crash/security bugs in C runtime: ([#252](https://github.com/TooTallNate/nx.js/pull/252))

  - Replace VLA with heap allocation in `decode_png` to prevent stack overflow with malicious PNGs (#229)
  - Add NULL check for `JS_ToCString` return in `js_print` and `js_print_err` (#228)
  - Free loading image framebuffer after rendering to prevent leak in console-mode apps (#227)

- fix: `createInternal()` falsely rejects falsy values like `0n`, and `KeyboardEvent` now supports standard `KeyboardEventInit` properties ([#321](https://github.com/TooTallNate/nx.js/pull/321))

- fix: import `DOMException` instead of referencing it as a global in `crypto.ts`, `audio.ts`, and `canvas-gradient.ts` ([`52530e8`](https://github.com/TooTallNate/nx.js/commit/52530e89514d2894ea603238f260008d540a6d8d))

- Fix multiple `fetch()` bugs: `redirect: 'error'` now throws TypeError, headers are forwarded on redirect (with Authorization stripped on cross-origin), redirect loop detection (max 20), robust status line parsing for multi-word status text, use `append()` for response headers to support multi-value headers like Set-Cookie, and wire AbortSignal to the underlying socket. ([#311](https://github.com/TooTallNate/nx.js/pull/311))

- fix: use actual canvas dimensions for framebuffer memcpy instead of hardcoded 1280×720 ([#247](https://github.com/TooTallNate/nx.js/pull/247))

- fix: free leaked JSValue and memory on TLS handshake and DNS resolve error paths ([#251](https://github.com/TooTallNate/nx.js/pull/251))

- fix: plug JSValue and resource leaks across crypto, wasm, tcp, fs, and canvas modules ([#249](https://github.com/TooTallNate/nx.js/pull/249))

- fix: low-severity C code quality fixes (VLA removal, JS_ToBool checks, consistent allocator usage) ([#257](https://github.com/TooTallNate/nx.js/pull/257))

- fix: batch fix six medium-severity C-level bugs ([#254](https://github.com/TooTallNate/nx.js/pull/254))

  - fs: prevent unsigned underflow when readFile start > end (#239)
  - audio: check JS_ToInt32 return values to avoid uninitialized voice_id (#238)
  - font: add FreeType/HarfBuzz error handling for invalid font data (#237)
  - image: free JPEG output buffer on decompression error (#236)
  - async: document threading invariant for had_error field (#235)
  - main: increase js_cwd buffer to prevent stack overflow with trailing slash (#233)

- Implement missing Performance API methods: `mark()`, `measure()`, `getEntries()`, `getEntriesByName()`, `getEntriesByType()`, `clearMarks()`, `clearMeasures()`, and `toJSON()`. Add `PerformanceEntry`, `PerformanceMark`, and `PerformanceMeasure` classes. ([#313](https://github.com/TooTallNate/nx.js/pull/313))

- fix: validate all PKCS#7 padding bytes to prevent padding oracle attacks ([#245](https://github.com/TooTallNate/nx.js/pull/245))

- Fix `Request` class bugs: `credentials` from `init` now properly overrides input Request's value, `referrer` is copied from input Request, avoid creating unnecessary `AbortController` per Request by using a shared frozen signal, and `Request.clone()` now properly tee()'s the body stream. ([#312](https://github.com/TooTallNate/nx.js/pull/312))

- Implement `Response.clone()` with body stream tee-ing and add status validation to `Response.redirect()` ([#282](https://github.com/TooTallNate/nx.js/pull/282))

- `Response.redirect()` now parses the URL before setting the `Location` header, normalizing it per the Fetch spec (e.g. `https://example.com` becomes `https://example.com/`) ([#298](https://github.com/TooTallNate/nx.js/pull/298))

- fix: load system CA certificates individually to work around libnx `sslGetCertificates()` bounds-check bug with `SslCaCertificateId_All` ([`ca25396`](https://github.com/TooTallNate/nx.js/commit/ca25396f23999156d8df645ec07724690bafbc1b))

- Use `includes()` instead of `find()` in Storage Proxy `has` trap for cleaner code ([#310](https://github.com/TooTallNate/nx.js/pull/310))

- Fix `URLSearchParams.get()` to return `null` for missing keys instead of `""` ([#297](https://github.com/TooTallNate/nx.js/pull/297))

- Fix FormData `set()` to remove all subsequent duplicate entries per spec, and use `"blob"` as default filename for Blob values in `append()`/`set()` instead of the field name. ([#308](https://github.com/TooTallNate/nx.js/pull/308))

- Headers spec compliance: sorted iteration, getSetCookie returns copy, value normalization strips HTTP whitespace ([#307](https://github.com/TooTallNate/nx.js/pull/307))

- Replace hand-rolled base64 with mbedtls: use `mbedtls_base64_encode()`/`mbedtls_base64_decode()` for `atob`/`btoa`, and add native `$.base64urlEncode()`/`$.base64urlDecode()` to replace JS-land helpers ([#258](https://github.com/TooTallNate/nx.js/pull/258))

- perf(fetch): use array join for header serialization ([`170fb9b`](https://github.com/TooTallNate/nx.js/commit/170fb9bdff79d3329d82c136b388c4d8d5114ed7))

- refactor: migrate 9 classes from `createInternal` WeakMap pattern to native `#private` class fields; upgrade esbuild from 0.17 to 0.27 so the bundle preserves native `#field` syntax instead of transpiling to WeakMap helpers ([#322](https://github.com/TooTallNate/nx.js/pull/322))

- Remove DOMException polyfill in favor of native QuickJS-ng implementation ([#314](https://github.com/TooTallNate/nx.js/pull/314))

- Fix TextDecoder spec compliance: correct 3-byte UTF-8 bitmask (0x0f instead of 0x1f), implement `fatal` mode to throw TypeError on invalid sequences, implement `ignoreBOM` option to strip/preserve BOM, and add constructor options support. ([#305](https://github.com/TooTallNate/nx.js/pull/305))

- feat: add UDP datagram socket support via `Switch.listenDatagram()` ([#292](https://github.com/TooTallNate/nx.js/pull/292))

- feat: implement ES2025 `Uint8Array` base64/hex methods (`toBase64`, `toHex`, `fromBase64`, `fromHex`, `setFromBase64`, `setFromHex`) ([#288](https://github.com/TooTallNate/nx.js/pull/288))

- Update build dependencies: pixman 0.42.2 → 0.46.4, cairo 1.18.0 → 1.18.4, quickjs 0.10.1 → 0.12.1 ([#293](https://github.com/TooTallNate/nx.js/pull/293))

- Add WebSocket client API implementation (RFC 6455) with support for `ws://` and `wss://` connections, text/binary messages, proper frame masking, close handshake, ping/pong, and fragmented messages. ([#277](https://github.com/TooTallNate/nx.js/pull/277))

## 0.0.68

### Patch Changes

- Implement `OffscreenCanvas` `width`/`height` setters per the HTML Canvas spec. ([#220](https://github.com/TooTallNate/nx.js/pull/220))

## 0.0.67

### Patch Changes

- feat: add `libnx` and `mbedtls` to `Switch.version`, and derive `libnx` and `turbojpeg` versions from devkitPro pacman at build time ([`b47f65c`](https://github.com/TooTallNate/nx.js/commit/b47f65cc33729f0dd6d4e61b5e6b93c0108b3f19))

- Update libnx in CI for firmware 21.0.0+ compat fix ([`815d3c2`](https://github.com/TooTallNate/nx.js/commit/815d3c2839a7e6649103474cf0254294695b1810))

- fix: initialize `async_done_mutex` pointer on async work request before dispatching to thread pool ([`5e405d7`](https://github.com/TooTallNate/nx.js/commit/5e405d74e75425b249ea1fb382c4f6e6c25e2bcc))

- fix: correct off-by-one in `.htdocs/` prefix length for web applet document path ([`4fd9787`](https://github.com/TooTallNate/nx.js/commit/4fd978798b48debc5e0a28a80ae3629601c737da))

## 0.0.66

### Patch Changes

- Add `CanvasGradient` support with `createLinearGradient()` and `createRadialGradient()` methods on `CanvasRenderingContext2D` ([#199](https://github.com/TooTallNate/nx.js/pull/199))

- Add `SO_REUSEADDR` to server socket — prevents "address already in use" errors on restart ([#192](https://github.com/TooTallNate/nx.js/pull/192))

- feat: add `Audio` class for audio playback (MP3, WAV, OGG Vorbis) ([#207](https://github.com/TooTallNate/nx.js/pull/207))

- Cache `WebAssembly.Memory.buffer` and invalidate on `grow()` ([#195](https://github.com/TooTallNate/nx.js/pull/195))

- feat(crypto): add RSA algorithms (RSA-OAEP, RSASSA-PKCS1-v1_5, RSA-PSS), JWK/PKCS8/SPKI key formats, and wrapKey/unwrapKey ([#211](https://github.com/TooTallNate/nx.js/pull/211))

- Enable TLS certificate verification by default using the Switch system CA store ([#194](https://github.com/TooTallNate/nx.js/pull/194))

- Fix `arc()` counterclockwise parameter — was reading out-of-bounds `argv[6]` instead of `argv[5]`, and now properly defaults to `false` when omitted ([#184](https://github.com/TooTallNate/nx.js/pull/184))

- Fix async queue next-pointer initialization — always set `req->next` unconditionally ([#192](https://github.com/TooTallNate/nx.js/pull/192))

- Fix HID vibration memory leak — free `JS_GetPropertyStr` values in `js_hid_send_vibration_values()` ([#192](https://github.com/TooTallNate/nx.js/pull/192))

- Fix NSP crash at boot caused by incorrect `debug_flags` encoding in NPDM ([`91b2561`](https://github.com/TooTallNate/nx.js/commit/91b2561262b7c7512af48a800c0ae7d3a15ebf66))

- Fix unsafe poll list iteration — switch to `SLIST_FOREACH_SAFE` in `nx_poll()` to handle callback removals ([#192](https://github.com/TooTallNate/nx.js/pull/192))

- Fix `restore()` crash when no font face is set — added null check before calling `cairo_set_font_face` ([#184](https://github.com/TooTallNate/nx.js/pull/184))

- Fix `statToObject` atime/ctime timestamps — was using `tv_nsec` (nanoseconds) instead of `tv_sec` (seconds) ([#192](https://github.com/TooTallNate/nx.js/pull/192))

- Fix TCP connect / TLS handshake string leak — free `JS_ToCString` result on error paths ([#192](https://github.com/TooTallNate/nx.js/pull/192))

- refactor(web): rename `offline:` URL protocol to `htmldoc:` and abstract away internal NCA structure. Users now reference files directly (e.g. `htmldoc:/index.html`) — the `.htdocs/` prefix required by the Switch offline applet is prepended automatically. ([#217](https://github.com/TooTallNate/nx.js/pull/217))

- Implement `WebAssembly.validate()` function ([#195](https://github.com/TooTallNate/nx.js/pull/195))

- Fix grammatical error in `console` docs ([`4fe4a8a`](https://github.com/TooTallNate/nx.js/commit/4fe4a8ad238778046cef35b0da19988114b42184))

- feat: add offline mode for `Switch.WebApplet` using HtmlDocument NCA. Load HTML directly from the app's bundled content with `offline:` URLs — no network required. Supports `window.nx` bidirectional messaging via WebSession. ([#213](https://github.com/TooTallNate/nx.js/pull/213))

- feat(web): change WebApplet configuration to options object passed to `start()` instead of setter properties ([#216](https://github.com/TooTallNate/nx.js/pull/216))

- feat: add `Switch.WebApplet` for spawning the built-in web browser with async bidirectional messaging ([#212](https://github.com/TooTallNate/nx.js/pull/212))

- Add AES-GCM encrypt/decrypt support to WebCrypto API ([#203](https://github.com/TooTallNate/nx.js/pull/203))

- Add ECDSA sign/verify and ECDH key derivation to WebCrypto API (P-256, P-384) ([#205](https://github.com/TooTallNate/nx.js/pull/205))

- Add PBKDF2 and HKDF key derivation to WebCrypto API ([#204](https://github.com/TooTallNate/nx.js/pull/204))

- Expand WebCrypto API with `generateKey()`, `exportKey('raw')`, HMAC `sign()`/`verify()`, and fix `CryptoKey.type` fall-through bug ([#198](https://github.com/TooTallNate/nx.js/pull/198))

  - **Fix**: `CryptoKey.type` getter now returns the correct type instead of always returning `"secret"` (missing `break` statements in switch)
  - **Feature**: `SubtleCrypto.generateKey()` for AES-CBC, AES-CTR, AES-GCM, and HMAC algorithms
  - **Feature**: `SubtleCrypto.exportKey('raw')` to export raw key material from extractable keys
  - **Feature**: `SubtleCrypto.sign()` and `SubtleCrypto.verify()` for HMAC (SHA-1, SHA-256, SHA-384, SHA-512)
  - **Feature**: `SubtleCrypto.importKey('raw')` now supports HMAC keys
  - **Internal**: Raw key material is now stored in `CryptoKey` for export support

## 0.0.65

### Patch Changes

- Fix build issues related to package version updates ([#180](https://github.com/TooTallNate/nx.js/pull/180))

- `Switch.Application#launch()` can now launch homebrew `.nro` files ([`b06cfb8`](https://github.com/TooTallNate/nx.js/commit/b06cfb87e6dd8d3b86a4b527edc11d57fba33c2c))

## 0.0.64

### Patch Changes

- Update QuickJS to v0.10.1 ([`087b63a51df6fde8baa6b157c9ab1bc288de25f4`](https://github.com/TooTallNate/nx.js/commit/087b63a51df6fde8baa6b157c9ab1bc288de25f4))

- Add support for "loading.jpg" splash screen image ([`385bb106e58677a1f1921efb29fde51e672be844`](https://github.com/TooTallNate/nx.js/commit/385bb106e58677a1f1921efb29fde51e672be844))

## 0.0.63

### Patch Changes

- Handle HTTP responses with `Content-Length` set ([`2d7bf99853e94e2e5a28f54aa3f19177618c8b67`](https://github.com/TooTallNate/nx.js/commit/2d7bf99853e94e2e5a28f54aa3f19177618c8b67))

## 0.0.62

### Patch Changes

- Add initial strong typing for `SubtleCrypto` functions ([`75d5cc1a605f3ee7c456206931912c5bfb6a184d`](https://github.com/TooTallNate/nx.js/commit/75d5cc1a605f3ee7c456206931912c5bfb6a184d))

- Fix issue where immediately rejected Promises could not be handled ([`2e6f63bd409b6364e93de3592e3d2f89be891648`](https://github.com/TooTallNate/nx.js/commit/2e6f63bd409b6364e93de3592e3d2f89be891648))

- Fix entering unicode characters when using Virtual Keyboard ([`9e32e0026a294eef188b6ce31bc4b404a54432a3`](https://github.com/TooTallNate/nx.js/commit/9e32e0026a294eef188b6ce31bc4b404a54432a3))

- Implement "AES-CTR" algorithm for `SubtleCrypto` ([`7ac658e122a25bd648861f098665d03c0bdf7c32`](https://github.com/TooTallNate/nx.js/commit/7ac658e122a25bd648861f098665d03c0bdf7c32))

- Implement `atob()` and `btoa()` ([`d4324c6be50302b3642fd2f0e5f0cd87f44fa772`](https://github.com/TooTallNate/nx.js/commit/d4324c6be50302b3642fd2f0e5f0cd87f44fa772))

## 0.0.61

### Patch Changes

- Add `Switch.version.zlib` ([`432d708d06c6c4628ab1569160b0b268a3b45dc3`](https://github.com/TooTallNate/nx.js/commit/432d708d06c6c4628ab1569160b0b268a3b45dc3))

- Use `BufferSource` type instead of `ArrayBuffer | ArrayBufferView` ([`6f835e15273595e2ad7f45a4e0f11ed617c42724`](https://github.com/TooTallNate/nx.js/commit/6f835e15273595e2ad7f45a4e0f11ed617c42724))

- Add `Switch.version.zstd` ([`7edd81feccf8c80988be56858d7a0684794ac648`](https://github.com/TooTallNate/nx.js/commit/7edd81feccf8c80988be56858d7a0684794ac648))

- Set `Accept-Encoding` header in `fetch()` by default and decompress responses ([`2ce4a26a32da609516475c603419d898e6ecce55`](https://github.com/TooTallNate/nx.js/commit/2ce4a26a32da609516475c603419d898e6ecce55))

- Add `CompressionStream` and `DecompressionStream` ([`606e9f4930ecc91ec93b61696fe9822872566fe3`](https://github.com/TooTallNate/nx.js/commit/606e9f4930ecc91ec93b61696fe9822872566fe3))

## 0.0.60

### Patch Changes

- Add `DOMException` ([`568202cf443ff219fe11bc17e9429554010d6397`](https://github.com/TooTallNate/nx.js/commit/568202cf443ff219fe11bc17e9429554010d6397))

- Add `NX_GetArrayBufferView()` util function ([`e4be3e66e612c4f883231faea44958ac88b18a97`](https://github.com/TooTallNate/nx.js/commit/e4be3e66e612c4f883231faea44958ac88b18a97))

- Allow `ArrayBufferView` in `Switch.Service` dispatch functions ([`61278b49a1fe7e5f6e6e427929d03bca1b83b4fe`](https://github.com/TooTallNate/nx.js/commit/61278b49a1fe7e5f6e6e427929d03bca1b83b4fe))

- Make `Switch.FsFile#slice()` work as expected ([`da5fa185ea135915d107ad46110dd5c9d68a8a3d`](https://github.com/TooTallNate/nx.js/commit/da5fa185ea135915d107ad46110dd5c9d68a8a3d))

- Add `Switch.FileSystem.openWithId()` ([`3ddb523198def124bdd5f3170cf9f70ecd3f6d45`](https://github.com/TooTallNate/nx.js/commit/3ddb523198def124bdd5f3170cf9f70ecd3f6d45))

- Add support for "SHA-384" and "SHA-512" in `crypto.subtle.digest()` ([#168](https://github.com/TooTallNate/nx.js/pull/168))

- Implement `importKey()`, `encrypt()`, and `decrypt()` functions for `crypto.subtle` (AES-CBC and AES-XTS modes) ([#168](https://github.com/TooTallNate/nx.js/pull/168))

- Make `stream()` work as expected with `Switch.FsFile` slices ([`8baa8ce07aea97a5e67f2a9f8a8b0cffe4b63e4c`](https://github.com/TooTallNate/nx.js/commit/8baa8ce07aea97a5e67f2a9f8a8b0cffe4b63e4c))

## 0.0.59

### Patch Changes

- Allow `Switch.Application` "icon" to be larger than 131072 (0x20000) bytes ([`66ceb150c8e511f876501bb8320e04e127a57f75`](https://github.com/TooTallNate/nx.js/commit/66ceb150c8e511f876501bb8320e04e127a57f75))

## 0.0.58

### Patch Changes

- Make `localStorage` be `undefined` if the "save_data_owner_id" property in the app's NACP is not set ([`aeb147d192ea41e7d1fdcb7c2c65e6856f64dc5f`](https://github.com/TooTallNate/nx.js/commit/aeb147d192ea41e7d1fdcb7c2c65e6856f64dc5f))

- Enable `localStorage` based on "userAccountSaveDataSize" ([`fdbd1509f7a4092547afd92d7dcbf239ab292643`](https://github.com/TooTallNate/nx.js/commit/fdbd1509f7a4092547afd92d7dcbf239ab292643))

- Allow TCP servers to bind to privileged ports (below 1024) ([`254dca1730deb9e5c961d4b4a1a7256e49ea5280`](https://github.com/TooTallNate/nx.js/commit/254dca1730deb9e5c961d4b4a1a7256e49ea5280))

## 0.0.57

### Patch Changes

- Add `Switch.Service` class ([#161](https://github.com/TooTallNate/nx.js/pull/161))

## 0.0.56

### Patch Changes

- Add `Switch.FileSystem.openSdmc()` ([`a66c99119bba028425d3ee855a3d2faf0eb6b739`](https://github.com/TooTallNate/nx.js/commit/a66c99119bba028425d3ee855a3d2faf0eb6b739))

- Add `Iterator` helper methods to `Switch.Application`, `Switch.Profile` and `Switch.SaveData` ([`bb87d1c40ba3e2d0b603705d5152997c928ed23f`](https://github.com/TooTallNate/nx.js/commit/bb87d1c40ba3e2d0b603705d5152997c928ed23f))

- Expose `Iterator` helpers types ([`782f106f6010c5eeeed229db9719f3375b79e672`](https://github.com/TooTallNate/nx.js/commit/782f106f6010c5eeeed229db9719f3375b79e672))

- Update QuickJS to v0.7.0 ([`9117d809a41872a0c73e64905a6747ee58810bc5`](https://github.com/TooTallNate/nx.js/commit/9117d809a41872a0c73e64905a6747ee58810bc5))

- Add `Switch.FileSystem#freeSpace()` and `Switch.FileSystem.totalSpace()` ([`43c6a1a32c5d07141f663cd6427c7093cdeedc5b`](https://github.com/TooTallNate/nx.js/commit/43c6a1a32c5d07141f663cd6427c7093cdeedc5b))

- Throw libnx-style error for `Switch.Application` errors ([`e4c39c414ab9f78835eddab622a9d871fc714b1c`](https://github.com/TooTallNate/nx.js/commit/e4c39c414ab9f78835eddab622a9d871fc714b1c))

- Support string / URL initialization parameter to `new Switch.Application()` ([`41fcbbbc6ced9d178281c710cc34bbcd64680cba`](https://github.com/TooTallNate/nx.js/commit/41fcbbbc6ced9d178281c710cc34bbcd64680cba))

## 0.0.55

### Patch Changes

- Make `ConsoleOptions` methods be optional ([`38dee85b04e0b3205d000503a6cc688c0f5b14af`](https://github.com/TooTallNate/nx.js/commit/38dee85b04e0b3205d000503a6cc688c0f5b14af))

- Add setters for Virtual Keyboard `value` and `cursorIndex` ([`193d857af2b63a357b1b8cef800626b026b3f3a4`](https://github.com/TooTallNate/nx.js/commit/193d857af2b63a357b1b8cef800626b026b3f3a4))

- Prevent `+` from exiting while virtual keyboard is shown ([`fca631a3bb1f5acb7f1aed1bd8e9c4bae61704f6`](https://github.com/TooTallNate/nx.js/commit/fca631a3bb1f5acb7f1aed1bd8e9c4bae61704f6))

## 0.0.54

### Patch Changes

- Use `JS_ToBigUint64()` where appropriate instead of casting ([`e9ffe16659d025cd2b43dfebb2a1feb3a99f22b2`](https://github.com/TooTallNate/nx.js/commit/e9ffe16659d025cd2b43dfebb2a1feb3a99f22b2))

- Add `err.errno` property to filesystem errors ([`17c24550d1ba61046d351e38b176db1b92ba502a`](https://github.com/TooTallNate/nx.js/commit/17c24550d1ba61046d351e38b176db1b92ba502a))

- Ensure `Switch.cwd()` includes "sdmc:" prefix when missing ([`e58e43283e50750756a590599111d650893a6ef8`](https://github.com/TooTallNate/nx.js/commit/e58e43283e50750756a590599111d650893a6ef8))

- Fix `SaveData#extend()` parameter indicies ([`1cd325109f3720b82c63f0fa779e22abe94ee13c`](https://github.com/TooTallNate/nx.js/commit/1cd325109f3720b82c63f0fa779e22abe94ee13c))

- Add type definition for `Switch.version.ada` ([`4caac84c143f97515d473ffb6e10a0467449adc1`](https://github.com/TooTallNate/nx.js/commit/4caac84c143f97515d473ffb6e10a0467449adc1))

- Update ada to v2.9.2 ([`a7da1dd652acbf72c8331e776acea752447ae3bf`](https://github.com/TooTallNate/nx.js/commit/a7da1dd652acbf72c8331e776acea752447ae3bf))

- Create parent directories in `Switch.file()` write mode ([`c1640a887ae0d2859d20969c7ba6e22729010052`](https://github.com/TooTallNate/nx.js/commit/c1640a887ae0d2859d20969c7ba6e22729010052))

- Update to TypeScript v5.6.3 ([#154](https://github.com/TooTallNate/nx.js/pull/154))

## 0.0.53

### Patch Changes

- Revert "Refactor TCP and TLS code to remove `toPromise()` wrapper (f305fd4)" ([`3b0f156c79c89b8528fa5bbdcb01d028c51bec71`](https://github.com/TooTallNate/nx.js/commit/3b0f156c79c89b8528fa5bbdcb01d028c51bec71))

## 0.0.52

### Patch Changes

- Define `StreamPipeOptions` interface ([`dc4092266ba8271546d562acd9062da5f98f533a`](https://github.com/TooTallNate/nx.js/commit/dc4092266ba8271546d562acd9062da5f98f533a))

- Expose `Promise.withResolvers()` type definition ([`78a3fac9070405eb5cd79e3db87befc5dba213df`](https://github.com/TooTallNate/nx.js/commit/78a3fac9070405eb5cd79e3db87befc5dba213df))

- Use `Promise.withResolvers()` internally and remove equivalent `Deferred` class ([`bb94e10d9fe7e74eface679e35120caa9ce7cc97`](https://github.com/TooTallNate/nx.js/commit/bb94e10d9fe7e74eface679e35120caa9ce7cc97))

- Use 1mb read buffer for TCP sockets ([`4d9f9c22b833e53d0d95236e88d08dd939b52ca9`](https://github.com/TooTallNate/nx.js/commit/4d9f9c22b833e53d0d95236e88d08dd939b52ca9))

- Fill as much of TLS read buffer as possible before blocking ([`16b0dc167cb19f9bb8862b0d735765115d2108ae`](https://github.com/TooTallNate/nx.js/commit/16b0dc167cb19f9bb8862b0d735765115d2108ae))

- Don't allow resolved Promises to starve the event loop ([`d37aaef252f2289abfb7202e732a39c48cda2615`](https://github.com/TooTallNate/nx.js/commit/d37aaef252f2289abfb7202e732a39c48cda2615))

- Refactor TCP and TLS code to remove `toPromise()` wrapper ([`f305fd41342b1230ab19c7b49451966cef6153fe`](https://github.com/TooTallNate/nx.js/commit/f305fd41342b1230ab19c7b49451966cef6153fe))

## 0.0.51

### Patch Changes

- Rename `nxjs-rumtime` to `@nx.js/runtime` ([#148](https://github.com/TooTallNate/nx.js/pull/148))

- Add `Switch.rename()` function ([`6a3bff639c0f60a22ccf2a5e5ffe4a03a3a378ee`](https://github.com/TooTallNate/nx.js/commit/6a3bff639c0f60a22ccf2a5e5ffe4a03a3a378ee))

- Add `Switch.renameSync()` function ([`12ca89ed3b31983244fbf34e9e1de4eb6df66595`](https://github.com/TooTallNate/nx.js/commit/12ca89ed3b31983244fbf34e9e1de4eb6df66595))

- Update QuickJS to v0.6.1 ([`a760f159f9072b99d80ec6fd4976cb1d6854b873`](https://github.com/TooTallNate/nx.js/commit/a760f159f9072b99d80ec6fd4976cb1d6854b873))

## 0.0.50

### Patch Changes

- Make `fetch()` be a regular function (not async) to fix test ([`5db454d2a532ddcb09845c42ec13f7176edb593c`](https://github.com/TooTallNate/nx.js/commit/5db454d2a532ddcb09845c42ec13f7176edb593c))

- Initial `fetch()` request body support ([`0180154015c3d988c4f3a44e6f74d80a27a4df10`](https://github.com/TooTallNate/nx.js/commit/0180154015c3d988c4f3a44e6f74d80a27a4df10))

- Set `connection: close` HTTP request header when there is no request body ([`49730f3a42ad9156fda12f1ec61fe5463f23d569`](https://github.com/TooTallNate/nx.js/commit/49730f3a42ad9156fda12f1ec61fe5463f23d569))

## 0.0.49

### Patch Changes

- Update to QuickJS @ b071d36 ([`628d6888fdcc64c85da146ab3bb49eb2828bfab8`](https://github.com/TooTallNate/nx.js/commit/628d6888fdcc64c85da146ab3bb49eb2828bfab8))

- Add `bigFile` option to `Switch.file()` ([`b0aadd7aea589631de7ec323a36d95be79c4aa72`](https://github.com/TooTallNate/nx.js/commit/b0aadd7aea589631de7ec323a36d95be79c4aa72))

- Support arbitrary key name length in `localStorage` ([#145](https://github.com/TooTallNate/nx.js/pull/145))

- Introduce `Switch.FileSystem` class ([`c7359abe21f6018bba53ddaa542f0745141b3160`](https://github.com/TooTallNate/nx.js/commit/c7359abe21f6018bba53ddaa542f0745141b3160))

- Attempt to read `.map` file for source maps by default, for bytecode files ([`90ab2e3799193a99420497fe215086b24df7aedd`](https://github.com/TooTallNate/nx.js/commit/90ab2e3799193a99420497fe215086b24df7aedd))

## 0.0.48

### Patch Changes

- Mark all `Switch.version` properties as `readonly` ([`eebb9634423f37c7be315213c07d962efa81bf60`](https://github.com/TooTallNate/nx.js/commit/eebb9634423f37c7be315213c07d962efa81bf60))

- Fix `toStringTag` on global scope after quickjs update ([#139](https://github.com/TooTallNate/nx.js/pull/139))

- Incorporate Atmosphère version into `navigator.userAgent` ([`54ff338b09ce9ec335ae4b6ba1cab2327d10b764`](https://github.com/TooTallNate/nx.js/commit/54ff338b09ce9ec335ae4b6ba1cab2327d10b764))

- Load `runtime.js` from bytecode ([#142](https://github.com/TooTallNate/nx.js/pull/142))

- Add `Switch.version.hos` to get system firmware version ([`ca85cb19c073c7fea60170b4382bfaf10b2a9f57`](https://github.com/TooTallNate/nx.js/commit/ca85cb19c073c7fea60170b4382bfaf10b2a9f57))

- Add `Switch.version.emummc` to determine if Atmosphère is running from emuMMC or sysMMC ([`b526c8ef0cb7a4f5946613b035ef0e54158541f6`](https://github.com/TooTallNate/nx.js/commit/b526c8ef0cb7a4f5946613b035ef0e54158541f6))

- Add "repository" and "homepage" fields to `package.json` ([`dfcedb338987565f93273e929b558a8214e32e06`](https://github.com/TooTallNate/nx.js/commit/dfcedb338987565f93273e929b558a8214e32e06))

- Add `Switch.version.ams` to get the version of Atmosphère custom firmware ([`1b5d56e42f32d1e15d7aaf429de958d781ef0cb8`](https://github.com/TooTallNate/nx.js/commit/1b5d56e42f32d1e15d7aaf429de958d781ef0cb8))

## 0.0.47

### Patch Changes

- Make touch events cancelable / bubble ([`0e2ea688d3dc365cc480af8c475d0a25fb8d99e8`](https://github.com/TooTallNate/nx.js/commit/0e2ea688d3dc365cc480af8c475d0a25fb8d99e8))

- Implement `navigator.getGamepads()` ([#135](https://github.com/TooTallNate/nx.js/pull/135))

  - Allows for up to 8 gamepads to be individually controlled
  - Adds support for l/r analog stick positions to be utilzed
  - Removes non-standard `buttondown` and `buttonup` events
  - Use `preventDefault()` on "beforeunload" event to prevent exiting

- Fix issue with save data from NACP logic ([`d2e10844298701a38ceec362e0a53d33bef3698c`](https://github.com/TooTallNate/nx.js/commit/d2e10844298701a38ceec362e0a53d33bef3698c))

- Resolve `closed` promise when closing TCP socket ([`6d0efbfca4bd47df3eae71dd16ac7e82738acc70`](https://github.com/TooTallNate/nx.js/commit/6d0efbfca4bd47df3eae71dd16ac7e82738acc70))

- Add basic support for `createImageBitmap()` with Blob source ([`79d71f6d7db2d11deb8d788653d828fe7fece959`](https://github.com/TooTallNate/nx.js/commit/79d71f6d7db2d11deb8d788653d828fe7fece959))

- Export `FontFaceDescriptors` interface ([`c398250e8f353720e1dbecf98b257e295d81d080`](https://github.com/TooTallNate/nx.js/commit/c398250e8f353720e1dbecf98b257e295d81d080))

- Update TypeScript to v5.5 ([#136](https://github.com/TooTallNate/nx.js/pull/136))

- Return `null` for invalid rendering context in `screen.getContext()` ([`c21f2ff8fa114bd184aad0a81ad737104d34b099`](https://github.com/TooTallNate/nx.js/commit/c21f2ff8fa114bd184aad0a81ad737104d34b099))

## 0.0.46

### Patch Changes

- Don't mangle `name` parameter in `File` constructor ([`17cbe9d40b63c694cf3028691c84f45d57bfbb20`](https://github.com/TooTallNate/nx.js/commit/17cbe9d40b63c694cf3028691c84f45d57bfbb20))

- "sans-serif" is the default font ([`75d89949c0ce163fda891ac7220a78be75514ebd`](https://github.com/TooTallNate/nx.js/commit/75d89949c0ce163fda891ac7220a78be75514ebd))

- Add "system-icons" built-in font ([`13ba7013ac382863225b96d43f8a5f8b8950c7f5`](https://github.com/TooTallNate/nx.js/commit/13ba7013ac382863225b96d43f8a5f8b8950c7f5))

- Use system font for "sans-serif" ([`4eef23bc27a92363f6e0f3f06f19632e519f26dc`](https://github.com/TooTallNate/nx.js/commit/4eef23bc27a92363f6e0f3f06f19632e519f26dc))

- Add `Switch.file()` API ([#121](https://github.com/TooTallNate/nx.js/pull/121))

## 0.0.45

### Patch Changes

- Make `nx_queue_async()` return a Promise ([#118](https://github.com/TooTallNate/nx.js/pull/118))

- Add `Switch.Album` and `Switch.AlbumFile` classes ([#120](https://github.com/TooTallNate/nx.js/pull/120))

## 0.0.44

### Patch Changes

- Add `Switch.SaveData#freeSpace()` and `Switch.SaveData#totalSpace()` ([`2311d0b47eddb9c98476ec3e109e60d7ffa86e90`](https://github.com/TooTallNate/nx.js/commit/2311d0b47eddb9c98476ec3e109e60d7ffa86e90))

## 0.0.43

## 0.0.42

### Patch Changes

- Fix reported source buffer size in `fs.writeFileSync()` error message ([`eee23840e04778aa4db64e5942ae657cb9e62c86`](https://github.com/TooTallNate/nx.js/commit/eee23840e04778aa4db64e5942ae657cb9e62c86))

- Improvements to `localStorage` based on web platform tests ([`36ed28f54c8a404b143edc6d5668590eee3942db`](https://github.com/TooTallNate/nx.js/commit/36ed28f54c8a404b143edc6d5668590eee3942db))

- Add `Switch.Profile.current` and `Switch.Profile.select()` (replaces `Switch.currentProfile()` and `Switch.selectProfile()`) ([`4018d0446bbc3f7714addca98007ff973c01e486`](https://github.com/TooTallNate/nx.js/commit/4018d0446bbc3f7714addca98007ff973c01e486))

- Use correct replacement character for lone surrogates in `TextEncoder#encode()` ([`1cbfc49ac02f8834f5c479964f9272b27931fe53`](https://github.com/TooTallNate/nx.js/commit/1cbfc49ac02f8834f5c479964f9272b27931fe53))

- Convert `console` into a `Console` class ([`33eb3b0b7c99be7136b0d314970d61c50aab7069`](https://github.com/TooTallNate/nx.js/commit/33eb3b0b7c99be7136b0d314970d61c50aab7069))

- Define `inspect.keys` for `Switch.Application` ([`cba5ff3d9a6fa5e5ee306ea7fb372eb9cd1a612f`](https://github.com/TooTallNate/nx.js/commit/cba5ff3d9a6fa5e5ee306ea7fb372eb9cd1a612f))

- Add `keys`, `values`, and `entries` symbols for `Switch.inspect` ([`84f2c090162eac084b0c489b4cce750c4bb515cf`](https://github.com/TooTallNate/nx.js/commit/84f2c090162eac084b0c489b4cce750c4bb515cf))

- Bind `console` methods to `this` ([`b672db9607446e6651966bb3df4225942cb6540b`](https://github.com/TooTallNate/nx.js/commit/b672db9607446e6651966bb3df4225942cb6540b))

- Add `Switch.SaveData` class (replaces `Switch.FsDev`) ([#113](https://github.com/TooTallNate/nx.js/pull/113))

- Allow `console.print()` to be monkey patched ([`4648806875843dc7a72bd7171c62782d9ad8f3cf`](https://github.com/TooTallNate/nx.js/commit/4648806875843dc7a72bd7171c62782d9ad8f3cf))

- Replace `Switch.profiles` with `Switch.Profile` iterable ([`d60ae8c3f8167af492dad96991ae5cb42b7342e8`](https://github.com/TooTallNate/nx.js/commit/d60ae8c3f8167af492dad96991ae5cb42b7342e8))

- Implement `TextEncoder#encodeInto()` function ([`3f2e22d8291d094adb23040e89d479ad925824bc`](https://github.com/TooTallNate/nx.js/commit/3f2e22d8291d094adb23040e89d479ad925824bc))

- Implement `CustomEvent` class ([`1b9a8d94a7b82164cfe44bd3a3f39667bdac99db`](https://github.com/TooTallNate/nx.js/commit/1b9a8d94a7b82164cfe44bd3a3f39667bdac99db))

## 0.0.41

### Patch Changes

- Fix setting non-string values on `localStorage` ([`d4d0ccf2144d736114aa30731cf9351ce8382c54`](https://github.com/TooTallNate/nx.js/commit/d4d0ccf2144d736114aa30731cf9351ce8382c54))

- Export `Switch.FsDev` class ([`ef2801cf05ba16fff2dc007fd206e36abe8649db`](https://github.com/TooTallNate/nx.js/commit/ef2801cf05ba16fff2dc007fd206e36abe8649db))

- Add `Switch.appletType()` ([`e74f83a4df004af0e6dda6915cf04b49c80d75a9`](https://github.com/TooTallNate/nx.js/commit/e74f83a4df004af0e6dda6915cf04b49c80d75a9))

- Make `name` parameter of `Application#mountSaveData()` optional ([`e87cae9b77874afaadd1bf82db4a41989b2adf33`](https://github.com/TooTallNate/nx.js/commit/e87cae9b77874afaadd1bf82db4a41989b2adf33))

- Add `Switch.operationMode()` ([`696580cfe1f660768fd2b45a49fd3c3af8036632`](https://github.com/TooTallNate/nx.js/commit/696580cfe1f660768fd2b45a49fd3c3af8036632))

- Add `FsDev#url`, remove `FsDev#name` ([`8d00088d6b1c39dc1b909837fa45e6a0ea8e6f8a`](https://github.com/TooTallNate/nx.js/commit/8d00088d6b1c39dc1b909837fa45e6a0ea8e6f8a))

- Add `Application#createCacheData()` and `Application#mountCacheData()` ([`eae68c1715d7e87b58286f3796e2e672dd38a4d6`](https://github.com/TooTallNate/nx.js/commit/eae68c1715d7e87b58286f3796e2e672dd38a4d6))

## 0.0.40

### Patch Changes

- Add `Switch.setMediaPlaybackState()` to disable auto-lock and screen dimming ([`8631e5d477e6ae8c05e2b00b67b73d58d6a4f60a`](https://github.com/TooTallNate/nx.js/commit/8631e5d477e6ae8c05e2b00b67b73d58d6a4f60a))

- Implement `new Switch.Profile()` constructor ([`d30e385dd5037b8fc18c6b4709e21657057e6d7b`](https://github.com/TooTallNate/nx.js/commit/d30e385dd5037b8fc18c6b4709e21657057e6d7b))

- Make `Application#id` return the "PresenceGroupId" instead of "SaveDataOwnerId" ([`70ebcd580add2583e08c06cfa7b3e20a1ad6e065`](https://github.com/TooTallNate/nx.js/commit/70ebcd580add2583e08c06cfa7b3e20a1ad6e065))

- Implement `new Switch.Application` constructor, remove `fromId()` and `fromNro()` ([`ce9c398f79867d4042ef81e3782655b145e9dcd8`](https://github.com/TooTallNate/nx.js/commit/ce9c398f79867d4042ef81e3782655b145e9dcd8))

## 0.0.39

### Patch Changes

- Fix `FormData` test and add URL encoded POST test ([`7b6f8b52214b43ba0192e637a19f2ab4e9db5cda`](https://github.com/TooTallNate/nx.js/commit/7b6f8b52214b43ba0192e637a19f2ab4e9db5cda))

- Fix `URLSearchParams` iterator functions ([`56e3e1517d0d52292a90d5afd33ca608ac251c8e`](https://github.com/TooTallNate/nx.js/commit/56e3e1517d0d52292a90d5afd33ca608ac251c8e))

- Set `allowHalfOpen: true` for TCP servers ([`75c9051d04857d471f7db40df1c661616e850593`](https://github.com/TooTallNate/nx.js/commit/75c9051d04857d471f7db40df1c661616e850593))

- Add tests for `URL` and `URLSearchParams` from web platform tests ([`c0f4fc697c36eba9734ae9481a55117fc6e7564a`](https://github.com/TooTallNate/nx.js/commit/c0f4fc697c36eba9734ae9481a55117fc6e7564a))

- Support "application/x-www-form-urlencoded" Content-Type in `Body#formData()` ([`2d36f595aab4ed8c9455667f5a51181a2ae4623b`](https://github.com/TooTallNate/nx.js/commit/2d36f595aab4ed8c9455667f5a51181a2ae4623b))

- Close TCP socket when writable stream is closed ([`7e740829375beb454503568a09dc12fd7d0f384c`](https://github.com/TooTallNate/nx.js/commit/7e740829375beb454503568a09dc12fd7d0f384c))

- Set "content-length" header in `Response.json()` ([`46ecc024194d96549e0041f8a1f63a5560019dff`](https://github.com/TooTallNate/nx.js/commit/46ecc024194d96549e0041f8a1f63a5560019dff))

- Rename `Application.fromNRO()` to `Application.fromNro()` ([`8122869a12dcc376ea0e1a7985b818696bc611ac`](https://github.com/TooTallNate/nx.js/commit/8122869a12dcc376ea0e1a7985b818696bc611ac))

## 0.0.38

### Patch Changes

- Add `Application.fromId()` ([`c53849472db74142797a874550a9266c6eb502a0`](https://github.com/TooTallNate/nx.js/commit/c53849472db74142797a874550a9266c6eb502a0))

- Properly flush entire buffer in TCP `write()` ([#105](https://github.com/TooTallNate/nx.js/pull/105))

- Copy buffer for `Application#icon` and `Application#nacp` ([`eb1d82a085f82afd6fed8e0c36ea5d146a164405`](https://github.com/TooTallNate/nx.js/commit/eb1d82a085f82afd6fed8e0c36ea5d146a164405))

## 0.0.37

### Patch Changes

- Return `null` in `Switch.readFile()` and `Switch.stat()` if file does not exist ([`b58f7837fbc515edc8b157afce5a2049bf4c697e`](https://github.com/TooTallNate/nx.js/commit/b58f7837fbc515edc8b157afce5a2049bf4c697e))

- Add `DOMMatrix` and `DOMMatrixReadOnly` ([#92](https://github.com/TooTallNate/nx.js/pull/92))

- Add stub types to make `screen` compatible with react-tela `render()` ([`aaa102460c8583d3f309385a2e07550a53bbc9b6`](https://github.com/TooTallNate/nx.js/commit/aaa102460c8583d3f309385a2e07550a53bbc9b6))

- Add Canvas `setTransform()` ([#92](https://github.com/TooTallNate/nx.js/pull/92))

- Implement `path` parameter of Canvas `fill()` and `stroke()` ([`74f074dea66e6c8acea477c9c9a081720c4dc5ce`](https://github.com/TooTallNate/nx.js/commit/74f074dea66e6c8acea477c9c9a081720c4dc5ce))

- Add custom inspect for `DOMMatrix` ([`611f8e1be878a868f701794049a64e0358452c60`](https://github.com/TooTallNate/nx.js/commit/611f8e1be878a868f701794049a64e0358452c60))

- Convert `Touch` into a proper class ([`31ee39f0d2758663a98bd7855dc538482e60b14a`](https://github.com/TooTallNate/nx.js/commit/31ee39f0d2758663a98bd7855dc538482e60b14a))

- Remove poll watchers when closing TCP socket ([`ef3882923417c415e6ef0601c4974b64fe114a09`](https://github.com/TooTallNate/nx.js/commit/ef3882923417c415e6ef0601c4974b64fe114a09))

- Add Canvas `isPointInPath()` ([`8ea15f522f29f6b7b7727c2841d9c56591db4f2d`](https://github.com/TooTallNate/nx.js/commit/8ea15f522f29f6b7b7727c2841d9c56591db4f2d))

- Add more DOM compat to `screen` (`offsetWidth`, `offsetHeight`, `offsetTop`, `offsetLeft`) ([`8d689f8410d92adb45ddb541244a68b6b44787bb`](https://github.com/TooTallNate/nx.js/commit/8d689f8410d92adb45ddb541244a68b6b44787bb))

- Apply transformation matrix in Canvas `isPointInPath()` and `isPointInStroke()` ([`65a360fa85765c59c18e14d275773e7bf2bddedf`](https://github.com/TooTallNate/nx.js/commit/65a360fa85765c59c18e14d275773e7bf2bddedf))

- Add Canvas `isPointInStroke()` ([`28b1283d4f0ef973a5078cd4234caa257d3b9c6f`](https://github.com/TooTallNate/nx.js/commit/28b1283d4f0ef973a5078cd4234caa257d3b9c6f))

## 0.0.36

## 0.0.35

## 0.0.34

## 0.0.33

### Patch Changes

- Add `Switch.Application.fromNRO()` ([`6d77ee3023f77ec2aee0d96d14a07a98022957a1`](https://github.com/TooTallNate/nx.js/commit/6d77ee3023f77ec2aee0d96d14a07a98022957a1))

- Add `Switch.Application.self` ([`d149e690fa8f7a8beea08fc45c45bc6b48d9388d`](https://github.com/TooTallNate/nx.js/commit/d149e690fa8f7a8beea08fc45c45bc6b48d9388d))

- Detect `-0` in `Switch.inspect()` ([`d317d4a7a017fa54154921674ea88dc16a87bb1d`](https://github.com/TooTallNate/nx.js/commit/d317d4a7a017fa54154921674ea88dc16a87bb1d))

- Add type declaration for `queueMicrotask()` ([`f9562c0bb1ce854483d08e38ba685f129a40705f`](https://github.com/TooTallNate/nx.js/commit/f9562c0bb1ce854483d08e38ba685f129a40705f))

- Ensure `console.trace()` prints a trailing newline ([`5ab6126806dcfcad7e7faeda5acf70561c588126`](https://github.com/TooTallNate/nx.js/commit/5ab6126806dcfcad7e7faeda5acf70561c588126))

- Add `URL.canParse()` ([`7c3d2e0877941f28a5bf374f74422a3f4c8d88cc`](https://github.com/TooTallNate/nx.js/commit/7c3d2e0877941f28a5bf374f74422a3f4c8d88cc))

- Add `Application#version` property ([`4c9260e73f62e84f32d642e6399436902d67b3ec`](https://github.com/TooTallNate/nx.js/commit/4c9260e73f62e84f32d642e6399436902d67b3ec))

- Remove `Switch.applications`, merge it into `Switch.Application` ([`67f3853a75b36e736721008a617b172cbd4d1e28`](https://github.com/TooTallNate/nx.js/commit/67f3853a75b36e736721008a617b172cbd4d1e28))

- Use `ada-url` for `URL` and `URLSearchParams` - remove "core-js" dependency ([#89](https://github.com/TooTallNate/nx.js/pull/89))

- Include app's name and version in `navigator.userAgent` ([`97bc87d71543c17e5dd0c120a9f0a747e458d14c`](https://github.com/TooTallNate/nx.js/commit/97bc87d71543c17e5dd0c120a9f0a747e458d14c))

## 0.0.32

### Patch Changes

- Fix `Switch.remove()` and `Switch.removeSync()` when path does not exist ([`8311c6ebe340ab75308d82aaa0d7c2a8acdddb44`](https://github.com/TooTallNate/nx.js/commit/8311c6ebe340ab75308d82aaa0d7c2a8acdddb44))

## 0.0.31

### Patch Changes

- Add `TouchList` class ([`910cec0f598543d18943f00eaae35f2415945ffa`](https://github.com/TooTallNate/nx.js/commit/910cec0f598543d18943f00eaae35f2415945ffa))

## 0.0.30

### Patch Changes

- Fix `Switch.statSync()` ([`df7b564f2e6ee5a65a50afdc1c6d00d9c813984b`](https://github.com/TooTallNate/nx.js/commit/df7b564f2e6ee5a65a50afdc1c6d00d9c813984b))

- Fix `Switch.removeSync()` on files ([`977c19f13836e7cd0c243576ad2655db88bc49f1`](https://github.com/TooTallNate/nx.js/commit/977c19f13836e7cd0c243576ad2655db88bc49f1))

## 0.0.29

### Patch Changes

- Handle `"<input>"` as filename in stack trace ([`a6ac8db6b9ad87574cac9d0686e9df80e4387616`](https://github.com/TooTallNate/nx.js/commit/a6ac8db6b9ad87574cac9d0686e9df80e4387616))

- Set circular reference index for `Switch.inspect()` ([`b8da2c13f4615ddd8836734ac66e19c634576c09`](https://github.com/TooTallNate/nx.js/commit/b8da2c13f4615ddd8836734ac66e19c634576c09))

## 0.0.28

### Patch Changes

- Remove `null` from return type on `Switch.currentProfile({ required: true })` ([`cf32e5f878fe0d9ef35dcbfc057defbc4ed8d829`](https://github.com/TooTallNate/nx.js/commit/cf32e5f878fe0d9ef35dcbfc057defbc4ed8d829))

- Set `Response#redirected` property ([`95d9a3fea041cda06a62840f44b7f9c7bd16f070`](https://github.com/TooTallNate/nx.js/commit/95d9a3fea041cda06a62840f44b7f9c7bd16f070))

- Implement `crypto.subtle.digest()` for "sha-1" and "sha-256" ([`8510c7503c02e09ace469e5cbf29171791dc110a`](https://github.com/TooTallNate/nx.js/commit/8510c7503c02e09ace469e5cbf29171791dc110a))

- Implement fetch `redirect` handling ([`acc84059ad156298c8f918840701acf0582e7159`](https://github.com/TooTallNate/nx.js/commit/acc84059ad156298c8f918840701acf0582e7159))

## 0.0.27

### Patch Changes

- Remove `Socket` and `Server` from global scope ([`b0a4fa4509427f3c689839070afdfe2a9f49050e`](https://github.com/TooTallNate/nx.js/commit/b0a4fa4509427f3c689839070afdfe2a9f49050e))

- Set a default Title ID on the `nxjs.nro` file ([`b9e48e66e991cbdee98dd37e51a560d620addd06`](https://github.com/TooTallNate/nx.js/commit/b9e48e66e991cbdee98dd37e51a560d620addd06))

- Add `Application#createSaveData()` and `Application#mountSaveData()` ([`8faad62abf1d58d42b425827f23b4fadf40d27d9`](https://github.com/TooTallNate/nx.js/commit/8faad62abf1d58d42b425827f23b4fadf40d27d9))

- Fix global `addEventListener()` generic fallback type ([`4cd1854360689a19509d09f2e91b11a32f639a28`](https://github.com/TooTallNate/nx.js/commit/4cd1854360689a19509d09f2e91b11a32f639a28))

- Overhaul filesystem operations: ([`14657f0f6d14c411bfe050e51e3a8a245fcd9af2`](https://github.com/TooTallNate/nx.js/commit/14657f0f6d14c411bfe050e51e3a8a245fcd9af2))

  - Added `Switch.mkdirSync()`, `Switch.removeSync()`, `Switch.statSync()`
  - Read operations return `null` for `ENOENT`, instead of throwing an error
  - `Switch.remove()` and `Switch.removeSync()` work with directories, and delete recursively
  - `Switch.writeFileSync()` creates parent directories recursively as needed

- Add `Switch.profiles`, `Switch.currentProfile()`, `Switch.selectProfile()` ([#77](https://github.com/TooTallNate/nx.js/pull/77))

- Set the proper byte length of the `Application#icon` ([`4bb8a5c7b77e27d0be8123cb1934814a0a89f85b`](https://github.com/TooTallNate/nx.js/commit/4bb8a5c7b77e27d0be8123cb1934814a0a89f85b))

- Mark `Switch` and `WebAssembly` namespaces as non-enumerable ([`055c9f3b0b2ac35536604aa2dcb1efb6cf399bad`](https://github.com/TooTallNate/nx.js/commit/055c9f3b0b2ac35536604aa2dcb1efb6cf399bad))

- Fix successful TCP connect ([`43190bbf5b127b179dabc30ac86038005350ca5e`](https://github.com/TooTallNate/nx.js/commit/43190bbf5b127b179dabc30ac86038005350ca5e))

- Declare globals with `var` instead of `const` to make them visible on `globalThis` ([`e6e1cb042ba030acf362f90efd350ae186622fda`](https://github.com/TooTallNate/nx.js/commit/e6e1cb042ba030acf362f90efd350ae186622fda))

- Add `required: true` option to `Switch.currentProfile()`, and cache result for future calls ([`0f84ee1b4d823bac57de2e6c163d43917cc4757d`](https://github.com/TooTallNate/nx.js/commit/0f84ee1b4d823bac57de2e6c163d43917cc4757d))

## 0.0.26

### Patch Changes

- Set esbuild and TypeScript compile target to "es2022" ([`62951c61fb846aeb2201b21f8c6a03c8adae96e8`](https://github.com/TooTallNate/nx.js/commit/62951c61fb846aeb2201b21f8c6a03c8adae96e8))

- Add `ImageBitmap` class ([`d9db93b6c2b5dc33f817893f2c1aa142736009c6`](https://github.com/TooTallNate/nx.js/commit/d9db93b6c2b5dc33f817893f2c1aa142736009c6))

- Add `Sensor` base class ([`6ab19dcb6f5922a25805f3b1decfe02959bde362`](https://github.com/TooTallNate/nx.js/commit/6ab19dcb6f5922a25805f3b1decfe02959bde362))

- Make `IRSensor` use `ImageBitmap` instead of `ImageData` ([`f8d7beed76a2331ee83ef015046bd214a2156dda`](https://github.com/TooTallNate/nx.js/commit/f8d7beed76a2331ee83ef015046bd214a2156dda))

- Rename `ListenOpts` interface to `ListenOptions` ([`2964d88e253dccbb1fedd676bbcb68017530eef7`](https://github.com/TooTallNate/nx.js/commit/2964d88e253dccbb1fedd676bbcb68017530eef7))

- Propagate TCP `connect()` error to JS ([`9c3b9655a3360490906eb5106953ed9855536c53`](https://github.com/TooTallNate/nx.js/commit/9c3b9655a3360490906eb5106953ed9855536c53))

- Use `quickjs-ng` ([`ba52a51ca85c86649f36b13d41f2ae173c953de6`](https://github.com/TooTallNate/nx.js/commit/ba52a51ca85c86649f36b13d41f2ae173c953de6))

- Add `accept` shorthand for `Switch.listen()` ([`150467b4fd4f4c73e1d6d22578a45ba904289ea7`](https://github.com/TooTallNate/nx.js/commit/150467b4fd4f4c73e1d6d22578a45ba904289ea7))

- Return same Promise instance for `navigator.getBattery()` ([`41081fb0f01fb79cacc453d0832822a394c56df4`](https://github.com/TooTallNate/nx.js/commit/41081fb0f01fb79cacc453d0832822a394c56df4))

- Add `AmbientLightSensor` class ([`d7482c0931ae04f3270f447e1dcbd62954318a9a`](https://github.com/TooTallNate/nx.js/commit/d7482c0931ae04f3270f447e1dcbd62954318a9a))

- Add `Switch.IRSensor` class ([`804b9f379e8f0da33e6bd726da8a1d2584c2d354`](https://github.com/TooTallNate/nx.js/commit/804b9f379e8f0da33e6bd726da8a1d2584c2d354))

- Add `Switch.Application` class and `Switch.applications` iterator ([#72](https://github.com/TooTallNate/nx.js/pull/72))

- Fix printing error if `runtime.js` throws an error ([`91db41d4c0c86fe413a4330aeedb994a98b53a5c`](https://github.com/TooTallNate/nx.js/commit/91db41d4c0c86fe413a4330aeedb994a98b53a5c))

- Mark `id` as optional in `clearTimeout()` and `clearInterval()` ([`98654782f18c16e770124eaaefeef87e4b822396`](https://github.com/TooTallNate/nx.js/commit/98654782f18c16e770124eaaefeef87e4b822396))

- Return 16 for `navigator.maxTouchPoints` ([`e23ae02b96306915dccf299dfcb2fd31c75e0c1c`](https://github.com/TooTallNate/nx.js/commit/e23ae02b96306915dccf299dfcb2fd31c75e0c1c))

- Implement Canvas `roundRect()` in C ([#74](https://github.com/TooTallNate/nx.js/pull/74))

- Remove unused `ConnectOpts` interface ([`143b53126e199287ef86e506fafff3765a57c4a2`](https://github.com/TooTallNate/nx.js/commit/143b53126e199287ef86e506fafff3765a57c4a2))

- Add support for the `maxWidth` option in Canvas `fillText()`/`strokeText()` ([`09e1ac24a16d4e2ea9f484141cef7cc37373e241`](https://github.com/TooTallNate/nx.js/commit/09e1ac24a16d4e2ea9f484141cef7cc37373e241))

- Re-implement source mapping using CallSite API ([`59d3dec8427224137b4d6bcdf5a2701375741e9c`](https://github.com/TooTallNate/nx.js/commit/59d3dec8427224137b4d6bcdf5a2701375741e9c))

- Support `color` option in `Switch.IRSensor` ([`0ad81bb0c768903259d962fd66cace83aefccdd5`](https://github.com/TooTallNate/nx.js/commit/0ad81bb0c768903259d962fd66cace83aefccdd5))

- Add `depth` to `inspect()` ([`cca4251d4d569254b5a9d3079c881e6c3f10712f`](https://github.com/TooTallNate/nx.js/commit/cca4251d4d569254b5a9d3079c881e6c3f10712f))

- Refactor runtime type definition generator using AST modifications ([#73](https://github.com/TooTallNate/nx.js/pull/73))

## 0.0.25

### Patch Changes

- Dispatch `touchstart`, `touchmove`, and `touchend` events on the `screen` object ([`07619a955dc1c6884c011d6ec64ecd563fb911bb`](https://github.com/TooTallNate/nx.js/commit/07619a955dc1c6884c011d6ec64ecd563fb911bb))

- Use `performance.now()` in `requestAnimationFrame()` callback ([`6a40a1ea7bccbf0a9df83146c10ac65744fc4e4f`](https://github.com/TooTallNate/nx.js/commit/6a40a1ea7bccbf0a9df83146c10ac65744fc4e4f))

- Add missing `TextMetrics` type ([`475261f1cf04703a9bb443f52b18b7de81a1b066`](https://github.com/TooTallNate/nx.js/commit/475261f1cf04703a9bb443f52b18b7de81a1b066))

- Refactor to prevent `INTERNAL_SYMBOL` from leaking into the public types ([`2200e6eb8385db41600d34344dbd73ebc57b49a9`](https://github.com/TooTallNate/nx.js/commit/2200e6eb8385db41600d34344dbd73ebc57b49a9))

- Add Canvas `textBaseline` ([`df93c6fe8632504db94b596b04d957ca959fb815`](https://github.com/TooTallNate/nx.js/commit/df93c6fe8632504db94b596b04d957ca959fb815))

- Move rendering mode handling to C side ([`b14161f9baaf54de93f6a046aee428617fc72198`](https://github.com/TooTallNate/nx.js/commit/b14161f9baaf54de93f6a046aee428617fc72198))

- Move `keydown` and `keyup` events to the `window` object ([`04008ba8972c81f799546ad3785d708e2c2d2673`](https://github.com/TooTallNate/nx.js/commit/04008ba8972c81f799546ad3785d708e2c2d2673))

- Add `console.printErr()` ([`1085e6d854ea54fc27fcbd5a6cdf82c64b29aa70`](https://github.com/TooTallNate/nx.js/commit/1085e6d854ea54fc27fcbd5a6cdf82c64b29aa70))

- Add `console.print()` ([`ff4b8fa78a4e3c02ad918493f2dfc3688a3dda42`](https://github.com/TooTallNate/nx.js/commit/ff4b8fa78a4e3c02ad918493f2dfc3688a3dda42))

- Add Canvas `textAlign` ([`81275ee86bbb43bb967382e30a074e3dbb2ab2bb`](https://github.com/TooTallNate/nx.js/commit/81275ee86bbb43bb967382e30a074e3dbb2ab2bb))

- Add `performance.timeOrigin` and `performance.now()` ([`0433772037a99c7825d354649827f2bda272a7a4`](https://github.com/TooTallNate/nx.js/commit/0433772037a99c7825d354649827f2bda272a7a4))

- Move `Switch.vibrate()` to `navigator.vibrate()` ([`b0e81f33e5d1834e27a3b7bc3f9dc92bf473d478`](https://github.com/TooTallNate/nx.js/commit/b0e81f33e5d1834e27a3b7bc3f9dc92bf473d478))

- Convert `Switch` global into a proper "namespace" ([#70](https://github.com/TooTallNate/nx.js/pull/70))

- Move `Switch.fonts` to global `fonts` ([`52fb3910b6c571bfa65a7cb929b7ad4934f26abb`](https://github.com/TooTallNate/nx.js/commit/52fb3910b6c571bfa65a7cb929b7ad4934f26abb))

- Fix Canvas `font`, `fillStyle`, `strokeStyle` after `ctx.restore()` ([#68](https://github.com/TooTallNate/nx.js/pull/68))

- Don't throw when setting Canvas font upon parse failure ([`9f6c1cc508e3b89743db4feb985a10923b63b51e`](https://github.com/TooTallNate/nx.js/commit/9f6c1cc508e3b89743db4feb985a10923b63b51e))

- Remove `Switch.print()` method ([`5681e40f56d00a178ecfb71221406ea800ff97cc`](https://github.com/TooTallNate/nx.js/commit/5681e40f56d00a178ecfb71221406ea800ff97cc))

- Move `buttondown` and `buttonup` events to the `window` object ([`8c305fc1d8f77f283e4bb4e1e7889f7db220c273`](https://github.com/TooTallNate/nx.js/commit/8c305fc1d8f77f283e4bb4e1e7889f7db220c273))

- Make `console.debug()` write to the debug log file ([`a151db893bd0dbe1c51305da8e0772d73578314d`](https://github.com/TooTallNate/nx.js/commit/a151db893bd0dbe1c51305da8e0772d73578314d))

## 0.0.24

### Patch Changes

- Make Canvas `fill()` and `stroke()` preserve the drawing path ([`b6b8423c37f81cd8f48b8248f1cd0618f810af5b`](https://github.com/TooTallNate/nx.js/commit/b6b8423c37f81cd8f48b8248f1cd0618f810af5b))

- Use HarfBuzz for Canvas text placement and measurement ([#67](https://github.com/TooTallNate/nx.js/pull/67))

- Ensure `Path2D` constructor is defined globally ([`20cfe438e5985aab12c2660698b31c8f6468cf69`](https://github.com/TooTallNate/nx.js/commit/20cfe438e5985aab12c2660698b31c8f6468cf69))

- Fix Canvas `putImageData()` ([`1bb003b5a9eaecb2f996666e83ef97741a1e766f`](https://github.com/TooTallNate/nx.js/commit/1bb003b5a9eaecb2f996666e83ef97741a1e766f))

- Add Canvas `strokeText()` ([`f3c52b6567522a32869467e840e599d678c0fdbb`](https://github.com/TooTallNate/nx.js/commit/f3c52b6567522a32869467e840e599d678c0fdbb))

- Fix PNG and WebP image alpha channel handling ([`60c1f0bfe17c062f6294f10801dfe16aad046536`](https://github.com/TooTallNate/nx.js/commit/60c1f0bfe17c062f6294f10801dfe16aad046536))

## 0.0.23

### Patch Changes

- Add `CanvasRenderingContext2D#font` getter ([`e81ae48`](https://github.com/TooTallNate/nx.js/commit/e81ae48a71444249fb3bc96c20632af689144260))

- Log unhandled errors / promise rejections to the debug log file ([`2055162`](https://github.com/TooTallNate/nx.js/commit/20551622ae681174cccaaebc23346562907e3eb2))

- Add `Switch.version.mbedtls` ([`6c18661`](https://github.com/TooTallNate/nx.js/commit/6c18661fbf60d3472e5f411fa64276b7eb16935a))

- Use mbedtls to support Socket TLS `secureTransport: 'on'` ([#58](https://github.com/TooTallNate/nx.js/pull/58))

- Fix `resolve()` being inadventently added as a global function ([`275602f`](https://github.com/TooTallNate/nx.js/commit/275602f1404cd4a650cbf0c9d29b6b0f6a292221))

- Make `Event#preventDefault()` only work when `cancelable: true` ([`28addd4`](https://github.com/TooTallNate/nx.js/commit/28addd49da71cd710cad6b475dea5828b438f018))

- - Make `screen` implement the Canvas API ([#63](https://github.com/TooTallNate/nx.js/pull/63))
  - Add `OffscreenCanvas` and `OffscreenCanvasRenderingContext2D`
  - Remove `Switch.screen`

- Add Canvas `imageSmoothingQuality` ([`885de44`](https://github.com/TooTallNate/nx.js/commit/885de447309826af5c8a510d862cd953dcdda605))

- Add Canvas `imageSmoothingEnabled` ([`a55fcf2`](https://github.com/TooTallNate/nx.js/commit/a55fcf2612f69788ca694e7684c615f02b774e93))

- Add Canvas `globalCompositeOperation` ([`50e4168`](https://github.com/TooTallNate/nx.js/commit/50e4168707595f755111bafac3f4e0a02e066834))

- Add Canvas `clearRect()`, fix `strokeRect()` ([`94697da`](https://github.com/TooTallNate/nx.js/commit/94697da04d5449af9abd23a653b2d71f55a7a833))

- Add initial global `screen` object ([`057c5bf`](https://github.com/TooTallNate/nx.js/commit/057c5bf76290b8444c86eb1370320ee2bf61a035))

- Fix bug where `inspect()` would print "[Circular]" for object sub-properties ([`a197c84`](https://github.com/TooTallNate/nx.js/commit/a197c84d48badab5e0443bdf70e3c8a0d1222d6f))

- Add `navigator.platform` ([`79b5f00`](https://github.com/TooTallNate/nx.js/commit/79b5f00756bc71207500d51347adebd10096094d))

- Vendor `EventTarget` implementation ([`56189ae`](https://github.com/TooTallNate/nx.js/commit/56189ae177241296bf261d85eef817d8ed2cbd22))

- Add support for `https:` protocol in `fetch()` ([`cd8557b`](https://github.com/TooTallNate/nx.js/commit/cd8557b6a913e5db7b38f12ceba6d1123f0bd925))

- Enable color (emoji) fonts ([`412adc1`](https://github.com/TooTallNate/nx.js/commit/412adc1a5cdc5df4148a1b06c774aede029d5c93))

- Add `window` as alias to `globalThis` ([`06bdc88`](https://github.com/TooTallNate/nx.js/commit/06bdc88f4fd6119212efce69d0500087f604da42))

- Add `requestAnimationFrame()`, `cancelAnimationFrame()`, and global "unload" event ([`4e4f6ec`](https://github.com/TooTallNate/nx.js/commit/4e4f6ec13872b65f8d17e53ed2d4a5164f5d61f0))

  This is technically a breaking change since the `Switch` "frame" and "exit" events are no longer dispatched.

  To migrate from the "frame" event, use a `requestAnimationFrame` loop.
  To migrate from the Switch "exit" event, use a global "unload" event.

- Decode file path URL in filesystem operations ([`9fa8051`](https://github.com/TooTallNate/nx.js/commit/9fa8051a608876e7d6d4fd642c2e89f216ca5f8c))

## 0.0.22

### Patch Changes

- Add `navigator.virtualKeyboard` ([#55](https://github.com/TooTallNate/nx.js/pull/55))

- Fix memory leak in TCP `write()` function ([`8cffbfa`](https://github.com/TooTallNate/nx.js/commit/8cffbfab27e17c8c58cef49efed8510b50ec28fd))

- Fix false-positive errors in FS sync functions ([`c40faa9`](https://github.com/TooTallNate/nx.js/commit/c40faa92718f8d2197c2045afbc5fd24451b510a))

- Add initial TCP server API ([#54](https://github.com/TooTallNate/nx.js/pull/54))

- Print with multiple lines when inspecting large objects ([`59beb73`](https://github.com/TooTallNate/nx.js/commit/59beb73b1e1fb49880b471f6a47438f7313e0021))

- Add `DOMRectReadOnly` and `DOMRect` ([`ea2c8e9`](https://github.com/TooTallNate/nx.js/commit/ea2c8e9df3893f7b6ea7786a297c31308c3adb93))

- Add `ListenOpts` interface ([`798d601`](https://github.com/TooTallNate/nx.js/commit/798d601236f60bb0bb06e7c94810e4aa57d11a97))

- Add `Switch.networkInfo()` function ([`9dd5af9`](https://github.com/TooTallNate/nx.js/commit/9dd5af972c9459a5754bca4ae12094603399b00b))

- Resize poll file descriptors array when necessary ([`a2dddad`](https://github.com/TooTallNate/nx.js/commit/a2dddadde942096836683c3306eb7b96d23da15f))

- Detect `class` values in `inspect()` ([`4cc683e`](https://github.com/TooTallNate/nx.js/commit/4cc683e344da6c5f0c5c5578b88448d003a95b9d))

- Add `Socket` class, which is returned by `Switch.connect()` ([#57](https://github.com/TooTallNate/nx.js/pull/57))

- Support returning non-string in `inspect.custom` function ([`bde1ab0`](https://github.com/TooTallNate/nx.js/commit/bde1ab090be09a1fbc2a87a8fb959ca0133ab6e2))

## 0.0.21

### Patch Changes

- Add "utf8" as an accepted encoding for `TextDecoder` ([`b433831`](https://github.com/TooTallNate/nx.js/commit/b433831d7ad5491ebdfeff3ecc67b3f778c4d0da))

- Add `console.trace()` ([`cc6a443`](https://github.com/TooTallNate/nx.js/commit/cc6a443ff4b1e89414f098acda05dba5d6df31dc))

- Add `navigator.getBattery()` API ([`4d8f380`](https://github.com/TooTallNate/nx.js/commit/4d8f380357e2ce402b39ae8833d52d48fe6a7a0a))

- Make `globalThis` inherit from `EventTarget` ([`7f7d961`](https://github.com/TooTallNate/nx.js/commit/7f7d9610d74446b9af924ce05d0cb904891a53a5))

- Implement `WebAssembly.Memory#grow()` ([`ec79b19`](https://github.com/TooTallNate/nx.js/commit/ec79b199adb683d5f36a80b8c602dbe5b90176aa))

- Add "unhandledrejection" global event when a Promise is not caught ([`4eff094`](https://github.com/TooTallNate/nx.js/commit/4eff094b21fb48fa097ef5606e0902ded8d04f43))

- Fix reference to `BufferSource` type in WASM namespace ([`7541564`](https://github.com/TooTallNate/nx.js/commit/754156410b500159714c445e908b9bd2b9c72942))

- Add `navigator.maxTouchPoints` ([`2ef1bf8`](https://github.com/TooTallNate/nx.js/commit/2ef1bf8126be35610719cb0ecff9243a57c26e14))

- Add a few `EventTarget` related types / interfaces ([`a3b7ab6`](https://github.com/TooTallNate/nx.js/commit/a3b7ab664aad054a7081397c7df1a3a349d27fc0))

- Implement `import.meta` ([`612a208`](https://github.com/TooTallNate/nx.js/commit/612a2080f441045a728c4f109ce68312d78691ec))

- Free the arguments for thread pool callbacks ([`ddcc4b9`](https://github.com/TooTallNate/nx.js/commit/ddcc4b9ac093be4750b89d208c63019fe753b85c))

- Add type definitions for `EventTarget` interface on `globalThis` ([`e0f2439`](https://github.com/TooTallNate/nx.js/commit/e0f243931a75cdc9a778995a3d099a440e66da11))

- Continue event loop when `event.preventDefault()` is called for "error" or "unhandledrejection" ([`99ccc71`](https://github.com/TooTallNate/nx.js/commit/99ccc713db7f86ae99f6e3adc512df4f8a6b417f))

- Add source map tracing in error stack traces ([#48](https://github.com/TooTallNate/nx.js/pull/48))

- Add `ErrorEventInit` interface ([`99cf6dd`](https://github.com/TooTallNate/nx.js/commit/99cf6dd2989ea010d6763ebddaeb83310572c4ad))

- Add "error" global event when an Error is not caught ([`436f4d2`](https://github.com/TooTallNate/nx.js/commit/436f4d26cf5c93921738c99db19adb5172a49382))

- Implement initial `WebAssembly.Table` export functionality ([`9ef02b1`](https://github.com/TooTallNate/nx.js/commit/9ef02b117eac69b8563c0ac0877a52c6e639e2ed))

- Implement WASM imported function return value ([`a4fb327`](https://github.com/TooTallNate/nx.js/commit/a4fb32771f11eba2f00f1060626c18e9547ff889))

## 0.0.20

### Patch Changes

- Handle `WebAssembly.Memory` buffer growing ([`b950962`](https://github.com/TooTallNate/nx.js/commit/b95096252ac58ef69bf26ec05c492731fc840456))

- Delete the `leaks.txt` file when empty ([`11288bf`](https://github.com/TooTallNate/nx.js/commit/11288bfbc896042e9dc8dcc1a50024fdb6f8f513))

- Fix string memory leak in `Switch.writeFileSync()` ([`aa87ace`](https://github.com/TooTallNate/nx.js/commit/aa87acede559dab6d7a75153521cfdee46d8d95a))

- Fix NULL segfault when WASM module contains functions / globals without a name ([`d433882`](https://github.com/TooTallNate/nx.js/commit/d4338827bb0d0dc1407a35c1226032c46fbc6efd))

- Write QuickJS leaks detection output to `leaks.txt` file ([`78e4790`](https://github.com/TooTallNate/nx.js/commit/78e4790f3a6782d2f3938e7f7316a4133528b733))

- Implement WASM "memory" type import ([`ba0479a`](https://github.com/TooTallNate/nx.js/commit/ba0479a597ac160e05951fb38f50fa74300df959))

- Use Promise introspection APIs from updated QuickJS fork ([`a7c23d7`](https://github.com/TooTallNate/nx.js/commit/a7c23d7d35b64becad2f4374c86314bcef99b2c5))

- Fix string memory leak in `Switch.readFileSync()` ([`d5e032e`](https://github.com/TooTallNate/nx.js/commit/d5e032ebee780344e16e000da0e4d34b22e97b38))

- Fix another crash-on-exit ref counting issue ([`254d799`](https://github.com/TooTallNate/nx.js/commit/254d799b230a86c6e05e505ab79949273d6c6c44))

- Fix object memory leak in `CanvasRenderingContext2D` ([`cf578d8`](https://github.com/TooTallNate/nx.js/commit/cf578d8efe6ca7ccbe3baec9b15d04d36f1558d6))

## 0.0.19

### Patch Changes

- Add `navigator` global with `userAgent` property ([`2331b1e`](https://github.com/TooTallNate/nx.js/commit/2331b1e5ae8e3f0b13cfa03bb65997de4061dc91))

- Add `Switch.version.wasm3` ([`8ad22c4`](https://github.com/TooTallNate/nx.js/commit/8ad22c470baf40db1099d306fa27af55f01b6329))

- Make `data:` scheme URLs work with `fetch()` ([`9a9dee4`](https://github.com/TooTallNate/nx.js/commit/9a9dee4e819e9c623606e65aa54661cbd665d1d5))

- Make the `console` functions handle printf formatters and multiple arguments ([`d22e5d2`](https://github.com/TooTallNate/nx.js/commit/d22e5d290107c0a200f1638e796fe57ac936a949))

- Make `fetch()` URL resolve relative to `Switch.entrypoint` ([`cee00d0`](https://github.com/TooTallNate/nx.js/commit/cee00d0959fc163acbd1d989c5d9abdb19467c05))

- Free JS references to make process exit cleanly ([`dfa97ae`](https://github.com/TooTallNate/nx.js/commit/dfa97ae8f87cf99680cae5f64661110b0e1de3e8))

- Fix setting `WebAssembly.Global` value before being "bound" to a WASM module ([`0e3264e`](https://github.com/TooTallNate/nx.js/commit/0e3264e6a2ac6aaae7f01a7edca93d58aa409229))

## 0.0.18

### Patch Changes

- Add `console.debug()` as an alias for `console.log()` ([`81c6692`](https://github.com/TooTallNate/nx.js/commit/81c669297868ca19e21287d4ffd6ba06443480a3))

- Add custom inspector for `URL` instances ([`b44ff24`](https://github.com/TooTallNate/nx.js/commit/b44ff2480a55d7f8a7424fd0ede60b82c8eef732))

- Add docs for global `crypto` instance ([`b0b02b7`](https://github.com/TooTallNate/nx.js/commit/b0b02b78ae5c705fb391f1b486cfad9f22561ced))

- Add `WebAssembly` (WASM) implementation ([#12](https://github.com/TooTallNate/nx.js/pull/12))

- Fix `setTimeout()` / `clearTimeout()` bundle defined name ([`05a0ad6`](https://github.com/TooTallNate/nx.js/commit/05a0ad65fe09e06c5f621335193a6f7692127561))

- Fix spacing when rendering Error stack in `inspect()` ([`7d5d94c`](https://github.com/TooTallNate/nx.js/commit/7d5d94c205fe1039a7664e443dadbd0cd058601a))

- Make `ReadableStream` work with `for await...of` loops ([`27cb966`](https://github.com/TooTallNate/nx.js/commit/27cb9661b232d0cfeb12745cc189a2662d57fab5))

- Fix `inspect()` when `constructor` is falsy ([`daae521`](https://github.com/TooTallNate/nx.js/commit/daae52108957062ff37d13524b72321a58331060))

- Make `Switch.cwd()` return a string ([`7acbfad`](https://github.com/TooTallNate/nx.js/commit/7acbfad091a8626771a3e98c1bb2e157133ea7ce))

## 0.0.17

### Patch Changes

- Mark `DOMPoint.fromPoint()` as static ([`2c31aea`](https://github.com/TooTallNate/nx.js/commit/2c31aea00700e7aff1785eac76017e4d720e2cc9))

- Add esbuild bundle script ([`1e20a42`](https://github.com/TooTallNate/nx.js/commit/1e20a42b4c8f971fb72594682e691aca2fc56450))

- Remove private class field usage from `Blob` ([`f1a4837`](https://github.com/TooTallNate/nx.js/commit/f1a483751f49cc1a766937f6e9e7c6efa2f372ca))

- Move a few Event-related interfaces in-house ([`93c5c59`](https://github.com/TooTallNate/nx.js/commit/93c5c59603fa09269de1f4f7afea74d392bd154d))

- Update `typescript` to v5.2.2 ([`7e03f10`](https://github.com/TooTallNate/nx.js/commit/7e03f10787a30087d40509fef563c1349bb9b860))

- More robust filtering of `globalThis` interfaces on compiled type definitions ([`07801fe`](https://github.com/TooTallNate/nx.js/commit/07801fe9dbd1d04ed6e97ac5f8fdfb3fb1a0c349))

- Add support for DOMPoint value for `radii` parameter in `Canvas#roundRect()` ([`deee32f`](https://github.com/TooTallNate/nx.js/commit/deee32fe4aa62beb10eb92f5d2f1ca8afb394066))

## 0.0.16

### Patch Changes

- Use TypeDoc to generate docs website ([`ef53cef`](https://github.com/TooTallNate/nx.js/commit/ef53cef1c57e66f0855df92977cc6f0d4a17de27))

- Rename `Switch` class to `SwitchClass` ([`ef758a6`](https://github.com/TooTallNate/nx.js/commit/ef758a69df898a12ceaab809e9bd5327cb8c2041))

- Add docs for `URLSearchParams` ([`4560eef`](https://github.com/TooTallNate/nx.js/commit/4560eef63b0edcc5ba40aeba5a0880e4ccc67287))

- Remove `INTERNAL_SYMBOL` from `CanvasRenderingContext2D` ([`583cfd4`](https://github.com/TooTallNate/nx.js/commit/583cfd458e615264ae11a5a3a84f6c8450c2c38d))

- Remove instances of `globalThis` from types ([`62ceed4`](https://github.com/TooTallNate/nx.js/commit/62ceed41402bcddfc2216c2782a702789f3204f9))

- Disallow "body" for `GET`/`HEAD` requests ([`e60d92a`](https://github.com/TooTallNate/nx.js/commit/e60d92affebcb7a819d5f32c27aeabc52fc7b0b1))

- Add `Switch.vibrate()` ([`e742556`](https://github.com/TooTallNate/nx.js/commit/e742556c9110f786be80a2b756cff7b1c32f4506))

- Add "png", "turbojpeg" and "webp" to `Switch.version` ([`6596d91`](https://github.com/TooTallNate/nx.js/commit/6596d919f7ef8dd97f06cb1cb9ab48a4aed0bc32))

- Remove "es2020.intl" since `Intl` is not implemented in QuickJS ([`69f38a2`](https://github.com/TooTallNate/nx.js/commit/69f38a24f1b1bc19d60361a125992b16f7cd27e3))

- Begin moving DOM interfaces in-house ([`c45b11b`](https://github.com/TooTallNate/nx.js/commit/c45b11b172555b0970b6d2b2cd9efb1361e2d904))

- Add `DOMPoint` and `DOMPointReadOnly` ([`8919b14`](https://github.com/TooTallNate/nx.js/commit/8919b14e5b8c41309cc131b371cc98cec1a95424))

- Clean up some libnx services upon exit ([`3cfb62a`](https://github.com/TooTallNate/nx.js/commit/3cfb62a3894afccf15b24436725ed53c0e126c17))

- Add docs for `EventTarget` ([`6dd003d`](https://github.com/TooTallNate/nx.js/commit/6dd003d15eaac45daec17f393b52d7e3ad5ba783))

- Use `dts-bundle-generator` to create runtime type definitions ([`4da0301`](https://github.com/TooTallNate/nx.js/commit/4da0301296828119305d5c40539514901d2f9fee))

- Add types for all Web Streams classes/interfaces ([`6f050e8`](https://github.com/TooTallNate/nx.js/commit/6f050e8560c628afdb565fa60347fc885f4b9156))

- Fix buffer size compile warning ([`0860f46`](https://github.com/TooTallNate/nx.js/commit/0860f463e392ab34a66a8006fc035795a1903e69))

- Add `Headers#getSetCookie()` ([`60ac070`](https://github.com/TooTallNate/nx.js/commit/60ac070d109aa89fb00ff800cf1f424d2614e1aa))

## 0.0.15

## 0.0.14

### Patch Changes

- Add `File` ([`192b1d1`](https://github.com/TooTallNate/nx.js/commit/192b1d13ea61c8a062003a95a06739cb795d4d3c))

- Add `FormData` ([`f21f042`](https://github.com/TooTallNate/nx.js/commit/f21f042c18032bc5d23540d4fd7fbe9ce2fd2e6c))

- Remove `Symbol.hasInstance` from `Blob` ([`6f5ef58`](https://github.com/TooTallNate/nx.js/commit/6f5ef58c77bfa9a456c690fcc708253a1e1c36d3))

- Fix `CanvasRenderingContext2D` class to be compatible with global type definition ([`019adac`](https://github.com/TooTallNate/nx.js/commit/019adac50c66e269de1319d68d68f3a185769f7d))

- Updated logo with vector ([#20](https://github.com/TooTallNate/nx.js/pull/20))

- Set `Symbol.toStringTag` on all global classes ([`e888b51`](https://github.com/TooTallNate/nx.js/commit/e888b51fbb83f13cd1fba03f4459e9b775037e5a))

- Add support for `blob:` URLs in `fetch()` ([`9f663e9`](https://github.com/TooTallNate/nx.js/commit/9f663e9a0e0ae1c20d095c324993e3fbdbce28f3))

- Add `ImageData` as a global ([`a2473e6`](https://github.com/TooTallNate/nx.js/commit/a2473e6d1db3d7b20a299089382562bed8de4d69))

- Fix Canvas `ctx.font` setter to not throw upon empty string ([`4ddb225`](https://github.com/TooTallNate/nx.js/commit/4ddb225c6280c1f7885f73120e8e1687a69ec41c))

- Add `URL.createObjectURL()` and `URL.revokeObjectURL()` ([`9905c8a`](https://github.com/TooTallNate/nx.js/commit/9905c8abbd1781fa9a3fffee650702aa9a5fe14f))

- Support `FormData` encode/decode in `Body` class ([`1df3bfe`](https://github.com/TooTallNate/nx.js/commit/1df3bfe09a3ea717071c80dae3a42c46caab022b))

- Fix passing `File` instance to `FormData` ([`ed38043`](https://github.com/TooTallNate/nx.js/commit/ed380430119d61285b41877bef4351295e0fe0f1))

- Support `path` parameter in Canvas `fill()` method ([`756b5cf`](https://github.com/TooTallNate/nx.js/commit/756b5cf98cc29e50ca4c554ac6ffd6d64e9d0039))

- Add `crypto.getRandomValues()` and `crypto.randomUUID()` ([`f4d007c`](https://github.com/TooTallNate/nx.js/commit/f4d007c15160c99caf020c7f5b49c93bf3a54fdf))

- Prompt for package manager (pnpm, npm or yarn) and install dependencies ([`a43c1ac`](https://github.com/TooTallNate/nx.js/commit/a43c1acae2d6b6c1a32f26ef6d88b0daa891dff3))

- Add `Path2D` ([`be90649`](https://github.com/TooTallNate/nx.js/commit/be90649022f7b7c56209cdcad338330dd618d2c9))

## 0.0.13

### Patch Changes

- Add `Image` (currently only PNG support) ([`0227d73`](https://github.com/TooTallNate/nx.js/commit/0227d73da26eaa65b38283e0c68282476617f648))

- Add Canvas `drawImage()` ([`9efc267`](https://github.com/TooTallNate/nx.js/commit/9efc267b4ebf3648ad199103665ea1ece4df73d6))

- Add support for WebP in `Image` ([`0fad48d`](https://github.com/TooTallNate/nx.js/commit/0fad48d0bb8acf2518972cc2aeb79b61e5c99d9d))

- Add Canvas `globalAlpha` ([`ccb10f5`](https://github.com/TooTallNate/nx.js/commit/ccb10f5da28440da6e59e2efbd42776875f70cfa))

- Add support for JPEG in `Image` ([`5fb65a4`](https://github.com/TooTallNate/nx.js/commit/5fb65a445beb33750eac0e68ecc84f981d226aed))

## 0.0.12

### Patch Changes

- Add `Switch.writeFileSync()` function ([`7ac3cca`](https://github.com/TooTallNate/nx.js/commit/7ac3cca46f9042399c8164ede4eceacb82c0f4bc))

- Add `Blob` ([`9c1b3d1`](https://github.com/TooTallNate/nx.js/commit/9c1b3d1e19f55285b7cff2b487221a045419c954))

- Fix Canvas `putImageData()` ([`8d7552b`](https://github.com/TooTallNate/nx.js/commit/8d7552bc30089becddbca2f1b2799fb44f11f88a))

- Fix Canvas `getImageData()` ([`c10a105`](https://github.com/TooTallNate/nx.js/commit/c10a105e0ccbe3004d51be65bb61c94cf7547943))

- Add Canvas `clip()` ([`af7a606`](https://github.com/TooTallNate/nx.js/commit/af7a606b1c2ec7f747f602b1374efd30f75a65e2))

- Add Canvas `roundRect()` ([`45321a6`](https://github.com/TooTallNate/nx.js/commit/45321a654995c45cb43baf72b388ee2d4d768e11))

- Better organization for polyfills ([`31dd7ad`](https://github.com/TooTallNate/nx.js/commit/31dd7ad2ecb83808da659df684a0c7713fc2e797))

- Add Canvas `save()` and `restore()` ([`34f2756`](https://github.com/TooTallNate/nx.js/commit/34f275647e3e556ac9cda82e7504112ba0f4dbe6))

- Add Canvas `strokeRect()` ([`2050801`](https://github.com/TooTallNate/nx.js/commit/20508014f63147b817d7b0615f5c02270e99864e))

- Add initial `fetch()` implementation. Includes globals: ([`f4ecc23`](https://github.com/TooTallNate/nx.js/commit/f4ecc23a8db1311ad73130646e180a0e028c1cde))

  - `Headers`
  - `Request`
  - `Response`
  - `fetch()`

- Add support for selecting fonts with modifications (weight, etc.) ([`67e97ce`](https://github.com/TooTallNate/nx.js/commit/67e97ce384a8c5a2d1a4fce8ea5cb52033ba2278))

## 0.0.11

### Patch Changes

- Add `ErrorEvent` polyfill ([`af2a932`](https://github.com/TooTallNate/nx.js/commit/af2a9329a575642ea7a5d547cd906af03dd406e7))

- Add Canvas `beginPath()`, `closePath()`, `fill()`, `stroke()`, `moveTo()`, `lineTo()`, `rect()` ([`a54f605`](https://github.com/TooTallNate/nx.js/commit/a54f60509d618b5128cd29e11f62fdc2348ee3d7))

- Move all dependencies to dev, since they get bundled ([`a4ea4f2`](https://github.com/TooTallNate/nx.js/commit/a4ea4f2134d6afc4f8149120f03b0ace88b7d623))

- Set app title to `nx.js` and add logo to `.nro` file ([`d4b1996`](https://github.com/TooTallNate/nx.js/commit/d4b19961b3799fe3f9725a5670329f11a8673452))

- Add Canvas `lineJoin`, `lineCap`, and `lineDashOffset` ([`26ee360`](https://github.com/TooTallNate/nx.js/commit/26ee36002169b356787e6629490e9eaf834ed5e9))

- Add Canvas `strokeStyle` ([`c0ba341`](https://github.com/TooTallNate/nx.js/commit/c0ba34116470bf79f9594c2de0db00f930c39cc6))

- Add `clientX` and `clientY` to touch events ([`dcc0519`](https://github.com/TooTallNate/nx.js/commit/dcc0519dd234d827255ffc05c08637c05c023ada))

- Add Canvas `getTransform()`, `bezierCurveTo()`, and `quadraticCurveTo()` ([`eb6ae49`](https://github.com/TooTallNate/nx.js/commit/eb6ae49b99a8e4e546c5ac9e76469d3ea28c55ea))

- Prevent further code execution upon initialization error ([`254ae9c`](https://github.com/TooTallNate/nx.js/commit/254ae9cfeea64acad08cf5707d239dbc2d9ab1c1))

- Add Canvas `setTransform()`, `resetTransform()`, `getLineDash()`, `setLineDash()`, and `lineWidth` getter ([`1e15670`](https://github.com/TooTallNate/nx.js/commit/1e156707875245e23f3d9d9ef3c15171cd6be209))

- Add `TextEncoder` polyfill and use better `TextDecoder` implementation ([`fe7fba0`](https://github.com/TooTallNate/nx.js/commit/fe7fba019ab22e11d6beabdd492fd7741ed5eed2))

- Add Canvas `arc()`, `arcTo()`, and `ellipse()` ([`6bf58b5`](https://github.com/TooTallNate/nx.js/commit/6bf58b582b6036879bd5afb20d83a1bbb2fd2ff7))

- Add initial `poll()` implementation ([#15](https://github.com/TooTallNate/nx.js/pull/15))

  - Adds `Switch.connect()`
  - Adds `Switch.read()`
  - Adds `Swtich.write()`

- Add Canvas `transform()` ([`8afa279`](https://github.com/TooTallNate/nx.js/commit/8afa279e3f51f4aae1c318f81ed8fcf736a23173))

- Add canvas context `rotate()`, `translate()` and `scale()` ([`674cc05`](https://github.com/TooTallNate/nx.js/commit/674cc05fd2888809fbd89c5a17473552bc3daf61))

- Fix `read_file()` NULL termination off-by-one error ([`902de42`](https://github.com/TooTallNate/nx.js/commit/902de42dfc0e968bf2e549048552e0fd3c160980))

- Accept `BufferSource` in `Switch.read()` and string in `Switch.write()` ([`b3a0810`](https://github.com/TooTallNate/nx.js/commit/b3a0810d0482e781c00799f8e589a4c6958f3686))

- Add Canvas `miterLimit` ([`02722a5`](https://github.com/TooTallNate/nx.js/commit/02722a553dcd900eb2822b13b96630e502540d8f))

## 0.0.10

### Patch Changes

- 6074fb2: Add web streams polyfill
- 835efcf: Fix infinite loop upon circular references in `Switch.inspect()`
- 150e55c: Add `Switch.chdir()`
- 209ebb8: Fix indexing in `Switch.argv`
- 01befe9: Fix `Switch.readDirSync()` throwing an error upon failure
- b250662: Set NACP version for output `nxjs.nro`
- 806737b: Add `Switch.stat()`
- b0dde04: Fix memory leak in `Switch.env.toObject()`
- 168a024: Add `Promise` introspection to `Switch.inspect()`
- 95e5954: Add `Switch.remove()`
- 26d38f0: Add `Switch.env.delete()` and add error handling for env `get()` and `set()`
- 091683b: Add class name when inspecting objects in `Switch.inspect()`
- 97afca5: Add `Switch.version` object
- ce8f8ac: Fix resolving more than one IP address in `Switch.resolveDns()`
- 901d941: Add `AbortController` and `AbortSignal` polyfills

## 0.0.9

### Patch Changes

- fd5b863: Disable err printing on thpool
  (for some reason, this fixes printing without a newline, for example on the REPL app)
- 19e11c7: Add threadpool, with new asynchronous functions:
  - `Switch.readFile() -> Promise<ArrayBuffer>`
  - `Switch.resolveDns() -> Promise<string[]>`
- b050eb6: Fix segfault upon exit when rendering in "console" mode

## 0.0.8

### Patch Changes

- c553611: Properly initialize FontFace class ID
- 82452c4: Add `console.error()`
- ab44617: Add `Switch.entrypoint`
- 7de26ff: Render `undefined` as grey
- 3cb2a94: Add support for `Promise` fulfillment
- d3b658b: Add `console.warn()`
- 94a90f1: Add `Switch.inspect()`
- b22fd00: Add yellow coloring to `console.warn()`
- 81d325b: Add Error inspection and custom inspect symbol
- dcdeefb: Add `Switch.argv` TypeScript definition
- 91ec2ec: Add `Switch.native.appletGetAppletType()` and `AppletType` enum to constants package

## 0.0.7

### Patch Changes

- 02b388c: Make `console.log` be a bound function
- b084cf7: Fix backslash key mapping
- 9b52d78: Filter out "." and ".." from `Switch.readDirSync()`

## 0.0.6

### Patch Changes

- 0cc389c: NULL terminate the source code file reads
- 24e9dff: Add initial keyboard support with `keydown` and `keyup` events
- d0819bf: Remove test Class ID code

## 0.0.5

### Patch Changes

- 4bc3271: .

## 0.0.4

### Patch Changes

- b889930: Debugging release workflow

## 0.0.3

### Patch Changes

- a0867ca: Debug release workflow

## 0.0.2

### Patch Changes

- 343c3d7: Begin implementing `ctx.measureText()`

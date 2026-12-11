# @nx.js/http

## 0.0.9-beta.0

### Patch Changes

- fix: chunked request bodies no longer fail with `Expected \r\n after data chunk` when a chunk line ends exactly at the end of a read. `readUntilEol()` now always strips the trailing CRLF. ([#431](https://github.com/TooTallNate/nx.js/pull/431))

## 0.0.8

### Patch Changes

- Fix HTTP server error handling and header bugs: ([#309](https://github.com/TooTallNate/nx.js/pull/309))
  - Add try/catch around request handler to return 500 on errors and always close socket
  - Await `w.write()` in `writeResponse` to ensure headers are flushed before body
  - Use `headers.append()` instead of `headers.set()` in `toHeaders()` to preserve duplicate headers
  - Only set default `content-type: text/plain` when response has a body

## 0.0.7

### Patch Changes

- Rename `StaticFileHandlerOpts` interface to `StaticFileHandlerOptions` ([`8d86759eafb0a468031226e3791c42044a88f077`](https://github.com/TooTallNate/nx.js/commit/8d86759eafb0a468031226e3791c42044a88f077))

## 0.0.6

### Patch Changes

- Use `Promise.withResolvers()` internally and remove equivalent `Deferred` class ([`bb94e10d9fe7e74eface679e35120caa9ce7cc97`](https://github.com/TooTallNate/nx.js/commit/bb94e10d9fe7e74eface679e35120caa9ce7cc97))

## 0.0.5

### Patch Changes

- Add "repository" and "homepage" fields to `package.json` ([`dfcedb338987565f93273e929b558a8214e32e06`](https://github.com/TooTallNate/nx.js/commit/dfcedb338987565f93273e929b558a8214e32e06))

## 0.0.4

### Patch Changes

- Update TypeScript to v5.5 ([#136](https://github.com/TooTallNate/nx.js/pull/136))

## 0.0.3

### Patch Changes

- Add ability to configure response headers in `createStaticFileHandler()` ([`d471fec11708f60a4dce442e24eb9318b301ea74`](https://github.com/TooTallNate/nx.js/commit/d471fec11708f60a4dce442e24eb9318b301ea74))

## 0.0.2

### Patch Changes

- Fix path traversal outside of root bug in static file handler ([`1e6bb617ed866d0c400088a7c0bed8202da7e967`](https://github.com/TooTallNate/nx.js/commit/1e6bb617ed866d0c400088a7c0bed8202da7e967))

- Refactor HTTP server implementation ([`f887e5ad4f1c160b264492d49af487c8c2c6167b`](https://github.com/TooTallNate/nx.js/commit/f887e5ad4f1c160b264492d49af487c8c2c6167b))

  - Support Keep-Alive by default
  - Support `Content-Length` and `Transfer-Encoding: chunked` bodies
  - Add tests using `vitest`

- Support streaming responses in HTTP server ([`bc9499f0795bf081b0ce606cf54e7b87b20fdaa2`](https://github.com/TooTallNate/nx.js/commit/bc9499f0795bf081b0ce606cf54e7b87b20fdaa2))

## 0.0.1

### Patch Changes

- Add initial `@nx.js/http` package ([#103](https://github.com/TooTallNate/nx.js/pull/103))

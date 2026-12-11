---
"@nx.js/runtime": patch
---

fix: ship the bundled `@nx.js/inspect` fixes in `runtime.js`. `console.log()` and `inspect()` no longer print a repeated (non-circular) reference as `[Circular *n]`, and invalid `Date` objects print `Invalid Date` instead of throwing.

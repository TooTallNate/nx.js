---
"@nx.js/runtime": patch
---

fix: canvas pixel buffers are now reported to V8 as external memory, so dropped canvases get garbage collected instead of piling up until the native heap runs out.

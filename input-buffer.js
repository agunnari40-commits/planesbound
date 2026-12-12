/* One-deep input buffer. A second press during a resolving turn is kept, not dropped. */
(function (root) {
  "use strict";

  function createBuffer() {
    return { busy: false, pending: null };
  }

  function push(buf, action) {
    if (!buf || !buf.busy) return { buf: { busy: true, pending: null }, run: action };
    return { buf: { busy: true, pending: action }, run: null };
  }

  function release(buf) {
    const run = buf ? buf.pending : null;
    return { buf: { busy: false, pending: null }, run };
  }

  const api = { createBuffer, push, release };
  root.PlanesboundInputBuffer = api;
  if (typeof module === "object" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

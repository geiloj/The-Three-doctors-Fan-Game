#!/bin/sh
cd "$(dirname "$0")"
{ cat src/00-head.html; for f in src/*.js; do echo "// ===== $f ====="; cat "$f"; echo; done; echo '</script>'; echo '</body></html>'; } > index.html

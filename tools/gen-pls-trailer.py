#!/usr/bin/env python3
"""Generate src/core/plsTrailer.js (byPlsEnd / byPlsEIn) from the original ScoutList.pas."""
import re, sys
src = open(sys.argv[1], encoding='latin1').read()
def arr(name):
    m = re.search(name + r'\s*:\s*array\[0\.\.185\] of Byte = \((.*?)\);', src, re.S)
    b = bytes(int(x, 16) for x in re.findall(r'\$([0-9A-Fa-f]{2})', m.group(1)))
    assert len(b) == 186
    return b.hex()
open('src/core/plsTrailer.js', 'w').write(
    "// AUTO-GENERATED from ScoutList.pas by tools/gen-pls-trailer.py - do not edit\n'use strict';\n"
    "module.exports = {\n  END: '%s',\n  INTERESTED: '%s',\n};\n" % (arr('byPlsEnd'), arr('byPlsEIn')))

#!/bin/sh
# Builds the course into a folder of its own and does everything in test/app/features.js in it, in hidden windows.
#   run.sh [--pictures FOLDER] [--stop] [NAME…]
cd "$(dirname "$0")/../.." || exit 2
mkdir -p work
[ work/windows -nt test/app/windows.swift ] || swiftc -parse-as-library -enable-bare-slash-regex test/app/windows.swift -o work/windows || exit 1
node tools/build.mjs --to work/tested || exit 1
command -v in-front > /dev/null && set -- in-front -- work/windows work/tested/index.html test/app/features.js "$@" || set -- work/windows work/tested/index.html test/app/features.js "$@"
exec "$@"

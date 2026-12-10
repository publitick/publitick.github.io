#!/bin/sh
set -eu

site_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec python3 -m http.server 8099 --bind 127.0.0.1 --directory "$site_dir"

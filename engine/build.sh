#!/usr/bin/env bash
set -euo pipefail
mkdir -p public/engine
em++ engine/scoring.cpp -std=c++20 -O3 --no-entry -s MODULARIZE=1 -s EXPORT_ES6=1 -s ENVIRONMENT=web -s EXPORTED_FUNCTIONS='["_color_score","_pair_score","_outfit_score","_packing_priority","_fashion_score"]' -o public/engine/scoring.js

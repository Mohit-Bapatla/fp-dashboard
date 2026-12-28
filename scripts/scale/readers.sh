#!/usr/bin/env bash
source scripts/scale/lab.sh
for size in "${@}";do
 lab_start "$size"
 lab_guard
 node_modules/.bin/vitest run --config scripts/scale/vitest.lab.mts catalog.lab.ts
done

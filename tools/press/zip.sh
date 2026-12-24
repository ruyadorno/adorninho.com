#!/bin/sh
# Packs the press kit's folder into the one file the page offers for download. The deploy runs it,
# so the file is never older than the folder and is not kept in the repository.
#
#     sh tools/press/zip.sh        (for looking at the page locally with its download)
set -e
cd "$(dirname "$0")/../../site/press"
rm -f adorninhos-escape-press-kit.zip
zip -r -q -X adorninhos-escape-press-kit.zip adorninhos-escape-press-kit
ls -l adorninhos-escape-press-kit.zip

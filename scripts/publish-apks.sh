#!/usr/bin/env bash
set -euo pipefail
tools="$1"
artifacts="$2"
repository=Ezz10099/visual-appeal-potential-
signer=804652c9157d908211caad8bba3aa439790db6740f6dfc9ab3a61dfa550e4c13
stage="$(mktemp -d)"
trap 'rm -rf "$stage"' EXIT

while IFS=$'\t' read -r version blob hash; do
  [[ "$version" =~ ^[1-9][0-9]{0,8}$ && "$blob" =~ ^[a-f0-9]{40}$ && "$hash" =~ ^[a-f0-9]{64}$ ]]
  name="Atmosphere-Studio-$version.apk"
  file="$stage/$name"
  tag="atmosphere-studio-v$version"
  published=false
  if gh release view "$tag" -R "$repository" >/dev/null 2>&1; then
    gh release download "$tag" -R "$repository" -p "$name" -D "$stage"
    published=true
  else
    gh api "repos/$repository/git/blobs/$blob" --jq .content | base64 -d > "$file"
  fi
  echo "$hash  $file" | sha256sum -c
  actual_signer="$("$tools/apksigner" verify --print-certs "$file" | awk '/Signer #1 certificate SHA-256 digest:/ {print $NF}')"
  [[ "$actual_signer" == "$signer" ]]
  badging="$("$tools/aapt2" dump badging "$file")"
  [[ "$badging" == *"package: name='studio.atmosphere.preview' versionCode='$version'"* ]]
  if [[ "$published" == false ]]; then
    gh release create "$tag" "$file" -R "$repository" --target "$GITHUB_SHA" --title "Atmosphere Studio Preview $version" \
      --notes "Android preview build $version. In the app, open Updates → Android app updates to check for newer signed APKs." --prerelease
  fi
done < "$artifacts"

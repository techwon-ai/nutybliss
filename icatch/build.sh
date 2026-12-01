#!/bin/sh
# Vercel build: copy the static site into dist/ and fetch product photos.
# TODO: replace the photo source with iCatch's official product images.
set -e
rm -rf dist && mkdir -p dist/img
cp -r *.html css js dist/
B=https://sscctv.net/assets
curl -fsSL -o dist/img/brand-icatch.png "$B/brands/icatch.png"
for f in 2mp-ahd-0201-300x189.jpg H.265-2MP-AI-CAM-300x266.jpg h.265ivr-300x189.jpg \
  icatch-2mp-ahd-dome-camera-model-ia-mc6201-a-300x313.jpg icatch-2mp-bullet-camera-model-ia-blc201-a-300x214.jpg \
  icatch-2mp-network-bullet-camera-model-in-hb3201z-p-300x158.jpg icatch-2mp-network-dome-camera-model-in-hc4201z-p-300x299.jpg \
  icatch-5mp-network-bullet-camera-model-in-bla501b-psd-300x209.jpg icatch-5mp-network-dome-camera-model-in-vd501b-psd-300x304.jpg \
  icatch-8mp-network-bullet-camera-model-in-bla801b-psd-300x208.jpg icatch-muliple-ip-cameras-300x158.jpg; do
  curl -fsSL -o "dist/img/$f" "$B/products/$f"
done
ls dist dist/img

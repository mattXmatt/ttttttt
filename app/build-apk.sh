#!/bin/bash
set -e

cd "$(dirname "$0")"

echo "=== 1/3 Build de l'image Docker (compilation APK) ==="
docker compose build mobile-client

echo ""
echo "=== 2/3 Extraction de l'APK ==="
mkdir -p build
docker rm tmp-apk 2>/dev/null || true
docker container create --name tmp-apk mobile-client-image:latest "" 2>/dev/null || \
docker container create --name tmp-apk mobile-client-image:latest 2>/dev/null || true
docker cp tmp-apk:/app-release.apk ./build/app-release.apk
docker rm tmp-apk

echo ""
echo "=== 3/3 Installation sur le téléphone ==="
if command -v adb &>/dev/null; then
    adb uninstall com.example.area_mobile 2>/dev/null || true
    adb install ./build/app-release.apk
    echo "=== APK installé sur le téléphone ==="
else
    echo "adb non trouvé. Installe-le avec: sudo dnf install android-tools"
    echo "APK disponible dans: ./build/app-release.apk"
fi

ls -lh ./build/app-release.apk

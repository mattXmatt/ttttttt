# Image Flutter avec Android SDK préinstallé
FROM ghcr.io/cirruslabs/flutter:stable AS builder

# Dossier de travail
WORKDIR /app

# Optimise le cache: deps d'abord
COPY pubspec.yaml pubspec.lock* ./ 
RUN flutter pub get

# Copie le reste du projet
COPY . .

# (Facultatif) vérifier l'env
RUN flutter doctor -v

# Clean previous build
RUN flutter clean

# Build release APK (--no-pub)
RUN flutter build apk --release

# Point d'entrée par défaut (rebuild si tu relances le conteneur)
CMD ["bash", "-lc", "flutter build apk --release && ls -lah build/app/outputs/flutter-apk"]

# empty environment to store the apk
FROM scratch

COPY --from=builder /app/build/app/outputs/flutter-apk/app-release.apk  /app-release.apk


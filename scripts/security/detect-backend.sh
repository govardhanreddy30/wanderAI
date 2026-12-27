#!/usr/bin/env bash
set -euo pipefail

# Auto-detect backend technology stack in the repository
STACK="unknown"
BACKEND_DIR="."

if [ -f "package.json" ] || find . -maxdepth 3 -name "package.json" -not -path "*/node_modules/*" | grep -q .; then
  PKG_FILE=$(find . -maxdepth 3 -name "package.json" -not -path "*/node_modules/*" | head -n 1)
  BACKEND_DIR=$(dirname "$PKG_FILE")
  if grep -qiE '"@nestjs/core"' "$PKG_FILE"; then
    STACK="nestjs"
  elif grep -qiE '"express"' "$PKG_FILE"; then
    STACK="nodejs-express"
  else
    STACK="nodejs"
  fi
elif find . -maxdepth 3 \( -name "pom.xml" -o -name "build.gradle" -o -name "build.gradle.kts" \) | grep -q .; then
  STACK="java-spring"
elif find . -maxdepth 3 \( -name "requirements.txt" -o -name "pyproject.toml" \) | grep -q .; then
  if grep -rqi "fastapi" . --include="*.py" 2>/dev/null; then
    STACK="python-fastapi"
  elif grep -rqi "django" . --include="*.py" 2>/dev/null; then
    STACK="python-django"
  else
    STACK="python-flask"
  fi
elif find . -maxdepth 3 -name "go.mod" | grep -q .; then
  STACK="go"
elif find . -maxdepth 3 -name "composer.json" | grep -q .; then
  STACK="php-laravel"
elif find . -maxdepth 3 -name "*.csproj" | grep -q .; then
  STACK="dotnet"
elif find . -maxdepth 3 -name "Gemfile" | grep -q .; then
  STACK="ruby-rails"
fi

echo "DETECTED_STACK=$STACK"
echo "BACKEND_DIR=$BACKEND_DIR"

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "stack=$STACK" >> "$GITHUB_OUTPUT"
  echo "backend_dir=$BACKEND_DIR" >> "$GITHUB_OUTPUT"
fi

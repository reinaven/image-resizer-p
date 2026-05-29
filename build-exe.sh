#!/usr/bin/env bash
# Збірка Windows .exe з macOS/Linux через Docker + Wine.
# Результат з'явиться у ./dist/image_resizer_gui_v2.exe
set -e

docker run --rm \
  --platform linux/amd64 \
  -v "$(pwd):/src" \
  batonogov/pyinstaller-windows:latest \
  "pip install -r requirements.txt && \
   pyinstaller --onefile --windowed --clean \
     --name image_resizer \
     image_resizer_gui_v2.py"

echo ""
echo "Готово. Шукай файл тут: ./dist/image_resizer.exe"

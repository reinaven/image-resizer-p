# Image Resizer

Десктопний застосунок (Tkinter + Pillow) для масового пропорційного змінення
ширини зображень у папці.

## Запуск з вихідного коду

```bash
pip install -r requirements.txt
python image_resizer_gui_v2.py
```

## Збірка Windows .exe

`.exe` збирається автоматично на GitHub Actions (хмарний Windows-раннер) —
див. `.github/workflows/build-exe.yml`. Готовий файл доступний у вкладці
**Actions → останній запуск → Artifacts → image_resizer-windows**.
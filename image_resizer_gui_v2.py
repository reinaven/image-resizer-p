import tkinter as tk
from tkinter import filedialog, messagebox, ttk
from pathlib import Path
from PIL import Image
import threading

SUPPORTED_FORMATS = [".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff"]
OUTPUT_DIR_NAME = "resized_images"

# У Pillow >= 9.1 константи перенесені в Image.Resampling.
# Фолбек для старих версій.
try:
    RESAMPLE = Image.Resampling.LANCZOS
except AttributeError:
    RESAMPLE = Image.LANCZOS


class ImageResizerApp:

    def __init__(self, root):
        self.root = root
        self.root.title("Image Resizer")
        self.root.geometry("520x320")
        self.root.resizable(False, False)

        self.folder_path = tk.StringVar()
        # StringVar, а не IntVar: IntVar.get() кидає TclError на нечисловому
        # вводі, тож валідуємо ширину вручну.
        self.target_width = tk.StringVar(value="1100")

        self.is_cancelled = False
        self.processing_thread = None

        self.create_ui()

    def create_ui(self):

        title = tk.Label(
            self.root,
            text="Масове змінення розміру зображень",
            font=("Segoe UI", 16, "bold")
        )
        title.pack(pady=15)

        # Папка
        frame = tk.Frame(self.root)
        frame.pack(padx=20, fill="x")

        tk.Entry(
            frame,
            textvariable=self.folder_path,
            font=("Segoe UI", 10)
        ).pack(side="left", fill="x", expand=True, padx=(0, 10))

        tk.Button(
            frame,
            text="Обрати папку",
            command=self.select_folder,
            width=15
        ).pack(side="right")

        # Ширина
        width_frame = tk.Frame(self.root)
        width_frame.pack(pady=10)

        tk.Label(
            width_frame,
            text="Ширина (px):",
            font=("Segoe UI", 10)
        ).pack(side="left", padx=(0, 5))

        tk.Entry(
            width_frame,
            textvariable=self.target_width,
            width=10
        ).pack(side="left")

        # Інфо
        self.info = tk.Label(
            self.root,
            text="Зображення будуть пропорційно змінені",
            font=("Segoe UI", 10)
        )
        self.info.pack(pady=5)

        # Progress
        self.progress = ttk.Progressbar(
            self.root,
            orient="horizontal",
            length=450,
            mode="determinate"
        )
        self.progress.pack(pady=10)

        self.status_label = tk.Label(
            self.root,
            text="",
            font=("Segoe UI", 9)
        )
        self.status_label.pack()

        # КНОПКИ
        btn_frame = tk.Frame(self.root)
        btn_frame.pack(pady=20)

        self.start_btn = tk.Button(
            btn_frame,
            text="Почати",
            font=("Segoe UI", 11, "bold"),
            bg="#4CAF50",
            fg="white",
            padx=20,
            pady=8,
            command=self.start_processing
        )
        self.start_btn.pack(side="left", padx=10)

        self.cancel_btn = tk.Button(
            btn_frame,
            text="Скасувати",
            font=("Segoe UI", 11, "bold"),
            bg="#f44336",
            fg="white",
            padx=20,
            pady=8,
            command=self.cancel_processing,
            state="disabled"
        )
        self.cancel_btn.pack(side="left", padx=10)

    def select_folder(self):
        folder = filedialog.askdirectory()
        if folder:
            self.folder_path.set(folder)

    def cancel_processing(self):
        self.is_cancelled = True
        self.set_status("Скасування...")

    # --- Помічники для безпечного оновлення UI з фонового потоку ---
    # Tkinter не потокобезпечний: будь-яка зміна віджетів має відбуватися
    # в головному потоці. root.after(0, ...) ставить виклик у чергу подій.

    def set_status(self, text):
        self.root.after(0, lambda: self.status_label.config(text=text))

    def set_progress(self, value=None, maximum=None):
        def apply():
            if maximum is not None:
                self.progress["maximum"] = maximum
            if value is not None:
                self.progress["value"] = value
        self.root.after(0, apply)

    def show_message(self, kind, title, text):
        funcs = {
            "info": messagebox.showinfo,
            "warning": messagebox.showwarning,
            "error": messagebox.showerror,
        }
        self.root.after(0, lambda: funcs[kind](title, text))

    def set_ui_busy(self, busy):
        def apply():
            self.start_btn.config(state="disabled" if busy else "normal")
            self.cancel_btn.config(state="normal" if busy else "disabled")
        self.root.after(0, apply)

    # --- Логіка ---

    def start_processing(self):
        # Не запускаємо другий потік, поки працює перший.
        if self.processing_thread and self.processing_thread.is_alive():
            return

        folder = self.folder_path.get().strip()

        if not folder:
            messagebox.showwarning("Помилка", "Оберіть папку із зображеннями")
            return

        input_folder = Path(folder)
        if not input_folder.is_dir():
            messagebox.showerror("Помилка", "Вказана папка не існує")
            return

        # Валідація ширини в головному потоці, до старту обробки.
        try:
            target_width = int(self.target_width.get().strip())
        except (ValueError, TypeError):
            messagebox.showerror("Помилка", "Ширина має бути цілим числом")
            return

        if target_width <= 0:
            messagebox.showerror("Помилка", "Ширина має бути більшою за 0")
            return

        self.is_cancelled = False
        self.set_ui_busy(True)

        self.processing_thread = threading.Thread(
            target=self.process_images,
            args=(input_folder, target_width),
            daemon=True
        )
        self.processing_thread.start()

    def process_images(self, input_folder, target_width):
        try:
            output_folder = input_folder / OUTPUT_DIR_NAME

            image_files = [
                f for f in input_folder.iterdir()
                if f.is_file() and f.suffix.lower() in SUPPORTED_FORMATS
            ]

            total = len(image_files)

            if total == 0:
                self.show_message(
                    "info", "Немає файлів",
                    "У папці не знайдено зображень"
                )
                return

            output_folder.mkdir(exist_ok=True)

            self.set_progress(value=0, maximum=total)

            processed = 0
            errors = 0

            for index, image_path in enumerate(image_files, start=1):

                if self.is_cancelled:
                    self.set_status(f"Скасовано на {index - 1} / {total}")
                    return

                try:
                    with Image.open(image_path) as img:

                        original_width, original_height = img.size

                        if original_width != target_width:
                            scale_ratio = target_width / original_width
                            # Не менше 1 px заввишки.
                            new_height = max(
                                1, round(original_height * scale_ratio)
                            )
                            resized_img = img.resize(
                                (target_width, new_height),
                                RESAMPLE
                            )
                        else:
                            resized_img = img.copy()

                        output_file = output_folder / image_path.name

                        save_kwargs = {}
                        if image_path.suffix.lower() in (".jpg", ".jpeg"):
                            save_kwargs = {"quality": 100, "subsampling": 0}

                        resized_img.save(output_file, **save_kwargs)

                    processed += 1

                except Exception as e:
                    errors += 1
                    print(f"Помилка: {image_path.name} -> {e}")

                self.set_progress(value=index)
                self.set_status(f"Оброблено: {index} / {total}")

            summary = f"Оброблено: {processed} з {total}"
            if errors:
                summary += f"\nЗ помилками: {errors}"

            self.show_message(
                "info", "Готово",
                f"{summary}\n\nРезультат:\n{output_folder}"
            )

        except Exception as e:
            self.show_message("error", "Помилка", f"Несподівана помилка:\n{e}")
        finally:
            self.set_ui_busy(False)


def main():
    root = tk.Tk()
    ImageResizerApp(root)
    root.mainloop()


if __name__ == "__main__":
    main()
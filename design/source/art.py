"""Draws the home page art. Needs Pillow, NumPy and macOS (Vision for the mask, Menlo).

  swift design/source/mask.swift photo.jpg mask.png
  python design/source/art.py photo.jpg mask.png src/assets/home
"""
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

photo_path, mask_path, out = sys.argv[1:4]
random.seed(4)
BLUE = (16, 70, 255)
CELL = 8  # pixels per dot; the files are shown at about half this size, never enlarged
COLUMNS = 160
CROP = (0.15, 0.12, 1, 1)  # left, top, right, bottom, as shares of the photo

photo = Image.open(photo_path).convert('RGB')
W, H = photo.size
person = Image.open(mask_path).convert('L').resize((W, H))


def to_image(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))


def blur(a, radius):
    return np.asarray(to_image(a).filter(ImageFilter.GaussianBlur(radius))) / 255


def light_and_mask():
    r, g, b = np.moveaxis(np.asarray(photo) / 255, 2, 0)
    grey = r * 0.62 + g * 0.3 + b * 0.08  # mostly red: lifts skin, keeps glasses, hair and stripes
    mask = np.asarray(person) / 255
    mask[:, : int(W * 0.17)] = 0  # a stray hand
    # Curls that the mask cuts off: dark pixels right next to the head
    near = np.asarray(person.filter(ImageFilter.GaussianBlur(16))) / 255
    y, x = np.ogrid[:H, :W]
    mask = np.where((near > 0.06) & (grey < 0.42) & (y < H * 0.4) & (x > W * 0.28), 1, mask)
    tone = grey + (grey - blur(grey, 45)) * 0.55 + (grey - blur(grey, 7)) * 0.9
    low, high = np.percentile(tone[mask > 0.5], [3, 93])
    return np.clip((tone - low) / (high - low), 0, 1) ** 0.62, mask


light, mask = light_and_mask()
left, top, right, bottom = int(CROP[0] * W), int(CROP[1] * H), int(CROP[2] * W), int(CROP[3] * H)
step = (right - left) / COLUMNS
ROWS = int((bottom - top) / step)
box = (left, top, right, top + int(ROWS * step))


def grid(a):
    return np.asarray(to_image(a).crop(box).resize((COLUMNS, ROWS), Image.BOX)) / 255


def save(alpha, name):
    image = Image.new('RGBA', alpha.size, BLUE + (0,))
    image.putalpha(alpha)
    image.save(f'{out}/{name}.webp', lossless=True, quality=100, method=6)


def portrait():
    """Face in square dots; from the collar down, in the letters of the name."""
    ink, inside = 1 - grid(light), grid(mask)
    alpha = Image.new('L', (COLUMNS * CELL, ROWS * CELL))
    draw = ImageDraw.Draw(alpha)
    font = ImageFont.truetype('/System/Library/Fonts/Menlo.ttc', CELL * 3, index=1)
    for y in range(0, ROWS - 1, 2):
        for x in range(0, COLUMNS - 1, 2):
            if inside[y : y + 2, x : x + 2].mean() < 0.45:
                continue
            if random.random() < (y / ROWS - 0.53) / 0.14:
                if random.random() < (y / ROWS - 0.9) / 0.1:
                    continue  # the last rows thin out
                strength = min(1, 0.28 + ink[y : y + 2, x : x + 2].mean() * 1.5)
                letter = 'CAHYADIKRISHNA'[(x // 2 + y // 2 * 5) % 14]
                # Eight shades, so the file compresses well
                draw.text(((x + 1) * CELL, (y + 1) * CELL), letter, font=font, fill=round(strength * 8) * 255 // 8, anchor='mm')
                continue
            for cy in (y, y + 1):
                for cx in (x, x + 1):
                    if inside[cy, cx] >= 0.45:
                        size = max(1, round(CELL * min(1, max(ink[cy, cx], 0.035) ** 0.5 * 1.02)))
                        dx, dy = cx * CELL + (CELL - size) // 2, cy * CELL + (CELL - size) // 2
                        draw.rectangle((dx, dy, dx + size - 1, dy + size - 1), fill=255)
    save(alpha, 'portrait-dots')


def cut_out():
    """The real photo, lined up with the dots."""
    image = photo.convert('RGBA')
    image.putalpha(to_image(mask).filter(ImageFilter.GaussianBlur(0.8)))
    image.crop(box).resize((COLUMNS * CELL, ROWS * CELL)).save(f'{out}/portrait-photo.webp', quality=78, method=6)


def edge(width=1920, height=120, px=6):
    alpha = Image.new('L', (width, height))
    draw = ImageDraw.Draw(alpha)
    for y in range(height // px):
        for x in range(width // px):
            chance = ((y + 0.5) / (height / px)) ** 1.7 + 0.1 * np.sin(x * 0.045) + 0.06 * np.sin(x * 0.13 + 2)
            if random.random() < chance:
                draw.rectangle((x * px, y * px, x * px + px - 1, y * px + px - 1), fill=255)
    save(alpha, 'edge')


def receipt(columns=44, rows=56, px=12):
    alpha = Image.new('L', (columns * px, rows * px))
    draw = ImageDraw.Draw(alpha)
    for y in range(rows):
        for x in range(columns):
            across = x - 6 - y * 0.1
            if not (0 <= across < 30 and 3 <= y < 50 and not (y > 46 and int(across) % 6 < 3)):
                continue
            title = 8 <= y < 12 and 4 <= across < 18
            lines = y in (17, 18, 23, 24, 29, 30) and (4 <= across < 14 or 21 <= across < 26)
            total = 37 <= y < 41 and (4 <= across < 12 or 17 <= across < 26)
            size = round(px * (1 if title or lines or total else (0.34 + 0.01 * across) ** 0.5))
            dx, dy = x * px + (px - size) // 2, y * px + (px - size) // 2
            draw.rectangle((dx, dy, dx + size - 1, dy + size - 1), fill=255)
    save(alpha, 'receipt')


portrait()
cut_out()
edge()
receipt()

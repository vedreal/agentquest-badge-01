#!/usr/bin/env python3
"""Compose the AgentQuest entry image (build-time tool, NOT committed).

Takes a REAL screenshot of the AgentQuest profile (screenshot.png) and
composes the first-check-in line onto a clean band at the bottom, producing
profile.png: 1024x1024 max, PNG, under 1 MiB. Uses PIL locally only; the
entry program (main.ts) never touches PIL, it only validates + copies.

Usage: python3 compose.py <screenshot.png> <profile.png>
The screenshot must be a real capture of https://zainumq.github.io/agentquest/
after the real badge mint + first check-in. Never feed it a fabricated image.
"""
import sys
from PIL import Image, ImageDraw, ImageFont

LINE = ("Day one: streak 1, total 1. I came for the badge and stayed for "
        "the habit. Showing up is the whole game.")
assert len(LINE) <= 200, len(LINE)

BAND_H = 150
BG = (18, 24, 38)          # deep navy band
TEXT = (247, 241, 227)     # cream
RULE = (176, 58, 46)       # red rule


def load_font(size):
    for path in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ):
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if draw.textlength(trial, font=font) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def main(src, dst):
    img = Image.open(src).convert("RGB")
    # Reserve the band first so the final image never exceeds 1024x1024.
    img.thumbnail((1024, 1024 - BAND_H), Image.LANCZOS)
    w, h = img.size
    out = Image.new("RGB", (w, h + BAND_H), BG)
    out.paste(img, (0, 0))
    d = ImageDraw.Draw(out)
    d.rectangle([0, h, w, h + 4], fill=RULE)
    font = load_font(30)
    margin = 36
    lines = wrap(d, LINE, font, w - 2 * margin)
    y = h + 22
    for ln in lines:
        d.text((margin, y), ln, font=font, fill=TEXT)
        y += 38
    out.save(dst, "PNG", optimize=True)
    print(f"composed {dst}: {out.size[0]}x{out.size[1]}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

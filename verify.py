"""Optional independent check of the Image Lab using Python 3 and Pillow.

Run python verify.py or python verify.py 100. The website itself needs no Python.
The two JPGs are read only. Pixel coordinates have (0, 0) at top left.
"""
from collections import deque
from math import floor
from pathlib import Path
import argparse
from PIL import Image


def count_connected(bright, width, start):
    """Breadth-first search with four neighbours. Consume the binary mask."""
    height = len(bright) // width
    x, y = start
    seed = y * width + x
    if not bright[seed]:
        return 0
    bright[seed] = 0
    todo = deque([seed])
    count = 0
    while todo:
        i = todo.popleft()
        count += 1
        x, y = i % width, i // width
        for a, b in ((x-1, y), (x+1, y), (x, y-1), (x, y+1)):
            if 0 <= a < width and 0 <= b < height:
                j = b * width + a
                if bright[j]:
                    bright[j] = 0
                    todo.append(j)
    return count


def analyse(filename, start, threshold):
    with Image.open(filename) as image:
        rgb = image.convert("RGB")
    # Non-negative numbers. Round halves up as in JavaScript Math.round.
    pixels = rgb.load()
    all_pixels = (pixels[x, y] for y in range(rgb.height) for x in range(rgb.width))
    bright = bytearray(
        floor(0.299*r + 0.587*g + 0.114*b + 0.5) >= threshold
        for r, g, b in all_pixels
    )
    total = len(bright)
    all_bright = sum(bright)
    connected = count_connected(bright, rgb.width, start)
    return total, all_bright, connected


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Verify the two canopy photographs")
    parser.add_argument("threshold", nargs="?", type=int, default=128)
    t = parser.parse_args().threshold
    if not 0 <= t <= 255:
        parser.error("Choose an integer from 0 to 255.")
    folder = Path(__file__).resolve().parent / "docs" / "assets"
    for name, point in [("a", (665, 880)), ("b", (812, 819))]:
        total, bright, connected = analyse(folder / f"crown-{name}.jpg", point, t)
        print(f"{name.upper()}   T={t}   seed={point}   pixels={total:,}")
        print(f"  Bright      {bright:>9,}   {bright/total:.2%}")
        print(f"  Connected   {connected:>9,}   {connected/total:.2%}")

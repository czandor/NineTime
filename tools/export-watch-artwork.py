#!/usr/bin/env python3
"""Render the NineTime SVG sheets and pixel grids to Pebble palette PNGs."""

import argparse
from copy import deepcopy
from io import BytesIO
import json
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

from PIL import Image


ROOT = Path(__file__).resolve().parents[1] / "watchface"
ARTWORK = ROOT / "artwork"
IMAGES = ROOT / "resources" / "images"
SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)
MONO = [(0, 0, 0), (255, 255, 255)]
EXTRA_TAG = {"steps": "~health", "stepsh": "~health"}


def indexed_png(size, palette, indices):
    image = Image.new("P", size)
    image.putpalette([channel for color in palette for channel in color[:3]])
    image.putdata(indices)
    output = BytesIO()
    bits = 2 if len(palette) <= 4 else 4
    image.save(output, "PNG", transparency=bytes(color[3] for color in palette), bits=bits)
    return output.getvalue()


def render(tile, width, height, colors):
    for attribute in ("x", "y"):
        del tile.attrib[attribute]
    tile.set("width", str(width))
    tile.set("height", str(height))
    tile.set("preserveAspectRatio", "none")
    png = subprocess.run(
        ["rsvg-convert"], input=ET.tostring(tile), stdout=subprocess.PIPE, check=True,
    ).stdout
    rgba = Image.open(BytesIO(png)).convert("RGBA")
    # Keep pure black and white so NineTime can recolor the foreground and
    # background while retaining the Pebble's four alpha levels.
    alpha_levels = (85, 170, 255)
    palette = [(255, 255, 255, 0)] + [
        (*color, alpha) for color in colors for alpha in alpha_levels
    ]
    indices = []
    pixels = rgba.tobytes()
    for red, green, blue, alpha in zip(pixels[::4], pixels[1::4], pixels[2::4], pixels[3::4]):
        level = (alpha + 42) // 85
        if level == 0:
            indices.append(0)
            continue
        rgb = (red, green, blue)
        closest = min(
            range(len(colors)),
            key=lambda i: sum((a - b) ** 2 for a, b in zip(rgb, colors[i])),
        )
        indices.append(closest * len(alpha_levels) + level)
    return indexed_png((width, height), palette, indices)


def vector_assets():
    # Small pulse icons use the original PNGs.
    skip_platforms = {"hr": ("basalt",), "hrh": ("basalt",)}
    for sheet in ("digits", "icons"):
        root = ET.parse(ARTWORK / f"{sheet}.svg").getroot()
        definitions = root.find(f"{{{SVG}}}defs")
        for source in root.findall(f"{{{SVG}}}svg"):
            name = source.attrib["id"].removeprefix("digit-")
            _, _, base_width, base_height = map(int, source.attrib["viewBox"].split())
            if sheet == "digits":
                emery_size = (66, 84)
                gabbro_size = (72, 92)
            else:
                emery_size = (int(source.attrib["width"]), int(source.attrib["height"]))
                gabbro_size = (160, 200) if name.startswith("analog-") else emery_size
            sizes = {"emery": emery_size, "basalt": (base_width, base_height), "gabbro": gabbro_size}
            for platform, (width, height) in sizes.items():
                if platform in skip_platforms.get(name, ()):
                    continue
                filename = f"{name}~{platform}{EXTRA_TAG.get(name, '')}.png"
                tile = deepcopy(source)
                if definitions is not None:
                    tile.insert(0, deepcopy(definitions))
                yield filename, render(tile, width, height, MONO)


def pixel_grid(rows, size, name):
    # One character per hardware pixel: . transparent, # black, o white.
    symbols = {".": 0, "#": 1, "o": 2}
    width, height = size
    if len(rows) != height or any(len(row) != width for row in rows):
        raise ValueError(f"{name} must be {width}×{height} pixels")
    return Image.frombytes("P", size, bytes(symbols[pixel] for row in rows for pixel in row))


def pixel_assets():
    palette = [(255, 255, 255, 0), (0, 0, 0, 255), (255, 255, 255, 255)]
    tiles = json.loads((ARTWORK / "status-pixels.json").read_text(encoding="utf-8"))["emery"]
    tiles["left_bars"] = [row[1:] + "." for row in tiles["bars"]]
    layouts = {
        "steps": ("steps",),
        "stepsh": ("stepsh",),
        "nosilent": ("watch", "bars"),
        "derror": ("left_bars", "error"),
        "silent": ("watch", "muted_speaker"),
        "derror_silent": ("muted_speaker", "error"),
        "disconnected": ("disconnected",),
    }
    # Basalt selects the original resources through the SDK's variant fallback.
    for name, parts in layouts.items():
        rows = ["".join(row) for row in zip(*(tiles[part] for part in parts), strict=True)]
        if name == "steps":
            size = (33, 20)
        elif name == "stepsh":
            size = (26, 21)
        elif "muted_speaker" in parts:
            size = (29, 20)
        else:
            size = (28, 20)
        pixels = pixel_grid(rows, size, name)
        png = indexed_png(size, palette, pixels.tobytes())
        for platform in ("emery", "gabbro"):
            yield f"{name}~{platform}{EXTRA_TAG.get(name, '')}.png", png


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="check the committed renders")
    options = parser.parse_args()
    mismatches = []
    count = 0
    for assets in (vector_assets(), pixel_assets()):
        for filename, png in assets:
            target = IMAGES / filename
            if not options.check:
                target.write_bytes(png)
            elif not target.is_file() or target.read_bytes() != png:
                mismatches.append(filename)
            count += 1
    if mismatches:
        parser.exit(1, "Artwork export differs: " + ", ".join(mismatches) + "\n")
    print(f"{'Verified' if options.check else 'Exported'} {count} image assets for Time, Time 2 and Round 2.")


if __name__ == "__main__":
    main()

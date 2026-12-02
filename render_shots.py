#!/usr/bin/env python3
"""Rasterise NEON BECAK's recorded draw commands into screenshots/.

shots.mjs runs the game's own world + renderer with a Recorder backend,
so the commands in out-shots/*.json are exactly what the browser canvas
would be told to draw. This script is only a rasteriser: it interprets
each command (rect, roundRect, circle, ellipse, poly, line, text) with
Pillow and writes the JPEGs the entry hands in.
"""
import json
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out-shots")
SHOTS = os.path.join(HERE, "screenshots")

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
_fonts = {}


def font(size, weight):
    key = (size, weight >= 700)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(FONT_BOLD if key[1] else FONT_REG, size)
    return _fonts[key]


def rgb(color):
    color = color.lstrip("#")
    return tuple(int(color[i : i + 2], 16) for i in (0, 2, 4))


def fill_rgba(fill, alpha):
    if isinstance(fill, dict):
        return None  # gradient, handled by caller
    r, g, b = rgb(fill)
    return (r, g, b, int(255 * alpha))


def draw_gradient(base, x, y, w, h, grad, y0, y1, alpha):
    c1, c2 = rgb(grad[0]), rgb(grad[1])
    span = max(1.0, float(y1 - y0))
    strip = Image.new("RGB", (1, max(1, int(h))), 0)
    px = strip.load()
    for row in range(strip.height):
        t = min(1.0, max(0.0, (y + row - y0) / span))
        px[0, row] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
    strip = strip.resize((max(1, int(w)), max(1, int(h))))
    if alpha < 1:
        base.paste(strip, (int(x), int(y)), strip.convert("L").point(lambda v: int(v * 0 + 255 * alpha)))
    else:
        base.paste(strip, (int(x), int(y)))


def overlay(base, draw_fn, alpha):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    draw_fn(d)
    if alpha < 1:
        a = layer.split()[3].point(lambda v: int(v * alpha))
        layer.putalpha(a)
    base.alpha_composite(layer)


def R(v):
    """Round a coordinate to an int (Pillow 10.2's rounded_rectangle
    mis-fires on long runs of float boxes; sub-pixel differences are
    invisible at screenshot size)."""
    return int(round(v))


def render(payload):
    img = Image.new("RGBA", (payload["width"], payload["height"]), (0, 0, 0, 255))
    for cmd in payload["commands"]:
        op = cmd["op"]
        alpha = cmd.get("a", 1)
        fill = cmd.get("fill")
        if isinstance(fill, dict):  # vertical gradient rect
            draw_gradient(img, cmd["x"], cmd["y"], cmd["w"], cmd["h"], fill["grad"], fill.get("y0", 0), fill.get("y1", 0), alpha)
            continue
        if op == "rect":
            overlay(img, lambda d: d.rectangle([R(cmd["x"]), R(cmd["y"]), R(cmd["x"] + cmd["w"]), R(cmd["y"] + cmd["h"])], fill=fill_rgba(fill, 1)), alpha)
        elif op == "roundRect":
            overlay(img, lambda d: d.rounded_rectangle([R(cmd["x"]), R(cmd["y"]), R(cmd["x"] + cmd["w"]), R(cmd["y"] + cmd["h"])], radius=R(cmd["r"]), fill=fill_rgba(fill, 1)), alpha)
        elif op == "circle":
            r = cmd["r"]
            overlay(img, lambda d: d.ellipse([R(cmd["x"] - r), R(cmd["y"] - r), R(cmd["x"] + r), R(cmd["y"] + r)], fill=fill_rgba(fill, 1)), alpha)
        elif op == "ellipse":
            overlay(img, lambda d: d.ellipse([R(cmd["x"] - cmd["rx"]), R(cmd["y"] - cmd["ry"]), R(cmd["x"] + cmd["rx"]), R(cmd["y"] + cmd["ry"])], fill=fill_rgba(fill, 1)), alpha)
        elif op == "poly":
            pts = [(R(p[0]), R(p[1])) for p in cmd["pts"]]
            overlay(img, lambda d: d.polygon(pts, fill=fill_rgba(fill, 1)), alpha)
        elif op == "line":
            overlay(img, lambda d: d.line([R(cmd["x0"]), R(cmd["y0"]), R(cmd["x1"]), R(cmd["y1"])], fill=fill_rgba(cmd["stroke"], 1), width=int(cmd["w"])), alpha)
        elif op == "text":
            anchor = {"left": "lm", "center": "mm", "right": "rm"}[cmd.get("align", "left")]
            f = font(int(cmd["size"]), int(cmd["weight"]))
            overlay(img, lambda d: d.text((cmd["x"], cmd["y"]), cmd["str"], font=f, fill=fill_rgba(fill, 1), anchor=anchor), alpha)
        else:
            raise ValueError(f"unknown op {op}")
    return img.convert("RGB")


def main():
    os.makedirs(SHOTS, exist_ok=True)
    for name in sorted(os.listdir(OUT)):
        if not name.endswith(".json"):
            continue
        with open(os.path.join(OUT, name)) as fh:
            payload = json.load(fh)
        img = render(payload)
        out = os.path.join(SHOTS, name.replace(".json", ".jpg"))
        img.save(out, "JPEG", quality=84)
        print(out, os.path.getsize(out), "bytes", payload["state"])


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""为 opz6.github.io 生成 WebP 缩略图

用法（在仓库根目录执行）:
    python3 gen_thumbs.py

行为:
  - 读取   assets/images/fulls/*.jpg
  - 生成到 assets/images/thumbs/<同名>.webp，宽 500px，质量 80
  - 已存在的缩略图会覆盖重生成；只增不删，可安全重复执行

依赖: Pillow（需带 WebP 支持）
    pip install Pillow
"""

from __future__ import annotations

import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    print("缺少 Pillow，请先安装: pip install Pillow")
    raise SystemExit(1)

BASE = Path(__file__).resolve().parent
SRC = BASE / "assets" / "images" / "fulls"
DST = BASE / "assets" / "images" / "thumbs"

WIDTH = 500      # 缩略图宽度，高度按比例
QUALITY = 80     # WebP 质量


def main() -> int:
    if not SRC.is_dir():
        print("找不到原图目录:", SRC)
        return 1

    DST.mkdir(parents=True, exist_ok=True)

    ok = fail = 0
    for p in sorted(SRC.iterdir()):
        if p.suffix.lower() not in (".jpg", ".jpeg", ".png"):
            continue
        out = DST / (p.stem + ".webp")
        try:
            with Image.open(p) as im:
                im = ImageOps.exif_transpose(im)   # 修正相机 EXIF 旋转
                im = im.convert("RGB")
                w, h = im.size
                nh = max(1, int(h * WIDTH / w))
                im = im.resize((WIDTH, nh), Image.LANCZOS)
                im.save(out, "WEBP", quality=QUALITY, method=6)
            ok += 1
        except Exception as exc:
            print("  失败:", p.name, exc)
            fail += 1

    print("生成成功 %d 张，失败 %d 张" % (ok, fail))
    return 0 if fail == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())

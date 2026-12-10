"""Package the static demo and its public assets for GitHub Pages."""

import argparse
import json
import shutil
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
PUBLIC_FILES = (
    "demo.js", "demo-tasks.js", "style.css", "navigation.js", "isometric.js", "layout.js",
    "sprites.js", "theme.js", "editor.js", "office.js",
)


def build(output):
    # A fresh target prevents unrelated files from entering the deployment.
    output.mkdir(parents=True)
    shutil.copyfile(WEB / "demo.html", output / "index.html")
    for filename in PUBLIC_FILES:
        shutil.copyfile(WEB / filename, output / filename)
    seed = json.loads((ROOT / "agentworks" / "seed.json").read_text(encoding="utf-8"))
    names = {agent["id"]: agent["name"] for agent in seed}
    (output / "demo-names.js").write_text(
        f"const demoNames = {json.dumps(names)};\n", encoding="utf-8"
    )
    assets = output / "assets"
    assets.mkdir()
    shutil.copyfile(WEB / "assets" / "kemenkeu.png", assets / "kemenkeu.png")
    for appearance in ("standard", "glasses", "hijab"):
        for uniform in ("navy", "royal"):
            filename = f"sprite-{appearance}-{uniform}.png"
            shutil.copyfile(WEB / "assets" / filename, assets / filename)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("_site"), help="new output directory")
    build(parser.parse_args().output)

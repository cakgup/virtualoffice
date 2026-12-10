"""Read-only catalog of local Markdown skill instructions."""

import json
import os
import re
from pathlib import Path


MAX_SKILL_BYTES = 32 * 1024
SKILL_NAME = re.compile(
    r"""^name:[ \t]*(?P<quote>['"]?)([a-z0-9][a-z0-9-]{0,63})(?P=quote)[ \t]*$""",
    re.MULTILINE,
)


def read_skill(path, root):
    try:
        if not path.resolve().is_relative_to(root) or not path.is_file():
            return None
        with path.open("rb") as file:
            data = file.read(MAX_SKILL_BYTES + 1)
        if len(data) > MAX_SKILL_BYTES:
            return None
        text = data.decode("utf-8-sig").replace("\r\n", "\n")
    except (OSError, UnicodeError, RuntimeError):
        return None
    if not text.startswith("---\n"):
        return None
    frontmatter, separator, body = text[4:].partition("\n---\n")
    name = SKILL_NAME.search(frontmatter)
    if separator and name and body.strip():
        return name[2], body.strip()
    return None


def load_catalog(project, config):
    home = Path.home()
    roots = [
        project / "skills",
        home / ".config" / "opencode" / "skills",
        home / ".agents" / "skills",
        home / ".codex" / "skills",
    ]
    try:
        extra_roots = json.loads(config.read_text(encoding="utf-8-sig"))
    except FileNotFoundError:
        extra_roots = []
    if not isinstance(extra_roots, list) or not all(
        isinstance(path, str) and Path(path).expanduser().is_absolute() for path in extra_roots
    ):
        raise ValueError("skill-roots.json harus berisi daftar path direktori absolut.")

    catalog = {}
    inaccessible = 0
    for index, path in enumerate([*map(Path, extra_roots), *roots]):
        try:
            root = path.expanduser().resolve(strict=True)
            if not root.is_dir():
                raise NotADirectoryError(root)
        except (OSError, RuntimeError):
            inaccessible += index < len(extra_roots)
            continue
        for folder, directories, files in os.walk(root):
            directory = Path(folder)
            if "SKILL.md" in files:
                skill = read_skill(directory / "SKILL.md", root)
                if skill:
                    catalog.setdefault(*skill)
            if "SKILL.md" in files or len(directory.relative_to(root).parts) >= 6:
                directories.clear()
            else:
                directories[:] = sorted(name for name in directories if not name.startswith("."))
    return catalog, inaccessible

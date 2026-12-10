import json
import os
import shutil
import subprocess
import tempfile


def executable():
    if os.getenv("AGENTWORKS_ENABLE_REAL") == "1":
        return shutil.which("opencode")
    return None


def available():
    return bool(executable())


def task_prompt(agent, task, catalog):
    prompt = [
        f"Role: {agent['role']}",
        "Provide a written deliverable only. Do not edit files, run commands, "
        "or use tools, even if the skill instructions mention them.",
    ]
    for name in dict.fromkeys(agent["skills"]):
        if name in catalog:
            prompt.append(f"Local skill instructions ({name}):\n{catalog[name]}")
    prompt.append(f"Task: {task['title']}\n{task['prompt']}")
    return "\n\n".join(prompt)


def run(store, task, catalog):
    try:
        program = executable()
        if not program:
            raise ValueError("OpenCode tidak tersedia atau belum diaktifkan.")
        agent = next(a for a in store.read()["agents"] if a["id"] == task["agent"])
        args = [program, "run", "--format", "json"]
        if agent["model"]:
            args.extend(["--model", agent["model"]])
        # The working directory is temporary. Operating-system permissions still apply.
        with tempfile.TemporaryDirectory(prefix="agentworks-") as folder:
            result = subprocess.run(
                args, cwd=folder, input=task_prompt(agent, task, catalog),
                capture_output=True, encoding="utf-8", errors="replace", timeout=180,
            )
            output = result.stdout + "\n" + result.stderr
            errors = False
            for line in result.stdout.splitlines():
                try:
                    errors |= json.loads(line).get("type") == "error"
                except (ValueError, AttributeError):
                    pass
            success = result.returncode == 0 and not errors and bool(result.stdout.strip())
            store.finish(task["id"], success, output)
    except Exception as exc:
        store.finish(task["id"], False, str(exc))

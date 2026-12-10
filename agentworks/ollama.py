"""Local text-only inference over the Ollama loopback API."""

import json
import re
from http.client import HTTPConnection, HTTPException
from time import monotonic

from .runtime import task_prompt


ANSWER_PREFIX = re.compile(r'^\s*\{\s*"answer"\s*:\s*"((?:[^"\\]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*)')
ANSWER_FORMAT = {
    "type": "object",
    "properties": {"answer": {"type": "string"}},
    "required": ["answer"],
    "additionalProperties": False,
}


def answer_so_far(content):
    match = ANSWER_PREFIX.match(content)
    return json.loads(f'"{match[1]}"') if match else ''


def run(store, task, catalog, model):
    connection = HTTPConnection("127.0.0.1", 11434, timeout=300)
    try:
        agent = next(a for a in store.read()["agents"] if a["id"] == task["agent"])
        body = json.dumps({
            "model": model,
            "stream": True,
            "think": False,
            "format": ANSWER_FORMAT,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "Put only the final written deliverable in the answer field, in the requested language. "
                        "Skip preambles and apply local skill instructions only when relevant to the task. "
                        "State when a current fact cannot be verified. You have no tools or live data."
                    ),
                },
                {"role": "user", "content": task_prompt(agent, task, catalog) + "\n/no_think"},
            ],
            "options": {"num_predict": 2048},
        }).encode("utf-8")
        connection.request("POST", "/api/chat", body, {"Content-Type": "application/json"})
        response = connection.getresponse()
        if response.status != 200:
            raise ValueError(json.load(response).get("error") or f"Ollama HTTP {response.status}")

        parts = []
        done = False
        next_update = 0
        for line in response:
            if not line.strip():
                continue
            chunk = json.loads(line)
            if chunk.get("error"):
                raise ValueError(chunk["error"])
            text = chunk.get("message", {}).get("content", "")
            if text:
                parts.append(text)
            if chunk.get("done"):
                done = True
                break
            if text and monotonic() >= next_update:
                output = answer_so_far("".join(parts))
                if output:
                    store.progress(task["id"], output)
                next_update = monotonic() + 2

        output = json.loads("".join(parts))["answer"].strip() if done else ""
        if not done or not output:
            raise ValueError("Ollama tidak mengembalikan jawaban teks yang lengkap.")
    except TimeoutError:
        store.finish(task["id"], False, "Ollama berhenti merespons selama lima menit. Coba jalankan ulang.")
    except (OSError, HTTPException, ValueError, AttributeError, LookupError, StopIteration) as error:
        store.finish(task["id"], False, f"Ollama: {error}")
    else:
        store.finish(task["id"], True, output)
    finally:
        connection.close()

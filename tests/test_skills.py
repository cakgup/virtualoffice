import json
import io
import tempfile
import unittest
from pathlib import Path
from subprocess import CompletedProcess
from unittest.mock import patch

from agentworks import ollama, runtime, skills
from agentworks.store import Store


class SkillIntegrationTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)

    def write_skill(self, directory, name, body):
        directory.mkdir(parents=True, exist_ok=True)
        (directory / "SKILL.md").write_text(
            f"---\nname: '{name}'\n---\n{body}\n", encoding="utf-8"
        )

    def test_catalog_uses_frontmatter_ids_and_prioritizes_configured_roots(self):
        extra = self.root / "hermes"
        self.write_skill(extra / "creative" / "different-folder", "ideation", "Instruksi Hermes.")
        self.write_skill(extra / ".backup" / "old", "old", "Archived.")
        self.write_skill(self.root / "skills" / "duplicate", "ideation", "Other copy.")
        config = self.root / "skill-roots.json"
        config.write_text(json.dumps([str(extra), str(self.root / "missing")]), encoding="utf-8")

        with patch.object(Path, "home", return_value=self.root / "empty-home"):
            catalog, inaccessible = skills.load_catalog(self.root, config)

        self.assertEqual(catalog, {"ideation": "Instruksi Hermes."})
        self.assertEqual(inaccessible, 1)

    def test_runtime_receives_selected_instructions_and_waits_for_approval(self):
        store = Store(self.root / "office.sqlite3")
        self.addCleanup(store.db.close)
        store.agent(dict(
            id="a0", name="Alex", role="Planner",
            skills=["ideation", "old-label", "ideation"],
        ))
        task = store.task(dict(title="Agenda rapat", prompt="Ringkas agenda.", agent="a0"))
        task = store.transition(task["id"], "start", "opencode")
        catalog = {"ideation": "Instruksi terpilih.", "other": "Instruksi lain."}
        response = CompletedProcess([], 0, '{"type":"text"}', "")

        with (
            patch.object(runtime, "executable", return_value="opencode"),
            patch.object(runtime.subprocess, "run", return_value=response) as run,
        ):
            runtime.run(store, task, catalog)

        self.assertEqual(run.call_args.args[0], ["opencode", "run", "--format", "json"])
        prompt = run.call_args.kwargs["input"]
        self.assertEqual(prompt.count("Instruksi terpilih."), 1)
        self.assertIn("Ringkas agenda.", prompt)
        self.assertNotIn("old-label", prompt)
        self.assertNotIn("Instruksi lain.", prompt)
        self.assertEqual(store.read()["tasks"][0]["status"], "review")
        store.transition(task["id"], "approve")
        self.assertEqual(store.read()["tasks"][0]["status"], "done")

    def test_ollama_text_result_enters_review_with_selected_skill(self):
        store = Store(self.root / "office.sqlite3")
        self.addCleanup(store.db.close)
        store.agent(dict(id="a0", name="Fatih", role="Planner", skills=["ideation"]))
        task = store.task(dict(title="Agenda", prompt="Susun agenda.", agent="a0"))
        task = store.transition(task["id"], "start", "ollama")
        response = io.BytesIO(
            b'{"done":false,"message":{"thinking":"Internal draft","content":""}}\n'
            b'{"done":false,"message":{"content":"{\\"answer\\":\\"Jawaban "}}\n'
            b'{"done":false,"message":{"content":"lokal.\\"}"}}\n'
            b'{"done":true,"message":{"content":""}}\n'
        )
        response.status = 200

        with patch.object(ollama, "HTTPConnection") as connection:
            client = connection.return_value
            client.getresponse.return_value = response
            ollama.run(store, task, {"ideation": "Instruksi Hermes."}, "qwen3:4b")
            endpoint, route, body, _ = client.request.call_args.args

        self.assertEqual((endpoint, route), ("POST", "/api/chat"))
        data = json.loads(body)
        self.assertEqual(data["model"], "qwen3:4b")
        self.assertTrue(data["stream"])
        self.assertEqual(data["format"]["required"], ["answer"])
        self.assertIn("Instruksi Hermes.", data["messages"][1]["content"])
        self.assertNotIn("tools", data)
        self.assertEqual(store.read()["tasks"][0]["status"], "review")
        self.assertEqual(store.read()["tasks"][0]["output"], "Jawaban lokal.")

    def test_ollama_preview_handles_split_json_escape(self):
        self.assertEqual(ollama.answer_so_far('{"answer":"Baris pertama\\'), 'Baris pertama')
        self.assertEqual(ollama.answer_so_far('{"answer":"Baris pertama\\nBaris kedua'), 'Baris pertama\nBaris kedua')

import unittest,tempfile
from pathlib import Path
from agentworks.store import Store
class TestStore(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory(); self.s=Store(Path(self.temp.name)/'test.db')
 def tearDown(self):
  self.s.db.close(); self.temp.cleanup()
 def test_lifecycle(self):
  t=self.s.task(dict(title='Review',agent='a0')); i=t['id']; self.s.transition(i,'start'); self.s.transition(i,'review'); self.s.transition(i,'approve'); self.assertEqual(self.s.read()['tasks'][0]['status'],'done')
 def test_busy(self):
  a,b=[self.s.task(dict(title='Task',agent='a0')) for _ in range(2)]; self.s.transition(a['id'],'start');
  with self.assertRaises(ValueError): self.s.transition(b['id'],'start')
 def test_runtime_review(self):
  t=self.s.task(dict(title='Task',agent='a0')); self.s.transition(t['id'],'start','opencode');
  with self.assertRaises(ValueError): self.s.transition(t['id'],'review')
  self.s.finish(t['id'],True,'result'); self.assertEqual(self.s.read()['tasks'][0]['output'],'result')
 def test_retry(self):
  t=self.s.task(dict(title='Task',agent='a0')); self.s.transition(t['id'],'start','opencode'); self.s.finish(t['id'],False,'error'); self.s.transition(t['id'],'retry'); self.assertEqual(self.s.read()['tasks'][0]['status'],'queued')
 def test_restart_starts_failed_task_and_clears_old_output(self):
  task = self.s.task(dict(title='Task', agent='a0'))
  self.s.transition(task['id'], 'start', 'ollama')
  self.s.progress(task['id'], 'partial')
  self.assertEqual(self.s.read()['tasks'][0]['status'], 'running')
  self.s.finish(task['id'], False, 'timeout')
  retry = self.s.transition(task['id'], 'restart', 'ollama')
  self.assertEqual((retry['status'], retry['mode'], retry['output']), ('running', 'ollama', ''))
 def test_archive_and_restore_preserve_in_progress_tasks_and_results(self):
  queued = self.s.task(dict(title='Queued', agent='a0'))['id']
  running = self.s.task(dict(title='Running', agent='a0'))['id']
  review = self.s.task(dict(title='Review', agent='a1'))['id']
  done = self.s.task(dict(title='Done', agent='a2'))['id']
  self.s.transition(running, 'start', 'ollama')
  for task in (review, done):
   self.s.transition(task, 'start', 'ollama')
   self.s.finish(task, True, 'Saved response')
  self.s.transition(done, 'approve')
  self.assertEqual(self.s.archive_tasks(), {'archived': 2, 'remaining': 2})
  items = {task['id']: task for task in self.s.read()['tasks']}
  self.assertEqual({key for key, task in items.items() if task.get('archived')}, {queued, done})
  self.assertEqual(self.s.archive_tasks()['archived'], 0)
  with self.assertRaisesRegex(ValueError, 'Pulihkan'):
   self.s.transition(queued, 'start', 'ollama')
  self.assertEqual(self.s.restore_tasks(), {'restored': 2})
  restored = next(task for task in self.s.read()['tasks'] if task['id'] == done)
  self.assertFalse(restored.get('archived'))
  self.assertEqual((restored['status'], restored['output']), ('done', 'Saved response'))
 def test_clear_activity_leaves_tasks_and_records_new_events(self):
  task = self.s.task(dict(title='Existing', agent='a0'))
  self.assertEqual(self.s.clear_activity(), {'cleared': 1})
  state = self.s.read()
  self.assertEqual(state['logs'], [])
  self.assertEqual(state['tasks'], [task])
  self.s.transition(task['id'], 'start')
  self.assertEqual(len(self.s.read()['logs']), 1)
if __name__=='__main__': unittest.main()

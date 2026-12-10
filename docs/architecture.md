# Architecture v0.2
Browser (HTML/CSS/JS) -> loopback HTTP JSON API -> Store (SQLite transactional state) -> optional OpenCode CLI worker. Runtime worker records terminal output; browser polls state. One running task per employee. State transitions queued -> running -> review -> done; review -> queued for revision; failed -> queued for retry. On restart, interrupted tasks are marked failed. No automatic retries.

Next gate: live provider verification, permissions and workspace isolation; then orchestration and event streaming. SQLite currently stores one state document, not normalized tables. Chosen for low dependency migration from v0.1; normalize when scaling.

v0.7: `layout.js` validates and stores desk positions; `editor.js` handles editing and inverse isometric projection. `office.js` refreshes navigation when layout changes. Other room geometry is fixed. Layout storage is browser-local and separate from task data.

`skills.py` builds a read-only catalog at startup. The state API exposes skill IDs and a count of inaccessible configured roots. SQLite stores employee selections as names. The OpenCode adapter resolves those names against the catalog and sends selected Markdown instructions with the task. Simulation and review transitions continue through the store.

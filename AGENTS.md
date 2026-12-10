# Project rules
- Separate UI, persistence, runtime adapters and domain transitions.
- Simulation must never be represented as real execution.
- Real runtime is opt-in; no silent fallback to simulation.
- Preserve human review before marking tasks complete.
- Do not introduce project write access until isolation and permissions are tested.
- Run regression tests after changes; document unsupported features.

# 에이전트 자율 결정 기록 (append only)
형식: `- YYYY-MM-DD | <spec> <작업> | 결정 | 이유`
- 2026-12-01 | ghost-scanner 3.3 | Treat fileMatch steering with no parsed patterns as zero-match evidence. | It cannot match any file and therefore cannot load; this is the smallest reversible interpretation of an unspecified empty-pattern case.
- 2026-12-02 | ghost-scanner 3.3 | Corrected the decision record date for the empty-pattern zero-match interpretation. | The prior append used 2026-12-01; this execution date is 2026-12-02.
- 2026-12-02 | ghost-scanner 4.2 | Use the normalized rule path as the ghost id. | The contract does not prescribe an id format; the path is unique per scanned rule, deterministic, and directly reversible to the evidence source.

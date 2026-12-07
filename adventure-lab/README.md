# AskVic Adventures – Grade 5 development lab

This branch is deliberately isolated from main and the production AskVic project.

## Phase 1
- Four inclusive fictional worlds: Mission to Mars, Franchise HQ, Backstage Pass, Wildlife Rescue.
- Five sessions based on one shared instructional module, with practice and sample checks, a writing draft and an evidence record.
- All 169 Florida Grade 5 records copied from AskVic's existing data/lesson-standards.json at 4882fefb0ff84521d5ac86d243373518927d8736. Four benchmarks mapped to the sample. Coverage and instructional alignment require educator review; the catalogue is not independently certified complete.
- No production Supabase connections, no real account sign-in, no server-side student progress, no changes to grades, rosters, lesson plans, existing navigation, or production routes. Demo progress is local to the browser.

## VIC brain adapter
api/hint.js uses the same AskVic respond('vicChat') helper and model policy, pinned to the base commit, with no student data sent. It accepts only an approved world and subject, and produces an adult-review draft hint. Static prepared hints work without AI.
The endpoint fails closed unless ADVENTURES_AI_ENABLED=true, ADVENTURES_REVIEW_TOKEN and a dedicated OPENAI_API_KEY are configured in the separate protected preview project. Never copy production secrets. Before enabling, provision independent provider quota/rate limits, add durable request limits, verify the model, and test in an adult-only environment. No production key is required to run the prototype.

## Next steps before integration
1. Educator review of factual instruction, practice and assessment alignment and accessibility.
2. Complete a standards-to-module coverage map; add prerequisite graphs and independent item variants.
3. Create a separate test database and role-scoped sandbox identities; implement server-side mastery evidence and review workflows.
4. Add approved AI scenario transformations, validation and controlled adult review; do not let AI invent answer keys or change benchmark expectations.
5. Run automated and human end-to-end tests, then a separately approved staged release. Do not merge or deploy this branch to live AskVic without explicit approval.

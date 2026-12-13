# Working State

Updated 2026-12-13.

## Works (verified, see TEST_RESULTS.md)
- PWA: welcome, home dashboard (XP, streak, due reviews, recommendation, weekly challenge, badges), 24 topics with search, 7 labs, quizzes with mastery and spaced review, saved trials (explain, delete, print/PDF), glossary, settings (text size, contrast, feature status, delete all data), not-found page.
- Offline after first visit: shell, topics, labs, glossary, progress, trials.
- Backend v1 API with validation, rate limit, daily cap, CSP, 503 when unconfigured.
- CI workflow, pre-commit secret scan, `.claude/` agents, rules and skills.

## Needs owner action
- **D3:** revoke and rotate the OpenAI key in `backend/.env.txt`, then delete that file.
- **D8:** choose a host and set an OpenAI project budget; deploy with `docs/runbooks/deploy.md`.
- Confirm Khaya subscription endpoint and language codes (R-11).

## Partial / unverified
- AI tutor, quiz generation, identify, translate and videos: built and tested against stubs; untested against live providers.
- Real-device check (Android Chrome install, camera capture on Identify).

## Next steps
1. D3 + D8, deploy, run the production smoke test in `runbooks/deploy.md`.
2. Check on one low-end Android phone (install to home screen, offline mode, camera).
3. Post-MVP items in `MVP_ROADMAP.md`.

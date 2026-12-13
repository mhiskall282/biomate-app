# BioMate Curriculum-First Update

## Implemented in this update

- Replaced the AI Simulation Generator entry point with a curriculum-first Topics module.
- Added a 24-topic Ghana SHS Biology curriculum catalog mapped from the supplied Teacher's Manual.
- Added topic detail pages with learning indicators, core curriculum context and subtopics.
- Added topic-specific OpenAI tutor with curriculum + Ghana-context instructions.
- Added supplementary YouTube search from topic pages.
- Added a shared AI Lab Assistant component to simulations.
- Added improved Genetics & Inheritance simulation with theoretical probability and population sampling.
- Added explicit Membrane Transport simulation with concentration-gradient calculation.
- Added Food Web population-cascade simulation.
- Added Meiosis simulation.
- Kept/enhanced Mitosis and Photosynthesis HTML labs and added AI assistant below them.
- Added separate Learner / Facilitator role entry.
- Added facilitator classroom live-monitoring UI backed by lightweight polling endpoints.
- Added learner classroom join UI.
- Added backend proxy endpoints for OpenAI, Khaya and YouTube.
- Added a backend app-token gate for proxy/classroom routes.
- Added Khaya base URL configuration.
- Added DNA-themed green splash screen.
- Reworked bottom navigation into Home / Topics / Lab / AI / Profile.
- Updated theme primary green to a softer BioMate green.

## Important architecture note

The live classroom backend in this update stores state in memory for prototype testing. It is intentionally not presented as a production database. Production deployment should replace the Map with PostgreSQL/Supabase/Firebase and add real learner/facilitator accounts, JWT/session management, persistent assignments, audit logs and device synchronization.

## Textbook grounding

The supplied PDFs are the authoritative source for the initial topic map. The app uses concise derived topic metadata and reference notes rather than bundling full textbook text. A later backend retrieval layer should index the full PDFs and inject the relevant passages into AI prompts for stronger citation/grounding.

# Data and storage rules

There is no server database. All learner data is on-device.

## IndexedDB (`web/src/data/db.ts`)
- Database `biomate`, current version **1**. Stores: `progress` (keyPath `topicId`), `reviews` (keyPath `topicId`, index `byNextReview`), `trials` (autoIncrement `id`, index `byCreatedAt`), `specimens` (autoIncrement `id`, index `byCreatedAt`, bounded by `MAX_SPECIMENS = 50`), `game` (out-of-line key, single record).
- Schema changes: bump the version and add a new `if (oldVersion < N)` block in `upgrade`. Never edit an existing block; never drop a store without a migration that preserves data. Add a store test using fake-indexeddb that opens the old version, writes data, then upgrades.
- Access only through `web/src/data/store.ts`. Each public function is one operation; multi-store updates use one transaction (`recordQuizResult` spans progress+reviews+game; `saveTrial` spans trials+game) so a failure leaves no partial state.
- After a successful write call `notify()` so `useStoreData` subscribers reload.
- `deleteAllData()` must clear every store and settings; keep it in sync when adding stores.
- Validate before writing (scores clamped 0–100, NaN rejected). Timestamps are epoch ms; day boundaries use local time (`startOfDayPlus`, `localDateKey`).

## localStorage
- Only `biomate.settings.v1` (`{onboarded, textSize, highContrast}`) via `web/src/settings.tsx`. Version the key if the shape changes incompatibly.

## Never
- Never send stored learner data to the backend except the specific fields a feature needs (e.g. trial setup for "Explain with AI").
- Never store secrets or tokens in browser storage.

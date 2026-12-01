# GTA6llion Authoring Notes

## Launch Edition: First Dispatch (`first-dispatch-v1`)

Frozen date: **2026-12-01**. Once published, answer IDs and rarity tiers in `src/data/editions/first-dispatch-v1.ts` are never edited in place because challenge URLs encode canonical answer IDs and compute scores locally from the frozen puzzle file.

### Category Selection & Design Rationale

1. **R1 — Leading Roles (`protagonists`)**: *"Name a GTA protagonist from GTA III onward."* (15 answers)
   - Chosen as the opening round because it is immediately legible to both casual and longtime GTA fans.
   - Bounded cleanly to GTA III (2001) through GTA VI (including episodes and handhelds, excluding GTA Online's silent character).
   - GTA VI spoiler policy: only pre-launch official Rockstar character profile facts are used for Jason Duval and Lucia Caminos.
2. **R2 — San Andreas Airwaves (`sa-radio`)**: *"Name a radio station from GTA: San Andreas."* (11 answers)
   - Classic fan-favorite recall pool with clear separation between headliners (Radio Los Santos, K-DST, K-Rose) and deep cuts (SF-UR, CSR 103.9, K-JAH West, WCTR, Master Sounds 98.3).
3. **R3 — Story Mode Scores (`gtav-heists`)**: *"Name a heist from GTA V's story mode."* (6 answers)
   - Tight bounded set of 6 story heists; explicitly excludes GTA Online heists with helpful out-of-scope feedback so players aren't punished silently.
4. **R4 — Vice City, 1986 (`vc-neighborhoods`)**: *"Name a neighborhood in GTA: Vice City (2002)."* (12 answers)
   - Connects directly to the South Florida / Vice City visual theme without spoiling GTA VI; distinguishes districts from landmarks and whole islands.
5. **R5 — Liberty City Social Calendar (`niko-hangouts`)**: *"Name a friend or girlfriend Niko can take out in GTA IV."* (10 answers)
   - Memorable social mechanic spanning obvious reflex picks (Roman Bellic) down to optional internet dates (Carmen Ortiz, Alexandra Chilton, Kiki Jenkins).

### Editorial Tier Reconciliation (Gemini Recall Editor Pass)

Because the `gemini` CLI was not installed in this environment, an independent Gemini Pro editorial subagent (*GTA Recall Editor*) evaluated all 54 answer names blind (without seeing initial tier assignments) under a 20-second recall framing.

- **Exact or 1-tier agreement:** 53 of 54 answers matched exactly or differed by at most 1 tier.
- **2+ tier disagreement (1 answer):**
  - `sa-radio / wctr`: Initial draft was `legendary`; Gemini Recall Editor rated it `fan-pick` (noting talk radio is a series staple even if pulling the 4-letter callsign takes a beat).
  - **Resolution:** Moved `wctr` to the midpoint (`deep-cut`), and promoted `master-sounds` (which Gemini rated `legendary` due to being overshadowed by Bounce FM with a long frequency title) from `deep-cut` to `legendary`. This keeps `sa-radio` balanced at 3 Familiar, 3 Fan Pick, 4 Deep Cut, 1 Legendary.
- All 5 categories satisfy the balance invariant (at least 1 Familiar and at least 1 Deep Cut or Legendary).

### Fact & Source Verification

- All reveal sentences were checked against GTA Fandom MediaWiki API wikitext (e.g., confirmed Kiki Jenkins clears up to a **three-star** wanted level, Alexandra Chilton gives a **50% clothing discount for 24 hours**, GTA Advance is set in **2000** one year before GTA III, and Vice Point holds North Point Mall and the Malibu Club).
- Every source URL stored in `first-dispatch-v1.ts` was verified via `curl -sL -o /dev/null -w '%{http_code}'` to return HTTP **200** (note: `gta.fandom.com/wiki/*` returns 403 to curl, so `en.wikipedia.org`, `rockstargames.com/VI`, `ign.com`, and `gta.fandom.com/api.php` 200-returning endpoints are cited).

### Codex Review Notes

*(To be updated after running the independent Codex review in Step 10.)*

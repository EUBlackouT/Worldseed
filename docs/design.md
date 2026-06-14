# Worldseed Atelier — Game Design Document

## Elevator Pitch

**Worldseed Atelier** is a premium cozy-cosmic idle/clicker where you tend a mystical seed that grows miniature living worlds inside glass terrariums. Click to release Spark, nurture Sproutling helpers, unlock six distinct biomes, perform World Ascensions, and sculpt increasingly strange universes — all offline-friendly, no predatory monetization.

**Hook:** *"I am growing little animated worlds."*

---

## Core Fantasy & Tone

The player is a cosmic gardener at an atelier of worlds. Each terrarium is a living diorama — moss spirits in Verdant Cradle, clockwork forge sprites in Emberclock Foundry, moths in Moonmoth Library. Progress feels like curating a shelf of magical glass worlds that grow richer over time.

**Tone:** Cozy, magical, slightly mysterious. Premium indie. Think tiny dioramas, satisfying particles, elegant UI, deep incremental strategy.

---

## Primary Resources

| Resource | Constellation | Source | Primary Use |
|----------|---------------|--------|-------------|
| **Spark** | Hearth | Clicking Worldseed, Sproutlings, early biomes | Root upgrades, Sproutlings, biome unlocks |
| **Dew** | Hearth | Glassreef Lagoon, Verdant Cradle | Growth upgrades, biome levels, **Veil unlocks** |
| **Ember** | Hearth | Emberclock Foundry, Thunderbloom | Automation, burst upgrades, **Veil unlocks** |
| **Echo** | Hearth | Moonmoth Library, Quiet Singularity | Relics, research, prestige modifiers, **Veil synergy** |
| **Lumen** | Veil | Touching the Veiled Bloom, Veil upgrades | All Veilcraft upgrades, Veil world unlocks |
| **Prism** | Veil | Crystalline Hollows | Veil idle upgrades, **Prismatic Graft (Hearth boost)** |
| **Rime** | Veil | Frostfire Tundra | Veil click upgrades, **Rimewoven Roots (Hearth clicks)** |
| **Filament** | Veil | The Loom of Night | **Filament Dressing (Stardust gain)**, Loom upgrades |
| **Radiance** | Crown | Touching the Crown of Dawn, Sunspire | Dawncraft upgrades, Crown world unlocks |
| **Emberfrost** | Crown | The Kilncradle **fuses Ember + Rime** | Crown of Growth, Mirrormere unlock, Crown upgrades |
| **Dreamglass** | Crown | Mirrormere **fuses Echo + Prism** | Dreamglass Chorus, Sunspire unlock |
| **Stardust** | All | World Ascension (permanent) | Permanent multipliers across all constellations |

The constellations deliberately need each other: Veil worlds are unlocked and
leveled with Hearth resources (Dew, Ember, Echo), while the strongest late-game
Hearth multipliers cost Prism, Rime and Filament. The Crown of Dawn goes further:
its worlds are **fusion engines** that continuously consume stocks from *both*
earlier constellations (Ember+Rime → Emberfrost, Echo+Prism → Dreamglass,
Dew+Filament → Radiance). No garden can finish alone.

---

## Core Gameplay Loop

```
Click Worldseed → Earn Spark → Buy Upgrades/Sproutlings
       ↓
Unlock Biomes → Secondary resources (Dew/Ember/Echo)
       ↓
Synergize upgrades + Attunements + Relics + Events
       ↓
World Ascension → Stardust → Permanent power → New run faster
       ↓
Cross the Veil (1+ Ascension, 10M lifetime Spark, big resource toll)
       ↓
Veiled Bloom: a SECOND seed, regrown from a tiny bud → Lumen
       ↓
Veil worlds (Prism/Rime/Filament) ⇄ Hearth worlds feed each other
       ↓
The Veil survives Ascension → every new Hearth run blooms faster
       ↓
Claim the Crown of Dawn (5 Ascensions, 200M lifetime Spark, 2M lifetime Lumen)
       ↓
Crown of Dawn: a THIRD seed → Radiance · fusion worlds drink BOTH gardens
       ↓
Emberfrost / Dreamglass / Radiance feed back into everything, forever
```

### Active vs Idle
- **Active:** Clicking, Bloom Events, Ritual activation, crit combos (Storm Choir)
- **Idle:** Sproutlings, biome production, offline progress (Dreaming Grove)
- Both paths viable; Attunements encourage specialization

---

## Biomes (12 Terrarium Worlds across 3 Constellations)

### 1. Verdant Cradle *(starter)*
- **Theme:** Moss, roots, fireflies, forest spirits
- **Role:** Early Spark generation, click multipliers
- **Unlock:** Default
- **Special:** +Spark per click scaling with biome level

### 2. Glassreef Lagoon
- **Theme:** Glowing coral, jellyfish, bubbles
- **Role:** Dew production, offline gain bonuses
- **Unlock:** 700 total Spark earned
- **Special:** Offline cap multiplier

### 3. Emberclock Foundry
- **Theme:** Brass gears, forge sprites, clockwork
- **Role:** Ember production, automation speed
- **Unlock:** 3 Sproutlings + 6,000 Spark
- **Special:** Reduces upgrade cost growth

### 4. Moonmoth Library
- **Theme:** Floating books, moths, moonlight
- **Role:** Echo generation, research speed
- **Unlock:** 120 Dew + 30,000 Spark
- **Special:** Reveals hidden upgrade tiers early

### 5. Thunderbloom Peaks
- **Theme:** Storm flowers, floating stones, lightning
- **Role:** Critical clicks, burst events, combos
- **Unlock:** 80 Ember + 150,000 Spark
- **Special:** Crit chance and combo multiplier

### 6. The Quiet Singularity
- **Theme:** Black glass orb, reversed particles, cosmic silence
- **Role:** Prestige, Stardust, reality-bending relics
- **Unlock:** 50 Echo + 1,500,000 Spark
- **Special:** Stardust multiplier, ascension preview

---

## Beyond the Veil — The Second Constellation

Unlocked after **1+ World Ascension and 10M lifetime Spark**, for a steep toll
(1M Spark, 5K Dew, 2.5K Ember, 1K Echo). Crossing plants the **Veiled Bloom**:
a second living seed, started over as a freshly small bud, with its own click
currency (**Lumen**), its own upgrade tree (**Veilcraft**), and three new worlds.
The Veil persists through Ascension — it is the meta-garden between runs — and
its bonuses make every subsequent Hearth run faster.

### 7. Crystalline Hollows
- **Theme:** Prismatic crystal caverns, rainbow-refracting shards
- **Resource:** Prism
- **Unlock:** 400 Lumen gathered · costs 250 Lumen + 2,500 Dew
- **Special:** +2% ALL Hearth production per level (the Veil feeds the Hearth)

### 8. Frostfire Tundra
- **Theme:** Snowfields burning with impossible ice-blue flame, aurora sky
- **Resource:** Rime
- **Unlock:** 60 Prism + 4K Lumen · costs 2K Lumen + 40 Prism + 4K Ember
- **Special:** +2% click & touch power per level (both seeds strike harder)

### 9. The Loom of Night
- **Theme:** A great loom weaving star-threads into constellations
- **Resource:** Filament
- **Unlock:** 150 Rime + 30K Lumen · costs 15K Lumen + 80 Rime + 5K Echo
- **Special:** +4% Stardust gain per level (the Loom weaves future worlds)

### Veilcraft upgrades (8)
Touch and idle Lumen upgrades, several of which cost **Hearth** resources
(Moth-Lantern Procession costs Dew, Emberwake Choir costs Ember, Veilward
Synergy costs Echo) — and three **Hearth synergy** upgrades cost **Veil**
resources (Prismatic Graft / Rimewoven Roots / Filament Dressing).

---

## The Crown of Dawn — The Hidden Third Constellation

**Completely invisible** until the player has crossed the Veil *and* either
reached 3 Ascensions or gathered 400K lifetime Lumen — only then does a teaser
card appear ("a third light stirs where both gardens meet"). Claiming it
requires **5 Ascensions, 200M lifetime Spark, 2M lifetime Lumen** and a huge
toll drawn from both gardens (50M Spark, 500K Lumen, 25K Prism, 12K Rime,
5K Filament, 100K Echo). The balance simulation drove this: with the old
gates an optimal bot claimed the Crown *8 minutes* after crossing the Veil;
now a full Veil economy must mature first.

The Crown seed is the **most imposing tree in the game** — drawn ~35% larger
than the others, white-gold, with a slowly turning halo of dawnlight — and its
stage names escalate accordingly: Dawn Ember → Gilded Sapling → Radiant
Colossus → **The Worldcrown**. (Deliberately *not* "the ultimate" seed: the
constellation system extends to a fourth garden cleanly.)

Its three worlds are **fusion engines** — a new mechanic. Per second per level
they *consume* resources from the other constellations and produce fused
resources; production throttles smoothly when inputs run dry, and the header
shows net drains in red:

### 10. The Kilncradle
- **Theme:** A crucible world, half molten forge, half blue frost-flame
- **Fusion:** drinks **Ember + Rime** → produces **Emberfrost**
- **Unlock:** 600 Radiance gathered · costs 400 Radiance + 15K Ember + 300 Rime
- **Special:** +3% ALL Hearth & Veil production per level

### 11. Mirrormere
- **Theme:** A still lake reflecting two different starry skies
- **Fusion:** drinks **Echo + Prism** → produces **Dreamglass**
- **Unlock:** 80 Emberfrost + 6K Radiance · costs 4K Radiance + 60 Emberfrost + 12K Echo + 600 Prism
- **Special:** +3% click & touch power *everywhere* per level

### 12. The Sunspire
- **Theme:** A radiant golden spire-mountain with a small sun at its tip
- **Fusion:** drinks **Dew + Filament** → produces **Radiance** directly
- **Unlock:** 150 Dreamglass + 60K Radiance · costs 40K Radiance + 120 Dreamglass + 60K Dew + 700 Filament
- **Special:** +6% Stardust gain per level

### Dawncraft upgrades (9)
Radiance touch/idle upgrades, plus fusion-resource upgrades: Emberfrost
Brazier (+Radiance/s), Dreamglass Lens (+Radiance/touch), Lumen Chalice
*(costs Lumen)*, Sparkfire Diadem *(costs Spark)*, Solar Engine (+40% ALL
Crown production), **Crown of Growth** *(costs Emberfrost)* — +20% ALL
Hearth & Veil production per level — and **Dreamglass Chorus** *(costs
Dreamglass)* — +25% Stardust gain per level.

---

## Upgrade Categories (48 Total)

### Click Upgrades (8)
1. Tender Touch — +1 Spark/click
2. Root Whisper — +2 Spark/click
3. Seed Resonance — +5 Spark/click
4. Pulse Amplifier — +10 Spark/click
5. Crystal Tap — +25 Spark/click
6. Harmonic Strike — +50 Spark/click
7. Worldseed Echo — +100 Spark/click
8. Cosmic Thrum — +250 Spark/click

### Idle Upgrades (8)
1. Moss Familiar — +0.5 Spark/s
2. Dew Collector — +1 Spark/s
3. Spore Drifter — +2.5 Spark/s
4. Lantern Wisp — +5 Spark/s
5. Root Network — +12 Spark/s
6. Canopy Choir — +30 Spark/s
7. Grove Engine — +75 Spark/s
8. Verdant Heart — +200 Spark/s

### Biome Upgrades (5)
1. Lagoon Currents — +Dew/s
2. Forge Bellows — +Ember/s
3. Moth Archive — +Echo/s
4. Storm Conductor — Crit chance
5. Singularity Lens — Stardust bonus

### Synergy Upgrades (9)
1. Dewbloom Symbiosis — held Dew empowers Spark flow
2. Ember Injection — held Ember empowers clicks
3. Echo Attunement — +5% global per unlocked biome
4. Stellar Irrigation — offline time condenses bonus Dew
5. Deep Roots — Sproutlings inspire each other
6. Twin Seed — chance for clicks to resonate twice
7. Prismatic Graft *(costs Prism)* — +25% ALL Hearth production / level
8. Rimewoven Roots *(costs Rime)* — +40% Hearth click power / level
9. Filament Dressing *(costs Filament)* — +20% Stardust gain / level

### Veilcraft Upgrades (8, Veil constellation)
1. Veiled Touch — +1 Lumen/touch
2. Gleam Siphon — +0.4 Lumen/s
3. Moth-Lantern Procession *(costs Dew)* — +3 Lumen/touch
4. Emberwake Choir *(costs Ember)* — +2 Lumen/s
5. Prism Resonator *(costs Prism)* — +6 Lumen/s
6. Rime Kindling *(costs Rime)* — +12 Lumen/touch
7. Filament Winder *(costs Filament)* — +30 Lumen/s
8. Veilward Synergy *(costs Echo)* — +10% ALL Veil production / level

### Dawncraft Upgrades (9, Crown constellation)
1. Dawn's Touch — +2 Radiance/touch
2. Well of Morning — +0.8 Radiance/s
3. Emberfrost Brazier *(costs Emberfrost)* — +6 Radiance/s
4. Dreamglass Lens *(costs Dreamglass)* — +15 Radiance/touch
5. Lumen Chalice *(costs Lumen)* — +3 Radiance/s
6. Sparkfire Diadem *(costs Spark)* — +8 Radiance/touch
7. Solar Engine — +40% ALL Crown production / level
8. Crown of Growth *(costs Emberfrost)* — +20% ALL Hearth & Veil production / level
9. Dreamglass Chorus *(costs Dreamglass)* — +25% Stardust gain / level

## Relics (12 — rule-bending artifacts)

Revealed by lifetime Echo (the "research" system; Moonmoth Library lowers thresholds).

| Relic | Effect |
|-------|--------|
| Ancient Seed Casing | +5% global production / level |
| Dewdrop Prism | Clicks also condense Dew |
| Gardener's Bell | +10% Sproutling output / level |
| Star Chart Fragment | +10% offline efficiency / level |
| Rootbound Hourglass | +2h offline cap / level |
| Ember Dynamo | Held Ember accelerates all production |
| Stormheart Core | Crits burst with seconds of production |
| Resonance Crystal | +3% all resource gain / level |
| Moth-Dust Vial | −2% upgrade costs / level |
| Echo Lens | Bloom Events appear more often |
| Void Tuning Fork | +8% Stardust from Ascension / level |
| Singularity Shard | +5% production per completed Ascension / level |

---

## Attunements (Mutually Exclusive Build Paths)

Unlocked after first biome. Switch only on Ascension.

| Attunement | Focus | Bonuses |
|------------|-------|---------|
| **Hand of the Gardener** | Active clicking | +50% click power, +25% crit damage |
| **Dreaming Grove** | Idle/offline | +40% idle production, +30% offline cap |
| **Storm Choir** | Crit/events | +15% crit chance, +50% event rewards |
| **Clockroot Engine** | Automation/cost | -8% upgrade costs, +25% Sproutling efficiency |

**The Twin Soul** (final Trial reward) unlocks a second Attunement slot: two paths
hum at once, multipliers multiplying and additive bonuses adding. Both clear on
Ascension as usual.

---

## Prestige — World Ascension

**Formula:** `Stardust = floor(sqrt(totalLifetimeSpark / 50000))`

- Minimum threshold: 5 Stardust potential to ascend (≈5M run Spark with the
  rebalanced `prestigeDivisor` of 200K)
- Each Stardust: +4% all production (permanent), counted on *lifetime* Stardust
- **Softcap:** beyond 500 lifetime grains the effective bonus grows
  logarithmically (`500 × (1 + ln(lifetime/500))`). Without it the prestige
  loop is a runaway exponential — the 12h balance simulation reached
  *trillions* of Stardust and 10²⁰ Spark/s; with the taper the same bot ends
  at ~10⁸ Stardust with late runs stretching to a healthy hour each. Early
  ascensions are completely unaffected.
- Resets: Spark, Dew, Ember, Echo, Hearth upgrades, Hearth biomes (except
  Singularity unlock memory), Sproutlings
- Keeps: Stardust, achievements, attunement choice (can change), statistics,
  **the entire Veiled Bloom** (Lumen/Prism/Rime/Filament, Veil worlds,
  Veilcraft upgrades) **and the entire Crown of Dawn** (Radiance/Emberfrost/
  Dreamglass, Crown worlds, Dawncraft upgrades) — they are the gardens
  between runs

**Preview:** unlocks at 500K run Spark; first viable ascension is a multi-hour goal

---

## Trials of the Gardener (challenge Ascensions)

The answer to "every run plays the same": once the Veil is crossed, the player can
ascend **into a Trial** — a normal Ascension (full Stardust) whose next run plays
under bent rules until the goal is met. Trials unlock strictly in order, each
rewarding a **permanent mechanic**, not a number:

| Trial | Rules | Goal | Mechanic unlocked |
|-------|-------|------|-------------------|
| **Stillness** | Clicks yield nothing | 75% of best run's Spark | **The Tideward** — pool worlds auto-collect when full |
| **Hunger** | Production ×0.05, clicks ×4 | 100% of best run's Spark | **Sproutling Foreman** — the Steward serves every Attunement |
| **Thorns** | Upgrade costs ×4 | 4 worlds at level 35 | **Gardener's Bargain** — all upgrade costs −10% forever |
| **The Tempest** | Production ×0.5, events 3× as often | Catch 20 Bloom Events | **The Storm Bell** — a Ritual that summons a Bloom Event |
| **Fading Light** | Production ×0.1, no events, no rituals | 150% of best run's Spark | **The Twin Soul** — a second Attunement slot |

Design notes:
- Spark goals are **self-scaling** (`fracOfBest × bestRunSpark`, captured at trial
  start), so trials stay challenging whether attempted at hour 3 or hour 30.
- Rules bend the **Hearth only** — the Veil and Crown keep turning, which is
  exactly what makes a no-click or starved run winnable (and teaches the player
  their persistent gardens matter).
- Abandoning is free: the run simply continues as a normal run. Ascending out of
  an unfinished trial dissolves it without penalty.
- Each trial demands a different muscle: pure idle economy, click-carry,
  cost-efficiency planning, event-chasing, and a final everything-is-weak mastery
  test. Simulation: the optimal bot's trials arc runs ~1h40m of *varied* play
  (humans: several hours), with per-trial times escalating 8→30 minutes.

---

## The Germination & the Grove (the ending that becomes the outermost loop)

Revealed beneath the Star Chart after the first completed Trial. The final work:
grow a new Worldseed from everything the three constellations can make, choose
its **Blessing**, and give it back to the dark. Repeatable — every released
seedling joins **the Grove**, a visible collection on the Ascension tab.

- **Requirements:** all 5 Trials · all 12 worlds awakened · Deep Sky depth 5
- **Base cost:** 10T Spark · 2B Dew/Ember/Echo · 200M Lumen · 10M
  Prism/Rime/Filament · 5M Radiance · 1M Emberfrost/Dreamglass · 100K Stardust —
  **×4 per seedling already raised**
- **Blessings** (chosen per Germination, permanent, compounding):
  - *Bloom of Worlds* — +25% to ALL production
  - *Bloom of the Hand* — +50% click power
  - *Bloom of Stars* — +20% Stardust from every Ascension
  - *Bloom of Tides* — +2h offline cap, +1% offline efficiency
- **Nothing resets.** The first Germination plays the credits moment ("you
  finished the game"); the Grove then turns the entire long tail — Deep Sky
  depths, world-level caps, fusion throughput — into the means of raising the
  next seedling. Goal guidance tracks the bottleneck resource for Worldseed #N.
- Why this shape: a one-shot ending gave a +25% blessing to a player who already
  owned everything — a trophy, not a loop. Making it repeatable with a choice
  closes the fantasy (the gardener becomes the Worldmother, source of many
  worlds) and gives the post-game a real economy sink with decisions.
- Simulation: the optimal active bot reaches the first Germination at ~9h50m; a
  human active player lands closer to 15–25h, far longer for idle-leaning
  players. Seedlings #2+ pace the post-game at roughly doubling intervals.

---

## Bloom Events (Random, unlock at 1,200 run Spark)

| Event | Effect | Duration | Requires |
|-------|--------|----------|----------|
| **Falling Star** | Catch within 10s for a Spark burst | 10s window | — |
| **Dew Rain** | 3× Dew production | 30s | Glassreef |
| **Ember Surge** | 2× all production | 45s | Emberclock |
| **Echo Whisper** | 25% upgrade discount | 60s | Moonmoth |
| **Thunder Bloom** | +25% crit chance | 30s | Thunderbloom |
| **Aurora Veil** | 2× all Veil gains | 40s | Crystalline Reaches |
| **Loomsong** | 35% upgrade discount | 45s | Loom of Echoes |
| **Fusion Overdrive** | Fusion engines run at full output with **zero** input drain | 30s | Kilncradle |
| **Dawnlight Chorus** | 2.5× all Crown gains | 30s | Mirrormere |

First event 45–90s after unlock, then every 90–180 seconds (Echo Lens relic
shortens the interval; Storm Choir attunement boosts rewards). The last four
keep the excitement spikes coming through the Veil and Crown grinds.

---

## Confluences (Bloom Events that fuse)

When a new buff event lands while **another buff event is still live**, they
interact:

| Outcome | What happens |
|---------|----------------|
| **Named Confluence** | Both parents are **consumed** and replaced by a fused super-buff (strictly better than the sum). Six pairs exist — see `src/data/confluences.json`. |
| **Resonance** | Any other overlap: parents stay, and a small **+50% all production** buff joins them for ~25s. |
| **Starstorm** | Catch a **Falling Star during Thunder Bloom** → the star shatters into **4 extra stars** (splinters don't re-split). |

Named pairs (data-driven):

| Pair | Fusion | Effect |
|------|--------|--------|
| Dew Rain + Ember Surge | **STEAMBURST** | ×6 ALL production, 30s |
| Echo Whisper + Loomsong | **THE GREAT BARGAIN** | 50% upgrade discount, 60s |
| Dew Rain + Aurora Veil | **MISTLIGHT** | ×4 Dew, ×3 Veil gains, 40s |
| Ember Surge + Fusion Overdrive | **SOLAR FORGE** | Fusion ×2 output, zero input drain, 30s |
| Thunder Bloom + Dawnlight Chorus | **CROWNFIRE** | +50% crit chance, ×4 Crown gains, 30s |
| Ember Surge + Thunder Bloom | **STORMFORGE** | ×3 ALL production, +35% crit, 35s |

**Engineering overlaps:** overlaps are rare by chance alone. The **Storm Bell**
ritual (Tempest Trial reward) summons an event instantly — ring it while another
event runs to fuse on purpose. Lifetime Confluences are tracked in Stats.

Design intent: Cookie Clicker's deepest active skill is buff stacking; Confluences
give Worldseed that same “chase the overlap” moment without duplicating golden
cookies wholesale.

---

## Omens (each run rolls a different sky)

From the **third Ascension onward** (ascensions ≥ 2 completed), every **normal**
run begins under a random **Omen**: one boon and one bane for that run only
(`src/data/omens.json`). Shown under the seed in plain words (e.g. “Ember ×1.6 ·
Dew ×0.7”). Trial runs **never** roll an Omen — Trials already bend the rules.

| Omen | Boon | Bane |
|------|------|------|
| Ember Tide | Ember ×1.6 | Dew ×0.7 |
| Long Dewfall | Dew ×1.6 | Ember ×0.7 |
| Loud Sky | Events twice as often | Click ×0.8 |
| Still Air | ALL production ×1.25 | Events half as often |
| Open Hand | Click ×1.5 | ALL production ×0.85 |
| Deep Roots | ALL production ×1.2 | Upgrades ×1.15 cost |
| Bargain Year | Upgrades ×0.85 cost | ALL production ×0.9 |
| Storm's Eye | +10% crit chance | Events a third less often |
| Echo Choir | Echo ×1.8 | Click ×0.85 |
| Patient Year | +5% offline efficiency | Events a quarter less often |

**Augur's Lens** (Star Chart, Dawn branch): reroll the Omen **once per run**.

Design intent: fix the “ascensions #2–8 feel identical” treadmill. Omens nudge
which Attunement and which worlds matter *this* run without resetting progress.

---

## Golden Seedfall (rare click jackpot)

Roughly **1 in 400** Worldseed clicks sheds a golden seed that tumbles down the
dome. Catch it within **4 seconds** for a Falling-Star-class Spark burst **and**
6 seconds of guaranteed critical clicks. Missing costs nothing; only one seed
falls at a time.

Design intent: slot-machine sparkle for active players on top of the existing
click/crit loop — cheap to feel, no economy break.

---

## The Seedbook (collection layer)

At the top of the **Worlds tab** once two worlds are awakened (or after the
first catalog). **24 rare specimens** — two per world (`src/data/specimens.json`).

**How a visit works:**
1. Each specimen lists its appearance condition in **plain words** in the book.
2. While the condition holds, ~1 chance per 150s to visit that world's diorama.
3. One visitor at a time, **75 seconds** to catalog via the ✨ badge on the card.
4. Cataloged forever (+0.5% ALL production each; survives Ascension & Germination).
5. **No FOMO** — missed visitors return whenever the condition holds again.

Condition types: world level, active surge, full pool, Bloom Event, stillness,
static charge, fusion running, after Ascension, after offline return, any event,
active ritual.

Design intent: Melvor-style completion hunting using the dioramas we already
render; gives idle check-ins a reason to *look* at worlds.

---

## Letters from the Worlds (narrative texture)

At world levels **10, 25, and 40** — the same thresholds where orbiting orbs
visually flourish — each world writes a short letter (`src/data/letters.json`,
36 total). Delivered one at a time (45s poll) so migrated saves don't spam.
Collected in the Handbook under “Letters from the Worlds.”

Design intent: Universal Paperclips-style text beats at progression milestones;
stitches visual PLG to emotional payoff.

---

## Deep Sky milestones (automation as reward)

Beyond compounding +5% production per depth, the Deep Sky passes **named
milestones** that remove friction the player has felt for hours:

| Depth | Name | Reward |
|-------|------|--------|
| **8** | **The Bellkeeper** | Toggle in ritual bar: auto-casts ready, affordable rituals. **Storm Bell excluded** — summoning stays deliberate for Confluence play. |
| **12** | **The Night Warden** | Missed Falling Stars caught at **half value** automatically. |

Design intent: NGU-style QoL ladder — automation itself is content you chase.

---

## Rituals (player-triggered buffs on cooldowns)

A row of pill buttons under the buff bar, unlocked per biome. Each ritual costs a
stockpile of one resource — **priced at N seconds of your *calm* production**
(no surges, no stillness, with a floor), so the decision stays meaningful at every
scale and the price never flickers with a White-Hot cycle. Casting grants a
buff and starts a long cooldown; cooldowns tick in real time and persist in the save.

| Ritual | Unlock | Cost | Effect | Cooldown |
|--------|--------|------|--------|----------|
| **Rite of Emberwake** | Emberclock | 120s of Ember | ×1.75 all production, 45s | 8 min |
| **Rite of Rootsong** | Moonmoth | 90s of Echo | ×2 click power, 60s | 5 min |
| **Rite of Stillglass** | Frostfire Tundra | 120s of Prism | ×2 all Veil gains, 60s | 10 min |
| **Rite of Dawnfire** | Mirrormere | 90s of Dreamglass | ×1.5 fusion engine output, 60s | 15 min |

Design intent: active-play agency and a sink for idle surpluses — you bank a
resource, then spend it for a window of acceleration timed around your next
big purchase.

---

## Living Worlds (per-world quirks)

Every world has **one living mechanic**, shown as a dashed status line on its
card and a "Living World" box in its detail view. Five archetypes, nine quirks
(Crown worlds' living mechanic is their fusion engine):

| World | Quirk | Archetype | Effect |
|-------|-------|-----------|--------|
| Verdant Cradle | **Bloom Cycle** | bloom | 15s every 2 min: seed touches ×2 |
| Glassreef Lagoon | **Tidepool** | pool | Banks Dew between visits — collect up to 5 min worth (fills over 15 min) |
| Emberclock Foundry | **White-Hot** | cycle | 12s every 90s: Ember production ×3 |
| Moonmoth Library | **Moth Post** | pool | Banks Echo — collect up to 8 min worth |
| Thunderbloom Peaks | **Static Charge** | charge | 80 seed touches → Spark burst (40 clicks' worth) + 5s crit storm |
| Quiet Singularity | **The Quiet** | stillness | 45s without touching any seed → ALL production +15% (+0.3%/level) |
| Crystalline Hollows | **Resonance** | cycle | 15s every 2.5 min: Prism production ×2.5 |
| Frostfire Tundra | **Deep Thaw** | cycle | 10s every 2 min: Rime production ×3 |
| Loom of Night | **Patient Weave** | pool | Banks Filament — collect up to 10 min worth |

Design notes:
- Cycles/blooms run on a **deterministic wall clock** with a per-world phase
  offset (hash of the id), so surges don't sync up and survive reloads with no
  saved state at all.
- Pools fill at cap/fillSec rate, so diligent collecting is roughly a +33%
  bonus on that resource, not a doubling. Pool timestamps live in the save;
  a full pool generates a "Collect the Tidepool" goal.
- The Quiet finally gives pure-idle players a mechanic that *prefers* them, and
  it pairs deliciously with Static Charge: click to charge the peaks, then go
  still and let the Singularity hum.
- Hearth quirk state (pools, charge) resets on Ascension; Veil pools persist.
- Verified headlessly: `npx tsx tools/smoke_quirks.ts` (15 checks across all
  five archetypes — the first piece of the balance-harness roadmap item).

---

## The Clockroot Steward (auto-buy)

Exclusive to the **Clockroot Engine** attunement: a toggle at the top of the
Upgrades tab. While on, every 5 seconds the Steward buys up to 3 upgrades whose
next level costs **less than 10% of the current stockpile** of its resource —
spare change only, so savings banked for a big purchase are never touched. It
reports with a single quiet toast at most once per minute.

---

## Understandability layer

Systems kept stacking up, so comprehension is now a designed feature:

- **The Gardener's Handbook** (`?` button) — plain-words reference, **gated by
  progression**. New players see *Systems at a Glance*, *The Loop*, *Resources*,
  *Worlds*; deeper pages (Confluences, Omens, Seedbook, Letters, Trials, Grove…)
  reveal as you reach them. A footer teases how many pages remain hidden.
  - **Systems at a Glance** — one-table overview of every major system, where
    it lives in the UI, and what it does.
  - **Confluences** — full table of all six named fusions (not “discover only”).
- **One-time hint toasts** (save flags, never repeat) for: quirks, rituals,
  Confluences, Omens, Seedbook visitors, Letters, Golden Seedfall, Bellkeeper,
  Night Warden, Star Chart, Trials, Germination, fusion drain, Steward…
- **Tooltips everywhere** — resources, rituals (calm-production cost rule),
  Omens (flavor + summary), Bellkeeper toggle, locked chart nodes, specimens
  (how to meet each visitor).
- **Player guide** — `docs/player-guide.md` mirrors the Handbook in long form
  for designers, playtesters, and Steam store copy.
- **Guided tutorial** — spotlight intro (~8 steps) for brand-new saves; one-step
  spotlights when Relics / Attunement / Ascension / Events / Rituals / Veil /
  Crown / Trials unlock. Skippable; progress in save flags (`tut_intro_done`,
  `tut_ctx_*`). Replayable from Settings (intro only; wait-steps use a baseline
  snapshot so they ask for a *new* click/purchase). Pre-tutorial saves silently
  absorb already-passed unlock moments. Spotlights defer while a modal is open
  and queue one at a time. Dev: `?dev&tutctx=<id>` force-fires any contextual
  spotlight. Implemented in `src/tutorial.ts`.

---

## Achievements (54)

Examples with passive bonuses where noted:
- First Spark, First Sproutling, First Biome
- Click milestones: 100, 1K, 10K, 100K clicks
- Spark earned: 1K, 10K, 100K, 1M, 100M, 1B lifetime
- Biome collector (3, 6, 9, 12 biomes)
- Ascension I, II, III
- Event hunter (5, 20 events)
- Crit master (100 crits)
- Offline return (1h offline gains)
- Speed run (first biome < 3 min)
- Veil milestones: Cross the Veil, 1K Lumen, 100 Prism, 50 Filament, 1M lifetime Lumen
- Crown milestones: The Crown of Dawn, 10K lifetime Radiance, 100 Emberfrost, 100 Dreamglass
- Trials: Tested (1), Thrice-Proven (3), Master of Trials (all 5)
- Long tail: Deep Sky depths 5 and 15, combined world level 400 and 690 (all maxed)
- The New Garden (perform the Germination)
- The Grove: The Grove Grows (3 seedlings), Worldmother (5 seedlings)
- Retention layer: The Fused Sky / Conductor of Storms (Confluences); Golden
  Seedfall; Field Notes / The Full Seedbook (6 / 24 specimens); A Faithful
  Correspondent (12 letters)

---

## Retention & Pacing Targets

| Milestone | Target Time |
|-----------|-------------|
| First upgrade | 10–20 sec |
| First Sproutling | 45–90 sec |
| First biome (Lagoon) | 3–6 min |
| Second biome | 15–25 min |
| First Bloom Event | 8–12 min |
| Moonmoth / Thunderbloom | 45 min – 2 h |
| Singularity unlock | 2–4 h |
| First viable ascension | 3–6 h |
| Crossing the Veil | 6–12 h |
| Loom of Night | 15 h+ |
| Crown of Dawn teaser appears | 15–20 h |
| Claiming the Crown | 20–30 h |
| The Sunspire (final world) | 35 h+ |

The early game stays generous (something to buy every minute or two); the walls
arrive later and are bridged by Ascension loops, the Veil meta-layer, and
finally the Crown's fusion economy.

### Balance Simulation (`npx tsx tools/simulate.ts [active|idle] [hours]`)

A headless greedy bot plays at 1s resolution (no events, no offline — i.e. a
*conservative-but-optimal* player). Two strategies: **active** (3 clicks/s,
Gardener) and **idle** (clicks for 2 min, then pure passive, Grove). 12h
results after the Stardust softcap + Crown regating:

| Milestone | Active bot | Idle bot |
|-----------|-----------|----------|
| First upgrade | 40s | 1m20s |
| Glassreef Lagoon | 1m20s | 16m |
| First relic | 4m | 38m |
| Ascension #1 | 14m | 1h10m |
| Singularity | 1h03m | 3h28m |
| Crossing the Veil | 1h43m | 5h04m |
| Claiming the Crown | 2h01m | not in 12h |
| 12h end state | 6.8×10⁸ Stardust, 4.8×10¹⁰ Spark/s | 2.4×10⁵ Stardust |

A human plays well below bot-optimal, so real times land near the target
table above. Late ascension cycles stretch from ~6 min (run 12) to ~60 min
(run 32), confirming the treadmill decelerates instead of running away.

**Ethical hooks:** Clear next goals (2–3 visible), almost-affordable upgrades, milestone rewards at 10/25/50/100 levels, juicy feedback — no FOMO timers, no energy, no loot boxes.

---

## Offline Progress

- Cap: 8 hours base (+ attunement/biome bonuses up to 24h)
- Efficiency: 50% of online rate (+ upgrades)
- Return modal shows gains breakdown
- **Quirk fairness:** cycle quirks (White-Hot etc.) pay their *time-average*
  over the away window — returning mid-surge can neither triple nor zero
  hours of gains. The Quiet applies **in full** (absence is what it rewards)
  and the return modal calls it out: "The Quiet held while you were gone."

---

## Monetization (Premium Steam)

- **Price:** €4.99–€7.99 base game
- **No:** pay-to-win, premium currency, energy timers, daily FOMO, loot boxes, ads
- **Future optional DLC:** Terrarium skins, music packs, artbook, cosmetic world themes
- Full game completable without DLC

---

## Steam Roadmap

### Demo Version
- First 2 biomes, capped ascension preview, 30-min slice
- Wishlist CTA on main menu
- Save export disabled in demo

### Wishlist Page Assets
- Capsule: Worldseed glowing in glass terrarium, six biome orbs
- Header: Panorama of terrarium shelf
- Screenshots: Early game, mid progression, ascension, event, stats panel
- Tags: Idle, Clicker, Casual, Relaxing, Singleplayer, Atmospheric

### Trailer Beats (60–90 sec)
1. Cosmic seed pulse, first click, Spark particles (0–5s)
2. Sproutlings appear, numbers climb (5–15s)
3. Biome unlock montage — six terrariums (15–35s)
4. Bloom Event, crit lightning (35–45s)
5. Ascension cosmic swell, Stardust rain (45–55s)
6. Logo + "Grow worlds. Ascend universes." + wishlist (55–90s)

### Steam Achievements
- Mirror in-game 20+ achievements
- Hidden: Singularity discoverer, speed ascension

### Cloud Saves
- Steam Cloud integration via Electron/Tauri wrapper
- Local save remains primary; cloud sync on launch/exit

### Steam Deck
- 1280×800 layout tested
- Large touch-friendly click target for Worldseed
- Controller: A = click seed, bumpers = tab panels, d-pad = upgrade nav

### Pricing
- Launch: €6.99
- Sale floor: €4.99
- Supporter DLC bundle: €2.99 (cosmetics only)

### Post-Launch Update Cadence
- Month 1: Balance patch, QoL
- Month 2–3: New Bloom Events, achievement additions
- Month 6+: Cosmetic DLC pack 1
- Year 1: Major content (7th biome?) if community demand

---

## Audio (fully synthesized, no assets)

All sound runs through a master bus with a **generated-impulse convolver
reverb** send (a 2.2s noise-burst hall), so every chime blooms in the same
space.

| Sound | Description |
|-------|-------------|
| Click | Soft crystalline tap; crits add a triad sparkle |
| Upgrade / buy | Warm chime, major third interval |
| Biome unlock | Rising pentatonic swell |
| Ritual cast | Deep temple bell (196 Hz fundamental + harmonics) |
| Pool collect | Water-drop glissando |
| Ascension | Deep cosmic bass sweep + ascending shimmer |
| Error | Muted thud |

**Generative ambient composer** (not a loop): a four-chord progression played
by crossfading detuned pad voices (19s per chord, 4s swells), a sub-bass root,
an echoing pentatonic melody (feedback delay at 0.46s) and a breathing
band-passed noise shimmer. The harmony is **adaptive** — switching the seed
panel between constellations re-keys it at the next chord boundary:

- **Hearth** — A-minor add9 shapes, warm and earthy
- **Veil** — same shapes lifted a fourth, quieter and airier
- **Crown** — major-key shapes, brighter and slightly louder

---

## Technical Architecture

- **Stack:** TypeScript + Vite + Canvas/DOM hybrid
- **Save:** localStorage, autosave every 5s
- **Config:** JSON data tables for economy tuning
- **Desktop:** Electron wrapper in `electron/` (`npm run app`) with an optional
  Steamworks achievement bridge (`steamworks.js` + `steam_appid.txt`)
- **Resolution:** 1920×1080 primary, responsive 16:9

---

## Build Paths Summary

1. **Click-heavy** — Hand of the Gardener + Verdant + Ember Injection + Twin Seed
2. **Idle-heavy** — Dreaming Grove + Sproutlings + Deep Roots + Gardener's Bell
3. **Biome synergy** — All biomes leveled evenly + Echo Attunement + Resonance Crystal
4. **Crit/burst** — Storm Choir + Thunderbloom + Stormheart Core + events
5. **Offline-focused** — Dreaming Grove + Lagoon + Star Chart + Rootbound Hourglass

---

## Implementation Status (Vertical Slice)

### Fully implemented
- Click loop with crits, combo (post-Thunderbloom), Twin Seed procs, particles, floating numbers
- **Living Worldseed tree** (`src/tree.ts`): a fully procedural organism, not an image. A
  deterministic ~200-segment branch skeleton is revealed purchase by purchase — every upgrade,
  relic and biome level grows one more visible branch or blossom, animating in with a flash.
  Branches sway, sap-light motes flow from roots to tips, clicks send a luminous pulse up the
  trunk, and palette/height/blossom style continuously evolve across four named stages
  (Dormant Bud → Awakened Seed → Blooming World-Tree → Ascendant Star-Tree, driven by run
  Spark). After Ascension the tree regrows from a sprout. Dev tuning: `?tree=N&stageu=U`.
- **Terrarium centerpiece**: the tree lives inside a painted brass-and-glass dome with rotating
  god-rays, a light pool, and click-reactive aura; unlocked worlds orbit as painted glass orbs
  and are **clickable** (jumps to that world's card; clicks inside the dome always feed the seed)
- **Orb growth tiers**: every orbiting world flourishes at levels 10 / 25 / 40 with themed,
  animated decorations — Frostfire grows icicles then sparkles then a frost halo, Verdant
  unfurls leaves then fireflies, Emberclock sheds rising embers, Thunderbloom crackles with
  lightning, Singularity gains an accretion ring, Sunspire a corona, and so on for all 12
  worlds — so every Grow purchase eventually *shows* on the main stage. Dev tuning: `?orbtier=N`.
- **Painted UI emblems**: every upgrade/relic shop row carries category art (hand of spark, lantern wisp, synergy knot, world globe, relic amulet, sproutling, veiled bloom), tabs have glyph icons
- **The Veiled Bloom — a full second constellation**: unlocked after the first Ascension +
  10M lifetime Spark, it plants a second procedural seed (regrown from a tiny bud) with its
  own click currency (Lumen), 8 Veilcraft upgrades, and 3 new worlds (Crystalline Hollows →
  Prism, Frostfire Tundra → Rime, The Loom of Night → Filament). Cross-dependencies run both
  ways: Veil worlds cost Dew/Ember/Echo, Hearth super-upgrades cost Prism/Rime/Filament.
  The Veil persists through Ascension and is switchable in the seed panel (its backdrop and
  light tint shift silver-violet). Dev: `?dev&veil&grant=N`.
- **The Crown of Dawn — a hidden third constellation**: invisible until the Veil is crossed
  and the player nears 3+ Ascensions / 400K lifetime Lumen, claimed at 5 Ascensions + 200M
  lifetime Spark + 2M lifetime Lumen for a toll drawn from both gardens. Its seed is the
  biggest, most imposing tree (1.35× grandeur, white-gold palette, rotating dawnlight halo),
  its click currency is Radiance, and its three worlds are **fusion engines**: The Kilncradle
  (Ember+Rime → Emberfrost), Mirrormere (Echo+Prism → Dreamglass) and The Sunspire
  (Dew+Filament → Radiance). Engines throttle smoothly when inputs run dry; the header shows
  net drains in red. 9 Dawncraft upgrades close the loop (Crown of Growth boosts both other
  constellations; Dreamglass Chorus boosts Stardust). Persists through Ascension.
  Dev: `?dev&crown&grant=N`.
- **Buy ×1 / ×10 / Max** purchasing with geometric-series bulk pricing; **Shift-click**
  on any world's Grow button levels it ×10
- **World detail view**: clicking a world's art, name, or its orbiting orb opens a
  full overlay with the terrarium animated large, level progress, production breakdown,
  special-effect summary and — for Crown worlds — a live fusion-engine panel showing
  per-input drain, the bottleneck resource, and a green/red "% fed" efficiency bar
- **Throttle-aware fusion display**: header chips, world cards, stats and goals all
  show *effective* drains/outputs (engines slow when inputs run dry, and the UI says
  so); a starving engine surfaces a "Feed the Kilncradle" goal naming the dry resource
- **Achievement progress bars** on every unearned numeric achievement, updated live
- **The Star Chart** (save v6): a permanent Stardust spending tree in the Ascension tab,
  three branches of four nodes each, plus **The Deep Sky** — a repeatable node beneath
  them (unlocked by charting all three capstones) that grants a compounding +5% ALL
  production per depth at ×2.2 escalating cost, giving post-softcap Stardust a
  permanent home. *Root of Dawn* shapes run starts (begin with 2
  Sproutlings → Glassreef awake → Verdant at Lv 5 → Emberclock awake), *Drift of Stars*
  deepens idle play (+2h offline cap, +10% offline efficiency, +20% ALL production,
  +25% Stardust gain), *Hand of Light* rewards active play (+25% all touch gains, events
  20% sooner, +50% event rewards, +10% crit). Spending is guilt-free: the passive
  production bonus counts **lifetime** Stardust forged, not the held balance. Run-start
  nodes apply immediately when bought mid-run and re-apply on every Ascension. A goal
  chip surfaces whenever an affordable node is waiting.
- **Workings — per-world upgrade shops** (save v5): every world owns 2–3 unique upgrades
  bought inside its detail view. Each world has a *production* Working (+10%/level, ×2 at
  max) priced in a *different* world's resource (cross-flows: Verdant drinks Dew, Moonmoth
  burns Ember, Crystalline sings in Lumen…), plus either a *thrift* Working (−3% Grow cost
  per level) or — on Crown fusion worlds — a *Tempered Intake* Working (−6% fusion drain
  per level, the counter-lever to the steepened drain rates). The nine quirk worlds also
  own a **quirk-bending Working** that stretches their living mechanic: +1s surge length
  per level (Evergold Petals, Stoked Coals, Sustained Chord, Lingering Thaw), +10% pool
  depth *and* fill speed per level (The Deepening, Moonsilk Satchels, Wider Warp), −3
  clicks per discharge (Capacitor Vines, 80 → 50 at max), or +2% stillness bonus per level
  (Deeper Silence, The Quiet ×1.18 → ×1.38). Hearth Workings reset on Ascension; Veil and
  Crown Workings persist.
- **Premium UI dress**: self-hosted Cinzel (display) + Cormorant Garamond (flavor italics)
  typography, painted gold filigree corner ornaments on the main panels and a filigree
  divider crowning the goals box and modal titles (screen-blended so only the gold light
  shows), bevelled gold buttons, glassy resource chips with per-resource glows
- 12 resources, 48 upgrades + 12 relics + 33 Workings + 12 levelable biomes
  (= 105 purchasable lines)
- 9 Living World quirks (5 archetypes) + 9 quirk-bending Workings that stretch them
- 12 animated procedural terrariums, locked-world teasers, unlock costs & requirements,
  requirement checklists with live mini progress bars
- 39 achievements with toast popups and passive bonuses
- 9 Bloom Events (1 click-challenge + 8 buffs) with weighted, biome-gated spawning,
  including Veil- and Crown-gated late-game events
- 4 Rituals: player-cast buffs priced at seconds-of-production, on real-time cooldowns
- 4 mutually exclusive Attunements, locked until next Ascension
- World Ascension prestige with preview, confirmation, permanent Stardust bonus
- Offline progress with cap/efficiency modifiers and welcome-back modal
- Versioned localStorage saves, autosave, manual save, export/import, reset
- Goal guidance (next 3 goals with progress bars), stats panel, settings
- Synthesized WebAudio SFX through a convolver-reverb bus + a generative,
  constellation-adaptive ambient composer; both toggleable
- Dev time-warp (`?dev`) and resource grant (`?dev&grant=N`) for balancing

### Pacing (rebalanced for a long game)
The economy was deliberately stretched after playtests showed everything was buyable
within a couple of hours:
- Upgrade cost growth raised (1.18–1.25 vs 1.15–1.22), mid+ tier base costs ×2–5
- Biome unlock walls raised steeply (Singularity now 1.5M run Spark, was 50K)
- Relic research thresholds ×5 (final relic at 800 lifetime Echo, was 75)
- First Ascension at ~5M run Spark (was ~625K); seed stages at 6K / 500K / 50M
- Veil targets: cross at 10M+ lifetime Spark, Loom of Night needs a long Rime grind
- Crown targets: teased near 3 Ascensions / 400K Lumen, claimed at 5 Ascensions +
  200M lifetime Spark + 2M lifetime Lumen; Sunspire is a 35h+ capstone
- Stardust softcap at 500 lifetime grains (log taper) kills the runaway
  prestige exponential found by the 12h simulation
- Fusion drains steepened (~30%: Kilncradle 4 Ember + 0.07 Rime /s/level, Mirrormere
  1.6 Echo + 0.11 Prism, Sunspire 11 Dew + 0.055 Filament) so feeding the Crown is a
  real logistics problem; the Tempered Intake Workings (−6%/level, max −48%) are the
  player's lever against it

### Known issues / not yet done
- Mid/late pacing now simulation-verified, but live human playtests should confirm feel
- No keyboard/controller navigation yet (needed for Steam Deck)
- No Steam SDK integration (achievements map 1:1 when wrapped)
- Singularity "memory" after first ascension is simplified (tab stays unlocked)

### Highest-impact next improvements
1. ~~Per-world living mechanics~~ — done (Living Worlds: 9 quirks across 5 archetypes;
   see the Living Worlds section). ~~Quirk-bending Workings~~ — done: every quirk world
   now has a third Working that stretches its mechanic (Evergold Petals, The Deepening,
   Stoked Coals, Moonsilk Satchels, Capacitor Vines, Deeper Silence, Sustained Chord,
   Lingering Thaw, Wider Warp). All verified in `tools/smoke_quirks.ts` (20 checks).
2. ~~Veil + Crown late-game Bloom Events~~ — done (Aurora Veil, Loomsong, Fusion
   Overdrive, Dawnlight Chorus)
3. ~~Rituals~~ — done (four rites, production-scaled costs, real-time cooldowns)
4. A fourth constellation — the pattern is now fully data-driven (new seed + new resources +
   fusion links); the Crown's stage names deliberately leave room above "The Worldcrown"
5. ~~Auto-buy steward via the Clockroot Engine attunement~~ — done (10%-of-stockpile
   rule, quiet reporting)
6. ~~A headless balance-simulation harness~~ — done (`tools/simulate.ts`, active + idle
   bots; it caught and fixed a runaway Stardust exponential and a Crown that arrived
   8 minutes after the Veil)
7. ~~Composed adaptive ambient track + richer audio mix~~ — done (generative
   composer with chord pads, bass, echoing melody and shimmer; constellation-keyed
   moods; convolver reverb bus; new ritual-bell and pool-collect sounds)
8. ~~More visible helper evolution~~ — done: Sproutlings evolve at upgrade
   milestones (Lv 10 flower crown → Lv 25 golden second leaf → Lv 50 shimmering
   halo, with brighter glows and bigger bodies each tier)
9. ~~Endgame variety: every post-chart run played identically~~ — done: **Trials of
   the Gardener** (five challenge ascensions with permanent mechanic rewards,
   self-scaling goals, dual attunement as the capstone) plus **The Germination**
   (a real ending at ~15–25h human play, with the Deep Sky open beyond). Both
   verified by the simulator (the active bot completes all five trials and
   germinates at 9h48m optimal) and in-browser.
9. Steam Deck layout pass + controller input
10. ~~Electron wrapper~~ — done (`npm run app`: 1440×900 window, F11 fullscreen,
    single-instance lock, relative-base build loads from file://). Achievements
    already mirror to Steam through `window.steamBridge` — finishing Steamworks
    needs only `npm i steamworks.js`, a `steam_appid.txt` and the partner setup.
    Cloud saves: Steam Auto-Cloud over the Electron userData directory.
11. ~~A repeatable late-game Stardust sink~~ — done: **The Deep Sky**, a fourth
    chart element below the three branches. Unlocks when all three branch
    capstones are charted; each depth costs ×2.2 more (from 120) and grants a
    compounding +5% to ALL production. Exponential cost vs. compounding gain
    keeps it a real decision forever.
11b. ~~Retention & variety layer~~ — done: **Confluences** (6 named fusions +
    Resonance + Starstorm), **Omens** (10 run modifiers from Ascension #3),
    **Seedbook** (24 catalog specimens), **Letters** (36 world notes at Lv
    10/25/40), **Golden Seedfall** (1/400 click jackpot), **Deep Sky
    milestones** (Bellkeeper depth 8, Night Warden depth 12). Documented in
    Handbook + `docs/player-guide.md`.
12. Ritual costs now quote *calm* production (no surge/stillness flicker);
    offline windows time-average cycle quirks (no more return-moment lottery)
13. Audio: per-channel volume sliders in Settings (live preview on drag)
14. Packaging: `npm run dist:win` produces an NSIS installer + portable exe via
    electron-builder

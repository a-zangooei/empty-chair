# Complete Rules Reference — The Chair Is Empty (v1.7)

> **Primary Sources:** Official Rulebook by **Brian Train** (`v1.7`, 10 December 2025) & Player Aid Cards (`5 November 2025`).
> *نسخهٔ فارسی:* [[Rules-FA]]

---

## Section 1.0 Introduction & Objective

*The Chair Is Empty* is a card game for **3–5 players** (simulated for **4 AI players**) set in the fictional nation of Virtualia after the death of populist leader Jesus Shaves. Players compete to build a diverse Power Base while cooperating out of necessity to resolve Crises. When the game ends (a player is eliminated in Housekeeping, or the 4th Scoring Round executes), the player with the **most Victory Points (VP)** wins. Ties break unconditionally in favour of **El Presidente**.

---

## Section 2.0 Components & Concepts

### Section 2.1 Deck Composition (108 Total Cards)
| Category | Qty | Notes |
| --- | :---: | --- |
| Groups | 30 | 1–3 Keywords (`Armed`, `Business`, `Criminal`, `Government`, `Media`, `Social`); many carry `Assists Coup` |
| Crises | 24 | Keywords, Key Number, Reward, Penalty, 5 left-to-right contribution boxes, optional **Chronic** flag |
| Power Shifts | 6 | Temporary Game-turn effects — **Optional (Section 9.3)** |
| Personalities | 15 | 1 Keyword, special ability, end-game Agenda |
| Agents | 15 | 1 Keyword, `Controlled` ability + `Affiliated` ability (requires sharing Keyword with Personality; exhausts card) |
| El Presidente | 1 | Office holder card (Section 7.1) |
| Scoring Rounds | 4 | May **never** be discarded (Section 2.1 / Section 5.0) |
| Hidden Agendas | 8 | Stashed face-down as alternate end-game scoring (Section 8.3) |
| Reminders | 5 | Sequence of Play & Threaten/Coup quick aids |

### Section 2.2 Tokens & Counters
- **Player Tokens:** 14 per player (Start: 5 on controlled Groups, 5 unassigned in Power Base, 4 in the Pool).
- **Popularity (Pop) Tokens:** 12 in supply (used in Threats, Coups, immediate Crisis resolution, 2nd actions, and end-game wildcards).
- **VP Token:** 1 per player on the `0–49` Track (flip to `+50` when crossing 49).
- **First Player Marker:** 1 marker.
- **Dice:** Two 6-sided dice (`d6`).

---

## Section 3.0 Setup

1. Deal/select **1 Personality** per player (from 3 drawn randomly).
2. Deal **6 Group cards** per player; each keeps **5** (places 1 Player Token on each) and discards **1** face-up to the Discard Pile.
3. Shuffle the 24 Crises into two 12-card piles: **Doom Pile** (face down) and the remaining 12 go into the Draw Deck.
4. Combine remaining Groups (6 in a 4-player game) + 12 Crises + 15 Agents + 8 Hidden Agendas (+ 6 Power Shifts if using Section 9.3). Divide into 4 equal sub-piles, shuffle 1 Scoring Round into each, and stack them to form the **Draw Deck**.
5. Pick a random **First Player**; the player to their **right** starts as **El Presidente**.
6. **Turn 1 Restrictions Only:**
   - **No Coups allowed.**
   - El Presidente does **not** gain the survival Pop Token in Housekeeping.

---

## Section 4.0 & Section 6.0 Sequence of Play

> **Source Reconciliation Note:** While Section 4.0 lists Crisis→Scoring→Housekeeping, the detailed **Section 6.0 rules** and the **5 Nov 2025 PAC** enforce **6.1 Housekeeping → 6.2 Crisis Resolution → 6.3 Scoring Round**, which is required because Section 6.2 explicitly relies on the *"new First Player"* passed in Section 6.1.

1. **Player Turns Phase (Section 5.0)**
   - **Card Draw Segment:** Reveal top card of Doom Pile to Agora; each player draws 3 cards (Crises & Power Shifts go straight to Agora).
   - **Player-turn Segments:** Starting with First Player moving left, take **1 action** (plus an optional **2nd action** by discarding 1 Player/Pop Token to the Pool or exhausting a `free_second_action` Agent) until all players Pass.
2. **Final Phase (Section 6.0)**
   - **6.1 Housekeeping:** Check player elimination → Refresh all exhausted cards → Award +1 Pop to incumbent Presidente (Turn 2+) → Discard loose Groups/Agents/Power Shifts/Hidden Agendas from Agora → Pass First Player left.
   - **6.2 Crisis Resolution:** New First Player chooses resolution order for Crises in Agora.
   - **6.3 Scoring Round:** Score any Scoring Round cards in Agora (all 3 Keywords) and remove them from the game.

---

## Sections 5.11–5.17 Seven Legal Actions

1. **Take Control (Section 5.11):** Move 1 Group/Agent from hand or Agora into Power Base with 1 unassigned Player Token.
2. **Contribute to or Immediately Resolve a Crisis (Section 5.12):**
   - *Contribute:* Exhaust **exactly `Key Number`** distinct unexhausted cards matching at least one Crisis Keyword (each card supplies only one slot) + place 1 unassigned Player Token in the leftmost empty box. Max total tokens per Crisis = number of players (5 with Section 9.5).
   - *Immediate Resolve:* Discard 1 Player or Pop Token (free if Personality matches) to resolve immediately per Section 6.2.
3. **Use Agent Ability (Section 5.13):** Exhaust an Affiliated Agent (shares Keyword with Personality) to trigger its `Affiliated` effect. (`Controlled` passives stay active.)
4. **Threaten or Coup d'etat (Section 5.14):**
   - *Threaten:* Cannot target El Presidente or a Passed player (except El Presidente may threaten anyone, spending ≥1 Pop Token if they have one). Attacker must exhaust ≥1 matching card; Defender chooses 0+ matching cards. **Both sides may add any number of available Pop Tokens (+1 Force each).** Roll 1d6 each. If `Atk > Def`, Defender discards 1 Player Token from a matching card (to Agora); if `Def Total < Atk Card Force`, Attacker also gains +1 Pop. If `Atk ≤ Def`, Attacker loses 1 matching Player Token and Defender gains +1 Pop.
   - *Coup:* Against El Presidente only (even if Passed); forbidden on Turn 1. Uses only `Assists Coup` cards. El Presidente card adds `+1` defensive Force automatically. On win (`Atk > Def`), Attacker takes El Presidente card (refreshed) and either gains `sum of dice` VP + 1 Pop, OR forces old Presidente to lose `sum of dice` VP. On tie/loss, Attacker loses 1 Pop & `sum of dice` VP; Presidente gains +1 Pop.
5. **Play Card from Hand or Stash (Section 5.15):**
   - Execute a *Scoring Round* from hand (may choose **1 Keyword** for all players to ignore).
   - Execute a *Crisis* from Stash for its **Penalty only** (then discard; Chronic goes to Agora).
6. **Consolidate Power Base (Section 5.16):** Any combination of (subject to **No Suicides rule** — cannot voluntarily renounce your last Group):
   - Free Player Tokens from **any** controlled Groups/Agents (cards move to Agora, refreshed).
   - Discard 1 Group (not Agent) to free its token **+ gain 1 Token from Pool**.
   - Stash 1 Hidden Agenda from hand or Agora face-down.
7. **Pass (Section 5.17):** Discard remaining hand (forbidden while holding a Scoring Round) and take no more segments this Game-turn.

---

## Section 6.2 Crisis Resolution
- **Resolved** (`tokens ≥ Key Number`): Every contributor scores `tokens × Key Number` VP. Most tokens (**ties break left**) wins the **Reward**. **Last contributor** keeps the card face-down in Stash.
- **Unresolved** (`tokens < Key Number`): Only most tokens (ties break left) scores VP. Execute **Penalty**. Normal Crises discard; **Chronic** Crises stay in Agora.

---

## Section 7.1 El Presidente
- Once per Game-turn: exhaust El Presidente card for 1 free Crisis contribution (any Keyword).
- Immune to Threatens (Coups only); +1 automatic defence Force against Coups (even exhausted).
- May Threaten any player (even Passed) by spending ≥1 Pop Token (if available).
- Gains +1 Pop Token in Housekeeping if still holding office since start of Game-turn (Turn 2+).

---

## Sections 8.0–8.3 Scoring & Tie-Break
- **Tie-Break (Section 8.0):** El Presidente wins all ties regardless of VP total.
- **Scoring Rounds (Section 8.2):** +1 VP per matching Keyword across controlled Groups & Agents.
- **Game End (Section 8.3):** Use Personality Agenda **OR** exactly one Hidden Agenda in **Stash** (never hand). Each card/token belongs to at most one set and claims one Keyword. Max **1 Pop Token wildcard per set** (disabled for *El Soplete*). Set scoring: **5 VP** (1st), **10 VP** (2nd), **15 VP** (3rd+).

---

## Section 9.0 Optional Rules (Default: OFF)
- **Section 9.1 Shallow Deck** — Remove 3 Crises, 2 Groups, 2 Agents, 1 Hidden Agenda (+ 1 Power Shift if used).
- **Section 9.2 Doom Generation** — Shuffle all 24 Crises into Draw Deck (no Doom Pile).
- **Section 9.3 Power Shift Cards** — Add 6 temporary Game-turn modifier cards.
- **Section 9.4 Criminal Cronies** — Non-Criminal Presidente controlling Criminal cards loses 1 Pop in Housekeeping.
- **Section 9.5 Vote Early and Often** — Raise max Crisis contributions to 5 tokens.

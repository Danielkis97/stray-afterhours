// Street Cred: every Stray grows on its own. Each run played with it pays cred, win or lose; cred levels open five
// talent slots, and every slot asks for one of two ways to play. Picks cost nothing and can be changed before any run,
// so a slot is a decision about tonight's build, not a purchase. Night Orders are played without them.
export type TalentId = "nightowl" | "packedlunch" | "slipstream" | "roadblock" | "newtricks" | "specialist" | "closer" | "crowdwork" | "encore" | "nottonight";
export type Talent = { id: TalentId; name: string; text: string; icon: number };
export const TIERS: { level: number; label: string; picks: [Talent, Talent] }[] = [
  { level: 2, label: "Start", picks: [
    { id: "nightowl", name: "Night Owl", text: "You start every night with a level-up.", icon: 31 },
    { id: "packedlunch", name: "Packed Lunch", text: "Dropping below 30% health heals a quarter of it. Ready again after 2 minutes.", icon: 28 }] },
  { level: 4, label: "Dash", picks: [
    { id: "slipstream", name: "Slipstream", text: "Every enemy you dash past brings your next dash 0.15 s closer, up to 0.9 s.", icon: 24 },
    { id: "roadblock", name: "Roadblock", text: "Your dash starts with a shove that knocks back and stuns everything close.", icon: 27 }] },
  { level: 6, label: "Cards", picks: [
    { id: "newtricks", name: "New Tricks", text: "Two more rerolls per night.", icon: 26 },
    { id: "specialist", name: "Specialist", text: "Level-ups offer the skills you already carry twice as often.", icon: 20 }] },
  { level: 8, label: "Fight", picks: [
    { id: "closer", name: "Closer", text: "Your hits finish enemies below 12% health, elites below 6%. Not bosses.", icon: 33 },
    { id: "crowdwork", name: "Crowd Work", text: "+3% damage for every enemy close around you, up to +30%.", icon: 22 }] },
  { level: 10, label: "Finale", picks: [
    { id: "encore", name: "Encore", text: "Your ultimate keeps a quarter of its charge when you fire it.", icon: 21 },
    { id: "nottonight", name: "Not Tonight", text: "Once a night a deadly hit leaves you standing on 1 health, safe for 2 seconds and with your ultimate ready.", icon: 23 }] },
];
export const CRED_LEVELS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
export const CRED_MAX = CRED_LEVELS.length;
export const CRED_CAPS = 50; // the levels between two talent slots pay caps
export function credLevel(cred: number) { let l = 1; while (l < CRED_MAX && cred >= CRED_LEVELS[l]) l++; return l; }
/** What one run pays: how far you came, what you fought. Waves and rooms count alike. */
export const credFor = (wave: number, kills: number, bosses: number) => Math.round(wave * 10 + kills / 20 + bosses * 40);
type Rec = { bestWave: number; bosses: string[]; kills?: number; cred?: number; talents?: TalentId[] };
/** Saves from before Street Cred start with what their records are worth. */
export const credOf = (r: Rec) => r.cred ?? credFor(r.bestWave, r.kills ?? 0, r.bosses.length);
/** The talents in use: one per opened slot, the first of the two until the player picks. */
export function activeTalents(r: Rec): TalentId[] {
  const l = credLevel(credOf(r));
  return TIERS.filter((t) => l >= t.level).map((t) => t.picks.find((p) => r.talents?.includes(p.id))?.id ?? t.picks[0].id);
}
export function pickTalent(r: Rec, id: TalentId) {
  const t = TIERS.find((q) => q.picks.some((p) => p.id === id));
  if (!t || credLevel(credOf(r)) < t.level) return false;
  r.talents = [...(r.talents ?? []).filter((x) => !t.picks.some((p) => p.id === x)), id];
  return true;
}

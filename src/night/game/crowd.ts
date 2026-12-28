// How full the street gets (rules 5, owner 28.12.: "weniger, aber stärker"). The late waves of the city held up to 440 at
// once and nobody could read them. From wave 10 on fewer of the plain ones come; each holds out longer and leaves what
// those who stayed away would have left. Elites, keepers, guards and errands are as many and as strong as before.
export const CROWD = {
  from: 8, // the last wave (counted from 0) that is as full as ever
  over: 5, // waves until the street is as empty as it gets
  least: 2 / 3, // what is left of the crowd then
  stout: 1.5, // how much longer one of them holds out then: measured, so a night stays about as hard (docs/REGELN4.md)
};
/** The share of the crowd that comes on a wave (counted from 0). */
export const crowdOf = (wave: number) => 1 - (1 - CROWD.least) * Math.max(0, Math.min(1, (wave - CROWD.from) / CROWD.over));
/** What one of them is worth on that wave: for `pay` of those who used to come, with `hp` times the health. */
export const stoutOf = (wave: number) => { const c = crowdOf(wave); return { pay: 1 / c, hp: 1 + (CROWD.stout - 1) * ((1 - c) / (1 - CROWD.least || 1)) }; };

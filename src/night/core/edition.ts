// The one switch between the game as it is tested and the game as it is sold.
//   off  the dev server, the playtest, every test: all twelve Wakers can be played from the first minute, and nothing speaks of waking.
//   on   the store version: four Wakers are awake, the other eight are earned (game/wake), and nobody counts the nights of a day.
// On in a build:      npx vite build --mode store      (or VITE_STORE=1 in front of any other build)
// On the dev server:  night.html?store                 (in a build an address switches nothing)
const asked = (word: string) => typeof location !== "undefined" && new URLSearchParams(location.search).has(word);
export const STORE = import.meta.env?.MODE === "store" || import.meta.env?.VITE_STORE === "1" || (!!import.meta.env?.DEV && asked("store"));
/** All twelve are open: the switch is off, or a test asked for everything with `?all`. */
export const ALL_AWAKE = !STORE || ((!!import.meta.env?.DEV || import.meta.env?.MODE === "bench") && asked("all"));

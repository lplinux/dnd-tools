/**
 * pages/ManageCampaigns/constants.js
 *
 * Static data for the Manage Campaigns module.
 */
import { SIZE_TYPE_KEYS, SIZE_TYPE_LABELS } from '@/components/map/pinIcons';

/** Harptos calendar month definitions */
export const HARPTOS = [
  { name: 'Hammer',        sd: 1,   days: 30, sp: false },
  { name: 'Midwinter',     sd: 31,  days: 1,  sp: true  },
  { name: 'Alturiak',      sd: 32,  days: 30, sp: false },
  { name: 'Ches',          sd: 62,  days: 30, sp: false },
  { name: 'Tarsakh',       sd: 92,  days: 30, sp: false },
  { name: 'Greengrass',    sd: 122, days: 1,  sp: true  },
  { name: 'Mirtul',        sd: 123, days: 30, sp: false },
  { name: 'Kythorn',       sd: 153, days: 30, sp: false },
  { name: 'Flamerule',     sd: 183, days: 30, sp: false },
  { name: 'Midsummer',     sd: 213, days: 1,  sp: true  },
  { name: 'Elesias',       sd: 214, days: 30, sp: false },
  { name: 'Eleint',        sd: 244, days: 30, sp: false },
  { name: 'Highharvestide',sd: 274, days: 1,  sp: true  },
  { name: 'Marpenoth',     sd: 275, days: 30, sp: false },
  { name: 'Uktar',         sd: 305, days: 30, sp: false },
  { name: 'Feast of Moon', sd: 335, days: 1,  sp: true  },
  { name: 'Nightal',       sd: 336, days: 30, sp: false },
];

/**
 * Location size/type choices for the Locations dropdowns, alphabetical with Other last.
 * Built from the pin icons' list — the one the admin pin defaults use — so a type that
 * has an icon and a default image can always be picked (Port was missing from a copy).
 */
export const LOCATION_SIZE_TYPES = SIZE_TYPE_KEYS
  .map((k) => SIZE_TYPE_LABELS[k] || k)
  .sort((a, b) => (a === 'Other') - (b === 'Other') || a.localeCompare(b));

export const TABS = [
  { id: 'players',   label: '👤 Players',   count: true  },
  { id: 'locations', label: '📍 Locations', count: true  },
  { id: 'npcs',      label: '🧟 NPCs',      count: true  },
  // Organizations, factions, gods and the rest. Loads its own data, so no
  // count, for the same reason as the tabs below.
  { id: 'lore',      label: '📚 Lore',      count: false },
  { id: 'timelines', label: '📜 Timelines', count: true  },
  // `fullScreen`: offers ⛶ to lift the tab over the whole page. For the
  // two that are worked IN rather than glanced at — a graph you pan, a prep
  // you run a session from.
  { id: 'chartree',  label: '🌳 Char Tree', count: false, fullScreen: true },
  // Session prep — the DM's plan for one sitting. No count: it loads its own
  // data, like the journal, and a badge blank until you open the tab is
  // worse than no badge.
  { id: 'sessions',  label: '🗓 Sessions',  count: false, fullScreen: true },
  // Stat blocks to read mid-fight, two at a time, one key apart. Not a
  // tracker: initiative and hit points stay in the DM's combat tool.
  { id: 'encounter', label: '⚔ Encounter', count: false, fullScreen: true },
  // How each character can grow, and what it costs. DM-private — it is in
  // this module rather than on the PC sheet precisely because a player
  // cannot open this module at all. No count, for the reason above.
  { id: 'evolution', label: '🌱 Evolution', count: false },
  // The shared journal, from the DM's side — the DM-only entries included.
  // No count: it loads its own data, and a badge that is always blank until
  // you open the tab is worse than no badge.
  { id: 'journal',   label: '📖 Journal',   count: false },
  // Everything written down about this campaign, in one box. Here rather than
  // in the header: the campaign is already chosen in this module, and a global
  // control only a DM may use is one most of the table is shown and refused.
  { id: 'search',    label: '🔍 Search',    count: false },
  // Asking the table how it is going. DM-side here; the players answer from
  // a bubble on whatever page they are on. No count, as above.
  { id: 'surveys',   label: '📊 Surveys',   count: false },
  { id: 'settings',  label: '⚙️ Settings',  count: false },
];

// Calendar arithmetic lives in `@/data/calendar` only. This file used to keep
// a second, 1-based copy, and the two disagreed by a day.

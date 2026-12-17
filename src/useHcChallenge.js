// src/swcc/useHcChallenge.js — Hales Corners Challenge details from a published Google Sheet (CSV)
import { useCsv, parseCSV, parseDateLoose } from './useSchedule.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "October 03, 2026 (Saturday)" — or the raw cell text if it isn't a parseable date. */
function formatEventDate(raw) {
  const d = raw ? parseDateLoose(raw) : null;
  if (!d) return raw;
  const dd = String(d.getDate()).padStart(2, '0');
  return `${MONTHS[d.getMonth()]} ${dd}, ${d.getFullYear()} (${WEEKDAYS[d.getDay()]})`;
}

/** "Hales Corners Challenge XL" → "HC Challenge XL" (for buttons / link labels). */
function shortTitle(title) {
  return title.replace(/^\s*Hales Corners Challenge/i, 'HC Challenge');
}

/**
 * Expects a header row with: Title, Date, Sections, SectionsSub, TimeControl,
 * Rounds, RoundsSub, EntryFee, EntryFeeSub, SiteRegistration, Location,
 * FlyerURL, RegisterURL, ContactEmail (any order, case-insensitive; extra
 * columns ignored).
 *
 * Row choice: the chronologically earliest row whose Date is today or later.
 * If no row is upcoming, falls back to the most recent past row (so the
 * section never goes blank between events); rows with an unparseable Date
 * are used only if nothing else is available.
 */
function parseHcChallengeCSV(text) {
  const table = parseCSV(text);
  const header = (table[0] || []).map((h) => h.trim().toLowerCase());
  const dateIdx = header.indexOf('date');

  const rows = table.slice(1)
    .filter((r) => r.some((c) => c.trim() !== ''))
    .map((r) => {
      const d = dateIdx === -1 ? null : parseDateLoose((r[dateIdx] || '').trim());
      return { r, t: d ? d.getTime() : NaN };
    });
  if (!rows.length) throw new Error('HC Challenge sheet has no data row');

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dated = rows.filter((x) => !Number.isNaN(x.t)).sort((a, b) => a.t - b.t);
  const upcoming = dated.find((x) => x.t >= today.getTime());
  const chosen = upcoming || dated[dated.length - 1] || rows[0];
  const row = chosen.r;

  const get = (col) => {
    const i = header.indexOf(col.toLowerCase());
    return i === -1 ? '' : (row[i] || '').trim();
  };

  const title = get('Title');
  return {
    name: title,
    shortName: shortTitle(title),
    date: formatEventDate(get('Date')),
    sections: get('Sections'),
    sectionsSub: get('SectionsSub'),
    timeControl: get('TimeControl'),
    rounds: get('Rounds'),
    roundsSub: get('RoundsSub'),
    entryFee: get('EntryFee'),
    entryFeeSub: get('EntryFeeSub'),
    siteReg: get('SiteRegistration'),
    location: get('Location'),
    flyer: get('FlyerURL'),
    register: get('RegisterURL'),
    contact: get('ContactEmail'),
  };
}

/** Returns { hcc, error } — hcc is null until loaded. */
export function useHcChallenge(csvUrl) {
  const { data, error } = useCsv(csvUrl, parseHcChallengeCSV);
  return { hcc: data, error };
}

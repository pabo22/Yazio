// Ordnet eine Uhrzeit einer YAZIO-Mahlzeit zu und formatiert Datum/Uhrzeit
// so, wie YAZIO sie erwartet ("YYYY-MM-DD HH:mm:ss").

export const ZEITZONE = process.env.ZEITZONE || 'Europe/Berlin';

// Grenzen in Minuten seit Mitternacht. Hier kannst du die Zeiten anpassen.
//   04:00–10:59 Frühstück, 11:00–14:59 Mittag, 15:00–16:59 Snack,
//   17:00–21:59 Abendessen, sonst Snack.
const ZEITFENSTER = [
  { ab: 4 * 60, bis: 11 * 60, mahlzeit: 'breakfast' },
  { ab: 11 * 60, bis: 15 * 60, mahlzeit: 'lunch' },
  { ab: 15 * 60, bis: 17 * 60, mahlzeit: 'snack' },
  { ab: 17 * 60, bis: 22 * 60, mahlzeit: 'dinner' },
];

export const MAHLZEIT_NAMEN = {
  breakfast: 'Frühstück',
  lunch: 'Mittagessen',
  dinner: 'Abendessen',
  snack: 'Snack',
};

/** Datum und Uhrzeit in der Zeitzone als Einzelteile. */
export function ortszeit(jetzt = new Date(), zeitzone = ZEITZONE) {
  const teile = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: zeitzone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(jetzt)
      .map((t) => [t.type, t.value]),
  );
  return {
    datumZeit: `${teile.year}-${teile.month}-${teile.day} ${teile.hour}:${teile.minute}:${teile.second}`,
    minuten: Number(teile.hour) * 60 + Number(teile.minute),
  };
}

/** Mahlzeit (breakfast/lunch/dinner/snack) für eine Uhrzeit in Minuten. */
export function mahlzeitFuer(minuten) {
  const treffer = ZEITFENSTER.find((f) => minuten >= f.ab && minuten < f.bis);
  return treffer ? treffer.mahlzeit : 'snack';
}

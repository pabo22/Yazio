// Teil von "npm run setup": legt lokal eine .env mit zufälligem MCP_SECRET an.
// Auf Render (Umgebungsvariable RENDER gesetzt) wird nichts angelegt,
// dort kommen die Werte aus den Render-Einstellungen.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

if (process.env.RENDER) {
  console.log('Render erkannt: .env wird nicht angelegt, Werte kommen aus den Render-Einstellungen.');
  process.exit(0);
}

const envPfad = fileURLToPath(new URL('../.env', import.meta.url));
const vorlagePfad = fileURLToPath(new URL('../.env.example', import.meta.url));

if (existsSync(envPfad)) {
  console.log('.env existiert schon, nichts geändert.');
} else {
  const geheimnis = randomBytes(24).toString('hex');
  const inhalt = readFileSync(vorlagePfad, 'utf8').replace('MCP_SECRET=', `MCP_SECRET=${geheimnis}`);
  writeFileSync(envPfad, inhalt);
  console.log('.env angelegt. Trage dort YAZIO_USERNAME und YAZIO_PASSWORD ein.');
  console.log(`Dein MCP_SECRET: ${geheimnis}`);
}

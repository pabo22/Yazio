// Remote-MCP-Server für die Claude-App (auch Handy).
// Stellt alle Werkzeuge von yazio-mcp bereit und zusätzlich
// "mahlzeit_eintragen": Gesamtwerte einer Mahlzeit (z. B. aus einem Foto
// geschätzt) als Quick-Add-Eintrag in YAZIO, Mahlzeit automatisch nach Uhrzeit.

import http from 'node:http';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { Readable } from 'node:stream';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { YazioApi } from 'yazio-mcp';
import { createServer } from 'yazio-mcp/server';
import { z } from 'zod';
import { MAHLZEIT_NAMEN, ZEITZONE, mahlzeitFuer, ortszeit } from './mahlzeit.js';

const { YAZIO_USERNAME, YAZIO_PASSWORD, MCP_SECRET } = process.env;
const PORT = Number(process.env.PORT) || 3000;

if (!YAZIO_USERNAME || !YAZIO_PASSWORD) {
  console.error('❌ YAZIO_USERNAME und YAZIO_PASSWORD müssen gesetzt sein (.env oder Hosting-Einstellungen).');
  process.exit(1);
}
if (!MCP_SECRET || MCP_SECRET.length < 24) {
  console.error('❌ MCP_SECRET fehlt oder ist kürzer als 24 Zeichen. "npm run setup" erzeugt eins.');
  process.exit(1);
}

const client = new YazioApi({ username: YAZIO_USERNAME, password: YAZIO_PASSWORD });

client.getUser().then(
  () => console.log('✅ Bei YAZIO angemeldet'),
  (error) => console.error('❌ YAZIO-Anmeldung fehlgeschlagen:', error.message),
);

function baueServer() {
  const server = createServer(client);

  server.registerTool(
    'mahlzeit_eintragen',
    {
      title: 'Mahlzeit in YAZIO eintragen',
      description:
        'Trägt eine Mahlzeit mit Gesamt-Nährwerten (z. B. aus einem Essensfoto geschätzt) als Quick-Add-Eintrag ins YAZIO-Tagebuch ein. ' +
        'Werte sind Gesamtwerte der gegessenen Menge, nicht pro 100 g. Datum, Uhrzeit und Mahlzeit (Frühstück, Mittag, Abend, Snack) ' +
        'legt der Server automatisch nach der aktuellen Uhrzeit fest. Bevorzugt dieses Werkzeug statt add_quick_entry verwenden, ' +
        'wenn der Nutzer ein Foto seines Essens schickt.',
      inputSchema: z.object({
        name: z.string().min(1).max(100).describe('Kurze Beschreibung des Essens, z. B. "Hähnchen mit Reis und Brokkoli"'),
        kcal: z.number().nonnegative().max(10000).describe('Energie in kcal (gesamt)'),
        kohlenhydrate: z.number().nonnegative().max(2000).describe('Kohlenhydrate in g (gesamt)'),
        eiweiss: z.number().nonnegative().max(2000).describe('Eiweiß/Protein in g (gesamt)'),
        fett: z.number().nonnegative().max(2000).describe('Fett in g (gesamt)'),
        mahlzeit: z
          .enum(['breakfast', 'lunch', 'dinner', 'snack'])
          .optional()
          .describe('Nur setzen, wenn der Nutzer die Mahlzeit ausdrücklich nennt; sonst automatisch nach Uhrzeit'),
      }),
    },
    async (args) => {
      const { datumZeit, minuten } = ortszeit();
      const daytime = args.mahlzeit ?? mahlzeitFuer(minuten);
      const runden = (wert) => Math.round(wert * 10) / 10;

      await client.addConsumedItems({
        simple_products: [
          {
            id: randomUUID(),
            date: datumZeit,
            daytime,
            name: args.name,
            nutrients: {
              'energy.energy': runden(args.kcal),
              'nutrient.carb': runden(args.kohlenhydrate),
              'nutrient.protein': runden(args.eiweiss),
              'nutrient.fat': runden(args.fett),
            },
          },
        ],
      });

      return {
        content: [
          {
            type: 'text',
            text:
              `Eingetragen als ${MAHLZEIT_NAMEN[daytime]} (${datumZeit}, ${ZEITZONE}): "${args.name}" – ` +
              `${runden(args.kcal)} kcal, ${runden(args.kohlenhydrate)} g Kohlenhydrate, ` +
              `${runden(args.eiweiss)} g Eiweiß, ${runden(args.fett)} g Fett.`,
          },
        ],
      };
    },
  );

  return server;
}

const mcp = createMcpHandler(baueServer, {
  onerror: (error) => console.error('MCP-Fehler:', error.message),
});

// --- Zugriffsschutz: geheimer Pfad /mcp/<MCP_SECRET> oder Header "Authorization: Bearer <MCP_SECRET>"
const hash = (text) => createHash('sha256').update(text).digest();
const geheimHash = hash(MCP_SECRET);
const istGeheimnis = (kandidat) => typeof kandidat === 'string' && timingSafeEqual(hash(kandidat), geheimHash);

function istErlaubt(req, pfad) {
  if (pfad.startsWith('/mcp/')) return istGeheimnis(decodeURIComponent(pfad.slice('/mcp/'.length)));
  if (pfad === '/mcp') {
    const auth = req.headers.authorization ?? '';
    return auth.startsWith('Bearer ') && istGeheimnis(auth.slice('Bearer '.length));
  }
  return false;
}

const httpServer = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    if (url.pathname === '/' || url.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }).end('ok');
      return;
    }
    if (!istErlaubt(req, url.pathname)) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }

    const headers = new Headers();
    for (const [name, wert] of Object.entries(req.headers)) {
      if (wert === undefined || name.toLowerCase() === 'authorization') continue;
      headers.set(name, Array.isArray(wert) ? wert.join(', ') : wert);
    }
    const hatBody = req.method !== 'GET' && req.method !== 'HEAD';
    const abbruch = new AbortController();
    res.on('close', () => abbruch.abort());

    const anfrage = new Request(url, {
      method: req.method,
      headers,
      body: hatBody ? Readable.toWeb(req) : undefined,
      duplex: hatBody ? 'half' : undefined,
      signal: abbruch.signal,
    });

    const antwort = await mcp.fetch(anfrage);
    res.writeHead(antwort.status, Object.fromEntries(antwort.headers));
    if (antwort.body) {
      Readable.fromWeb(antwort.body).pipe(res);
    } else {
      res.end();
    }
  } catch (error) {
    console.error('Serverfehler:', error);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Interner Fehler');
  }
});

httpServer.listen(PORT, () => {
  console.log(`🚀 Server läuft auf Port ${PORT} (Zeitzone ${ZEITZONE})`);
});

const beenden = async () => {
  await mcp.close();
  httpServer.close(() => process.exit(0));
};
process.on('SIGINT', beenden);
process.on('SIGTERM', beenden);

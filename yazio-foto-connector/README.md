# YAZIO-Foto-Connector für Claude

Du schickst Claude in der Handy-App ein Foto von deinem Essen. Claude schätzt kcal, Kohlenhydrate, Eiweiß und Fett und trägt die Mahlzeit über diesen Server direkt in dein YAZIO-Tagebuch ein. Frühstück, Mittag, Abend oder Snack wird automatisch nach der Uhrzeit festgelegt.

Der Server nutzt das fertige Projekt [yazio-mcp](https://github.com/fliptheweb/yazio-mcp) und ergänzt nur:

- einen Zugang übers Internet, damit die Claude-App auf dem Handy ihn erreicht,
- das Werkzeug `mahlzeit_eintragen` mit automatischer Mahlzeit nach Uhrzeit,
- einen Schutz per geheimem Schlüssel (`MCP_SECRET`).

> ⚠️ **Inoffiziell.** YAZIO hat keine offizielle Schnittstelle. Sie kann sich jederzeit ändern, und die Nutzung kann gegen die YAZIO-AGB verstoßen. Nutzung auf eigenes Risiko.
>
> ⚠️ **Schätzwerte.** Nährwerte aus einem Foto sind grob. Öl, Soßen und Portionsgrößen sieht man oft nicht.

## 1. Auf Render veröffentlichen (kostenlos)

1. Konto auf [render.com](https://render.com) anlegen und mit GitHub verbinden.
2. Im Dashboard **New → Blueprint** wählen und dieses Repository auswählen. Render liest die Datei `render.yaml` im Hauptordner.
3. Wenn Render nach Werten fragt, `YAZIO_USERNAME` (deine YAZIO-E-Mail) und `YAZIO_PASSWORD` eintragen. `MCP_SECRET` erzeugt Render selbst.
4. Deployen. Im Log sollte `✅ Bei YAZIO angemeldet` stehen.
5. Beim Dienst unter **Environment** den Wert von `MCP_SECRET` kopieren und oben die Adresse des Dienstes ablesen (z. B. `https://yazio-foto-connector.onrender.com`).

Dein Connector-Link ist dann:

```
https://DEINE-ADRESSE.onrender.com/mcp/DEIN_MCP_SECRET
```

Dieser Link ist wie ein Passwort: Wer ihn kennt, kann in dein YAZIO-Tagebuch schreiben. Teile ihn mit niemandem. Falls er doch rausgeht, ändere `MCP_SECRET` bei Render und lege den Connector neu an.

**Hinweis zum Gratis-Tarif:** Render legt den Dienst nach 15 Minuten ohne Anfrage schlafen. Die erste Anfrage danach dauert etwa eine Minute. Schlägt der erste Eintrag fehl, schreib Claude einfach „nochmal“.

## 2. In Claude verbinden

1. Auf [claude.ai](https://claude.ai) (Browser) in den Einstellungen unter **Connectors** einen **Custom Connector** hinzufügen.
2. Name z. B. `YAZIO`, als URL deinen Connector-Link von oben eintragen.
3. In der Handy-App im Chat über das Werkzeug-Menü den Connector einschalten.
4. Beim ersten Eintrag fragt Claude nach Erlaubnis. Wähle **Immer erlauben** für `mahlzeit_eintragen`, dann läuft es künftig ohne Nachfrage.

Damit Claude bei jedem Essensfoto von selbst einträgt, kannst du in Claude bei deinen persönlichen Einstellungen (Anweisungen für Claude) z. B. hinterlegen:

> Wenn ich ein Foto von Essen schicke, schätze kcal, Kohlenhydrate, Eiweiß und Fett der ganzen Portion und trage es ohne Nachfrage mit dem Werkzeug `mahlzeit_eintragen` in YAZIO ein.

## 3. Lokal ausprobieren (optional)

Voraussetzung: Node.js 24.

```
cd yazio-foto-connector
npm run setup
```

`npm run setup` installiert alles und legt eine `.env` mit einem zufälligen `MCP_SECRET` an. Trag dort `YAZIO_USERNAME` und `YAZIO_PASSWORD` ein und starte mit:

```
npm start
```

Unter `http://localhost:3000/health` sollte `ok` stehen. Die `.env` wird nie mit hochgeladen.

## Zeiten anpassen

Die Zuordnung steht in `mahlzeit.js`:

| Uhrzeit | Mahlzeit |
|---|---|
| 04:00–10:59 | Frühstück |
| 11:00–14:59 | Mittagessen |
| 15:00–16:59 | Snack |
| 17:00–21:59 | Abendessen |
| sonst | Snack |

Nennst du Claude die Mahlzeit ausdrücklich („war mein Frühstück“), gilt diese.

Tests: `npm test`

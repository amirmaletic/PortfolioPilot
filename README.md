# Portfolio Pilot

Webapp voor projectmanagers, portfoliomanagers en PMO. Eén plek voor het portfolio overzicht en de capaciteitsplanning, met automatische signalering.

## Wat het automatiseert

* **Projectstatus (RAG)**: groen, oranje of rood wordt berekend uit besteed budget, verstreken doorlooptijd en gerapporteerde voortgang, inclusief uitleg waarom.
* **Aandacht nodig**: één lijst met projecten die ontsporen, lopende projecten zonder bezetting, overbelaste medewerkers en tekorten per rol.
* **Herverdelingsvoorstellen**: bij overbelasting zoekt de app collega's met dezelfde rol en vrije uren in die week.
* **Statusrapport**: per project één klik om een rapport voor stuurgroep of mail te kopiëren.
* **CSV export** van het (gefilterde) portfolio voor Excel of Power BI.

## Schermen

| Scherm | Inhoud |
| --- | --- |
| Overzicht | KPI's, signalen met voorstellen, budget per strategisch doel, hoogste prioriteit |
| Portfolio | Tabel en roadmap met filters op fase en status |
| Project | Details, uitleg status, team en inzet beheren, statusrapport |
| Capaciteit | Heatmap bezetting per persoon per week, vraag en aanbod per rol |
| Medewerkers | Beschikbare uren, rol en team |

## Starten

```bash
npm install
npm run dev
```

Zonder Supabase instellingen draait de app in **demomodus** met voorbeelddata in de browser.

## Supabase koppelen

1. Maak een Supabase project aan.
2. Voer `supabase/migrations/20261211000000_init.sql` uit (SQL editor of `supabase db push`).
3. Kopieer `.env.example` naar `.env.local` en vul `VITE_SUPABASE_URL` en `VITE_SUPABASE_ANON_KEY` in.
4. Start de app, registreer een account en maak je organisatie aan.

Alle data is gescheiden per organisatie via Row Level Security. Rollen: `beheerder`, `lid` (mag wijzigen) en `lezer` (alleen lezen).

## Ontwikkelen

```bash
npm test        # unittests voor de rekenlogica
npm run build   # typecheck en productie build
```

De berekeningen staan in `src/lib/analysis.ts`, los van de UI, zodat ze eenvoudig te testen en uit te breiden zijn.

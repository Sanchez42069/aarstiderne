# Aarstiderne Lager

En app til iPhone, der virker uden net. Den har fire dele: emballageoptælling (Hal 1), samlet oversigt med eksport, etiketgenerator og scanner-login med stregkoder.

Al data gemmes kun på telefonen. Appen har ingen server og ingen login.

## Læg den på nettet (én gang)

Appen består kun af filerne i mappen `app/`. De skal ligge på en adresse med **https**, ellers kan iPhonen ikke installere appen.

### A) GitHub Pages
Repoet har allerede et workflow (`.github/workflows/pages.yml`), som udgiver mappen `app/` hver gang den ændres på `main`.
1. Gå til **Settings → Pages** og vælg **Source: GitHub Actions**.
2. Kør workflowet én gang under **Actions → Udgiv app til GitHub Pages → Run workflow** (eller merge en ændring i `app/`).
3. Adressen bliver `https://<dit-brugernavn>.github.io/<repo-navn>/`.

På en gratis GitHub-konto virker Pages kun, hvis repoet er **public**. Er det privat, så brug VPS'en (B).

### B) Din egen VPS
1. Kopiér indholdet af `app/` til en mappe, som webserveren viser, fx `/var/www/hal1/`.
2. Sørg for at der er https på (fx med Caddy eller nginx + Let's Encrypt).
3. Filtypen `.webmanifest` bør sendes som `application/manifest+json`, og `.js` som `text/javascript`.

## Installér på iPhone
1. Åbn adressen i **Safari** (skal være Safari).
2. Tryk **Del** → **Føj til hjemmeskærm** → **Tilføj**.
3. Åbn appen fra ikonet **Lager** **én gang, mens du har net** (fx derhjemme på wifi). Først derefter virker den uden net.

Åbn altid appen fra ikonet. Tallene, der gemmes i appen, er adskilt fra dem i Safari.

## Gode at vide
- **Optælling:** "–" betyder ikke optalt, 0 betyder ingen. "Færdig, næste" markerer rækken og går videre til den næste.
- **Eksport:** Tryk **Samlet oversigt → Eksportér (CSV)**. Filen kan åbnes i Excel og deles via mail, Teams osv. Tallene ligger kun på telefonen, så eksportér, når du er færdig.
- **Nulstil:** Sletter alle tal og alle Færdig-markeringer. Drikkeliste og scanner-login bevares.
- **Scanner-login:** Vælg SCAN, JBK eller VIK og skriv nummeret. SCAN og VIK får altid to cifre (4 giver `SCAN04`), JBK får ikke foranstillet nul (7 giver `JBK7`). Skru op for lysstyrken på skærmen, hvis scanneren har svært ved at læse koden.
- **Etiketter:** Indstil etiketstørrelsen under "Etiketstørrelse". Brug **Print** (AirPrint) eller **Del som billede**, hvis du vil sende den til etiketprinterens egen app.

## Opdatering af appen
Når filerne i `app/` ændres, skal `VERSION` i `app/sw.js` tælles op (fx `v1` → `v2`), og filerne skal lægges op igen. Telefonen henter den nye version næste gang appen åbnes med net. Tilføjes der nye filer, skal de også med i `FILES`-listen i `sw.js`. Testen `tests/sw.test.mjs` fejler, hvis en fil mangler.

## Udvikling
```
npm test                         # logik (node --test)
python3 -I tests/ui.spec.py      # skærmtest i Chrome med iPhone-størrelse
python3 -I tools/make_icons.py   # lav ikonerne igen
```

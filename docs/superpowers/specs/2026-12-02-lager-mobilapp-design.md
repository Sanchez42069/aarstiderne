# Lager-mobilapp (JBK Hal 1) — design

Dato: 2026-12-02 · Status: udkast til godkendelse

## Formål og hvorfor
Et fritidsprojekt: én app på brugerens egen mobil, der samler tre ting han i dag gør i Excel eller i hånden på lageret (JBK, Hal 1, tørrevare):
1. **Manuel emballageoptælling** — i dag et Excel-ark med en fane pr. gang-side. Besværligt på mobil.
2. **Etiketgenerator** — i dag et Excel/Google Sheets-ark, der henter stregkoden fra en ekstern webtjeneste.
3. **Scanner-login** — at logge ind på håndscannere kræver manuel indtastning af bruger og kode, "det kan godt være træls". Appen viser stregkoderne på skærmen, så håndscanneren kan scanne dem.

Der er **dårligt net i hallen**, så appen skal virke helt offline efter første åbning.

## Mål
- Hurtig at bruge med én hånd på telefonen, i hallen, uden net.
- Optælling med samme struktur og regler som det nuværende ark.
- Etiket med Code128-stregkode genereret lokalt (ingen ekstern tjeneste).
- Scanner-login-koder vist som Code128 på skærmen, klar på et sekund.

## Ikke-mål
- Ingen fælles data mellem flere telefoner/kolleger (kan blive et senere projekt).
- Ingen brugerkonti, server eller backend.
- Telefonens kamera bruges ikke til at scanne (det er håndscanneren, der scanner telefonens skærm).

## Anti-mål (fejl, selv hvis det teknisk virker)
- Appen kræver net for at åbne eller gemme.
- Indtastede tal forsvinder ved genindlæsning eller hvis telefonen låses.
- Stregkoder, som håndscanneren ikke kan læse fra skærmen.
- Langsommere end at skrive koden manuelt.

## Tilgange (overvejet)
1. **Webside med lokal lagring (artifact-link)** — hurtigst, men kræver net for at åbne. Fravalgt: dårligt net i hallen.
2. **Webside med fælles data** — flere kolleger. Fravalgt: kræver net, og brugeren bruger den alene.
3. **Installerbar offline-app (PWA)** — **valgt af brugeren**. Åbnes én gang med net, lægges på hjemmeskærmen, kører derefter offline; al data på telefonen.

## Hvad brugeren har besluttet
- Tre (fire) dele: optælling, etiketgenerator, scanner-login (+ samlet oversigt over optælling).
- Scanner-login: vælg præfiks **SCAN / JBK / VIK**, skriv selv et nummer, **maks 2 cifre**. Stregkode = præfiks + nummer **uden foranstillet nul**: 7 → `SCAN7`, 4 → `SCAN4`, 12 → `SCAN12`.
- Adgangskode **0000** som sin **egen, separate** stregkode.
- Offline-app frem for webside.

## Indhold fra brugerens eksisterende filer

### Optælling (fra "JBK Emballage Optælling Tørrevare Hal 1")
- 7 gang-sider, 59 rækker i alt:
  - Gang 08 Ulige (5): 08-01–08-09, 08-13–08-21, 08-25–08-41, 08-51–08-67, 08-75–08-89
  - Gang 09 Ulige (5): 09-05–09-09, 09-13–09-21, 09-25–09-33, 09-37–09-45, 09-49–09-57
  - Gang 09 Lige (9): 09-10, 09-14–09-22, 09-26–09-34, 09-38–09-46, 09-50–09-58, 09-62–09-66, 09-68–09-72, 09-74–09-78, 09-80–09-84
  - Gang 10 Ulige (10): 10-01–10-09, 10-13–10-21, 10-25–10-33, 10-37–10-45, 10-49–10-57, 10-61–10-69, 10-73–10-81, 10-85–10-93, 11-01–11-05, 11-07–11-11
  - Gang 10 Lige (13): 10-00–10-08, 10-12–10-20, 10-24–10-32, 10-36–10-44, 10-48–10-56, 10-60–10-68, 10-72–10-80, 10-84–10-92, 11-00–11-04, 11-06–11-10, 11-12–11-16, 11-18–11-22, 11-24–11-28
  - Gang 11 Ulige (9): 11-29–11-33, 11-35–11-39, 11-41–11-45, 11-47–11-51, 11-53–11-57, 11-59–11-63, 11-65–11-69, 11-71–11-75, 11-77–11-79
  - Gang 11 Lige (8): 11-30–11-34, 11-36–11-40, 11-42–11-46, 11-48–11-52, 11-54–11-58, 11-60–11-64, 11-66–11-70, 11-72–11-76
- 6 emballagetyper pr. række (med varenummer fra Samlet oversigt): EPS-kasse 191003, EUR-palle (1/1) 193001, ½ EUR-palle 193002, Stor trækasse 196011, Mellem trækasse 196012, Lille trækasse 196013.
- Regler: **tom = ikke optalt, 0 = ingen**. Hver række har status **Mangler / Færdig**. "Række: fra pæl til pæl = 3 buffer- eller EUR-pallepladser" (hjælpetekst).
- Separat sektion **Trækasser og paller**: Lille/Mellem/Stor × (EUR-paller, Trækasser). EUR-paller herfra lægges til EUR-palle-totalen; trækasser lægges til de tilsvarende trækasse-totaler.
- **Øvrig emballage** (kun indtastet i oversigten): Håndfilm 45 cm Måltid 196004; Frost/p.nr/kva. label 60x80 196095; Frost/p.nr/kva label 60x60 Ø40 196096; Klodsbundspose 220x120x340 mm 196226; Klodsbundspose 220x120x430 mm 196276.
- Fremgang: færdige rækker / 59, samlet og pr. gang-side.
- Fejlkontrol: (a) rækker markeret Færdig uden nogen indtastede tal; (b) tal over 1.000 (bør tjekkes).

### Etiketgenerator (fra "Etiketgenerator med redigerbar drikkeliste")
- Drikkeliste (navn + K-kode), redigerbar: Pink grapefrugtsaft 50 cl K532; Klementinjuice 750 ml K744; Appelsinjuice 750 ml K745; Æblejuice m/brud 0,75 L K539; Cal Valls Lemonade 750 ml K530; Æblemost, sydhavsøerne 750 ml K740; Hvidvin Olcaviana Blanc K527.
- Lokationer: A_BARRIT, A_STAMHOLM, A_AARHUS, A_HVIDOVRE.
- Stregkodedata = fast præfiks **70260066** + K-kode (fx `70260066K530`), Code128.
- Etiketfelter: stregkode, K-kode, varebeskrivelse, dato (i dag), lokation.

## Design (mine forslag, som brugeren har set i skitser)
- **Forside**: fire fliser — Optælling (med fremgangsbjælke), Etiketgenerator, Scanner-login, Samlet oversigt.
- **Optælling**: vælg gang-side → én række ad gangen, 6 linjer med store −/+ knapper og tryk-på-tal for at skrive direkte. Viser "–" for ikke-optalt. Knapper "Forrige" og "Færdig, næste". Liste over rækker med status (grøn = færdig).
- **Samlet oversigt**: totaler pr. emballagetype, EUR-palle-fordeling (gange vs. trækasser), øvrig emballage (indtastning), fejlkontrol, **eksport** og **nulstil optælling** (med bekræftelse).
- **Etiketgenerator**: vælg drikkevare + lokation → forhåndsvisning af etiket → print/del. Rediger drikkeliste (tilføj/ret/slet).
- **Scanner-login**: segmentvalg SCAN/JBK/VIK, talfelt (kun cifre, maks 2), to store Code128-koder (bruger, adgangskode). Husker sidste valg. Adgangskode kan rettes (standard 0000). Skærmen holdes tændt (Wake Lock hvor understøttet); hvid baggrund bag koderne.

## Teknik (mine valg)
- Statisk PWA: HTML, CSS og vanilla JavaScript, ingen build-trin. Manifest + service worker, der cacher alle filer, så appen åbner offline.
- Lagring: `localStorage` (data er små), gemmes ved hver ændring.
- Stregkoder: Code128 genereret lokalt som SVG (egen lille encoder eller vendoret JsBarcode-fil — ingen netkald).
- Eksport: CSV der kan åbnes i Excel (og del via telefonens del-menu), med samme kolonner som Samlet oversigt.
- Dansk tekst i hele appen.

## Overladt til bygningen
- Præcis visuel stil, ikon, farver.
- Om eksport er CSV eller ægte .xlsx.
- Hvordan etiketten printes fra telefonen (systemets print-dialog som udgangspunkt).

## Afklaret fra filerne (builder-check)
- **Trækasser og paller**: 3 rækker (Lille, Mellem, Stor) × 2 kolonner (EUR-paller, Trækasser) = 6 talfelter. Samme regel: tom = ikke optalt, 0 = ingen. Ingen Færdig-status og tæller ikke med i fremgangen (de 59 rækker). EUR-paller (sum af de 3) lægges til EUR-palle-totalen og vises som "Fra trækasser" i fordelingen; Trækasser Lille/Mellem/Stor lægges til Lille/Mellem/Stor trækasse-totalerne.
- **Eksport** følger arket "Samlet oversigt": kolonner Emballagetype · Varenummer · I alt, i samme rækkefølge (6 typer, derefter EUR-palle-fordeling Fra gangene / Fra trækasser, derefter Øvrig emballage). Tom total eksporteres som tom celle, ikke 0. (Min beslutning: kun til eget brug/aflevering som i dag.)

## Brugerens svar (builder-check)
- **Håndscanneren kan læse stregkoder fra en skærm** (brugeren har prøvet det). Scanner-login bygges som beskrevet.
- **Telefon: iPhone.** Konsekvenser (mine valg):
  - Installeres via Safari → Del → "Føj til hjemmeskærm". Appen skal derefter altid åbnes fra ikonet, fordi data i hjemmeskærm-appen er adskilt fra Safari.
  - Anmod om vedvarende lagring (`navigator.storage.persist`) og vis en lille påmindelse om eksport, når en optælling er i gang.
  - Wake Lock, hvor det understøttes (iOS 18.4+ i installeret app). Ellers ingen fejl, bare en lille hjælpetekst.
  - Eksport og etiketter deles via iOS' del-menu (Web Share API med fil), med download som reserve.
  - Store tryk-felter og `inputmode="numeric"` for taltastatur.
- **Hosting:** Brugeren har en VPS, men GitHub Pages er også fint. Appen bygges som rene statiske filer, der kan ligge begge steder (kræver HTTPS). Mit valg: GitHub Pages som standard, fordi HTTPS og opdateringer kommer gratis. VPS er alternativet, hvis brugeren foretrækker det. Lokationer, drikkeliste og standardkoden 0000 må gerne ligge i koden (der er ikke bedt om andet).
- **Etiketter printes på en etiketprinter.** Model og etiketstørrelse er endnu ukendt.
  - Mit valg: etiketstørrelsen kan indstilles i appen (bredde × højde i mm, standard 100 × 50 mm). Etiketten laves som en side i præcis den størrelse og sendes til iOS' print-dialog (AirPrint) eller deles som billede/PDF til printerens egen app.
  - Om printeren kan nås fra iPhone afhænger af modellen. Det afklares med brugeren, men ændrer ikke resten af appen.

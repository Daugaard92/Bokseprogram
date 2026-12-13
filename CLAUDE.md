# Bokseprogram

Overlevering til videre udvikling i Claude Code. Skrevet 27. november 2026.

## Hvad det er

Et værktøj til Mathias, som underviser et hold i motionsboksning. Han bygger en træning af sine egne rutiner, eller lader programmet trække en tilfældig, og kører den derefter med en indbygget intervaltimer i salen. Brugeren er én instruktør, på telefon eller bærbar.

Appen leveres som én fil: `Bokseprogram.html` (ca. 830 KB, heraf ca. 600 KB øvelsesbank). CSS og JavaScript ligger inline, og der er ingen afhængigheder ud over én Google-skrifttype. Al tekst i brugerfladen og alle kodekommentarer er på dansk.

**Kilden ligger i `src/`, og `index.html` bygges med `src/build.sh`.** Ret i `src/`, kør `sh src/build.sh`, ret aldrig direkte i HTML-filen.

**Repoet `Daugaard92/bokseprogram` på GitHub er hjemmet (fra 29. november 2026).** GitHub Pages serverer `index.html` på https://daugaard92.github.io/bokseprogram/, som er den udgave, Mathias og kollegerne bruger (med Google Drive-login). Arbejdsgang: ret i `src/`, byg, test, `git commit` og `git push origin main`; et minut senere er det online. Testudgaven på claude.ai (artifacten) opdateres ved at kopiere `index.html` til `/home/user/Bokseprogram.html` og udgive den samme sti igen. `privatliv.html` og `vilkaar.html` er de sider, Googles samtykkeskærm linker til. `.nojekyll` får Pages til at servere alt, som det er. Den gamle mappe `/home/user/src` uden for repoet er forældet.

| Fil | Indhold |
|---|---|
| `src/head.css.html` | `<head>` og al CSS |
| `src/body.html` | Markup: masthead med faner, tavle (`#hero`), `#prog`, højre spalte, `#lib`, `dialog#picker`, `dialog#modal`, `#ed`, `#timer` |
| `src/nye.js` | Rutiner og øvelser fra bøger som data (se nedenfor) |
| `src/bank.js` | Øvelsesbanken `BANK` (free-exercise-db, public domain, engelsk). Én meget lang linje: læs den ikke hel |
| `src/ovelse-noter.js` | Øvelsesbiblioteket fra noterne, kurateret (`OVNOTER`), og `OVALIAS`: andre skrivemåder i rutinerne → den rigtige post |
| `src/ovelse-tekst.js` | Korte "Sådan gør du"-tekster (`OVTEKST`) til øvelser uden beskrivelse fra en bog |
| `src/anim-data.js` | Animationsbeskrivelse for hver øvelse (`ANIMDATA`) |
| `src/tools/` | `render-anim.js` (tegn og tjek animationer) og `ANIMATIONER.md` (vejledning) |
| `src/anim3d.js` | Den nye figur: 3D-skelet (`AN3.build`, `AN3.svg`, `AN3.check`), grundstillinger `BASE`, kameraer, rekvisitter, scene, makker |
| `src/anim3d-data.js` | `ANIM3D`: 3D-animation pr. øvelse (nøgle = navn med små bogstaver). Har forrang over `ANIMDATA` |
| `src/tools/` | også `ANIM3D.md` (format for den nye figur), `render3d.js` (tegn og kontrollér), `anim3d-status.js` og `ANIM3D-STATUS.md` (hvor langt vi er) |
| `src/fig3d.js` | 3D-figuren med three.js (prøve), `FIG3D` og `anPut` |
| `src/hq.js` | Figur i høj kvalitet (prøve): rigget model, dialogen `#hq`, de håndlavede øvelser `exercises(D)` |
| `src/xbot-glb.js` | `XBOT_B64`: Mixamos X Bot som glb i base64 (Mathias hentede den med sin egen konto) |
| `src/salkort.js` | Salkort: plantegning af salen i rutinernes hover-vindue (`SK`) |
| `src/anim.js` | Animationer af øvelser (streg-figurer, `MOVES`) og hover-vinduerne |
| `src/engine.js` | Rutinebiblioteket, kategorier, egne blokke (`compile`, `toDef`, `setCustom`), generator, forslag, layout, programkode, tekst, timer-segmenter. Eksporterer til Node |
| `src/ui.js` | Brugerfladen |
| `src/tour.js` | Guiden "Sådan gør du" (`TOUR_STEPS`, `tourShow`, `tourPlace`) og velkomstvinduet første gang (`#welcome`, flag `bx.tour`) |
| `src/tail.html` | Lukker script, body og html (sidst i build.sh) |

`ref/artifact-2026-11-16.html` er den gamle artifact-version, som editoren, biblioteket og øvelsesbanken er hentet fra. Den er kun til reference.

## Historik: to versioner er lagt sammen (27. november 2026)

Der fandtes to versioner: en ældre eksport med ny brugerflade og artifacten "Bokseprogram" på claude.ai (https://claude.ai/artifact/TLcbsawTvsKBQhwrTMDCTV) med editor, bibliotek og øvelsesbank. Mathias bad om at lægge dem sammen og samtidig gøre det hurtigere at bygge en træning. Motoren kommer fra artifacten, brugerfladen er bygget videre på den nye. Artifacten er endnu ikke opdateret med den sammenlagte version.

## Opbygning af en træning

1. **Opvarmning:** kort for hver type (`WARMS`: akt, lmh, kon, sted, amrap, sjip). Hvert kort har sit eget seed i `WS`, så indholdet på kortet er præcis det, der lægges ind (`warmPlan`).
2. **Kategorier** (`KATS` i engine.js): Plethandsker, Sandsæk, Gulvøvelser, Håndvægte, Power bar, Medicinbold, Slidere, Cirkler og stationer, Mave, Udstræk. Mave (`abs`, bogstav `a`) og Udstræk (`str`, bogstav `u`) deler `cat: 'abs'`; `katOf()` sender rutiner med `u: 'str'` (eller `SUBK` = str) til Udstræk. Gamle koder med `a`-sektioner deles af `katSections()`. Ét tryk kalder `suggest()`, som fylder kategoriens andel af timen (`share`). Er kategorien der allerede, lægges én rutine mere ind.
3. **Underkategorier** (`KATS[].u`, tildelt i `SUBK`, opvarmning efter `wt`): bruges i vælgeren og biblioteket. Egne blokke har `u` i deres definition eller havner under "Egne blokke".
4. **Enkelte øvelser:** "Byg din egen blok" i vælgeren åbner editoren med kategorien valgt og lægger blokken i programmet, når den gemmes.
5. **"Fyld resten af timen"** (`fillRest`) fordeler den resterende tid på de kategorier, der er i programmet.

Sektionerne kan flyttes frit, men opvarmningen står altid først.

## Ting, der ikke må gå i stykker

- **Rutine-id'er og seed-rækkefølge er stabile.** Gemte programmer og koder peger på `id` + `seed`. Omdøb ikke id'er, og ændr ikke rækkefølgen eller antallet af tilfældige træk i en eksisterende rutines `make()` eller i dens `pool`, medmindre det er meningen, at gamle programmer skal ændre indhold. Nye rutiner får nye id'er.
- **`prog.sections` indeholder kun sektioner med blokke, højst én pr. kategori.** Slå op med `secOf(k)`, og opret med `ensureSec(k)`, som sætter nye kategorier ind efter rækkefølgen i `KATS`. Opvarmning står altid først.
- **Alt, der sletter eller erstatter, kalder `remember()` først** og viser en besked med "Fortryd" (`toast(tekst, 'Fortryd', undo)`). `drawProg()` skjuler en gammel besked, så kald `toast()` efter `drawProg()`.
- **Startsiden er tom.** Mathias har bedt om det. En kladde gemmes løbende i `localStorage`, men den åbnes kun, hvis han trykker "Fortsæt, hvor du slap".
- **Siden skal kunne køre som artifact på claude.ai:** én HTML-fil, intet `alert`/`confirm`/`prompt`, ingen downloads, udklipsholder kun fra et klik, `localStorage` i `try/catch`, scripts kun inline eller fra cdnjs, jsDelivr eller unpkg, skrifttyper kun fra Google Fonts.

## Tilstand og lager

- `st`: indstillinger (`D`, `eq`, `grp`, `avoid`; `warm` og `mid` er altid `auto`). `ui`: `{ compact }`, som er slået til fra start på smalle skærme.
- `localStorage` med præfikset `bx.`: `st`, `ui`, `saved`, `deleted`, `hist`, `histT`, `draft`, `custom`, `pref`, `customT`.
- `cloudInit()` og `cloudPush()` synkroniserer også egne blokke (`customJson`, `pref`, `customT`) og kladden (`draft`, `draftT`, dokumentversion 3; `saveDraft()` skubber med 1,5 sek. forsinkelse, og en nyere kladde fra skyen vises som "Fortsæt, hvor du slap (fra din anden enhed)" eller som besked med "Åbn", hvis der er et program i gang). Skyen hentes igen ved `visibilitychange`, højst hvert 30. sek. Testen `pw20.js` i scratchpad efterligner `window.claude` med ét delt dokument mellem to browsere. Den og bruger `window.claude.use('db')` og `window.claude.use('user')`, som kun findes inde i artifacten. Uden dem falder siden stille tilbage til `localStorage`. Dokumentsti: `data/users/<uid>/bokseprogram`.
- Lås og sammenfoldning (`b.lock`, `b.open`) er ikke en del af programkoden og overlever derfor ikke gem eller kladde.

## Brugerfladens funktioner

- `drawProg()` er den ene indgang til gentegning: `layout`, titel, `drawHero()`, `drawSections()`, `saveDraft()`.
- `drawSections()`: opvarmning (kort via `warmChooser()` eller blokkene), kategorisektionerne og gitteret "Tilføj kategorier". Klik håndteres ét sted: `data-kat`, `data-warm` og `data-act` (`add`, `one`, `warmopen`, `keepwarm`, `sup`, `sdown`, `sdel`, `timer`, `edit`, `swap`, `mix`, `lock`, `fold`, `up`, `down`, `del`). `focusSec()` sætter fokus tilbage efter gentegning.
- `addKat(k, one)`, `fillRest()`, `pickWarm(wt)`, `swapBlock()` (bytter inden for kategorien og foretrækker samme underkategori).
- `openPicker(k)` og `drawPickerList()`: vælgeren med søgning, underkategori og makkerformat. `BASE[id]` rummer et eksempel på hver rutine og regnes igen i `applyLib()`.
- Biblioteket (`#bibliotek`): `drawLib()`, `drawLibList()`. Editoren: `openEditor({ mode: 'new' | 'lib' | 'prog', … })`, `edSave('lib' | 'copy' | 'here')`. Øvelsessøgningen i editoren bruger `EX`, `buildIndex()` og `drawExResults()`.
- `randomProgram()`, `clearProgram()`, `openCode()`, `saveProg()`, `copyText()`.
- Timeren: `openTimer(blok | null)`, `timerSegs()`, tilstanden `T`. Mellemrum starter og pauser, piletaster skifter interval, Escape lukker.

## Design

- Én skriftfamilie, Bricolage Grotesque, som variabel skrift. Overskrifter og tal bruger smal bredde (`font-stretch` 75–88 %), brødtekst normal bredde.
- Fitness-palet (29. november 2026, fra Mathias' farvekort): hvid `#FEF9F5`, fit-green `#C8FF00` (`--fit`), fit-green 40 % `#E4FF99` (`--fit-40`), sort 88 % `#222` og sort `#0D0D0D`. **Der er kun ét tema: den sorte** (Mathias' valg). De mørke tokens står nederst i `:root` og gælder altid; `prefers-color-scheme`- og `data-theme`-blokkene har samme værdier og er kun bevaret for en evt. lys udgave senere. Neongrøn er handling (`--go`, med sort tekst `--go-ink`), fremhævning (minuttallet, valgt længde, "Passer til timen", fremdrift og Start-knap i timeren) og opvarmningens farve. På lys baggrund bruges `--fit-ink` (mørkegrøn) til tekst og ikoner, da neongrøn ikke kan læses på hvidt. Cyan `--cyan` er sandsæk, rød er plet. Tavlen er sort med grøn og cyan glød, og en grøn-til-cyan stribe ligger øverst på tavlen (`.hero::before`) og i timeren (`.timer::before`). Timeren er sort under arbejde med neongrønne cifre, mørkegrå i pause med cyan cifre (`--t-w`, `--t-r`). Logoet er en boksehandske (`#i-glove`) i blækfarven med grønt snørebånd.
- Ikoner: ét SVG-symbol pr. kategori og udstyr i spriten øverst i `body.html` (`#i-warm`, `#i-plet`, `#i-bag`, `#i-gulv`, `#i-dumb`, `#i-bar`, `#i-ball`, `#i-slide`, `#i-mix`, `#i-abs`, `#i-stool`, `#i-rope`, `#i-cone`, `#i-timer`). `ico(k)` i ui.js sætter dem ind i kategorikortene (`.kat-i`), sektionsoverskrifter, vælgerens titel og udstyrschips. Nye kategorier eller udstyr skal have et symbol og en linje i `KICO`.
- Den mørke tavle med tidslinjen er sidens ene markante element. Resten er lys baggrund, åbne lister og en farvet kant pr. sektion.
- Farver ligger som tokens i `:root`: `--warm` (fit-green), `--plet` (rød), `--mid` (stål), `--bag` (cyan), `--abs` (mint); alle udstyrskategorier bruger `--mid`, hver med en lysere `-hi` til den mørke tavle. Siden er altid mørk (se Fitness-palet); de to mørke blokke (`prefers-color-scheme` og `:root[data-theme="dark"]`) findes stadig, men `:root` har de samme værdier.
- Almindelig skrivemåde i etiketter, ingen versaler. Enheder skrives "min." og "sek.", makkerformat "2 & 2". Varigheder skrives med `tid(sek)` i engine.js som "5 min. 30 sek." (Mathias' ønske); `mins()` bruges kun til tavlens store tal og "x af 90 min.".
- Timeren er sort med grønne cifre under arbejde og mørkegrå med cyan cifre i pauser.

## Test

Der er ingen testsuite. Jeg testede sådan:

- Playwright med Chrome mod `file://`-stien: tom start, tilfældigt program, lås og fortryd, flyt, slet, bland, byt, gem, åbn fra liste og fra kode, kopiér, timer med tastatur, udstyr slået fra, kladde efter genindlæsning. Bredder 1280 og 390, lyst og mørkt tema, ingen konsolfejl.
- Google Fonts kan være spærret i et lukket miljø. Installer `@fontsource-variable/bricolage-grotesque` og indsæt en `@font-face` i testen for at se den rigtige skrift.
- Biblioteket og generatoren kan testes i Node: `cat src/bank.js src/engine.js > /tmp/eng.js` og `require('/tmp/eng.js')`. Den eksporterer `LIB`, `KATS`, `suggest`, `generate`, `encode`, `decode` med flere.
- Scripts til Playwright-testene ligger i scratchpad (`pw4`–`pw14`); de kører mod `file://` og fejler, hvis `data-kat`-knapperne ikke findes (typisk en JS-fejl ved indlæsning, så tjek `pageerror`).
- Synkroniseringen til Claude-kontoen er ikke testet uden for artifacten.
- Testudgaven (https://claude.ai/artifact/EB5e6VrckgCuPMJNMSu4fx) er fra version 16 udgivet med `capabilities: { db: {}, user: {} }`, så synkroniseringen virker der. Opdateres den originale artifact, skal den have de samme capabilities. Dokumentet ligger under `data/users/<id>/` og kan ikke læses af andre, heller ikke af Claude.

## Seneste ændringer (13. december 2026, aften: figur i høj kvalitet)

- **Mål fra Mathias:** alle øvelser i samme kvalitet som prøven "Armbøjning i 3D" (https://claude.ai/artifact/4syFoC72xBsmJFxUcTZSJR): rigget 3D-model med lys, skygge, måtte, zoom og rotation, og hver øvelse læst grundigt igennem og lavet så nøjagtigt som muligt. Han foretrækker kvalitet over 2–4 ugers sessioner frem for noget hurtigt.
- Arbejdet ligger i `src/tools/fig-hq/` (se README dér: værktøjer, hvad der er fundet, plan). Prøvesiden kan nu vise alle 808 øvelser med automatisk overførsel; de er endnu ikke gennemgået én for én.
- Grundstillingerne `plank`, `plankelbow` og `pushdown` i anim3d.js har fået strakte ben (fødderne lidt længere bagud); før var knæene bøjet 25–48°.
- Modellen X Bot fra three.js' eksempler blev kun brugt i prøven; programmet bruger Mathias' egen download (se nedenfor).
- **Ny 3D-figur i programmet (prøve)**: Bibliotek → Øvelser har øverst boksen "Ny 3D-figur (prøve)" (`.ov-hq`, `data-hqopen`), som åbner dialogen `#hq` (`HQ.open/show/setSpeed`) med zoom og rotation (OrbitControls), lys, skygge og måtte som i prøven. Fem øvelser er lavet i hånden efter beskrivelsen og kontrolleret fra flere vinkler: armbøjninger (albuerne ind), squats (hælene i gulvet, flade fødder `flat`), planke (på underarmene, albuerne under skuldrene), mountain climbers (knæet frem mod brystet; hoften løftes kort i skiftet, så knæet går fri af gulvet) og burpees (hele forløbet). Øvelserne skrives i modellens mål (meter) i `exercises(D)` og deles med `S0` (K()), så `AN3.solve` ikke klemmer dem; `armPole`/`legPole` styrer albuer og knæ, og `kr`/`kl` på en nøglestilling giver knæet en bane (`kneeAt`). `AN3.solve` kaldes uden udglatning (`st = null`). three.js som ES-moduler via importmap i head.css.html (r149, jsDelivr). Modellen er Mathias' egen download fra Mixamo, lavet om med FBX2glTF (npm `fbx2gltf`) og lagt ind som base64 (`xbot-glb.js`); siden er nu ca. 5,7 MB. Test: scratchpad `pw-hq.js` (`ONLY`, `FR`, `FRONT` til kameravinkel, `W`/`H`). Filteret "3D-figur" i Bibliotek → Øvelser (`OVF.hq`, `#ov-hq`) viser kun øvelserne i `HQ.NAMES`, og de har mærket "Ny 3D-figur ▶" (`.et.hqt`, `data-hqopen`), der åbner dialogen. Test: scratchpad `pw-hqf.js`.
- **Udvidet til 73 øvelser (13. dec., sent)**. Øvelser vælges kun i listen: chips i dialogen og boksen øverst i Bibliotek → Øvelser er fjernet; filteret "3D-figur" og mærket "Ny 3D-figur ▶" er vejen ind. Hastigheden er en skyder (`#hq-sp`, 10–200 %, `HQ.setSpeed`, uret `tAcc` løber videre, så skift ikke hopper). Øvelserne (rækkefølge i `NAMES`): kropsvægt (sideplanke, superman-hold, barnets stilling, pike-armbøjning, eksplosive armbøjninger, armcirkler, sidehop, bjørnegang, butterfly sit-ups, benkredse, mavebøjninger med ben i 90 grader, liggende bøjet benløft, heels to heaven, frøløft, dyb squat-hvil, pistol, L-hold), håndvægte (bicepscurl, hammercurl, skulderpres, sideløft, thrusters, foroverbøjet roning, dødløft, udfald, gulvpres, etarms sving), gulv (mavebøjninger, hofteløft, benløft, sakse, ben 10 cm, cykelcrunch, russian twists, v-hold, v-ups, hollow hold/rocks, dead bug, hæl-taps, omvendt crunch, toe touch, liggende knæløft, vinduesviskere, supermans, in-outs, smal armbøjning, skulderklap, plank jacks, halv burpee), de fem første og stående (sprællemænd, høje knæ, spurt, jog, march, squathop, tuck jump, udfald, springudfald, sidesquat, sideudfald, halv/fuld squat, skaters, lige slag, hooks, uppercuts, dybe slag).
- Teknik i `hq.js`: hænder og fødder tages fra den rå stilling `AN3.at` (ikke `AN3.solve`, som klemmer armene, fordi den gamle figur har længere overkrop). Nøglestillinger kan have albue-mål `er`/`el` ud over knæ-mål `kr`/`kl` (`kneeAt(t, s, 'e')`). Pr. øvelse: `gloves` (røde boksehandsker på hånden), `db: 'r' | 'l' | 'b'` (håndvægt i den lukkede hånd; `HQ_GRIP` styrer håndtagets plads og fingrenes bøjning), `twist` (grader, vrider hånden om underarmen: curl 90, hammercurl 0), `mat`/`matX`/`matRot` (måttens plads). `K()` udelader felter, der er `undefined`. Hjælpere: `on(hip, lean, d, f, x)` (punkt på kroppen), `leanTo(hip, y, lo, hi)` (lean, så skulderen lander i højden y), `LY()` (liggende på ryggen), `STD()` (stående), `G()` (garde), `sway` lægger kroppen på siden (sideplanke).
- Gennemsyn: scratchpad `hq-sheet.js` (ark med 4 tider fra øvelsens kamera + forfra + oppefra; `FR`, `VF`), `sheets.sh præfiks "a|b|c"` (3 øvelser pr. ark), `hq-one.js navn t ud.png '[[kamera],[mål]]'` (ét stort billede plus knoglernes placering). Brug altid nye filnavne: Read viser ellers et gammelt billede.
- Næste: flere øvelser i samme kvalitet (fx planke-roning og goblet squat, som kræver vægt i gulvet eller i begge hænder, step-up og dips på skammel, som kræver skammel i scenen, sandsæk og skyggeboksning), siden den interaktive visning i hover-vinduet og timeren.

## Seneste ændringer (13. december 2026)

- **3D-figur med three.js (prøve)**: `src/fig3d.js` (`FIG3D`, `anPut`) tegner en rigtig 3D-person med lys, skygge og tøj (hud, blå T-shirt, sorte shorts, hvide sokker, sko med hvid sål, hår, øjne, næse; makkeren rød T-shirt) ud fra præcis de samme led som SVG-figuren (`AN3.at` + `AN3.solve`). Hver kropsdel er en drejeform (`LatheGeometry`) eller kugle, der lægges mellem to led i hvert billede (`along`); kroppen orienteres efter skuldre og `J.fwd`, hovedet efter `J.hfwd`. Rekvisitter og ting i rummet er bygget i 3D (håndvægt, kettlebell, stang, bold, handsker, pletter, slidere, sjippetov, TRX-stropper, skammel, væg, kegle, sæk). Ortografisk kamera med samme vinkler som `CAMS` i anim3d.js; rammen regnes én gang pr. animation (`frame`, også makkeren). Gulvet er en skive, der toner ud (alphaMap). Én fælles `WebGLRenderer` tegner og kopieres til en `<canvas class="fig3d">` i hver visning. three.js r149 (UMD) hentes fra jsDelivr ved første brug; `ColorManagement.legacyMode = false`, ellers bliver farverne udvaskede. `anPut(el, B, t, w, h)` bruges i hover-vinduet, rutinernes hover-vindue og timeren; uden net, uden 3D-data (`B.three` falsk) eller med figuren slået fra tegnes SVG-figuren. Til/fra: afkrydsning "3D-figur i animationerne (prøve)" under "Udstyr i salen" (`#fig3d`, `bx.fig3d`, standard til). Test: scratchpad `pw-3d.js` (lægger three.min.js fra `three/package/build` ind via `page.route`, swiftshader) tegner et ark med valgte øvelser (`fig3d.png`).
- **TRX** (Mathias' klub har fire): nyt udstyr `trx` i `EQUIP` (slås fra under "Udstyr i salen"), ny kategori `trx` i `KATS` (bogstav `t` i programkoden, `subs: ['trx']`, underkategorier stat/krop/over/ben), `SUB2KAT`, `SUBOF`, `EQ_KW`, `classify`, `midType` (vægt 1, så tilfældige programmer kan få en TRX-midterblok), `MID_TYPES`/`MID_LABEL`, `kq`-mapperne i ui.js (exPick, edEqs, drawSugg) og `KICO`/ikon `#i-trx`. 23 øvelser i `OVELSER` (eq trx, kats trx): roning, face pull, Y- og T-løft, curl, brystpres, tricepsstræk, armbøjning med fødderne i stropperne, squat, hopsquat, udfald med bageste fod i stroppen, pistol, sideudfald, hofteløft og hamstringcurl med hælene i stropperne, planke, knæ til bryst, pike, mountain climbers, sideplanke, udrul, rotation, sprinterstart. Seks rutiner m230–m235: "TRX og gulv, 2 & 2" (duo-trin "TRX-øvelse / gulvøvelse", makkerne bytter på kaldet, så fire TRX rækker til otte), grundprogram, træk og skuldre, ben og bagside, core i stropperne, tabata.
- **Ny figur i animationerne** (Mathias sendte et billede med en 3D-person i blå T-shirt og sorte shorts): `figure()` i anim3d.js tegner nu en person i stedet for den blå streg-figur, med samme skelet og bevægelser. Hud på hals, underarme, hænder og ben; blå T-shirt (krop fra taljen, korte ærmer); sorte shorts (hofte og lår til lidt over knæet); korte hvide sokker; sko på fødderne; hår som en kalot på hovedet (bagtil og foroven, set bagfra dækker det ansigtet) og små mørke øjne. Højre side er lidt lysere end venstre, og tøjet er uigennemsigtigt (ingen opacitet for dybde). Makkeren har rød T-shirt. Farverne er CSS-variabler med standardværdier i `C`: `--an3-skin/-skin2`, `--an3-shirt/-shirt2`, `--an3-shorts/-shorts2`, `--an3-sock`, `--an3-shoe/-shoe2`, `--an3-hair`, `--an3-face`, `--an3-pshirt/-pshirt2`; i timeren (`.t-anim`) er shorts og sko lysere, så de ses på sort. De gamle `--an3-r/-l/-body` bruges ikke længere af figuren. En fotorealistisk model som på billedet er ikke mulig i en let SVG-figur.
- **Kettlebells** (få i klubben, så kun i cirkeltræning): nyt udstyr `kb` i `EQUIP` (ikon `#i-kb`, `KICO`), `EQ_KW` fanger "kettlebell" før håndvægte. 16 øvelser i `OVELSER` (eq kb, kats mix): sving, etarms sving, goblet squat, dødløft, etarms roning, pres over hovedet, clean, clean og pres, thruster, halo, russian twist, bagudfald, high pull, kuffertgang, rundt om kroppen, snatch; 3D med rekvisitten `kb` (begge hænder) og nye `kbr` (kun højre hånd), specs i scratchpad `kb3d.json`. Tre rutiner i "Cirkler og stationer" via `CIRK4(id, navn, needs, stationer, tekst)` i engine.js: holdet i grupper á fire, fire stationer med tre øvelser à 50 sek. (10 sek. skift, 30 sek. rotation), stationsvisning (`groups`) med animation pr. øvelse: m236 Kettlebell-cirkel, m237 Kettlebells og sandsæk, m238 TRX og kettlebells. Biblioteket: 808 øvelser, alle med 3D.
- 3D: scene `{ t: 'trx', x, z, h }` (ankeret, tegnes som en kort bjælke) og rekvisitterne `trx` (stropper til hænderne), `trxfeet` (til anklerne) og `trxfootl` (kun venstre fod). Stroppen går fra ankeret til et delepunkt 62 % af vejen og derfra til hvert håndtag; farve `--an3-trx` (gul). Specs i scratchpad `trx3d.json`, ark `trx-ark.png`; alle 792 øvelser har 3D. Test: scratchpad `pw-trx.js`.

## Seneste ændringer (11. december 2026)

- **Træk og slip** (artifact-kommentar): en rutine kan trækkes op og ned i sin sektion i grebet ved klokkeslættet (`.blk-when[data-drag="blk"]` med `.grip`), og en kategori i grebet i overskriften (`.sec-grip[data-drag="sec"]`, ikke opvarmningen). Pointer-events på `#prog` (`DRAG`, `dragEnd` i ui.js), så det virker med mus og finger; `touch-action:none` på grebene. Under trækket vises en grøn streg over eller under målet (`.drop-before`/`.drop-after`), kilden dæmpes (`.dragging`). Slippes der i et mellemrum eller under den sidste, tages den nærmeste rutine i samme sektion (inden for 120 px). Blokke kan ikke trækkes til en anden sektion, og opvarmningen bliver altid først. Op/ned-knapperne findes stadig. Test: scratchpad `pw-drag.js` (høj viewport, da `elementFromPoint` kræver, at målet er på skærmen).

## Seneste ændringer (3. december 2026)

- **Gem til fil / Hent fra fil** (`#filebar` under "Gemte programmer", `fileExport`/`fileImport` i ui.js): én JSON-fil (`bokseprogram-ÅÅÅÅ-MM-DD.json`, `{ app: 'bokseprogram', v: 1, saved, custom, pref, ovx }`) med gemte programmer, egne blokke og egne øvelser, til sikkerhedskopi og flytning mellem enheder uden Google. Hent fletter: programmer med samme kode springes over (id'er, der findes, får nyt id, og de fjernes fra `deleted`), blokke med samme id erstattes, egne øvelser lægges oven i; derefter `persist()`, `setOvx`, `saveLib()` (skubber til skyen) og besked med Fortryd, der lægger det gamle tilbage. Knapperne skjules i artifacten (`window.claude`), hvor download ikke er tilladt. Test: scratchpad `pw-file.js`.
- **"Tilfældig anden rutine"** (før "Byt rutine", `data-act="swap"`, `swapBlock`): knappen står nu på alle blokke, også åbnere (`wt: 'open'`, fx w01 og p00) og afsluttere (`role: 'close'`), som før ikke havde den. Rollen følger med (åbner → åbner, ekstra → ekstra, afslutter → afslutter, ellers hele kategorien); findes der ingen anden med samme rolle, tages hele kategorien uden afsluttere. Samme underkategori og cirka samme længde foretrækkes som før. Nu med `remember()` og besked med Fortryd. Test: scratchpad `pw-swap.js`.

## Seneste ændringer (1. december 2026)

- **Makkerformat på øvelser** (Mathias' forslag): feltet `mak` i `OVNOTER`/`OVELSER` er nu 0 = alene, 2 = 2 & 2 (én makker), 3 = 3 & 3 (to makkere, de syv træk under power bar, som to holder). `FMT`/`FMTN`/`fmtOf(e)` i engine.js. Det bruges som kropsdel og type: en fjerde vælger "Format" pr. plads i "Vælg øvelser" (`data-rfmt`, terning `data-dice="fmt"`, `rowState().fmt`, `fitsRow`, `slotKey(r)` → `"?del|typ|fmt"`; `slotOf` læser det tredje led, gamle slots uden led = alle formater), filter i "Tilføj øvelse" (`ED.add.fmt`) og i Bibliotek → Øvelser (`OVF.fmt`, mærke "2 & 2"/"3 & 3"), felt på egne øvelser (`of-fmt` → `mak`), og `exPick` holder formatet, så en makkerøvelse kun byttes med en makkerøvelse og en alene med en alene. 40 øvelser er 2 & 2, 7 er 3 & 3. Test: scratchpad `pw-fmt.js`.
- ▶-knapperne er fjernet fra "Vælg øvelser" (rækker, duo-dele og forslagslisten under "Tilføj øvelse"), da hover på rækken viser animationen (artifact-kommentar). De findes stadig i blokkene i programmet og i biblioteket.
- **Terninger i "Vælg øvelser"** (artifact-kommentar): hver plads har en lille terning ved kropsdel, type og øvelse (`.pick` + `.ic.dice`, `data-dice="del|typ|ex"`, `data-k`), som `exDice(k, what)` i ui.js håndterer: tilfældig kropsdel eller type (kun blandt dem, der har øvelser med blokkens udstyr og den anden indstilling) og straks en tilfældig øvelse, der passer, uden dubletter i blokken; tilfældig øvelse holder kropsdel og type. "Programmet vælger"-pladser beholder det, kun kropsdel/type ændres. Test: scratchpad `pw-dice.js` (25 tryk uden fejl eller dubletter).
- **Øvelsestypen "Løb"** (`TYPER` har nu `løb`, mellem cardio og styrke; `TYP_KW` har en løb-regel FØR slag-reglen: jog, løb (ikke "på stedet"), høje knæ, hælspark, shuffle, karioka, spidsløb, slalom, trippeskridt, små skridt, boksefødder, pendulløb, suicide, spurt frem/til). Baggrund: Mathias så "Løb i sal med kald" (w01) med frøhop og bro-pres, fordi "Tilfældig" byttede løbekaldene med alt, der var "hele kroppen · cardio". Nu er de 13 løbeøvelser i `OVNOTER` mærket `løb` (Baglæns løb, Hælspark, Høje knæ, Jog, Karioka, Let løb med knæløft, Pendulløb, Sidelæns crossover-shuffle, Sidelæns shuffle, Slalom, Spidsløb, Spurt frem og jog tilbage, Spurt til forskellige sider), og de 12 kald fra `KALD`, der manglede i biblioteket, er lagt i `OVELSER` med beskrivelse og 3D-animation (Jog + 2 lette skyggeboks-slag, Hurtige små skridt, Baglæns jog + armcirkler, Jog + 3 skyggeboks-uppercuts, Stop og rør gulvet …, Boksefødder …, Høje knæ "slag!" …, Sidelæns shuffle "ned!" …, Jog + duk under "rebet", Jog + skulderfinter, Jog "stop!" 5 jabs, Stop og squat). "Tilfældig" holder sig dermed til løb på en løberække. Øvelser på stedet (Løb på stedet, Spurt på stedet, Hurtige fødder på stedet) er stadig cardio. Biblioteket: 769 øvelser, alle med 3D. Test: scratchpad `pw-lob.js` (30 × "Tilfældig på alle" på w01 giver kun løb), specs i `lob3d.json`, ark `lob-ark.png`.

## Seneste ændringer (30. november 2026)

- **"Fyld resten tilfældigt"** (`#btn-fillrand`, `fillRandom()` i ui.js, ved siden af "Fyld resten af timen"): det, der ligger i programmet, bliver stående; mangler opvarmningen, lægges en ind; derefter trækkes tilfældige kategorier, som ikke er der i forvejen (ca. én pr. 12 min., der mangler, højst 4), hver med sin del af tiden via `suggest`, og til sidst fyldes det sidste op på alle sektioner med `fillSecs(secs, r)` (den indre del af `fillRest`, nu delt ud). Tomt program giver `randomProgram()`. Knappen skjules, når programmet er tomt eller fyldt. Fortryd. Test: scratchpad `pw-fillrand.js` (20 kørsler lander på 87–91 af 90 min.).
- **"+ Tilføj øvelse" i blokken** (`data-act="exadd"`, `exAdd(s, bi)` i ui.js, ved siden af "Tilfældig på alle" på blokke, der kan redigeres): lægger én øvelse mere i blokken af samme slags som den sidste (kropsdel, type og udstyr via `exPick`), så den kan skiftes bagefter med Skift/Tilfældig. Lister får et element mere; tidsplaner får et nyt arbejdstrin med samme sekunder som det sidste, og pausen før gentages, hvis trinene veksler med pauser. Er det sidste trin et duo-trin ("A / B"), beholdes A, og B er ny. Gemmes som `t…`-rutine med Fortryd. Test: scratchpad `pw-exadd.js`.
- **Øvelseslisten i editoren er en egen rulleliste** (`exCombo` i ui.js, `.combo`/`.combo-btn`/`.combo-list`), ikke et `<select>`: hver linje har `data-ex`, så hover-vinduet med animation vises, når musen holdes over en øvelse i listen (en native `<select>` kan ikke det). Listen har et søgefelt (`.combo-q`), piletaster, Enter og Escape; markeret linje med tastatur viser også animationen. Valg går gennem `exChoose(key, value)` (samme logik som den gamle change-handler, som stadig virker for et `<select>` med `data-rex`). Fokus og "Skift"-åbning rammer `.combo-btn`.

## Seneste ændringer (29. november 2026)

- **Øvelsestypen "Slag"** (`TYPER` har nu `slag`; `TYP_KW` fanger slag/hook/uppercut/jab/cross/1-2/smadr/kombination/skyggeboks/på sæk). 17 nye øvelser i `OVELSER`: 13 på sæk (Spurt på sæk, Lige slag på sæk, Hooks på sæk, Uppercuts på sæk, Dybe slag på sæk, Hårde 1-2 på sæk, Jab-cross-hook på sæk, Hook-cross på sæk, Smadr sækken, Konstante slag på sæk, Kombinationer på sæk, Hooks og uppercuts skiftevis på sæk, Dybe hooks på sæk; alle `eq: 'bag'`, typ slag) og 4 uden udstyr (Hooks, Jab-cross, Hårde 1-2 slag, Dybe slag). Gamle slag-poster (Lige slag, Uppercuts, Hurtige slag på sæk, Skyggeboksning, Slag mod loftet, Bagslag, Y-slag, Squat-hold med lige slag, Lige slag med vægte) har fået typ slag. 49 nye `OVALIAS`-linjer peger rutinernes slag-navne ("Hooks: hurtig", "Frit slag på sandsæk", "Konstante slag" …) på posterne. Alle 17 har 3D-animation ved sækken (scratchpad `slag3d.json`, `slag-ark1/2.png`); biblioteket: 757 øvelser, alle med 3D. "Tilfældig" på et slag holder sig til samme type OG samme udstyr (`exPick`: `ce`), så slag på sæk kun byttes med slag på sæk. Rettelse: blokkens eget udstyr (sæk/plet) tælles nu med i `eqs` i `exPick`, `edEqs` og "Tilføj øvelse" (`kq` har `bag` og `plet`); før fandt "Tilfældig" ingen sæk-øvelser i en sandsæk-blok og faldt tilbage til tilfældige armøvelser.
- **Duo-trin: to øvelser i samme tid.** Et trin, hvis navn er "A / B" (to makkere, eller skift når træneren kalder), behandles som to øvelser med fælles tid: i blokken vises de som to linjer (`.duo`, hver med animation, mærke, Skift og Tilfældig med `data-p` 0/1), i "Vælg øvelser" som én række med to sæt vælgere (`exSelects(key, …)` i ui.js, nøgler `"ipP"`, fx `2p1`; `edGetL`/`edSetL`, `rowState` og `ED.rs` bruger nøglen), og "Tilfældig"/"Tilfældig på alle" bytter hver del for sig (`stepPart`/`setStepPart`, `exPick(b, d, i, have, p)`). `duo(l)` er reglen: " / " uden for parenteser, og hele navnet må ikke selv være en øvelse (`oevKnown`), så "RDL / suitcase deadlift" ikke deles. Timeren viser animation for den første del, der har en. Rutinerne b07, b10, b22, b25, b26, b30, b32, p15 og p27 har fået `view: ttOf(segs)` (ny hjælper i engine.js: tidsplan direkte af segmenterne), så rækkerne passer til trinene og kan redigeres; deres seeds er uændrede. p42 og p46 var allerede tidsplaner. Tabel-rutiner (`PAIR`, to kolonner) er ikke ændret: de har allerede to øvelser pr. række.
- Testene i scratchpad sætter `bx.tour` før siden åbnes, så velkomstvinduet ikke blokerer.
- **Guide og velkomst.** Knappen "Sådan gør du" i toppen (`#btn-howto`) starter en gennemgang i 16 trin (`TOUR_STEPS` i tour.js): hvert trin peger på et element (`sel`), kan udføre en handling først (`do`: åbne vælgeren, lave et tilfældigt eksempelprogram, lukke vælgeren) og kan være valgfrit (`opt`, springes over, hvis elementet ikke findes). Fremhævningen er et hul i en mørk flade (`#tour-spot` med kæmpe box-shadow) og et kort (`#tour-card`), placeret under/over/ved siden af elementet, nederst på telefon. En åben `<dialog>` ligger i browserens øverste lag, så `#tour` flyttes ind i den, mens den er åben. Piletaster og Escape virker. Lavede guiden et eksempelprogram, ryddes det til sidst. Første gang (ingen `bx.tour` i localStorage) vises `#welcome` med "Vis mig, hvordan man gør" og "Jeg ved, hvordan man gør"; begge sætter flaget. Test: scratchpad-kommandoen i denne runde kører alle trin igennem.
- **Liv og effekter** (inspireret af Mathias' projektværktøj, med den eksisterende palet): `.bgfx` med tre drivende, slørede lysskyer bag alt (`drift1–3`, 34–47 sek.), knapper med løft, tryk-skalering, glød og et lysstrejf (`shimmer`) på primærknappen, bølge fra klikpunktet (`pointerdown`-lytter i ui.js lægger `.ripple` i `.btn/.kat/.wcard/.tab/.ic/.tbtn/.seg/.chips`), indglidning af sektioner, blokke, kort og rækker (`rise`, forskudt pr. kort), `popin` på tavle, dialoger, editor og hover-vinduer, `toastin`, `bump` på minuttallet, og i timeren en åndende glød bag uret (`halo`, grøn under arbejde, cyan i pause), `tick` pr. sekund og `last`-puls de sidste tre sekunder. Alt slukkes ved `prefers-reduced-motion`, og lysskyerne er lettere på smalle skærme. Sektionen står nederst i head.css.html. Tredje udgave (Mathias fandt de første for hurtige og uinteressante): alt 0,6–1,2 sek. med `--spring`-kurve; to projektører (`.s1/.s2`, conic-gradient, svinger 26/31 sek.), lysskyer 60–90 sek., gitter 28 sek., partikler få og langsomme (20 fps); tryk = "slaget" (`.hit`: knappen klemmes og fjedrer, `glow`-ring på primære) plus gnister og stødbølge fra fingeren i `#fx`-laget (`.fx-ring`, `.fx-spark` med `--a`/`--d`); indhold `reveal` (uskarpt → skarpt, forskudt 90 ms pr. kort); dialoger og editor `unfold` i 3D med sløret baggrund; timerens tekst glider ind ved ny øvelse (`.swap`). Baggrunden gjort mere livlig på Mathias' ønske: `bgDots()` har tre lag (40–110 prikker i to tempi med linjer, 7 store slørede lyskugler, der driver skråt og pulserer, og kameraglimt hvert 0,5–2 sek.), projektørerne svinger bredere og hurtigere (16/19 sek.), lysskyerne driver på 32–48 sek. og ånder (`breathe`), gitteret ruller på 9 sek. Anden runde (kraftigere, Mathias syntes ikke, det var nok): `#bgdots`-canvas med 35–90 svævende lysprikker, der forbindes med svage linjer (`bgDots()` i ui.js, 30 fps, stopper når fanen er skjult), et perspektivgitter `.grid`, der ruller, tryk-lysring (`.pressed`, `press`/`pressgo`), kraftigere bølge, `spring`-fjeder og sløret baggrund (`backdrop-filter`) på dialoger, editor og hover-vinduer, indglidning af rækker i vælgeren og af timerens indhold.
- **Google Drive som lager uden for artifacten.** Lageret er abstraheret til `claudeRef()` (artifact) og `gdRef()` (Google Drive) med samme grænseflade (`get()` → `{ exists, data() }`, `set(obj)`), og `cloudMerge(ref, note)` fletter som før. `gd*`-funktionerne i ui.js: Google Identity Services (token-model, scope `drive.appdata`) hentes først ved login og kun på http(s) uden `window.claude` (`gdPossible`), så artifact-reglen om scripts holder. Klient-id `GCLIENT` hører til Mathias' Google Cloud-projekt (origins `https://daugaard92.github.io` og `http://localhost:8080`). Filen `bokseprogram.json` ligger i brugerens skjulte app-mappe (`appDataFolder`); fil-id huskes i `bx.gfile`, token i `bx.gtok` (ca. 1 time), og `bx.gauth` husker, at man har været logget ind. Udløbet token giver "Log ind igen"-besked og lokal lagring, til man trykker. Knappen `#btn-gsign` står under "Gemte programmer". Testen `pw22.js` kører siden på `http://localhost:8080` med efterlignet Google-login og Drive-API. Udgivelse: `Bokseprogram.html` kopieres til `index.html` i GitHub-repoet `Daugaard92/bokseprogram` (GitHub Pages), adresse `https://daugaard92.github.io/bokseprogram/`. Hver bruger logger ind med sin egen Google-konto og får sin egen fil.
- **Deling med andre instruktører.** Knappen "Del" på tavlen (`btn-share`, `copyShare`) kopierer en delingskode: programkoden plus de egne og ændrede blokke (`custom`-definitioner med `t…`/`c…`-id), programmet bruger, som `|D.<base64url-JSON>` (`shareCode`, `splitCode`, `b64u`). "Åbn programkode" (`openCode`) lægger blokkene i modtagerens egne blokke (samme id erstattes) før koden læses. Testen `pw21.js`. Delingsmodel: artifacten deles via Del-menuen på claude.ai; hver persons gemte programmer, kladde og egne blokke ligger under `data/users/<id>/` og er private (også for ejeren). Personer uden for Mathias' organisation holder kun `view` i artifactens db og kan ikke skrive, så hos dem falder siden tilbage til `localStorage` ("Gemmes i denne browser") og programkoder; medlemmer af samme organisation får synkronisering som Mathias.
- Kladden (den træning, man er i gang med) følger nu Claude-kontoen (se Tilstand og lager), så et program bygget på pc'en ligger klar på telefonen. Det er Mathias' OneNote-arbejdsgang.
- **Overcoming Gravity (Steven Low, 2. udgave) er lagt ind** fra Mathias' PDF (fire dele, tekst trukket ud med `pdftotext` til scratchpad `og/partN.txt`). Fire hjælpeagenter læste hver sit kapitel (22 mobilitet/udstræk, 24+26 håndstand/pres, 25 træk/L-sit, 27 core/ben) efter `og/SPEC-OG.md`: kun det, et hold kan lave med salens udstyr (væg, skammel, power bar holdt af makkere, slidere, bold); ringe, bar, planche/levers ud over tuck, iron cross og kip er fravalgt. Resultat: 69 nye øvelser i `OVELSER` (alle med dansk forklaring i egne ord og kontrolleret 3D-animation) og 22 nye rutiner i `NYE` (a60–a64 udstræk, a70–a71 og a75–a76 mave, m192–m197 pres/håndstand, m206–m208 roning under stang og makker, m216–m219 slidere/squat/pistol/nordic). Biblioteket har nu 740 øvelser (alle med 3D) og 419 rutiner. `og/merge-og.js` kontrollerede og skrev ind (dubletter, felter, ukendte navne, manglende anim); animationerne gik gennem `an3/merge3.js`. Agenternes ark ligger i `og/`.
- "Mave og udstræk" er delt i to kategorier, Mave (`abs`) og Udstræk (`str`, kode-bogstav `u`, ikon `#i-str`). `sectionName()` er nu bare kategoriens navn.
- Makeover: først boksestil (rød/blå/guld), derefter Mathias' fitness-palet (hvid, neongrøn, sort). Ikoner for kategorier og udstyr, handskelogo, stribe på tavle og timer (se Design).
- Hover-vindue for rutiner (`#rdemo`, `rutShow`/`rutHide` i anim.js, `[data-rut="<id>"]` på bloktitler, opvarmningskortenes linjer og bibliotekets rækker): navn, mærker (gruppe, tid, ca. min.), opsætning, tre små 3D-animationer af de første øvelser og listen af øvelser (højst 10, "og n til"). Indholdet kommer fra `BASE[id].inst` (eksemplet pr. rutine). Escape, scroll og mus væk lukker.
- Salkort i hover-vinduet (`src/salkort.js`, `SK.scene(m, inst)` og `SK.svg(scene, t, bredde)`): en plantegning af salen set ovenfra (10 × 6 enheder, forenden med instruktøren øverst). Scenen tolkes af makkerformat, kategori, `needs` og ord i navn og opsætning: stationer i ring med rotationspile, to hold (stafet med kegler, løb rundt/midten, duel), plet + kegler (zig-zag, slalom), hjørner, cirkel/urviser, række, 2 & 2 og 3 & 3 (sæk, plet, udstyr), løb rundt i salen, på tværs, og ellers alle på rækker med udstyr. Figurer set ovenfra (handsker røde, pletter gule), sække, kegler, skamler, bolde, stænger; løbere flytter sig langs stiplede baner. Farver `--sk-*` (mørkt tema sat). Nye rutiner får automatisk et kort; passer det ikke, så tilføj et ord i opsætningen eller et tilfælde i `salScene`.
- Salkortet vises også i vælgerens detaljefelt (`pkMapHtml`, `pkMapRun` i ui.js, `.pk-map`): det tegnes af `detailHtml` og holdes i bevægelse med rAF, så længe vælgeren er åben og viser samme rutine.
- Blokke med enkelte øvelser har knappen "Tilfældig på alle" (`data-act="exrandall"`, `exRandomAll`): alle arbejdsrækker byttes til tilfældige af samme slags via `exPick()` (samme logik som "Tilfældig" på én række, uden dubletter i blokken), gemt som `t…`-rutine med Fortryd.

## Seneste ændringer (28. november 2026, trettende runde: den nye figur i 3D)

Mathias så en prøve på en 3D-figur (karioka og crossover-shuffle) og bad om ALLE øvelser med den, 1:1 med beskrivelsen og med udstyr. **Alle 671 øvelser har nu en 3D-animation** (20 batches af hjælpeagenter, hver øvelse tegnet og set efter, samlet med `merge3.js`, som afviser alt under gulvet eller uden for rækkevidde). Den gamle figur (`ANIMDATA`) bruges kun som reserve for navne uden 3D-post, fx nye øvelser.

- `src/anim3d.js`: 3D-skelet med to-leds IK. En stilling er positioner i rummet (hofte `p`, fødder `fr`/`fl`, hænder `hr`/`hl`, drejning `yaw`/`tyaw`, `lean`, `sway`), oven på en grundstilling (`base`: stand, squat, plank, pushdown, lieback, liebent, lieprone, sit, kneel, sideplank, bent, crab …). Rekvisitter (`p`: db, db1, kb, bar, ball, ballfeet, ballknees, gloves, plet, rope, slide, slidehands), `scene` (stool, wall, cone, ball, bag), `partner` med egne stillinger, kameraer `f`/`fr`/`ff`/`s`/`sr`/`t`/`tt`. Farver via `--an3-*` (mørkt tema i head.css.html). Formatet står i `src/tools/ANIM3D.md`.
- `animFor()` i anim.js bruger `ANIM3D` først (også via `OVCANON`) og ellers `ANIMDATA`; `anSvg()` kalder `AN3.svg`, når `B.three`. Alle visninger (hover, timer, bibliotek) virker uændret.
- Arbejdsgang: `node src/tools/anim3d-status.js --write` skriver `src/tools/ANIM3D-STATUS.md` med antal færdige og listen over manglende. Batches til hjælpeagenter ligger i scratchpad `an3/b/batchNN.json` (35 pr. batch, 20 batches), opgaven i `an3/SPEC.md`, agenternes svar i `an3/outNN.json`, og `node an3/merge3.js` kontrollerer (bygger, intet under gulvet, intet uden for rækkevidde) og lægger dem i `anim3d-data.js`. Afviste står i `an3/afvist.txt` og skal laves om.
- Nye øvelser: skriv en 3D-spec efter `ANIM3D.md`, tjek med `render3d.js`, og læg den i `anim3d-data.js` (nøgle = navn med små bogstaver). Kør status for at se, om noget mangler.
- Fødder på skammel eller bold: `support(scene, x, z)` giver højden af det, anklen står på, og tæerne holdes over den. I planke-stillinger på maven (`lean` > 0,8 rad, benet næsten vandret, hoften højst 0,2 over fladen) løftes anklen 8 cm over fladen (`onTop` i `solve`), så fodballen hviler på kanten. Afstanden til skamlen/bolden ligger i beskrivelsen: anklen lige over den NÆRMESTE kant, og tingen så langt fra hoften, at benet er strakt (ca. 0,80 m vandret). "Armbøjninger med fødderne på skammel/medicinbold" er flyttet sådan af et script. Bro og hofteløft på ryggen er ikke omfattet.
- Fødder og hænder tegnes med form (`footShape`/`handShape` i `figure`): sål (fod 0,17 m + hæl 0,045 m), vrist og fire tæer; håndflade, fire fingre og tommel. Retningerne regnes i rummet (fodens op-retning fra skinnebenet, håndens tværretning fra lodret eller kroppens retning), så de følger ankel og håndled fra alle kameraer.
- Fodens retning regnes ud fra knæets afstand til hofte-ankel-linjen (ikke midtpunktet); er benet strakt, bruges bøjeretningen, og reserven er figurens retning, aldrig skinnebenets retning ned i gulvet (fejlen i "Afstød fra væg", hvor fødderne blev lodrette). Et scan af alle animationer for tæer/hæle under gulvet står i denne rundes kommandoer.
- Fødder og hænder (`foot`/`hand` i `solve`): foden sidder vinkelret på skinnebenet i knæets bøjeretning, har en hæl (`heelR/L`) og vippes automatisk op, hvis tæerne ellers ville gå under gulvet (planke på tæerne, på maven). `fyr/fyl` drejer foden om skinnebenet, `ar/al` er ankelvinklen (plus = tæerne op), brugt i "Ankelvip op og ned" og "Tåløft på hæle". Hånden (`fingR/L`) fortsætter underarmen og ligger fladt med fingrene fremad, når den står i gulvet.
- Knæets bøjeretning (`kp` i `solve`): fremad i figurens retning (`fwd0`, kun yaw), når benet står nogenlunde lodret (stående, squat, foroverbøjet i hoften som i ankelgreb-squat og good mornings), og kroppens hældning (`fwd` drejet med lean), når benet ligger vandret (planke, liggende, siddende). Glidende efter benets hældning (`vert`). Før fulgte knæet altid overkroppen, så knæene bøjede bagud, når man bøjede sig forover.
- Glathed i `ik()` (anim3d.js): bøjeretningen blandes med en reserve-retning nær singulariteten (benet lige under hoften); gulvreglen holder leddet over gulvet med leddets radius (0,035 arm / 0,042 ben, og albuens afstand vokser med skulderens højde, så den ikke ligger på gulvet i bunden af en armbøjning) ved at dreje bøjeplanet mindst muligt, og grenen vælges som i forrige billede (`B.st`/`B.pst`), så intet vender om. "Løft leddet helt op" blev prøvet og fjernet igen: det gav knæ, der bøjede bagud i planke, og albuer, der svingede. Pr. tegnet animation begrænses desuden bøjeplanets drejning (900°/s) og leddets fart (6 m/s). `AN3.dbg(arr)` samler tal fra `ik()` pr. billede til fejlsøgning; `scratchpad/an3/flicker.js` måler spring i alle animationer, og et 60 fps-tjek af én øvelse står i samme mappe (se denne rundes kommandoer).
- Kendte begrænsninger i motoren: rekvisitter kan ikke skifte hånd midt i en animation (ensidige øvelser vises på én side, billedteksten siger "skift side"); bolden tegnes altid mellem hænderne (kast vises ikke flyvende); kun én makker; væggen er et plan ved x; fodens hældning kan ikke styres (tåløft vises med ankelbevægelse). Er scratchpad væk, laves batches igen af `OEV()` (se dump-kommandoen i denne runde: navn, del, typ, eq, mak, desc).

## Seneste ændringer (28. november 2026, tolvte runde: øvelsesbiblioteket kurateret)

- Biblioteket samles ikke længere automatisk af rutinernes noter. `OEV()` = `OVNOTER` (ovelse-noter.js, 202 øvelser fra noterne) + `OVELSER` (nye.js, 468 fra bøgerne) + Mathias' egne (`ovx`). I alt 670 øvelser, alle med kropsdel, type, udstyr, kategorier og dansk forklaring. Kilde-kolonnen er fjernet fra `OVELSER` og fra brugerfladen (`KILDER` står kun som dokumentation).
- `OVALIAS` (1.139 poster) peger rutinernes andre skrivemåder på den rigtige post: "Russian twists (3/8)", "Crunches", "Albueplanke", venstre/højre-udgaver, "(2 × 30 sek.)" osv. `OVCANON(navn)` slår op (fjerner selv "(n/m)"-tællere), og `oevInfo()` og `animSpec()` bruger den, så mærker, hover og animation virker på alle rækker i rutinerne. Rækker, der ikke er øvelser (kombinationer, "Byt roller"), har ingen post og får kun animation efter ord i navnet.
- Kurateringen blev lavet af fire hjælpeagenter (én fjerdedel hver, med hele navnelisten til rådighed) og et dublet-tjek på tværs. Afgørelserne og `compile.js`, der skrev filerne, ligger i scratchpad `kur/`. Nye navne i rutiner skal enten findes i biblioteket eller have en linje i `OVALIAS`.
- Animationerne for alle 670 øvelser er kontrolleret igen af otte hjælpeagenter (tegnet med `render-anim.js`, set på hvert ark, sammenholdt med navn og beskrivelse): 519 var rigtige, 128 rettet, 23 nye. Alle 670 har en animation (ingen `null`). Afgørelser og ark ligger i scratchpad `an2/`.
- "Tilføj øvelse" i editoren har et udstyrsfilter (`ED.add.eq`, `edEqOpts`): alt, blokken tillader (standard), kun kropsvægt, kun blokkens eget udstyr, eller andet udstyr. Et valg uden for blokkens udstyr lægger ikke udstyret til blokkens `needs`.
- "Vælg øvelser" (`.ed.slim`) er en tabel: bredere vindue (1180 px), overskriftsrække (`edHead`), faste bredder på knapkolonnen (172 px, 392 px for `.erows.seq`), striber, større felter og en tydeligere "Tilføj øvelse". På ≤ 600 px skjules overskriften, og rækkerne ombrydes som før.
- Nederst i tabellen står en tom række med "+" (`edAddRow`, `data-ed="addrow"`), som lægger en tom række til og sætter fokus i kropsdel.
- Bibliotek → Øvelser er én alfabetisk liste (Mathias' ønske); kropsdelen står som første mærke på hver række.
- Sammensatte rækker i tidsplanerne ("30 sek. squats + 30 sek. squat med dips") deles i to rækker af 30 sek. med én øvelse hver (`TT_SPLIT` i `timetable()`), så seedene i `w04` og `m11` er uændrede. Tidsplaner viser kun animation, mærke og Skift/Tilfældig på arbejdsrækker (`rows[i][2] === 'w'`); pause og skift er tekst.

## Seneste ændringer (27. november 2026, elvte runde: juster tid)

- Hver blok har "Juster tid" (også et tryk på minuttallet). Panelet (`timePanel`, `TOPEN` = blokobjektet) viser felter efter rutinetype: lister på tid arbejde/pause/runder, makkerøvelser sekunder for hver del og "Byt roller", alle andre (tidsplaner og forløb) samlet tid for én gang igennem plus gentagelser. `timeRead` laver en ny definition, og den gemmes som `t…`-rutine med `saveTempDef`, med Fortryd. Ved samlet tid skaleres trinene i samme forhold i hele 5 sek., og afrundingen rettes, så summen passer.
- Panelet åbner af sig selv på en rutine, der lige er lagt ind fra vælgeren. Varigheden opdateres, mens man skriver (`tSecs`), og Enter gemmer.
- Rutiner, der ikke er lister, makkerøvelser eller tidsplaner (fx grupper), bliver til en tidsplan af alle trin, når tiden ændres. Det er det samme, som sker under "Vælg øvelser".

## Seneste ændringer (27. november 2026, tiende runde: sjippeprogrammet kan ændres)

- Tidsplaner (`view.t === 'tt'`, fx `w04` Sjippeprogram) viser hver øvelse med animation, ▶, type-mærke og knapperne "Skift" og "Tilfældig". `exDef()` godtager nu også `seq`-rutiner med tidsplan; `exShown`/`exNames` læser navnene. "Tilfældig" på en sjip-række vælger en anden sjip-variant, ellers samme kropsdel og type.
- Den smalle editor ("Vælg øvelser") har kropsdel, type og øvelse for hvert trin i en `seq`-rutine, plus sekunder og arbejde/pause/skift (`edGetL`/`edSetL`). "Tilfældig: programmet vælger" findes kun for lister på tid.
- `toDef` giver tidsplan-trin uden "(Sjip)"/"(Gulv)" i navnet, og `seq`-rutiner viser nu klokkeslæt (0:00 – 1:00) i tidsplanen.
- `OEV()` tager rækker fra tidsplaner med (også de lange "30 sek. … + 30 sek. …"-navne) og alle `SJIP_SLOTS`. De har fået animation og "Sådan gør du" i `anim-data.js` og `ovelse-tekst.js`.

## Seneste ændringer (27. november 2026, niende runde)

- Hver øvelse i en blok (lister af øvelser på tid) har knapperne "Skift" (åbner "Vælg øvelser" på den plads, `row`) og "Tilfældig" (`exRandom`: samme kropsdel og type, udstyret følger blokken, med Fortryd). Ændringen gemmes som en `t…`-rutine (`saveTempDef`).
- Hover-vinduet viser animation, billedtekst og "Sådan gør du" (øvelsens beskrivelse). Alle 1.056 øvelser har en beskrivelse; de 487 uden bogtekst har fået en kort tekst i `ovelse-tekst.js`. Hver plads i "Vælg øvelser" viser også vinduet ved hover.

## Seneste ændringer (27. november 2026, ottende runde: præcise animationer)

- En animation kan nu bestå af EGNE stillinger ud over klodser: `[{vinkler}, sek., {a: anker, v: 's' | 'f' | 'o' | 'op', g: handsker}]`. Ankre: feet, ffoot, hands, nhand, hip, mid, none. `nk` bøjer nakken.
- `scene`: skammel, væg, bold og kegle i rummet. `partner`: en makker som anden figur (spejlet over for figuren, eller `face: 'same'` bag den), fx med plethandsker (`p: 'plet'`).
- Visning ovenfra: `'o'` på ryggen og `'op'` på maven, til bevægelser ud til siderne (vinduesviskere, Y-T-W osv.). `anTop()` drejer forfra-figuren ned på en måtte.
- Nye rekvisitter: `dbn` (én vægt i nær hånd), `ballfeet`, `ballknees`, `dbfeet`, `slidehands`.
- Planke-, armbøjnings- og sideplankeklodserne er regnet om, så hænder og tæer står på gulvet.
- 597 øvelser har fået præcise animationer (514 med egne stillinger), lavet af hjælpeagenter, der tegnede og så på hver enkelt, og stikprøvekontrolleret. 1.054 af 1.056 øvelser har en animation.
- Værktøj: `node src/tools/render-anim.js specs.json ark.png` tegner animationer til kontrol og skriver højden af hænder og fødder for hver stilling. Vejledningen til at skrive præcise animationer står i `src/tools/ANIMATIONER.md`.

## Seneste ændringer (27. november 2026, syvende runde: flere bøger, gennemgang og pænere figurer)

- Nye kilder i `nye.js`: 100 No-Equipment Workouts vol. 3 (Darebee), Advanced Circuit Training (Debbie Lawrence) og The Men's Health Big Book of Exercises (Adam Campbell). Nu er der 1.056 øvelser og 397 rutiner. Konverteringsscriptet lægger nye kilder sidst, så de gamle id'er ikke ændres.
- Figuren er tegnet om (`anSvg`): tykkere krop, øje, der viser retningen, skygge, handsker under boksning (`GLOVE`) og ens sider forfra med en bred krop. Farverne kan styres med CSS-variablerne `--an-ink`, `--an-far`, `--an-eye`, `--an-soft`, `--an-prop`, `--an-glove`, `--an-glove2` (timeren og `#demo` sætter dem).
- Nye klodser: knæstød, albuestød, sidespark, hofteløft i sideplanke, omvendt planke, bordstilling, pullover, skulderstand, skulderblads-armbøjning.
- Alle beskrivelser i `ANIMDATA` er gennemgået og rettet i hånden. 992 af 1.056 øvelser har en animation; resten er bevidst `null` eller får en klods ud fra navnet.

## Seneste ændringer (27. november 2026, femte og sjette runde: animationer)

- `src/anim.js`: streg-figurer i SVG bygget af byggeklodser. `MOVES` har ca. 140 klodser (én gentagelse af en bevægelse, fra siden `v: 's'` eller forfra `v: 'f'`) defineret som nøglestillinger med led-vinkler. Hver klods har et anker (fødder, hænder, hofte, midt), som står stille, og `uni` betyder, at den skifter side for hver gentagelse. `anBuild(spec)` sætter klodser sammen med antal, tempo (`slow`, `n`, `fast`) og side; en animation kan skifte mellem siden og forfra. `anSvg(B, tid)` tegner, og figuren skaleres og centreres ud fra hele animationen (`anFit`).
- `src/anim-data.js`: `ANIMDATA` har en beskrivelse for hver øvelse i biblioteket, med nøglen i små bogstaver: `{ s: [[klods, antal, tempo, side]], p: rekvisit, c: billedtekst }` eller `null` (bevidst ingen animation). Den er lavet af hjælpeagenter ud fra navn og beskrivelse og derefter rettet i hånden. 771 af 799 øvelser har en animation. Mangler en øvelse, finder `ANIM_KW` en klods ud fra ord i navnet. Mathias kan vælge en anden klods eller "Ingen" i øvelsesbiblioteket (`anim` i `ovx`).
- Vinduet `#demo` vises ved hover over `[data-ex]` og ved tryk på ▶ (`[data-play]`). Det flyttes ind i en åben `<dialog>`, så det ligger øverst. Timeren viser bevægelsen under arbejdsintervaller (`#t-anim`). Ved "reduceret bevægelse" vises stillbilleder.
- Nye øvelser i biblioteket skal have en linje i `ANIMDATA`, ellers bruges ordene i navnet.
- Hver plads i "Vælg øvelser" har kropsdel, type og øvelse (`exRow`, `ED.rs`). Skiftes kropsdel eller type, så den valgte øvelse ikke passer, skal der vælges en ny, før der kan gemmes.

## Seneste ændringer (27. november 2026, fjerde runde: bøger og øvelsesbibliotek)

- **Nye rutiner og øvelser fra bøger** ligger som data i `src/nye.js`: `KILDER`, `OVELSER` (navn, kropsdel, type, udstyr, niveau, beskrivelse, kategorier, makker, kilde) og `NYE` (rutiner som JSON med `kind: 'iv' | 'seq'`). `addDef()` i engine.js gør dem til rutiner, før `BUILTIN` tages. Id'erne fortsætter efter de gamle (w16, p30, b33, m31, a15 og frem). Kilder: Lissenden-listen nedenfor (skrevet med egne ord), Convict Conditioning bind 2 (squats), 3 (benløft og mave) og 5 (træk, omsat til makker, power bar og håndvægte), Mark Lauren: You Are Your Own Gym. Alt er skrevet med egne ord. Rutiner, der kun findes som data, tilpasser sig ikke `fit`.
- `nye.js` blev lavet én gang af et konverteringsscript. Ret i filen fra nu af, og læg nye rutiner sidst med nye id'er.
- **Øvelsesbibliotek** under Bibliotek → Øvelser: `OEV()` samler øvelser fra noterne, `OVELSER` og Mathias' egne. Rettelser og egne øvelser ligger i `ovx` (localStorage `bx.ovx`, og i skyen som `ovxJson`). Der kan filtreres på kropsdel, type, udstyr, kategori og kilde. Valgte øvelser kan blive til en ny blok eller lægges i en blok i programmet (`ovInto`).
- Øvelsessøgningen i editoren bruger øvelsesbiblioteket.

## Seneste ændringer (27. november 2026, tredje runde, efter Mathias' kommentarer)

- Opvarmning er en kategori som de andre. Et tryk på en kategori åbner vælgeren, og "Lad programmet vælge" giver det automatiske forslag.
- Vælgeren viser detaljer om rutinen ved hover eller fokus (`detailHtml`, `#pk-detail`). På mobil vises de med "Vis detaljer".
- Øvelser har kropsdel og type (`classify()`, `DELE`, `TYPER` i engine.js). Det er en tommelfingerregel ud fra ord i navnet.
- "Vælg øvelser" på en blok åbner editoren i smal udgave (`ED.slim`). Hver plads kan være en bestemt øvelse eller tilfældig: `"?<kropsdel>|<type>"` i `items`. `fillSlots()` trækker en øvelse fra noterne (`OEV()`) med blokkens seed. Gemmes som en `t…`-rutine, der kun gælder i programmet.

## Seneste ændringer (27. november 2026, anden runde)

- Artifactens editor, bibliotek og øvelsesbank er lagt ind.
- Træningen bygges nu af opvarmningskort og kategorier med underkategorier i stedet for fem faste sektioner. Sektionerne kan flyttes, og "Fyld resten af timen" fylder op.
- Højre spalte: indstillingerne for opvarmning og midterblok er fjernet. Makkerformat og "undgå seneste" gælder både forslag og tilfældigt program.

## Ændringer tidligere samme dag

- Startsiden er et tomt program med fem sektioner, og rutiner tilføjes via en vælger med søgning og filter på makkerformat.
- Tilfældigt program er en knap på tavlen, og indstillingerne for det har eget panel.
- Tidslinje mod timens længde, flyt op og ned, sammenfoldning, "Vis kun overskrifter", fortryd, kladde.
- Nyt visuelt udtryk.

## Næste opgaver

1. Opdatér artifacten på claude.ai med den sammenlagte version, når Mathias har prøvet den.
2. Læg nye rutiner ind (med `id`, og tilføj dem i `SUBK`). Mathias vil have mange flere, og han har ikke taget stilling til listen nedenfor endnu. Mathias har også en PDF af Dumbbell Training (Allen Hedrick), som kan lægges ind på samme måde som Overcoming Gravity (agenter pr. kapitel, `og/SPEC-OG.md` som skabelon).
3. Mulige udvidelser, som ikke er aftalt: lås gemt i programkoden, danske beskrivelser i øvelsesbanken, flere opvarmningstyper som kort.

### Kandidater til nye rutiner

Fra Hilary Lissenden, *The Complete Guide to Boxing Fitness* (Mathias' eget eksemplar). Bogen går ud fra, at træneren holder pletterne, så alt er oversat til 2 & 2. Skriv rutinerne i egne ord. Flere er i antal slag frem for tid og skal have en anslået varighed for at passe i timeren.

**Plethandsker**

- Plet-pyramide med squat: 4 lige slag + squat × 10, så 3 lige × 10, 1-2 × 10 og 5 jab + 5 cross. 30 sek. pause, og op igen.
- Slag i squat-hold: begge holder bunden af et squat, 10 lige slag, op. 10 gange pr. sæt.
- Én plet ad gangen: 10 lige slag på venstre plet, 10 på højre, tre gange hver.
- Y'et: pletterne bredt ude til siderne, lange slag med rotation fra taljen. Sent i timen, ikke ved rygproblemer.
- 4-4-4: 4 lige, 4 uppercuts, 4 hooks, fem gange pr. sæt. Tidsversionen findes allerede som `p07`.
- Kombo-bank × 10: 17 komboer fra enkelt jab til fire slag med kropsslag, 10 af hver, træk 5–8 pr. gang.
- Kombo + fodarbejde eller forsvar: skridt frem, tilbage eller til siden efter komboen; 4 lige + duk; 1-2, rul under, hook-cross.
- Skub-væk: jab, pletholderen finter, slageren skubber sig bagud og går ind igen med 1-2. 3 × 10.
- Løb rundt om pletten mellem hvert sæt.
- To slår samtidig (3 & 3): én plet til hver, konstante 1-2 i 30–60 sek. `p27` er skiftevis-versionen.

**Mave, 2 & 2 med plet (ny type)**

- Bokse-situps: sit-up + 4 lige slag × 10, med varianter (hooks, skub med begge hænder, pyramide i antal slag).
- Albueblok-rotation: skiftevis albueblok, mens pletholderen tapper albuerne.

**Opvarmning**

- Skyggeboks-runder: 3 × 3 min. med et tema pr. minut og 1 min. pause. Der findes ingen skyggeboks-blok i dag.
- Makkerfange: rør makkerens forreste fod eller krop. 1 min. til hver, 5 armbøjninger pr. fang.
- Stempelarme: hold i hænderne og kør armene ind og ud så hurtigt som muligt.
- Forsvar 2 & 2 uden plet: rolige jabs uden kontakt; duk, slip, rul under, skub væk.
- Nye kald (slag op, ned og ud til siderne) og sjippeteknikker (firkant, baglæns, kryds).

**Sandsæk**

- Krop-hoved: duk, kombo til kroppen, op, samme kombo til hovedet.
- Fire fokus-runder: fart, udholdenhed, power, fodarbejde efter sækkens sving.
- Høj og lav modstander: slag over skulderhøjde, derefter i halvt squat.

**Styrke og puls**

- Boksecirkel: 6 øvelser × 10 gentagelser, tre gange igennem uden pause, 1 min. pause, tre runder.
- 100'eren: 10 øvelser × 10 gentagelser pr. sæt, 60 sek. pause, op til 10 sæt.
- Bokse-stationer: fire grupper roterer mellem sjip, minicirkel, sandsæk og plet.

Andre kilder med holdformater, som Mathias har set omtalt: NFPT-bloggen (Jono Petrohilos), Origyms "11 boxing class ideas" og mobilesport.ch's tema om light-contact-boksning.

# Figur i høj kvalitet (rigget 3D-model)

Målet (Mathias, 13. december 2026): alle øvelser i samme kvalitet som prøven "Armbøjning i 3D"
(https://claude.ai/artifact/4syFoC72xBsmJFxUcTZSJR): rigget model, lys, skygge, måtte, zoom og rotation.
Hver øvelse skal læses grundigt igennem og laves så nøjagtigt som muligt efter beskrivelsen.

- `main.js`: siden (three.js r149 som ES-modul). Modellen styres af vores led (`AN3.at` + `AN3.solve`):
  hofte og ryg (Hips/Spine*/Neck/Head drejes efter retninger), arme og ben med to-leds IK på modellens egne længder,
  hænder i gulvet ligger fladt og flyttes vandret med skulderforskellen, ben følger vores retning og bøjning
  (afstand/benlængde), hoften flyttes lodret, så fødder i gulvet står i gulvet, fødder vippes op, tæer bøjes fladt.
  Armbøjningen (★) er håndlavet efter modellens mål og er referencen for kvalitet.
- `mk.js`: bygger `proto.html` (AN3 + ANIM3D + modul + model som base64). Kræver `Xbot.glb` i samme mappe:
  `curl -LO https://raw.githubusercontent.com/mrdoob/three.js/r149/examples/models/gltf/Xbot.glb`
  (Mixamos X Bot fra three.js' eksempler; KUN til prøver, se licens nedenfor).
- `shot.js`, `sheet.js` (`node sheet.js "navn|navn" ark.png`), `dbg.js`: Playwright med swiftshader; three.js lægges ind lokalt
  via `page.route` fra `npm pack three@0.149.0`.

## Fundet indtil nu
- Mange specs i `anim3d-data.js` har bøjede knæ i planke (fødderne for tæt på hoften); den lille figur skjulte det.
  Grundstillingerne plank/plankelbow/pushdown er rettet, men specs, der selv angiver fødderne, skal rettes én for én.
- "planke" er en albueplanke i data, men modellens kortere arme tegner den på strakte arme: albueplanker skal have egne regler.
- Modellen har kortere krop (hofte-skulder) og kortere arme end vores skelet; skala = højde/1,64.

## Plan
1. Figur: Mixamo X Bot må ikke ligge i et offentligt repo. Mathias henter selv en figur på Mixamo (gratis, Adobe-konto),
   eller vi bygger en med MakeHuman (CC0). Indtil da bruges X Bot kun i prøver.
2. Generel overførsel færdig (albueplanke, liggende, siddende, rekvisitter, makker, sæk, skammel, TRX).
3. Gennemgang af alle 808 øvelser én for én mod beskrivelsen, med ark fra flere vinkler; rettelser i specs.
4. Indbygning i appen: interaktiv visning (zoom og rotation) i hover-vindue og timer, model komprimeret, reserve uden net.

# Hudens vægte om skulderen (1. januar 2027)

Huden fra armhulen og siden fulgte før med armen op, så en løftet arm lignede en vinge. Vægtene om begge skuldre er regnet om
direkte i `FIG_B64` (kun knoglenumre og vægte; punkter og flader er urørte):

- Skillefladen mellem krop og arm går fra skulderens top lige ned til armhulens top (x = 0,196, y = 1,318 i hvilestillingen).
- Andelen af armens sving går blødt fra 0 til 1 over 4 cm på hver side, rykket 4,5 cm ud på armen ved armhulen, så siden af
  kroppen bliver, hvor den er.
- `ArmH` (halvt sving) bærer midten, og `ArmT0`, `ArmT1` og `Arm` deler resten ned ad overarmen. Albuen og nedefter er urørt.

To ting i `hq.js` hører til: `ARMHULE` i `twistFig` (mellemleddet trækkes ind, når armen løftes) og kravebenets løft i `poseAt`.

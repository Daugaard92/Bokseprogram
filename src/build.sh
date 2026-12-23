#!/bin/sh
# Samler kildedelene til én HTML-fil.
cd "$(dirname "$0")"
{ cat head.css.html; echo "</head>"; cat body.html; cat bank.js nye.js ovelse-noter.js ovelse-tekst.js engine.js salkort.js anim-data.js anim3d.js anim3d-data.js xbot-glb.js figur-data.js muskler.js udstyr-data.js udstyr.js hq-data.js hq-overfoer.js hq.js fig3d.js anim.js ui.js tour.js tail.html; } > ../index.html

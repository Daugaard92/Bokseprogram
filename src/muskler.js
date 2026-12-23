/* ---------- Muskler pr. øvelse ----------
   Hvad figuren viser med rødt. Listen er skrevet øvelse for øvelse ud fra beskrivelserne i biblioteket.
   Nøgle = øvelsens navn med små bogstaver (som i HQ.NAMES): [hovedmuskler, hjælpemuskler, 's' hvis musklerne strækkes i stedet for at trænes].
   Navnene skal være dem i MUS nedenfor. En ny øvelse i HQ.NAMES skal have en linje her. */
const MUS = ['skuldre', 'bagskuldre', 'bryst', 'biceps', 'triceps', 'underarme', 'mave', 'skrå mave', 'øvre ryg', 'bred rygmuskel', 'lænd', 'hoftebøjere', 'baller', 'forlår', 'baglår', 'inderlår', 'lægge'];
const MUSKLER = (() => {
  const lige = ['skuldre, triceps, skrå mave', 'bryst, baller, lægge'], hook = ['skuldre, bryst, skrå mave', 'biceps, baller, lægge'], komb = ['skuldre, triceps, skrå mave', 'bryst, biceps, baller, lægge'];
  const squat = ['forlår, baller', 'baglår, inderlår, lænd'], hop = ['forlår, baller, lægge', 'baglår'], udf = ['forlår, baller', 'baglår, inderlår, lægge'];
  const arm = ['bryst, triceps', 'skuldre, mave'], pla = ['mave', 'skrå mave, skuldre, baller'], crunch = ['mave', 'skrå mave'], ben = ['mave, hoftebøjere', 'skrå mave, forlår'];
  const bro = ['baller', 'baglår, lænd, mave'], pres = ['skuldre, triceps', 'øvre ryg, mave'], ro = ['bred rygmuskel, øvre ryg', 'bagskuldre, biceps, lænd'], curl = ['biceps', 'underarme'];
  const sjip = ['lægge', 'forlår, underarme, skuldre'], lob = ['forlår, lægge', 'hoftebøjere, baller, baglår'], dips = ['triceps', 'bryst, skuldre'], side = ['skrå mave', 'mave, skuldre, baller'];
  return {
    /* slag */
    'lige slag på sæk': lige, 'hooks på sæk': hook, 'spurt på sæk': ['skuldre, triceps', 'bryst, skrå mave, lægge'], 'kombinationer på sæk': komb, 'skyggeboksning': komb, 'konstante slag på sæk': lige,
    'lige slag': lige, 'hooks': hook, 'uppercuts': ['skuldre, biceps, skrå mave', 'bryst, forlår, baller'], 'dybe slag': ['skrå mave, skuldre', 'bryst, biceps, forlår, baller'],
    'lige slag med vægte': ['skuldre, triceps, skrå mave', 'bryst, baller, lægge'], 'jab-cross': lige, 'hårde 1-2 slag': ['skuldre, triceps, skrå mave', 'bryst, baller, forlår, lægge'],
    /* ben */
    'step-up på skammel': ['forlår, baller', 'baglår, lægge'], 'goblet squat': ['forlår, baller', 'baglår, inderlår, mave, biceps'], 'dyb squat-hvil': ['baller, inderlår, lægge', 'lænd', 's'],
    'etbens squat (pistol)': ['forlår, baller', 'baglår, hoftebøjere, mave, lægge'], 'squats': squat, 'halv squat': squat, 'fuld squat': squat, 'squat-hold': squat, 'squat med pause i bund': squat,
    'squat med håndvægte': ['forlår, baller', 'baglår, inderlår, lænd, underarme'], 'sumo squat': ['forlår, baller, inderlår', 'baglår'], 'smal squat': ['forlår', 'baller, baglår, lægge'], 'vægsquat': ['forlår', 'baller, inderlår'],
    'sidesquat': ['forlår, baller, inderlår', 'baglår'], 'sideudfald': ['forlår, baller, inderlår', 'baglår'], 'bulgarsk split squat': udf,
    'udfald med håndvægte': ['forlår, baller', 'baglår, inderlår, lægge, underarme'], 'udfald frem (lunges)': udf, 'bagudfald': udf, 'udfald med bicepscurl': ['forlår, baller, biceps', 'baglår, inderlår, underarme'], 'tåhævning': ['lægge', ''],
    /* hop og puls */
    'springudfald': hop, 'squathop': hop, 'halv squathop': hop, 'squathop med håndvægte': ['forlår, baller, lægge', 'baglår, underarme'], 'hop-hop-squat': hop, 'toyotas (squat-strækhop)': ['forlår, baller, lægge', 'baglår, skuldre'],
    'pop squats': ['forlår, baller', 'inderlår, lægge'], 'tuck jump': ['forlår, lægge', 'baller, mave, hoftebøjere'], 'stjernehop (star jump)': ['forlår, baller, lægge', 'skuldre, inderlår'],
    'sidehop': ['lægge, forlår', 'baller, inderlår'], 'skaters': ['baller, forlår', 'inderlår, lægge, baglår'], 'spraldemænd': ['lægge, skuldre', 'forlår, inderlår, baller'],
    'høje knæ': ['hoftebøjere, forlår', 'lægge, mave'], 'spurt på stedet': ['forlår, lægge, hoftebøjere', 'baller, baglår, mave'], 'jog': lob, 'løb på stedet': lob, 'hurtige fødder på stedet': ['lægge', 'forlår, hoftebøjere'],
    'hælspark': ['baglår, lægge', 'forlår'], 'stående knæløft (march)': ['hoftebøjere', 'forlår, mave, lægge'],
    'halv burpee': ['forlår, mave', 'skuldre, bryst, baller, lægge'], 'burpees': ['bryst, forlår, baller', 'triceps, skuldre, mave, lægge'],
    /* sjip */
    'sjip i almindeligt tempo': sjip, 'sjip i hurtigt tempo': sjip, 'sjip i roligt tempo': sjip, 'sjip baglæns': sjip, 'dobbeltsjip': ['lægge, forlår', 'underarme, skuldre, mave'],
    'sjip med høje knæløft': ['lægge, hoftebøjere', 'forlår, underarme, skuldre, mave'], 'sjip med hælspark': ['lægge, baglår', 'forlår, underarme, skuldre'], 'sjip på ét ben': sjip, 'boksersjip': sjip,
    'sjip med sprede og samle': ['lægge', 'inderlår, forlår, underarme, skuldre'], 'sjip ski': ['lægge', 'forlår, skrå mave, underarme, skuldre'], 'sjip med krydsede arme': ['lægge', 'skuldre, bryst, underarme, forlår'], 'sjip i firkant': sjip,
    /* pres og armbøjninger */
    'dips på skammel': dips, 'dips på skammel med strakte ben': dips, 'militærpres med kropsvægt (pike push-up)': ['skuldre, triceps', 'bryst, øvre ryg, mave'], 'eksplosive armbøjninger': arm, 'smal armbøjning': ['triceps, bryst', 'skuldre, mave'],
    'armbøjninger': arm, 'armbøjnings-hold halvvejs nede': arm, 'armbøjninger på knæ': arm, 'brede armbøjninger': ['bryst', 'triceps, skuldre, mave'], 'diamant-armbøjninger': ['triceps', 'bryst, skuldre, mave'],
    'armbøjninger på ét ben': ['bryst, triceps', 'skuldre, mave, lænd, baller'], 'skulderblads-armbøjning (scapula push-up)': ['øvre ryg', 'bryst, skuldre, mave'], 'dive bomber': ['skuldre, bryst, triceps', 'mave, lænd'],
    'gulvpres med håndvægte': ['bryst, triceps', 'skuldre'], 'skulderpres med håndvægte': pres, 'skulderpres med power bar': pres, 'pres frem med power bar': ['skuldre, bryst', 'triceps, mave'],
    'push press med håndvægte': ['skuldre, triceps', 'forlår, baller, øvre ryg'], 'thrusters': ['forlår, baller, skuldre', 'triceps, baglår, mave'], 'thruster med medicinbold': ['forlår, baller, skuldre', 'triceps, baglår, mave'],
    'armcirkler': ['skuldre', 'bagskuldre, øvre ryg'], 'sideløft med håndvægte': ['skuldre', 'øvre ryg'], 'frontløft': ['skuldre', 'bryst, øvre ryg'], 'halo med håndvægt': ['skuldre', 'øvre ryg, triceps, mave'], 'triceps kickback med håndvægte': ['triceps', 'bagskuldre'],
    'vægglid (wall slide)': ['øvre ryg, bagskuldre', 'skuldre'],
    /* træk og ryg */
    'planke-roning (renegade row)': ['bred rygmuskel, mave', 'øvre ryg, biceps, skrå mave, skuldre'], 'foroverbøjet roning med håndvægte': ro, 'bøjet roning med power bar': ro, 'bagudhæv foroverbøjet med håndvægte': ['bagskuldre, øvre ryg', 'lænd'],
    't-løft på maven': ['øvre ryg, bagskuldre', 'lænd'], 'y-t-w-løft på maven': ['øvre ryg, bagskuldre', 'lænd'], 'superman-træk på gulvet': ['bred rygmuskel, øvre ryg', 'lænd, bagskuldre, baller'],
    'superman-hold': ['lænd, baller', 'baglår, øvre ryg, bagskuldre'], 'supermans': ['lænd, baller', 'baglår, øvre ryg, bagskuldre'], 'swimmers (svømmer på maven)': ['lænd, baller', 'baglår, øvre ryg, bagskuldre'], 'rygbøjninger': ['lænd', 'øvre ryg, baller'],
    'bicepscurl med håndvægte': curl, 'hammercurl': ['biceps, underarme', ''], 'curl med power bar': curl, 'isometrisk curl-hold i 90 grader': curl, "farmer's walk med håndvægte": ['underarme, øvre ryg', 'mave, skrå mave, lægge'],
    /* bagside */
    'hoftepres med ben lodret (heels to heaven)': ['mave', 'baller, triceps'], 'dødløft med håndvægte': ['baglår, baller, lænd', 'forlår, øvre ryg, underarme'], 'etbens dødløft med håndvægt': ['baglår, baller', 'lænd, lægge, underarme'],
    'good mornings': ['baglår, baller, lænd', ''], 'etarms sving med håndvægt': ['baller, baglår', 'lænd, mave, skuldre, underarme'], 'hofteløft (glute bridge)': bro, 'hofteløft-hold': bro,
    /* mave */
    'sideplanke': side, 'sideplanke med hofteløft': side, 'planke': pla, 'planke med skulderklap': ['mave, skrå mave', 'skuldre, triceps, bryst'], 'planke med arm-reach': ['mave, skrå mave', 'skuldre, baller, øvre ryg'], 'plank jacks': ['mave', 'skuldre, inderlår, baller'],
    'planke med knæ til albue': ['mave, hoftebøjere', 'skrå mave, skuldre'], 'spiderman-planke': ['mave, skrå mave', 'hoftebøjere, skuldre'], 'planke walkout': ['mave', 'skuldre, bryst, baglår'], 'gyngestol i planke': ['mave', 'skuldre, bryst, lægge'],
    'mountain climbers': ['mave, hoftebøjere', 'skuldre, forlår'], 'bjørnegang': ['skuldre, mave', 'forlår, triceps, baller'],
    'butterfly sit-ups': ['mave', 'hoftebøjere, skrå mave'], 'mavebøjninger med ben i 90 grader': crunch, 'mavebøjninger': crunch, 'mavevip': crunch, 'toe touch': crunch, 'omvendt crunch': crunch, 'hæl-taps': ['skrå mave, mave', ''],
    'mavebøjning med pres over hovedet': ['mave, skuldre', 'triceps, hoftebøjere, skrå mave'], 'cykelcrunch (bicycles)': ['mave, skrå mave', 'hoftebøjere'], 'benkredse liggende': ['mave, hoftebøjere', 'skrå mave, inderlår'],
    'liggende bøjet benløft': ben, 'liggende knæløft': ben, 'benløft': ben, 'sakse': ben, 'ben 10 cm over gulvet': ben, 'frøløft liggende': ben, 'l-hold': ['mave, hoftebøjere, triceps', 'forlår, skuldre, bred rygmuskel'],
    'v-hold': ben, 'v-ups': ben, 'v-crunch med hænderne i gulvet': ben, 'in-outs (siddende knæ-tuck)': ben, 'hollow hold': ['mave', 'hoftebøjere, skrå mave, forlår'], 'hollow rocks': ['mave', 'hoftebøjere, skrå mave, forlår'],
    'dead bug': ['mave', 'skrå mave, hoftebøjere'], 'klap under benene': ['mave', 'skrå mave, hoftebøjere'], 'russian twists': ['skrå mave, mave', 'hoftebøjere'], 'russian twists med håndvægt': ['skrå mave, mave', 'hoftebøjere, skuldre'],
    'vinduesviskere': ['skrå mave, mave', 'hoftebøjere'], 'woodchopper med håndvægt': ['skrå mave, mave', 'skuldre, baller, forlår'], 'medicinbold-slam': ['mave, bred rygmuskel', 'skuldre, triceps, forlår, baller'],
    /* bevægelighed */
    'barnets stilling': ['lænd, bred rygmuskel', 'baller, skuldre', 's'], 'hoftebøjerstræk i knæstående udfald': ['hoftebøjere', 'forlår', 's'], 'knæ til brystet liggende': ['lænd, baller', '', 's'], 'hoftecirkler stående': ['skrå mave, baller', 'mave, hoftebøjere, lænd']
  };
})();
/* { hoved: [...], hjaelp: [...], straek } for en øvelse, eller null */
function muskler(name) { const m = MUSKLER[name], l = (s) => s ? s.split(', ') : []; return m ? { hoved: l(m[0]), hjaelp: l(m[1]), straek: m[2] === 's' } : null; }
/* forklaringen til det røde på figuren. kort: én linje med hovedmusklerne (timeren og de små billeder) */
function musForklaring(name, kort) {
  const m = muskler(name); if (!m) return ''; const verb = m.straek ? 'strækker' : 'træner', li = (a) => a.join(', ').replace(/, ([^,]*)$/, ' og $1');
  if (kort) return `<p class="mus-l"><i class="mus-1"></i><span>${m.straek ? 'Strækker' : 'Træner'} <b>${li(m.hoved)}</b></span></p>`;
  return `<p class="mus-h">Det røde på figuren er de muskler, øvelsen ${verb}</p><p class="mus-l"><i class="mus-1"></i><span>${m.straek ? 'Strækkes mest' : 'Trænes mest'}: <b>${li(m.hoved)}</b></span></p>` + (m.hjaelp.length ? `<p class="mus-l"><i class="mus-2"></i><span>${m.straek ? 'Strækkes også' : 'Hjælper til'}: ${li(m.hjaelp)}</span></p>` : '');
}

/* Prote — moteur de correction typographique (français)
 * Fonctionne dans le navigateur (hors ligne) et dans Node (tests).
 */
(function (root) {
  'use strict';

  const NBSP = ' ', THIN = ' ';
  const SPACES = { nbsp: NBSP, thin: THIN, normal: ' ', none: '' };
  const WSC = '    ';
  const isWS = c => !!c && WSC.includes(c);
  const isLetter = c => !!c && /\p{L}/u.test(c);
  const isDigit = c => !!c && c >= '0' && c <= '9';
  const capFirst = w => w.charAt(0).toUpperCase() + w.slice(1);

  /* ------------------------------------------------------------------ */
  /*  Réglages                                                           */
  /* ------------------------------------------------------------------ */
  const SP = { nbsp: 'insécable', thin: 'fine insécable', normal: 'normale', none: 'aucune', keep: 'ne pas toucher' };
  const SP3 = { nbsp: 'insécable', thin: 'fine insécable', off: 'ne pas toucher' };
  const QSTYLE = { french: '« Français »', english: '“Anglais”', straight: '"Droits"', chevrons: '‹ Simples ›', keep: 'Au choix (ne pas toucher)' };
  const DASH = { en: 'demi-cadratin –', em: 'cadratin —', off: 'ne pas toucher' };

  const SCHEMA = [
    { group: 'Général', items: [
      { key: 'apostrophe', label: 'Apostrophe', type: 'select', choices: { curly: 'courbe ’', straight: "droite '", keep: 'ne pas toucher' } },
      { key: 'ellipsisChar', label: 'Points de suspension', type: 'select', choices: { single: 'un seul caractère (…)', three: 'trois points (...)', keep: 'ne pas toucher' } },
      { key: 'quotes1', label: 'Guillemets de premier rang', type: 'select', choices: QSTYLE },
      { key: 'quotes2', label: 'Guillemets de deuxième rang', type: 'select', choices: QSTYLE },
      { key: 'quotes3', label: 'Guillemets de troisième rang', type: 'select', choices: QSTYLE },
      { key: 'nestedParens', label: 'Parenthèses imbriquées → crochets', type: 'check' },
      { key: 'etcEllipsis', label: '« etc... » → « etc. »', type: 'check' },
    ]},
    { group: 'Espaces : ponctuation', items: [
      { key: 'spaceBeforeHigh', label: 'Avant ; ! ?', type: 'select', choices: SP },
      { key: 'spaceBeforeColon', label: 'Avant :', type: 'select', choices: SP },
      { key: 'ellipsisBeforePunct', label: 'Entre … et ! ou ?', type: 'select', choices: SP },
      { key: 'fixDoublePunct', label: 'Coller les signes doubles (« ? ! » → « ?! »)', type: 'check' },
      { key: 'spaceAfterPunct', label: 'Ajouter l’espace manquante après . … ! ? ; :', type: 'check' },
      { key: 'spaceAfterComma', label: 'Ajouter l’espace manquante après une virgule', type: 'check' },
      { key: 'spaceBeforeEllipsis', label: 'Signaler l’espace entre un mot et …', type: 'check' },
    ]},
    { group: 'Espaces : signes allant par paire', items: [
      { key: 'quotesInnerSpace', label: 'À l’intérieur de « »', type: 'select', choices: { nbsp: 'insécable', thin: 'fine insécable', none: 'aucune' } },
      { key: 'chevronInnerSpace', label: 'À l’intérieur de ‹ ›', type: 'select', choices: { nbsp: 'insécable', thin: 'fine insécable', none: 'aucune' } },
      { key: 'lowPunct', label: 'Aucune espace dans ( ) [ ] “ ” " ", ni avant , . )', type: 'check' },
    ]},
    { group: 'Espaces insécables', items: [
      { key: 'nounNumber', label: 'Entre un nom et un chiffre (page 27, lundi 2, dossier F-12)', type: 'select', choices: SP3 },
      { key: 'numberNoun', label: 'Entre un nombre et un nom (2 cas, 2 mai)', type: 'select', choices: SP3 },
      { key: 'monthYear', label: 'Entre le mois et l’année (mai 2050)', type: 'select', choices: SP3 },
      { key: 'nbspAbbrev', label: 'Après M., Mme, Mlle, Dr, Me (Mme Roy)', type: 'check' },
      { key: 'initials', label: 'Après une initiale (L. Roy)', type: 'check' },
      { key: 'particles', label: 'Après une particule (de Lamartine)', type: 'check' },
      { key: 'romanNames', label: 'Avant un chiffre romain (Louis XIV)', type: 'check' },
      { key: 'units', label: 'Avant les symboles et unités (50 %, 10 €, 3 km)', type: 'select', choices: SP3 },
      { key: 'phone', label: 'Dans les numéros de téléphone', type: 'select', choices: SP3 },
      { key: 'coords', label: 'Coordonnées géographiques (51° 28′ 38″ N)', type: 'check' },
    ]},
    { group: 'Tirets', items: [
      { key: 'dialogueDash', label: 'Changement d’interlocuteur (dialogue)', type: 'select', choices: DASH },
      { key: 'dialogueSpace', label: 'Espace après le tiret de dialogue', type: 'select', choices: { nbsp: 'insécable', normal: 'sécable' } },
      { key: 'inciseDash', label: 'Pour encadrer – comme ici – un élément', type: 'select', choices: DASH },
      { key: 'inciseSpace', label: 'Espace côté incise', type: 'select', choices: { nbsp: 'insécable', normal: 'sécable' } },
      { key: 'listDash', label: 'Devant un élément de liste', type: 'select', choices: DASH },
      { key: 'separatorDash', label: 'Pour séparer deux éléments (Chapitre 3 – Le retour)', type: 'select', choices: DASH },
      { key: 'intervalDash', label: 'Demi-cadratin dans les intervalles (1914–1918, p. 12–15)', type: 'check' },
      { key: 'doubleHyphen', label: '« -- » collé en fin de mot (réplique interrompue)', type: 'select', choices: { ellipsis: 'points de suspension', em: 'tiret cadratin', off: 'ne pas toucher' } },
    ]},
    { group: 'Nombres et heures', items: [
      { key: 'thousands', label: 'Séparateur des milliers (12 000 000)', type: 'select', choices: SP3 },
      { key: 'thousands4', label: 'Séparer aussi les nombres de 4 chiffres (2 500)', type: 'check' },
      { key: 'decimalTriads', label: 'Séparer les décimales en triades (3,141 59)', type: 'check' },
      { key: 'decimalComma', label: 'Signaler le point décimal (12.95 → 12,95)', type: 'check' },
      { key: 'hours', label: 'Format des heures (14h30 → 14 h 30)', type: 'select', choices: SP3 },
      { key: 'hoursZeros', label: 'Tolérer les zéros d’alignement (08 h 30)', type: 'check' },
      { key: 'ordinals', label: 'Normaliser les ordinaux (2ème → 2e, 1ère → 1re)', type: 'check' },
      { key: 'ordinalSup', label: 'Ordinaux en exposant (.docx)', type: 'check' },
      { key: 'numero', label: 'Numéro : n° → no avec o en exposant (.docx)', type: 'check' },
    ]},
    { group: 'Orthotypographie', items: [
      { key: 'mrToM', label: '« Mr » → « M. »', type: 'check' },
      { key: 'abbrevSup', label: 'Mme, Mlle, Dr en exposant (.docx)', type: 'check' },
      { key: 'ligatures', label: 'Ligatures (coeur → cœur, ex aequo → ex æquo)', type: 'check' },
      { key: 'accentCaps', label: 'Majuscules accentuées (Etat → État, A Paris → À Paris)', type: 'check' },
      { key: 'multiply', label: 'Signe de multiplication (10 x 20 → 10 × 20)', type: 'check' },
      { key: 'minusSign', label: 'Signe moins devant un nombre (-5 °C → −5 °C)', type: 'check' },
    ]},
    { group: 'Espaces superflues', items: [
      { key: 'collapseSpaces', label: 'Réduire les espaces multiples', type: 'check' },
      { key: 'trailingSpaces', label: 'Supprimer les espaces en fin de paragraphe', type: 'check' },
      { key: 'strayNbsp', label: 'Insécable ou fine injustifiée → espace normale', type: 'check' },
    ]},
    { group: 'Orthographe et grammaire (Grammalecte)', items: [
      { key: 'glGrammar', label: 'Vérifier la grammaire', type: 'check' },
      { key: 'glSpell', label: 'Vérifier l’orthographe', type: 'check' },
      { key: 'glVirg', label: 'Virgules manquantes (avant mais, car, etc.)', type: 'check' },
      { key: 'glMaj', label: 'Majuscules (la raison d’État, les Européens)', type: 'check' },
      { key: 'glNeg', label: 'Signaler le « ne » de négation manquant', type: 'check' },
      { key: 'glRedon', label: 'Signaler les répétitions dans la phrase', type: 'check' },
    ]},
    { group: 'Comportement', items: [
      { key: 'autoAccept', label: 'Accepter d’office les corrections typographiques sûres à l’ouverture', type: 'check' },
      { key: 'backup', label: 'Garder une copie de l’original (.bak) avant « Enregistrer » (version installée)', type: 'check' },
    ]},
    { group: 'Protection', items: [
      { key: 'protectUrls', label: 'Ne pas toucher aux adresses web et e-mails', type: 'check' },
      { key: 'skipEnglish', label: 'Ignorer les passages marqués en anglais (.docx)', type: 'check' },
      { key: 'exceptions', label: 'Exceptions : mots ou passages à ne jamais modifier (un par ligne)', type: 'text' },
    ]},
  ];

  const ROMAN = {
    apostrophe: 'curly', ellipsisChar: 'single', quotes1: 'french', quotes2: 'english', quotes3: 'keep', nestedParens: true, etcEllipsis: true,
    spaceBeforeHigh: 'nbsp', spaceBeforeColon: 'nbsp', ellipsisBeforePunct: 'nbsp', fixDoublePunct: true, spaceAfterPunct: true, spaceAfterComma: true, spaceBeforeEllipsis: true,
    quotesInnerSpace: 'nbsp', chevronInnerSpace: 'thin', lowPunct: true,
    nounNumber: 'nbsp', numberNoun: 'off', monthYear: 'off', nbspAbbrev: true, initials: true, particles: true, romanNames: true, units: 'nbsp', phone: 'nbsp', coords: true,
    dialogueDash: 'em', dialogueSpace: 'normal', inciseDash: 'en', inciseSpace: 'normal', listDash: 'en', separatorDash: 'en', intervalDash: true, doubleHyphen: 'ellipsis',
    thousands: 'nbsp', thousands4: false, decimalTriads: true, decimalComma: true, hours: 'nbsp', hoursZeros: false, ordinals: true, ordinalSup: true, numero: true,
    mrToM: true, abbrevSup: false, ligatures: true, accentCaps: true, multiply: true, minusSign: true,
    collapseSpaces: true, trailingSpaces: true, strayNbsp: true,
    glGrammar: true, glSpell: true, glVirg: true, glMaj: true, glNeg: false, glRedon: false,
    autoAccept: false, backup: true,
    protectUrls: true, skipEnglish: false, exceptions: '',
  };
  // Préréglage BD : d'après les réglages Antidote de Laurent
  const BD = Object.assign({}, ROMAN, {
    quotes1: 'straight', quotes2: 'keep', quotes3: 'keep',
    ellipsisBeforePunct: 'none',
    thousands: 'thin',
  });
  // Préréglage par défaut : Imprimerie nationale, version stricte
  // (Lexique des règles typographiques en usage à l'Imprimerie nationale)
  const IN = Object.assign({}, ROMAN, {
    spaceBeforeHigh: 'thin', spaceBeforeColon: 'nbsp', ellipsisBeforePunct: 'thin',
    quotesInnerSpace: 'nbsp', chevronInnerSpace: 'nbsp',
    nounNumber: 'nbsp', numberNoun: 'nbsp', monthYear: 'nbsp', units: 'nbsp', phone: 'nbsp',
    dialogueDash: 'em', dialogueSpace: 'nbsp', inciseDash: 'en', inciseSpace: 'nbsp',
    thousands: 'thin', hours: 'nbsp',
    abbrevSup: true, ordinalSup: true, numero: true,
  });
  const BUILTIN_PRESETS = { 'Imprimerie nationale': IN, 'Roman': ROMAN, 'BD': BD };
  const DEFAULT_PRESET = 'Imprimerie nationale';

  const RULES = {
    apostrophe: ['Général', 'Apostrophes'],
    ellipsis: ['Général', 'Points de suspension'],
    etc: ['Général', 'etc.'],
    quotes: ['Général', 'Guillemets'],
    parens: ['Général', 'Parenthèses imbriquées'],
    high: ['Espaces', 'Espace avant ; : ! ?'],
    after: ['Espaces', 'Espace après la ponctuation'],
    comma: ['Espaces', 'Espace après virgule'],
    low: ['Espaces', 'Espaces en trop (ponctuation, parenthèses)'],
    trailing: ['Espaces', 'Espaces en fin de paragraphe'],
    spaces: ['Espaces', 'Deux espaces ou plus'],
    stray: ['Espaces', 'Insécable ou fine injustifiée'],
    nounnum: ['Insécables', 'Entre nom et chiffre'],
    numnoun: ['Insécables', 'Entre nombre et nom'],
    names: ['Insécables', 'Noms de personnes'],
    units: ['Insécables', 'Symboles et unités'],
    phone: ['Insécables', 'Téléphone'],
    coords: ['Insécables', 'Coordonnées'],
    dialogue: ['Tirets', 'Dialogue'],
    list: ['Tirets', 'Listes'],
    incise: ['Tirets', 'Incises'],
    separator: ['Tirets', 'Séparation'],
    interrupted: ['Tirets', 'Répliques interrompues'],
    interval: ['Tirets', 'Intervalles'],
    thousands: ['Nombres', 'Séparateur des milliers'],
    decimal: ['Nombres', 'Décimales'],
    hours: ['Nombres', 'Heures'],
    ordinal: ['Nombres', 'Ordinaux'],
    numero: ['Nombres', 'Numéro (no)'],
    abbrev: ['Orthotypographie', 'Abréviations'],
    ligature: ['Orthotypographie', 'Ligatures œ / æ'],
    caps: ['Orthotypographie', 'Majuscules accentuées'],
    multiply: ['Orthotypographie', 'Signe de multiplication ×'],
    minus: ['Orthotypographie', 'Signe moins −'],
  };

  /* ------------------------------------------------------------------ */
  /*  Listes de mots                                                     */
  /* ------------------------------------------------------------------ */
  const OE_STEMS = ['coeur', 'soeur', 'oeuvr', 'oeil', 'oeuf', 'boeuf', 'voeu', 'noeud', 'moeur', 'oesoph',
    'foetus', 'foetal', 'oedem', 'oedèm', 'oecum', 'oenolog', 'choeur', 'oestr', 'oedip', 'coelacanth'];
  const AE_WORDS = { aequo: 'æquo', caetera: 'cætera', taenia: 'tænia', vitae: 'vitæ' };

  const CAPS = {};
  const CAPS_DOUBT = { Age: 'Âge', Ages: 'Âges', Eve: 'Ève', Eric: 'Éric', Elise: 'Élise' };
  ('Etat:État Etats:États Etre:Être Etes:Êtes Etait:Était Etais:Étais Etaient:Étaient Etions:Étions Etiez:Étiez Etant:Étant Ete:Été ' +
   'Ecole:École Ecoles:Écoles Eglise:Église Eglises:Églises Ecoute:Écoute Ecoutez:Écoutez Ecoutons:Écoutons Ecouter:Écouter ' +
   'Ecris:Écris Ecrire:Écrire Ecrit:Écrit Ecrivez:Écrivez Ecrivain:Écrivain Egalement:Également Evidemment:Évidemment ' +
   'Evidence:Évidence Evident:Évident Evidente:Évidente Epoque:Époque Etoile:Étoile Etoiles:Étoiles Etrange:Étrange ' +
   'Etranger:Étranger Etrangers:Étrangers Etrangère:Étrangère Etudiant:Étudiant Etudiants:Étudiants Etudiante:Étudiante ' +
   'Etude:Étude Etudes:Études Evenement:Événement Evénement:Événement Evenements:Événements Evénements:Événements ' +
   'Eviter:Éviter Evite:Évite Evitez:Évitez Elan:Élan Eleve:Élève Elève:Élève Eleves:Élèves Elèves:Élèves Election:Élection ' +
   'Elections:Élections Electricité:Électricité Energie:Énergie Enorme:Énorme Enigme:Énigme Episode:Épisode Episodes:Épisodes ' +
   'Epee:Épée Epée:Épée Epaule:Épaule Epouse:Épouse Epoux:Époux Equipe:Équipe Equipes:Équipes Equilibre:Équilibre Etape:Étape ' +
   'Etapes:Étapes Etage:Étage Eternel:Éternel Eternelle:Éternelle Eternité:Éternité Etonnant:Étonnant Etonné:Étonné ' +
   'Evasion:Évasion Ecran:Écran Ecrans:Écrans Echec:Échec Echecs:Échecs Echelle:Échelle Echange:Échange Eclair:Éclair ' +
   'Eclat:Éclat Economie:Économie Ecosse:Écosse Edition:Édition Editions:Éditions Editeur:Éditeur Education:Éducation ' +
   'Egypte:Égypte Egyptien:Égyptien Emile:Émile Edouard:Édouard Etienne:Étienne Elodie:Élodie Emilie:Émilie Evelyne:Évelyne ' +
   'Ile:Île Iles:Îles Ame:Âme Ames:Âmes Ca:Ça Etrangement:Étrangement')
    .split(' ').forEach(p => { const [a, b] = p.split(':'); CAPS[a] = b; });

  const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const NOUNS_BEFORE_NUMBER = ['page', 'pages', 'p.', 'pp.', 'chapitre', 'chapitres', 'chap.', 'tome', 'tomes', 't.', 'volume', 'volumes', 'vol.',
    'épisode', 'épisodes', 'numéro', 'numéros', 'article', 'art.', 'figure', 'fig.', 'planche', 'planches', 'case', 'cases', 'bulle', 'bulles',
    'acte', 'scène', 'livre', 'partie', 'section', 'annexe', 'dossier', 'niveau', 'étage', 'saison', 'ligne', 'paragraphe', 'verset', 'piste',
    'version', 'chambre', 'salle', 'porte', 'quai', 'voie', 'route', 'secteur', 'zone', 'phase', 'étape', 'jour', 'n°', 'nº', '§'].concat(DAYS);

  const STOPWORDS = new Set(('et ou à au aux de des du d en par pour sur sous avec dans mais ni qui que qu ont sont est était sera se sa son ses ' +
    'le la les l un une il elle on je j tu nous vous ils elles ce cet cette ces y ne n comme plus moins ou où si dont lui leur leurs me te s c ' +
    'avant après entre vers chez contre sans selon depuis pendant puis alors donc car or soit ans').split(' '));
  // « plan B. Marie partit » : la lettre isolée n'est pas l'initiale d'un prénom
  const RE_LETTER_LABEL = /(?<!\p{L})(?:plans?|vitamines?|groupes?|types?|séries?|classes?|catégories?|points?|lettres?|options?|blocs?|zones?|sections?|salles?|portes?|faces?|côtés?|niveaux?|hépatites?|étapes?|parties?|annexes?|bâtiments?|escaliers?|équipes?|lignes?|quais?|notes?)\s$/iu;
  const SENTENCE_WORDS = new Set('Il Elle Ils Elles On Je Tu Nous Vous Le La Les Un Une Des Ce Cette Ces Cela Ça Et Mais Puis Alors Donc Or Car Son Sa Ses Mon Ma Mes Dans En Quand Si Pour Sans Avec'.split(' '));
  // points qui ne terminent pas forcément une phrase
  const ABBREVS = new Set('etc env chap vol fig coll éd ibid op cit art sect hab max min tél réf suiv trad ann bibl dir append appt apt boul bull dép div doc édit encycl ex fasc géogr hist ill inf introd loc math ms néol obs par paragr part pl préf prof prov rem rép sept oct nov déc janv févr juill sup suppl trim univ var version'.split(' '));
  const QUOTES = { french: ['«', '»'], english: ['“', '”'], straight: ['"', '"'], chevrons: ['‹', '›'] };
  const QCHARS = '"“”«»„‹›';

  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const RE_NOUN_NUM = new RegExp('(?<![\\p{L}\\d])(' + NOUNS_BEFORE_NUMBER.flatMap(w => [w, capFirst(w)]).map(reEsc).join('|') +
    ')( )(?=\\p{Lu}?-?\\d|[IVXLC]+(?![\\p{L}\\d\'’]))', 'gu');
  const RE_MULT = new RegExp('(\\d(?:[' + WSC + ']?(?:cm|mm|km|m|px|po|pt))?)([' + WSC + ']?)[xX]([' + WSC + ']?)(?=\\d)', 'gu');
  const RE_MINUS = new RegExp('(?<=^|[' + WSC + '(\\[=/])-(?=\\d)', 'gu');
  // abréviation collée à un chiffre : « p.12 » → « p. 12 »
  const RE_ABBR_NUM = new RegExp('(?<![\\p{L}\\d])(' + NOUNS_BEFORE_NUMBER.filter(w => w.endsWith('.')).flatMap(w => [w, capFirst(w)]).map(reEsc).join('|') +
    ')(?=\\d)', 'gu');
  const RE_MONTH_YEAR = new RegExp('(?<![\\p{L}])(' + MONTHS.flatMap(w => [w, capFirst(w)]).join('|') + ')( )(?=\\d{4}(?!\\d))', 'gu');

  /* ------------------------------------------------------------------ */
  /*  Analyse d'un paragraphe                                            */
  /* ------------------------------------------------------------------ */
  // info : { isSup(i), langAt(i), canSup, markdown, prevText, nextText }
  function analyzeParagraph(text, S, info) {
    info = info || {};
    const out = [];
    const n = text.length;
    const prot = new Uint8Array(n + 1);
    const protect = (a, b) => { for (let k = a; k < b; k++) prot[k] = 1; };
    const isSup = info.isSup || (() => false);

    if (S.protectUrls) {
      for (const m of text.matchAll(/(?:https?:\/\/|www\.)[^\s«»"<>]+/gi)) protect(m.index, m.index + m[0].length);
      for (const m of text.matchAll(/[\w.+-]+@[\w-]+\.[\w.-]+/g)) protect(m.index, m.index + m[0].length);
    }
    if (S.exceptions) {
      for (const w of String(S.exceptions).split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
        let i = text.indexOf(w);
        while (i >= 0) { protect(i, i + w.length); i = text.indexOf(w, i + 1); }
      }
    }
    if (S.skipEnglish && info.langAt) {
      for (let i = 0; i < n; i++) { const l = info.langAt(i); if (l && /^en/i.test(l)) prot[i] = 1; }
    }
    if (info.markdown) for (const m of text.matchAll(/`[^`]*`/g)) protect(m.index, m.index + m[0].length);

    const add = (start, end, rep, rule, o) => {
      o = o || {};
      if (text.slice(start, end) === rep && !o.sup) return;
      if (end > start) { for (let k = start; k < end; k++) if (prot[k]) return; }
      else if (start > 0 && prot[start - 1] && prot[start]) return;
      out.push({ start, end, rep, rule, doubt: !!o.doubt, sup: o.sup || null, msg: o.msg || null });
    };
    const ELL = S.ellipsisChar === 'three' ? '...' : '…';
    const isEllEnd = j => text[j - 1] === '…' || text.slice(j - 3, j) === '...' ||
      (S.doubleHyphen === 'ellipsis' && text.slice(j - 2, j) === '--' && isLetter(text[j - 3]));
    const allSup = (a, b) => { for (let k = a; k < b; k++) if (!isSup(k)) return false; return true; };

    // ---------- etc...
    if (S.etcEllipsis) for (const m of text.matchAll(/\b(etc)(\.{2,}|\.?…)/g)) add(m.index, m.index + m[0].length, 'etc.', 'etc');

    // ---------- points de suspension
    if (S.ellipsisChar === 'single') {
      for (const m of text.matchAll(/\.(?:[  ]?\.){2,}/g)) {
        const dots = (m[0].match(/\./g) || []).length;
        add(m.index, m.index + m[0].length, '…', 'ellipsis', dots > 3 ? { doubt: true, msg: 'Plus de trois points' } : {});
      }
    } else if (S.ellipsisChar === 'three') for (const m of text.matchAll(/…/g)) add(m.index, m.index + 1, '...', 'ellipsis');

    // ---------- coordonnées géographiques
    if (S.coords) {
      for (const m of text.matchAll(/(\d{1,3})°[   ]*(\d{1,2})[   ]*['’′][   ]*(\d{1,2}(?:[.,]\d+)?)[   ]*(?:["”″]|'')(?:[   ]*([NSEO])(?![\p{L}]))?/gu)) {
        const rep = m[1] + '°' + NBSP + m[2] + '′' + NBSP + m[3] + '″' + (m[4] ? NBSP + m[4] : '');
        add(m.index, m.index + m[0].length, rep, 'coords');
        protect(m.index, m.index + m[0].length);
      }
    }

    // ---------- téléphone
    if (S.phone !== 'off') {
      const sp = SPACES[S.phone];
      for (const m of text.matchAll(/(?<![\d\p{L}])0\d(?:[   .]\d{2}){4}(?![\d])/gu)) {
        for (let k = 2; k < m[0].length; k += 3) if (m[0][k] === ' ' || (m[0][k] !== '.' && m[0][k] !== sp)) add(m.index + k, m.index + k + 1, sp, 'phone');
        protect(m.index, m.index + m[0].length);
      }
    }

    // ---------- heures
    if (S.hours !== 'off') {
      const sp = SPACES[S.hours];
      for (const m of text.matchAll(/(?<![\p{L}\d,.])(\d{1,2})[   ]?([hH])[   ]?(\d{2})?(?![\p{L}\d])/gu)) {
        const H = +m[1]; if (H > 24 || (m[3] && +m[3] > 59)) continue;
        if (m[2] === 'H' && !m[3]) continue;
        const hh = (!S.hoursZeros && m[1].length === 2 && m[1][0] === '0') ? String(H) : m[1];
        const rep = hh + sp + 'h' + (m[3] ? sp + m[3] : '');
        add(m.index, m.index + m[0].length, rep, 'hours');
      }
      for (const m of text.matchAll(/(?<![\p{L}\d,.:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])/gu)) {
        const hh = (!S.hoursZeros && m[1].length === 2 && m[1][0] === '0') ? String(+m[1]) : m[1];
        add(m.index, m.index + m[0].length, hh + sp + 'h' + sp + m[2], 'hours', { doubt: true, msg: 'Heure notée à l’anglaise ?' });
      }
    }

    // ---------- guillemets
    if (S.quotes1 !== 'keep' || S.quotes2 !== 'keep' || S.quotes3 !== 'keep') {
      const stack = [];
      for (let i = 0; i < n; i++) {
        const c = text[i];
        if (!QCHARS.includes(c)) continue;
        let open;
        if (c === '«' || c === '„' || c === '“' || c === '‹') open = true;
        else if (c === '»' || c === '”' || c === '›') open = false;
        else {
          const p = text[i - 1];
          open = i === 0 || isWS(p) || '([{—–-\'’/\t\n'.includes(p);
          if (open && stack.length && (i + 1 >= n || isWS(text[i + 1]) || /[.,;:!?…)]/.test(text[i + 1]))) open = false;
        }
        let level, doubt = false;
        if (open) { stack.push(c); level = stack.length; }
        else if (stack.length) { level = stack.length; stack.pop(); }
        else { level = 1; doubt = true; }
        const style = level === 1 ? S.quotes1 : level === 2 ? S.quotes2 : S.quotes3;
        if (style === 'keep') continue;
        const ch = QUOTES[style][open ? 0 : 1];
        const o = doubt ? { doubt: true, msg: 'Guillemet fermant sans ouvrant' } : {};
        add(i, i + 1, ch, 'quotes', o);
        const inner = style === 'french' ? SPACES[S.quotesInnerSpace] : style === 'chevrons' ? SPACES[S.chevronInnerSpace] : '';
        if (open) {
          let j = i + 1; while (j < n && isWS(text[j])) j++;
          if (j < n && !QCHARS.includes(text[j])) add(i + 1, j, inner, 'quotes', o);
        } else {
          let j = i; while (j > 0 && isWS(text[j - 1])) j--;
          if (j > 0 && !QCHARS.includes(text[j - 1])) add(j, i, inner, 'quotes', o);
        }
      }
    }

    // ---------- parenthèses imbriquées
    if (S.nestedParens) {
      const st = [];
      for (let i = 0; i < n; i++) {
        if (text[i] === '(') { if (st.length) { st.push(i); add(i, i + 1, '[', 'parens'); } else st.push(i); }
        else if (text[i] === ')' && st.length) { if (st.length > 1) add(i, i + 1, ']', 'parens'); st.pop(); }
        else if (text[i] === '[') st.push(i);
        else if (text[i] === ']' && st.length) st.pop();
      }
    }

    // ---------- apostrophes
    if (S.apostrophe !== 'keep') {
      const target = S.apostrophe === 'curly' ? '’' : "'";
      for (let i = 0; i < n; i++) {
        const c = text[i];
        if (c !== "'" && c !== '’') continue;
        const p = text[i - 1], q = text[i + 1];
        if (isLetter(p) && isLetter(q)) add(i, i + 1, target, 'apostrophe');
        else if (c !== target && (isLetter(p) || isLetter(q) || isDigit(q)))
          add(i, i + 1, target, 'apostrophe', { doubt: true, msg: 'Apostrophe ou guillemet simple ?' });
      }
    }

    // ---------- ponctuation haute
    for (let i = 1; i < n; i++) {
      const c = text[i];
      if (!';:!?'.includes(c)) continue;
      let j = i; while (j > 0 && isWS(text[j - 1])) j--;
      if (j === 0) continue;
      const q = text[j - 1], nx = text[i + 1];
      let setting;
      if (c === ':') {
        if (isDigit(q) && isDigit(nx)) continue;
        if (nx === '/' || nx === '\\' || nx === ')' || nx === '(' || (nx === '-' && text[i + 2] === ')')) continue;
        setting = S.spaceBeforeColon;
      } else {
        if (c === ';' && (nx === ')' || nx === '(')) continue;
        setting = S.spaceBeforeHigh;
      }
      if ('!?'.includes(q) && '!?'.includes(c)) { if (S.fixDoublePunct && j < i) add(j, i, '', 'high'); continue; }
      if (isEllEnd(j)) { if ('!?'.includes(c)) setting = S.ellipsisBeforePunct; }
      else if ('([{«“"\'‘‹/\t\n'.includes(q)) continue;
      if (setting === 'keep') continue;
      const target = SPACES[setting];
      if (text.slice(j, i) !== target) add(j, i, target, 'high');
    }

    // ---------- espace manquante après la ponctuation
    if (S.spaceAfterPunct) {
      for (const m of text.matchAll(/(?<=[\p{L}\d»"”)])([!?;…]+|\.\.\.|:)(?=\p{L})/gu)) {
        if (m[1] === ':' && isDigit(text[m.index - 1])) continue;
        add(m.index + m[1].length, m.index + m[1].length, ' ', 'after');
      }
      for (const m of text.matchAll(/(?<=\p{Ll}\p{Ll})\.(?=\p{Lu}\p{Ll})/gu)) add(m.index + 1, m.index + 1, ' ', 'after');
    }

    // ---------- tiret en début de paragraphe : dialogue ou liste
    let dlgEnd = -1;
    {
      const m = /^[   ]*(--|[-–—•])[   ]*/.exec(text);
      if (m && m[0].length < n) {
        const nextc = text[m[0].length];
        const mdList = info.markdown && (m[1] === '-' || m[1] === '•');
        if ((isLetter(nextc) || isDigit(nextc) || '«"“….'.includes(nextc)) && !mdList) {
          dlgEnd = m[0].length;
          const s = m[0].indexOf(m[1]);
          const looksList = t => t != null && /^[   ]*(--|[-–—•])/.test(t) && !/[.!?…»"]\s*$/.test(t) && t.length < 90;
          const isList = m[1] === '•' || (looksList(text) && (looksList(info.prevText) || looksList(info.nextText)));
          if (isList) {
            if (S.listDash !== 'off' && m[1] !== '•') {
              const D = S.listDash === 'em' ? '—' : '–';
              add(s, m[0].length, D + ' ', 'list', { doubt: true, msg: 'Élément de liste ou réplique ?' });
            }
          } else if (S.dialogueDash !== 'off') {
            const D = S.dialogueDash === 'em' ? '—' : '–';
            add(s, m[0].length, D + SPACES[S.dialogueSpace], 'dialogue');
          }
        }
      }
    }

    // ---------- tirets au milieu du paragraphe : incises, séparation, changement de réplique
    if (S.inciseDash !== 'off' || S.separatorDash !== 'off') {
      const all = [...text.matchAll(/([   ]+)(--|[-–—])([   ]+)/g)].filter(m => m.index >= dlgEnd && m.index + m[0].length < n);
      const D = S.inciseDash === 'em' ? '—' : '–';
      const sp = SPACES[S.inciseSpace];
      let count = 0, last = 0;
      for (const m of all) {
        const s = m.index, e = s + m[0].length;
        let k = s; while (k > 0 && isWS(text[k - 1])) k--;
        if (k === 0) continue;
        const q = text[k - 1];
        if (/[.!?…]/.test(text.slice(last, s))) count = 0;
        last = e;
        if (/[.!?…]/.test(q) || (q === '»' && /[.!?…]/.test(text[k - 3] || ''))) {
          if (S.dialogueDash === 'off') continue;
          const Dd = S.dialogueDash === 'em' ? '—' : '–';
          add(s, e, ' ' + Dd + SPACES[S.dialogueSpace], 'dialogue', { doubt: true, msg: 'Tiret après une fin de phrase : changement de réplique ?' });
          continue;
        }
        if (all.length === 1 && n < 70 && !/[.!?…]$/.test(text.trim()) && S.separatorDash !== 'off') {
          add(s, e, ' ' + (S.separatorDash === 'em' ? '—' : '–') + ' ', 'separator');
          continue;
        }
        if (S.inciseDash === 'off') continue;
        count++;
        add(s, e, count % 2 === 1 ? ' ' + D + sp : sp + D + ' ', 'incise');
      }
    }

    // ---------- répliques interrompues
    if (S.doubleHyphen !== 'off') {
      const rep = S.doubleHyphen === 'ellipsis' ? ELL : '—';
      for (const m of text.matchAll(/(?<=[\p{L},])(--|[—–])(?=$|[   "»”’'!?.)])/gu)) {
        if (m[1] === '--') add(m.index, m.index + 2, rep, 'interrupted');
        else if (S.doubleHyphen === 'ellipsis')
          add(m.index, m.index + 1, rep, 'interrupted', { doubt: true, msg: 'Tiret collé en fin de mot : réplique interrompue ?' });
      }
    }

    // ---------- intervalles
    if (S.intervalDash) {
      for (const m of text.matchAll(/(?<![\d\p{L}-])(\d{4})-(\d{4})(?![\d-])/gu))
        if (+m[2] > +m[1]) add(m.index + 4, m.index + 5, '–', 'interval');
      for (const m of text.matchAll(/\b(pp?\.[   ]?\d+)-(\d+)\b/g))
        add(m.index + m[1].length, m.index + m[1].length + 1, '–', 'interval');
    }

    // ---------- ordinaux
    if (S.ordinals || S.ordinalSup) {
      const re = /(?<![\p{L}\d])(\d+|[IVX]+)(ières|ière|ères|ère|eres|ere|res|re|ers|er|ièmes|ième|iemes|ieme|èmes|ème|emes|eme|ès|è|es|e|ndes|nde|nds|nd)(?![\p{L}\d])/gu;
      for (const m of text.matchAll(re)) {
        const num = m[1], suf = m[2], roman = /^[IVX]+$/.test(num);
        let ns, doubt = false, msg = null;
        if (/^(i?è|e)res$|^res$/.test(suf)) ns = 'res';
        else if (/^(i?è|e)re$|^re$/.test(suf)) ns = 're';
        else if (suf === 'er' || suf === 'ers') ns = suf;
        else if (/^nd/.test(suf)) ns = suf.replace('n', '');
        else ns = /s$/.test(suf) ? 'es' : 'e';
        if ((num === '1' || num === 'I') && (ns === 'e' || ns === 'es')) { ns = ns === 'e' ? 'er' : 'ers'; doubt = true; msg = 'Premier ou première ?'; }
        if (roman && num !== 'I' && (ns === 'er' || ns === 're' || ns === 'ers' || ns === 'res')) continue;
        if (!S.ordinals) ns = suf;
        const rep = num + ns, s = m.index, e = s + m[0].length;
        let sup = null;
        if (S.ordinalSup && info.canSup && (!allSup(s + num.length, e) || rep !== m[0])) sup = [num.length, rep.length];
        if (rep !== m[0] || sup) add(s, e, rep, 'ordinal', { sup, doubt, msg });
      }
    }

    // ---------- numéro
    if (S.numero && info.canSup) {
      for (const m of text.matchAll(/(?<![\p{L}\d])([nN])([°º]|o)(?=[   ]?\d)/gu)) {
        if (m[2] === 'o' && allSup(m.index + 1, m.index + 2)) continue;
        if (m[2] === 'o' && !/[   ]/.test(text[m.index + 2])) continue;
        add(m.index, m.index + 2, m[1] + 'o', 'numero', { sup: [1, 2] });
      }
    }

    // ---------- abréviations
    if (S.mrToM) for (const m of text.matchAll(/\bMr\.?(?=[   ]+\p{Lu})/gu)) add(m.index, m.index + m[0].length, 'M.', 'abbrev');
    for (const m of text.matchAll(/\b(Mmes|Mme|Mlles|Mlle|Drs|Dr)(\.?)(?=[   ]+\p{Lu})/gu)) {
      const s = m.index, w = m[1], e = s + m[0].length;
      const sup = (S.abbrevSup && info.canSup && !allSup(s + 1, s + w.length)) ? [1, w.length] : null;
      if (sup || m[2]) add(s, e, w, 'abbrev', { sup });
    }

    // ---------- insécables : noms de personnes
    if (S.nbspAbbrev) {
      for (const m of text.matchAll(/(?<![\p{L}\d])(M\.|MM\.|Mr\.?|Mmes|Mme|Mlles|Mlle|Drs|Dr\.?|Me|Pr)( )(?=\p{Lu})/gu))
        add(m.index + m[1].length, m.index + m[1].length + 1, NBSP, 'names');
    }
    if (S.initials) {
      for (const m of text.matchAll(/(?<![\p{L}\d.])(\p{Lu}\.(?:-?\p{Lu}\.)*)( )(?=\p{Lu}\p{Ll})/gu)) {
        if (prot[m.index]) continue;
        if (/[.!?…]\s*$/.test(text.slice(0, m.index)) || m.index === 0) { if (m[1].length === 2 && m[1] === 'A.') continue; }
        const single = m[1].length === 2;
        if (single && RE_LETTER_LABEL.test(text.slice(Math.max(0, m.index - 16), m.index))) continue;
        const nextw = (/^\p{L}+/u.exec(text.slice(m.index + m[0].length)) || [''])[0];
        add(m.index + m[1].length, m.index + m[1].length + 1, NBSP, 'names',
          single && SENTENCE_WORDS.has(nextw) ? { doubt: true, msg: 'Initiale ou fin de phrase ?' } : {});
      }
    }
    if (S.particles) {
      for (const m of text.matchAll(/(?<=(?:\p{Lu}[\p{L}-]*|M\.|Mme|Mlle)[  ])(de|du|des|von|van|der|di|da|del|della|dos|das)( )(?=\p{Lu}\p{Ll})/gu))
        add(m.index + m[1].length, m.index + m[1].length + 1, NBSP, 'names');
      for (const m of text.matchAll(/(?<=(?:\p{Lu}[\p{L}-]*|M\.|Mme|Mlle)[  ])(d[’'])(?=\p{Lu}\p{Ll})/gu)) void m;
    }

    // ---------- nombres décimaux
    if (S.decimalComma) {
      for (const m of text.matchAll(/(?<![\d.,\p{L}])(\d+)\.(\d{1,2}|\d{4,})(?![\d.]|\p{L})/gu))
        add(m.index + m[1].length, m.index + m[1].length + 1, ',', 'decimal', { doubt: true, msg: 'Point décimal anglais ?' });
    }
    if (S.decimalTriads && S.thousands !== 'off') {
      const sep = SPACES[S.thousands];
      for (const m of text.matchAll(/(?<=\d,)(\d{4,})(?![\d])/g)) {
        const g = m[1].replace(/(\d{3})(?=\d)/g, '$1' + sep);
        add(m.index, m.index + m[1].length, g, 'decimal');
      }
    }

    // ---------- unités et symboles
    if (S.units !== 'off') {
      const sp = SPACES[S.units];
      const re = /(\d)([   ]?)(%|‰|€|\$|£|¥|F|°C|°F|km\/h|km²|m²|m³|km|cm|mm|kg|mg|ml|cl|dl|min|Mo|Go|Ko|To|kW|W|V|m|g|l|L|h|s|t)(?![\p{L}\d'’])/gu;
      for (const m of text.matchAll(re)) {
        const s = m.index + 1, e = s + m[2].length;
        if (m[3] === 'F' && !m[2]) continue;
        if (m[2] !== sp) add(s, e, sp, 'units');
      }
    }

    // ---------- milliers
    if (S.thousands !== 'off') {
      const sep = SPACES[S.thousands];
      const group = d => d.replace(/\B(?=(\d{3})+$)/g, sep);
      const min = S.thousands4 ? 4 : 5;
      for (const m of text.matchAll(/(?<![\p{L}\d.,  '’\/#-])(\d{4,9})(?![\d\p{L}]|[.,]\d|[   ]\d{3}(?!\d))/gu)) {
        const d = m[1];
        if (d.length < min) continue;
        let o = {};
        if (d.length === 5) o = { doubt: true, msg: 'Nombre ou code (code postal, référence) ?' };
        if (d.length === 4) { if (+d >= 1000 && +d <= 2099) o = { doubt: true, msg: 'Nombre ou année ?' }; }
        add(m.index, m.index + d.length, group(d), 'thousands', o);
      }
      for (const m of text.matchAll(/(?<![\p{L}\d.,])(\d{1,3})((?:[   ]\d{3})+)(?![\d]|[.,]\d)/gu)) {
        const s = m.index + m[1].length;
        for (let k = 0; k < m[2].length; k += 4) add(s + k, s + k + 1, sep, 'thousands');
      }
    }

    // ---------- insécables : nom + chiffre, nombre + nom, mois + année, chiffres romains
    if (S.nounNumber !== 'off') {
      const sp = SPACES[S.nounNumber];
      for (const m of text.matchAll(RE_NOUN_NUM)) add(m.index + m[1].length, m.index + m[1].length + 1, sp, 'nounnum');
      for (const m of text.matchAll(/(?<![\p{L}\d])([nN][°º])(?=\d)/gu)) add(m.index + 2, m.index + 2, sp, 'nounnum');
      for (const m of text.matchAll(RE_ABBR_NUM)) add(m.index + m[1].length, m.index + m[1].length, sp, 'nounnum');
    }
    if (S.romanNames) {
      for (const m of text.matchAll(/(?<=\p{Lu}\p{Ll}+)( )(?=(?:[IVX]{2,}|I(?:er|re))(?![\p{L}\d]))/gu)) add(m.index, m.index + 1, NBSP, 'nounnum');
    }
    if (S.monthYear !== 'off') {
      const sp = SPACES[S.monthYear];
      for (const m of text.matchAll(RE_MONTH_YEAR)) add(m.index + m[1].length, m.index + m[1].length + 1, sp, 'nounnum');
    }
    if (S.numberNoun !== 'off') {
      const sp = SPACES[S.numberNoun];
      for (const m of text.matchAll(/(?<![\p{L}\d.,:\/-])(\d+(?:[   ]\d{3})*(?:,\d+)?|\d+(?:er|re|e|es)?)( )(?=\p{Ll})/gu)) {
        const d = m[1].replace(/\D/g, '');
        if (/^\d{4}$/.test(m[1]) && +d >= 1000 && +d <= 2099) continue;
        const w = (/^\p{Ll}+/u.exec(text.slice(m.index + m[0].length)) || [''])[0];
        if (STOPWORDS.has(w)) continue;
        if (w === 'x' && isDigit(text.slice(m.index + m[0].length + 1).trimStart()[0])) continue;   // 10 x 20 : voir « multiply »
        add(m.index + m[1].length, m.index + m[1].length + 1, sp, 'numnoun');
      }
    }

    // ---------- ligatures
    if (S.ligatures) {
      for (const m of text.matchAll(/\p{L}+/gu)) {
        const w = m[0], low = w.toLowerCase();
        for (const stem of OE_STEMS) {
          const k = low.indexOf(stem);
          if (k < 0) continue;
          const o = k + stem.indexOf('oe');
          add(m.index + o, m.index + o + 2, w[o] === 'O' ? 'Œ' : 'œ', 'ligature');
          break;
        }
        if (AE_WORDS[low]) { const o = low.indexOf('ae'); add(m.index + o, m.index + o + 2, w[o] === 'A' ? 'Æ' : 'æ', 'ligature'); }
      }
    }

    // ---------- majuscules accentuées
    if (S.accentCaps) {
      for (const m of text.matchAll(/(?<![\p{L}\d])(\p{Lu}\p{Ll}*)(?![\p{L}\d])/gu)) {
        const w = m[1];
        if (CAPS[w]) { if (w === 'Ca' && !sentenceStart(text, m.index)) continue; add(m.index, m.index + w.length, CAPS[w], 'caps'); }
        else if (CAPS_DOUBT[w]) add(m.index, m.index + w.length, CAPS_DOUBT[w], 'caps', { doubt: true, msg: 'Mot français ou étranger ?' });
      }
      for (const m of text.matchAll(/(?<![\p{L}\d'’])A(?=[   ]+(\p{L}+|\d))/gu)) {
        if (!sentenceStart(text, m.index)) continue;
        const nextw = m[1];
        if (nextw.length > 1 && nextw === nextw.toUpperCase()) continue;
        add(m.index, m.index + 1, 'À', 'caps');
      }
    }

    // ---------- signe de multiplication : 10 x 20 → 10 × 20
    if (S.multiply) {
      for (const m of text.matchAll(RE_MULT)) {
        const s = m.index + m[1].length, e = m.index + m[0].length;
        const spaced = !!m[2] && !!m[3];
        add(s, e, NBSP + '×' + NBSP, 'multiply', spaced ? {} : { doubt: true, msg: 'Signe de multiplication ?' });
      }
    }

    // ---------- signe moins : -5 °C → −5 °C
    if (S.minusSign) {
      for (const m of text.matchAll(RE_MINUS)) {
        if (m.index < Math.max(dlgEnd, 1) && /^[\s(\[=]*$/.test(text.slice(0, m.index))) continue;
        let k = m.index; while (k > 0 && isWS(text[k - 1])) k--;
        add(m.index, m.index + 1, '−', 'minus', isDigit(text[k - 1]) ? { doubt: true, msg: 'Signe moins ou intervalle ?' } : {});
      }
    }

    // ---------- espaces en trop
    if (S.lowPunct) {
      for (const m of text.matchAll(/(?<=[^    (\[])([    ]+)([,)\]])/g)) add(m.index, m.index + m[1].length, '', 'low');
      for (const m of text.matchAll(/(?<=[\p{L}\d»”"')\]])([    ]+)\.(?![.\p{L}\d])/gu)) add(m.index, m.index + m[1].length, '', 'low');
      for (const m of text.matchAll(/([(\[])([    ]+)(?=\S)/g)) add(m.index + 1, m.index + 1 + m[2].length, '', 'low');
    }
    if (S.spaceBeforeEllipsis) {
      for (const m of text.matchAll(/(?<=\p{L})([    ]+)(?=…|\.\.\.)/gu))
        add(m.index, m.index + m[1].length, '', 'low', { doubt: true, msg: 'Espace avant les points de suspension' });
    }
    if (S.spaceAfterComma) for (const m of text.matchAll(/(?<=\p{L}),(?=\p{L})/gu)) add(m.index + 1, m.index + 1, ' ', 'comma');

    if (S.trailingSpaces) { const m = /[    ]+$/.exec(text); if (m && m.index > 0) add(m.index, n, '', 'trailing'); }
    if (S.collapseSpaces) {
      for (const m of text.matchAll(/[    ]{2,}/g)) {
        if (m.index === 0) continue;
        const special = [...m[0]].find(c => c !== ' ');
        add(m.index, m.index + m[0].length, special || ' ', 'spaces');
      }
    }
    if (S.strayNbsp) for (const e of strayEdits(text, S, info)) add(e.start, e.end, ' ', 'stray', e.o);
    return resolve(out);
  }

  /* Insécables et fines injustifiées. Pour savoir si une insécable est voulue, on analyse le même
   * paragraphe avec des espaces normales : si une règle y remettrait une insécable, on la garde.
   * Les réglages « ne pas toucher » sont activés pour cette question : une insécable admise par
   * l'usage n'est jamais signalée, même si le préréglage ne la réclame pas. */
  function strayEdits(text, S, info) {
    const cand = [];
    for (let i = 1; i < text.length - 1; i++) {
      const c = text[i];
      if (c === ' ' || !isWS(c)) continue;
      const p = text[i - 1], q = text[i + 1];
      if (!(isLetter(p) || isDigit(p) || '.,!?…»”")]'.includes(p)) || !(isLetter(q) || isDigit(q) || '«“"(['.includes(q))) continue;
      if (isDigit(p) && isDigit(q)) continue;
      const before = text.slice(Math.max(0, i - 24), i);
      if (/(?<!\p{L})\p{Lu}\.$/u.test(before) && /^\p{Lu}\./u.test(text.slice(i + 1, i + 3))) continue;   // J. R. R. Tolkien
      const w = /(?<!\p{L})(\p{Ll}{3,})\.$/u.exec(before);
      const sure = !!w && !ABBREVS.has(w[1]) && (/\p{Lu}/u.test(q) || '«“"(['.includes(q));
      cand.push({ start: i, end: i + 1, o: sure ? {} : { doubt: true, msg: 'Espace insécable ou fine inutile ici ?' } });
    }
    if (!cand.length) return cand;
    const chars = text.split('');
    for (const e of cand) chars[e.start] = ' ';
    const S2 = Object.assign({}, S, { strayNbsp: false, nbspAbbrev: true, initials: true, particles: true, romanNames: true, coords: true });
    for (const k of ['nounNumber', 'numberNoun', 'monthYear', 'units', 'phone', 'thousands', 'hours']) if (S2[k] === 'off') S2[k] = 'nbsp';
    const wanted = analyzeParagraph(chars.join(''), S2, info).filter(e => e.rep.includes(NBSP) || e.rep.includes(THIN));
    return cand.filter(c => !wanted.some(e => e.start < c.end && c.start < e.end));
  }

  function sentenceStart(text, i) {
    let k = i;
    while (k > 0 && (isWS(text[k - 1]) || '«"“—–-(\'’'.includes(text[k - 1]))) k--;
    return k === 0 || /[.!?…]/.test(text[k - 1]);
  }

  function resolve(list) {
    const kept = [];
    for (const e of list) {
      let ok = true;
      for (const k of kept) {
        const a = e.start, b = e.end, c = k.start, d = k.end;
        if (b > a && d > c) { if (a < d && c < b) { ok = false; break; } }
        else if (b === a && d > c) { if (c < a && a < d) { ok = false; break; } }
        else if (d === c && b > a) { if (a < c && c < b) { ok = false; break; } }
        else if (a === c) { ok = false; break; }
      }
      if (ok) kept.push(e);
    }
    kept.sort((x, y) => x.start - y.start || (x.end - x.start) - (y.end - y.start));
    return kept;
  }

  function applyText(text, edits) {
    const sorted = edits.slice().sort((x, y) => y.start - x.start || (y.end - y.start) - (x.end - x.start));
    for (const e of sorted) text = text.slice(0, e.start) + e.rep + text.slice(e.end);
    return text;
  }

  /* ------------------------------------------------------------------ */
  /*  Différence entre deux versions d'un paragraphe (modifs manuelles)  */
  /* ------------------------------------------------------------------ */
  // Renvoie { edits (relatives à a), map (pour chaque caractère de b : indice d'origine dans a, ou -1) }
  function diff(a, b) {
    const tok = s => s.match(/[    ]+|[\p{L}\p{N}]+|[\s\S]/gu) || [];
    const A = tok(a), B = tok(b);
    let p = 0; while (p < A.length && p < B.length && A[p] === B[p]) p++;
    let sA = A.length, sB = B.length; while (sA > p && sB > p && A[sA - 1] === B[sB - 1]) { sA--; sB--; }
    const ops = []; // [type, tokenA?, tokenB?]
    for (let i = 0; i < p; i++) ops.push(['=', A[i]]);
    const mA = A.slice(p, sA), mB = B.slice(p, sB);
    if (mA.length * mB.length > 4e6) { mA.forEach(t => ops.push(['-', t])); mB.forEach(t => ops.push(['+', t])); }
    else {
      const R = mA.length, C = mB.length, L = new Uint32Array((R + 1) * (C + 1));
      for (let i = R - 1; i >= 0; i--) for (let j = C - 1; j >= 0; j--)
        L[i * (C + 1) + j] = mA[i] === mB[j] ? L[(i + 1) * (C + 1) + j + 1] + 1 : Math.max(L[(i + 1) * (C + 1) + j], L[i * (C + 1) + j + 1]);
      let i = 0, j = 0;
      while (i < R || j < C) {
        if (i < R && j < C && mA[i] === mB[j]) { ops.push(['=', mA[i]]); i++; j++; }
        else if (j < C && (i >= R || L[i * (C + 1) + j + 1] >= L[(i + 1) * (C + 1) + j])) { ops.push(['+', mB[j]]); j++; }
        else { ops.push(['-', mA[i]]); i++; }
      }
    }
    for (let i = sA; i < A.length; i++) ops.push(['=', A[i]]);
    const edits = [], map = [];
    let ia = 0, cur = null;
    const flush = () => { if (cur) { edits.push(cur); cur = null; } };
    for (const [t, s] of ops) {
      if (t === '=') { flush(); for (let k = 0; k < s.length; k++) map.push(ia + k); ia += s.length; }
      else if (t === '-') { if (!cur) cur = { start: ia, end: ia, rep: '' }; cur.end = ia + s.length; ia += s.length; }
      else { if (!cur) cur = { start: ia, end: ia, rep: '' }; cur.rep += s; for (let k = 0; k < s.length; k++) map.push(-1); }
    }
    flush();
    return { edits, map };
  }

  /* ------------------------------------------------------------------ */
  /*  DOCX                                                               */
  /* ------------------------------------------------------------------ */
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const XMLNS = 'http://www.w3.org/XML/1998/namespace';
  const RPR_AFTER = ['rtl', 'cs', 'em', 'lang', 'eastAsianLayout', 'specVanish', 'oMath', 'rPrChange'];

  const wChild = (el, name) => { for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.namespaceURI === W && c.localName === name) return c; return null; };
  const wAttr = (el, name) => el.getAttributeNS(W, name) || el.getAttribute('w:' + name);
  function runSup(r) { if (!r) return false; const p = wChild(r, 'rPr'); const v = p && wChild(p, 'vertAlign'); return !!(v && wAttr(v, 'val') === 'superscript'); }
  function runLang(r) { if (!r) return null; const p = wChild(r, 'rPr'); const l = p && wChild(p, 'lang'); return l ? wAttr(l, 'val') : null; }
  function preserve(t) { t.setAttributeNS(XMLNS, 'xml:space', 'preserve'); }
  function hasAncestor(el, local) { for (let p = el.parentNode; p && p.nodeType === 1; p = p.parentNode) if (p.localName === local) return true; return false; }

  function collectSegments(p) {
    const segs = []; let pos = 0;
    const push = s => { s.start = pos; s.len = s.text.length; pos += s.len; segs.push(s); };
    (function walk(node, run) {
      for (let ch = node.firstChild; ch; ch = ch.nextSibling) {
        if (ch.nodeType !== 1) continue;
        const ln = ch.localName;
        if (ln === 'Fallback') continue;
        if (ch.namespaceURI === W) {
          if (ln === 'p' || ln === 'pPr' || ln === 'rPr' || ln === 'del' || ln === 'moveFrom' || ln === 'instrText') continue;
          if (ln === 'r') { walk(ch, ch); continue; }
          if (ln === 't') { push({ node: ch, run, text: ch.textContent, edit: true, sup: runSup(run), lang: runLang(run) }); continue; }
          if (ln === 'tab' || ln === 'ptab') { if (run) push({ text: '\t', edit: false }); continue; }
          if (ln === 'br' || ln === 'cr') { push({ text: '\n', edit: false }); continue; }
          if (ln === 'noBreakHyphen') { push({ text: '‑', edit: false }); continue; }
          if (ln === 'footnoteReference' || ln === 'endnoteReference' || ln === 'sym') { push({ text: '￼', edit: false }); continue; }
          if (ln === 'drawing' || ln === 'pict' || ln === 'object') continue;
        }
        walk(ch, run);
      }
    })(p, null);
    return segs;
  }

  function splitRun(t, off) {
    const r = t.parentNode, doc = t.ownerDocument;
    const r2 = doc.createElementNS(W, 'w:r');
    const rPr = wChild(r, 'rPr');
    if (rPr) r2.appendChild(rPr.cloneNode(true));
    const t2 = doc.createElementNS(W, 'w:t'); preserve(t2);
    const txt = t.textContent;
    t2.textContent = txt.slice(off);
    r2.appendChild(t2);
    let nx = t.nextSibling;
    while (nx) { const after = nx.nextSibling; r2.appendChild(nx); nx = after; }
    t.textContent = txt.slice(0, off); preserve(t);
    r.parentNode.insertBefore(r2, r.nextSibling);
    return t2;
  }

  function setSuperscript(r) {
    const doc = r.ownerDocument;
    let rPr = wChild(r, 'rPr');
    if (!rPr) { rPr = doc.createElementNS(W, 'w:rPr'); r.insertBefore(rPr, r.firstChild); }
    const old = wChild(rPr, 'vertAlign'); if (old) rPr.removeChild(old);
    const v = doc.createElementNS(W, 'w:vertAlign'); v.setAttributeNS(W, 'w:val', 'superscript');
    let ref = null;
    for (let c = rPr.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && RPR_AFTER.includes(c.localName)) { ref = c; break; }
    rPr.insertBefore(v, ref);
  }

  function setNodeText(n, t) {
    if (n.nodeType === 3) { n.data = t; n.nodeValue = t; }
    else { n.textContent = t; preserve(n); }
  }
  function docxSup(target, a, b) {
    const mid = splitRun(target.node, a);
    splitRun(mid, b - a);
    setSuperscript(mid.parentNode);
  }
  function applyToSegments(segs, edits, supFn) {
    supFn = supFn || docxSup;
    const sorted = edits.slice().sort((x, y) => y.start - x.start || (y.end - y.start) - (x.end - x.start));
    let done = 0;
    for (const e of sorted) {
      let target = null, off = 0;
      if (e.end > e.start) {
        const over = segs.filter(s => s.start < e.end && s.start + s.len > e.start);
        if (!over.length || over.some(s => !s.edit)) continue;
        for (let k = over.length - 1; k >= 1; k--) {
          const s = over[k];
          const a = Math.max(e.start, s.start) - s.start, b = Math.min(e.end, s.start + s.len) - s.start;
          s.text = s.text.slice(0, a) + s.text.slice(b);
          setNodeText(s.node, s.text);
        }
        target = over[0];
        off = e.start - target.start;
        const b = Math.min(e.end, target.start + target.len) - target.start;
        target.text = target.text.slice(0, off) + e.rep + target.text.slice(b);
      } else {
        const prev = segs.find(s => s.edit && s.start < e.start && s.start + s.len === e.start);
        const cont = segs.find(s => s.start <= e.start && e.start < s.start + s.len);
        if (prev) target = prev; else if (cont && cont.edit) target = cont;
        else if (e.start === 0) target = segs.find(s => s.edit);
        if (!target) continue;
        off = e.start - target.start;
        target.text = target.text.slice(0, off) + e.rep + target.text.slice(off);
      }
      setNodeText(target.node, target.text);
      if (e.sup && e.sup[1] > e.sup[0] && supFn !== 'none') {
        supFn(target, off + e.sup[0], off + e.sup[1]);
        target.text = target.node.nodeType === 3 ? target.node.data : target.node.textContent;
      }
      done++;
    }
    return done;
  }

  const DOCX_PARTS = /^word\/(document|footnotes|endnotes|header\d*|footer\d*)\.xml$/;

  async function loadDocx(buffer, env) {
    const zip = await env.JSZip.loadAsync(buffer);
    const parts = [];
    const names = Object.keys(zip.files).filter(n => DOCX_PARTS.test(n))
      .sort((a, b) => (a === 'word/document.xml' ? -1 : b === 'word/document.xml' ? 1 : a.localeCompare(b)));
    for (const name of names) {
      const xml = await zip.file(name).async('string');
      const doc = env.parse(xml);
      const paragraphs = [];
      const ps = doc.getElementsByTagNameNS(W, 'p');
      for (let i = 0; i < ps.length; i++) {
        const p = ps[i];
        if (hasAncestor(p, 'Fallback')) continue;
        const segs = collectSegments(p);
        if (!segs.some(s => s.edit)) continue;
        paragraphs.push({ el: p, segs, text: segs.map(s => s.text).join(''), part: name, recollect: () => collectSegments(p) });
      }
      parts.push({ name, doc, paragraphs, decl: /^<\?xml[^>]*\?>/.exec(xml) });
    }
    return { kind: 'docx', zip, parts };
  }

  async function saveDocx(model, env) {
    for (const part of model.parts) {
      let xml = env.serialize(part.doc);
      if (!/^<\?xml/.test(xml)) xml = (part.decl ? part.decl[0] : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>') + '\r\n' + xml;
      model.zip.file(part.name, xml);
    }
    return model.zip.generateAsync({ type: env.outType || 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ------------------------------------------------------------------ */
  /*  Formats XML : ODT (LibreOffice), XLIFF (outils de TAO), IDML        */
  /* ------------------------------------------------------------------ */
  const TNS = 'urn:oasis:names:tc:opendocument:xmlns:text:1.0';
  const STNS = 'urn:oasis:names:tc:opendocument:xmlns:style:1.0';
  const ONS = 'urn:oasis:names:tc:opendocument:xmlns:office:1.0';

  function segList() {
    const segs = []; let pos = 0;
    const push = s => { s.start = pos; s.len = s.text.length; pos += s.len; segs.push(s); };
    const pushText = n => push({ node: n, text: n.data, edit: true, sup: false, lang: null });
    const pushFixed = t => push({ text: t, edit: false });
    return { segs, push, pushText, pushFixed };
  }
  function paraOf(el, segsFn, extra) {
    const segs = segsFn();
    return Object.assign({ el, segs, text: segs.map(x => x.text).join(''), recollect: segsFn }, extra || {});
  }
  const elementsByLocal = (doc, name) => Array.from(doc.getElementsByTagName('*')).filter(e => e.localName === name);

  // ---- ODT
  const ODT_DESCEND = new Set(['span', 'a', 'meta', 'ruby', 'ruby-base']);
  function odtNormalize(doc) {
    for (const sp of Array.from(doc.getElementsByTagNameNS(TNS, 's'))) {
      const c = parseInt(sp.getAttributeNS(TNS, 'c') || sp.getAttribute('text:c') || '1', 10) || 1;
      sp.parentNode.replaceChild(doc.createTextNode(' '.repeat(c)), sp);
    }
  }
  function odtSegments(p) {
    const L = segList();
    (function walk(node) {
      for (let c = node.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { if (c.data) L.pushText(c); continue; }
        if (c.nodeType !== 1) continue;
        if (c.namespaceURI === TNS) {
          const ln = c.localName;
          if (ln === 'tab') L.pushFixed('\t');
          else if (ln === 'line-break') L.pushFixed('\n');
          else if (ODT_DESCEND.has(ln)) walk(c);
          else if (ln === 'p' || ln === 'h' || ln === 'list') continue;
          else if (ln === 'note') L.pushFixed('￼');
          else if (c.textContent) L.pushFixed(c.textContent);   // champs (date, numéro de page…) : intouchables
        }
      }
    })(p);
    return L.segs;
  }
  // réencode les espaces que LibreOffice réduirait (début, fin, espaces consécutives)
  function odtEncodeSpaces(p) {
    const doc = p.ownerDocument;
    const texts = [];
    (function walk(node) {
      for (let c = node.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) texts.push(c);
        else if (c.nodeType === 1 && c.namespaceURI === TNS && ODT_DESCEND.has(c.localName)) walk(c);
      }
    })(p);
    const all = texts.map(t => t.data).join('');
    let k = 0;
    for (const t of texts) {
      const str = t.data, frag = [];
      let buf = '', i = 0;
      while (i < str.length) {
        const g = k + i;
        if (str[i] === ' ' && (g === 0 || all[g - 1] === ' ' || g === all.length - 1)) {
          let n = 0; while (i + n < str.length && str[i + n] === ' ') n++;
          if (buf) { frag.push(doc.createTextNode(buf)); buf = ''; }
          const sp = doc.createElementNS(TNS, 'text:s'); if (n > 1) sp.setAttributeNS(TNS, 'text:c', String(n));
          frag.push(sp); i += n;
        } else { buf += str[i]; i++; }
      }
      k += str.length;
      if (frag.length) { if (buf) frag.push(doc.createTextNode(buf)); for (const f of frag) t.parentNode.insertBefore(f, t); t.parentNode.removeChild(t); }
    }
  }
  function odtEnsureSupStyle(doc) {
    if (doc.__proteSup) return;
    let auto = doc.getElementsByTagNameNS(ONS, 'automatic-styles')[0];
    const root = doc.documentElement;
    if (!auto) { auto = doc.createElementNS(ONS, 'office:automatic-styles'); const body = doc.getElementsByTagNameNS(ONS, 'body')[0]; root.insertBefore(auto, body || null); }
    const st = doc.createElementNS(STNS, 'style:style');
    st.setAttributeNS(STNS, 'style:name', 'ProteExposant'); st.setAttributeNS(STNS, 'style:family', 'text');
    const tp = doc.createElementNS(STNS, 'style:text-properties'); tp.setAttributeNS(STNS, 'style:text-position', 'super 58%');
    st.appendChild(tp); auto.appendChild(st); doc.__proteSup = true;
  }
  function odtSup(target, a, b) {
    const t = target.node, doc = t.ownerDocument;
    odtEnsureSupStyle(doc);
    const mid = t.splitText(a); mid.splitText(b - a);
    const span = doc.createElementNS(TNS, 'text:span'); span.setAttributeNS(TNS, 'text:style-name', 'ProteExposant');
    mid.parentNode.insertBefore(span, mid); span.appendChild(mid);
  }
  async function loadOdt(buffer, env) {
    const zip = await env.JSZip.loadAsync(buffer);
    const xml = await zip.file('content.xml').async('string');
    const doc = env.parse(xml);
    odtNormalize(doc);
    const paragraphs = [];
    for (const name of ['p', 'h']) for (const el of Array.from(doc.getElementsByTagNameNS(TNS, name))) paragraphs.push(el);
    // ordre du document
    const order = new Map(); let k = 0; (function walk(n) { for (let c = n.firstChild; c; c = c.nextSibling) if (c.nodeType === 1) { order.set(c, k++); walk(c); } })(doc);
    paragraphs.sort((x, y) => order.get(x) - order.get(y));
    const paras = paragraphs.map(el => paraOf(el, () => odtSegments(el), { supFn: odtSup })).filter(p => p.segs.some(s => s.edit));
    return { kind: 'odt', zip, parts: [{ name: 'content.xml', doc, paragraphs: paras, decl: /^<\?xml[^>]*\?>/.exec(xml) }] };
  }

  // ---- XLIFF (1.2, 2.x, SDLXLIFF de Trados, MQXLIFF de memoQ) : seules les cibles (<target>) sont corrigées
  const XLIFF_CODES = new Set(['x', 'bx', 'ex', 'ph', 'bpt', 'ept', 'it', 'sc', 'ec', 'cp', 'sm', 'em']);
  function xliffSegments(t) {
    const L = segList();
    (function walk(node) {
      for (let c = node.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { if (c.data) L.pushText(c); }
        else if (c.nodeType === 1) { if (XLIFF_CODES.has(c.localName)) L.pushFixed('￼'); else walk(c); }
      }
    })(t);
    return L.segs;
  }
  function loadXliff(buffer, env) {
    const { text, bom } = decodeText(new Uint8Array(buffer));
    const doc = env.parse(text);
    const targets = elementsByLocal(doc, 'target').filter(t => !hasAncestor(t, 'alt-trans'));
    const paras = targets.map(el => paraOf(el, () => xliffSegments(el), { supFn: 'none' })).filter(p => p.segs.some(s => s.edit));
    return { kind: 'xliff', parts: [{ name: null, doc, paragraphs: paras, decl: /^<\?xml[^>]*\?>/.exec(text) }], bom };
  }

  // ---- IDML (InDesign) : textes des fichiers Stories/*.xml
  function idmlParagraphs(story) {
    const out = [];
    function container(el) {
      let L = segList();
      const flush = () => { if (L.segs.some(s => s.edit)) { const segs = L.segs; out.push({ el, segs, text: segs.map(x => x.text).join(''), supFn: 'none', recollect: () => segs.map(sg => sg.edit ? Object.assign(sg, { text: sg.node.data }) : sg).reduce((acc, sg) => { sg.start = acc.pos; sg.len = sg.text.length; acc.pos += sg.len; acc.list.push(sg); return acc; }, { pos: 0, list: [] }).list }); } L = segList(); };
      (function walk(n) {
        for (let c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType !== 1) continue;
          const ln = c.localName;
          if (ln === 'Content') {
            for (let t = c.firstChild; t; t = t.nextSibling) {
              if (t.nodeType === 3) { if (t.data) L.pushText(t); }
              else if (t.nodeType === 7) L.pushFixed('￼');
            }
          } else if (ln === 'Br') flush();
          else if (ln === 'Footnote' || ln === 'Note' || ln === 'Cell') { L.pushFixed('￼'); container(c); }
          else if (ln === 'Properties' || ln === 'XMLAttribute') continue;
          else if (ln === 'Change' && /Deleted/i.test(c.getAttribute('ChangeType') || '')) continue;
          else walk(c);
        }
      })(el);
      flush();
    }
    container(story);
    return out;
  }
  async function loadIdml(buffer, env) {
    const zip = await env.JSZip.loadAsync(buffer);
    const parts = [];
    for (const name of Object.keys(zip.files).filter(n => /^Stories\/.*\.xml$/i.test(n)).sort()) {
      const xml = await zip.file(name).async('string');
      const doc = env.parse(xml);
      const paragraphs = [];
      for (const st of elementsByLocal(doc, 'Story').filter(e => !e.namespaceURI)) paragraphs.push(...idmlParagraphs(st));
      if (paragraphs.length) parts.push({ name, doc, paragraphs, decl: /^<\?xml[^>]*\?>/.exec(xml) });
    }
    return { kind: 'idml', zip, parts };
  }

  async function saveZipXml(model, env, mime) {
    for (const part of model.parts) {
      if (model.kind === 'odt') part.paragraphs.forEach(p => odtEncodeSpaces(p.el));
      let xml = env.serialize(part.doc);
      if (!/^<\?xml/.test(xml)) xml = (part.decl ? part.decl[0] : '<?xml version="1.0" encoding="UTF-8"?>') + (model.kind === 'docx' ? '\r\n' : '\n') + xml;
      model.zip.file(part.name, xml);
    }
    if (model.zip.file('mimetype')) model.zip.file('mimetype', await model.zip.file('mimetype').async('string'), { compression: 'STORE' });
    return model.zip.generateAsync({ type: env.outType || 'blob', compression: 'DEFLATE', mimeType: mime });
  }

  /* ------------------------------------------------------------------ */
  /*  Texte brut / Markdown                                              */
  /* ------------------------------------------------------------------ */
  function decodeText(bytes) {
    let bom = false;
    if (bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) { bom = true; bytes = bytes.subarray(3); }
    let text, encoding = 'utf-8';
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch (e) { text = new TextDecoder('windows-1252').decode(bytes); encoding = 'windows-1252'; }
    return { text, bom, encoding };
  }

  function loadText(bytes, markdown) {
    const { text, bom, encoding } = decodeText(bytes);
    let fence = false;
    const paragraphs = text.split('\n').map(line => {
      const cr = line.endsWith('\r');
      const body = cr ? line.slice(0, -1) : line;
      const p = { text: body, cr, skip: false };
      if (markdown) {
        if (/^\s*(```|~~~)/.test(body)) { fence = !fence; p.skip = true; }
        else if (fence || /^( {4}|\t)/.test(body)) p.skip = true;
      }
      return p;
    });
    return { kind: markdown ? 'md' : 'txt', paragraphs, bom, encoding };
  }

  /* ------------------------------------------------------------------ */
  /*  API de haut niveau                                                 */
  /* ------------------------------------------------------------------ */
  async function load(fileName, buffer, env) {
    const ext = (fileName.split('.').pop() || '').toLowerCase();
    if (ext === 'docx') return loadDocx(buffer, env);
    if (ext === 'odt') return loadOdt(buffer, env);
    if (ext === 'idml') return loadIdml(buffer, env);
    if (ext === 'xliff' || ext === 'xlf' || ext === 'sdlxliff' || ext === 'mqxliff' || ext === 'mxliff') return loadXliff(buffer, env);
    if (ext === 'txt' || ext === 'md' || ext === 'markdown') return loadText(new Uint8Array(buffer), ext !== 'txt');
    throw new Error('Format non pris en charge : .' + ext + ' (formats acceptés : .docx, .odt, .idml, .xliff, .sdlxliff, .mqxliff, .txt, .md)');
  }

  function paragraphsOf(model) {
    if (model.parts) { const out = []; model.parts.forEach(pt => pt.paragraphs.forEach(p => out.push(p))); return out; }
    return model.paragraphs;
  }

  // base : texte courant du paragraphe (éventuellement modifié à la main) ; map : origine des caractères
  function makeInfo(model, paras, i, base, map) {
    const p = paras[i];
    const info = { canSup: model.kind === 'docx' || model.kind === 'odt', markdown: model.kind === 'md',
      prevText: i > 0 ? (paras[i - 1].base != null ? paras[i - 1].base : paras[i - 1].text) : null,
      nextText: i + 1 < paras.length ? (paras[i + 1].base != null ? paras[i + 1].base : paras[i + 1].text) : null,
      isSup: () => false };
    if (p.segs) {
      const owner = [];
      p.segs.forEach(s => { for (let k = 0; k < s.len; k++) owner.push(s); });
      const o = k => { const j = map ? map[k] : k; return j == null || j < 0 ? null : owner[j]; };
      info.isSup = k => { const s = o(k); return !!(s && s.sup); };
      info.langAt = k => { const s = o(k); return s && s.lang; };
    }
    return info;
  }

  function analyzeOne(model, paras, i, S) {
    const p = paras[i];
    if (p.skip) return [];
    const text = p.base != null ? p.base : p.text;
    return analyzeParagraph(text, S, makeInfo(model, paras, i, text, p.baseMap));
  }

  function analyze(model, S) {
    const paras = paragraphsOf(model);
    return paras.map((p, i) => analyzeOne(model, paras, i, S));
  }

  // bases : textes modifiés à la main (ou null) ; accepted : corrections retenues, relatives à la base
  async function save(model, accepted, env, bases) {
    const paras = paragraphsOf(model);
    if (model.parts) {
      paras.forEach((p, i) => {
        const acc = accepted[i] || [];
        const base = bases && bases[i];
        if (base != null && base !== p.text) {
          applyToSegments(p.segs, diff(p.text, base).edits, p.supFn);
          p.segs = p.recollect();
          const now = p.segs.map(s => s.text).join('');
          if (now === base) { if (acc.length) applyToSegments(p.segs, acc, p.supFn); }
          else applyToSegments(p.segs, diff(now, applyText(base, acc)).edits, p.supFn);
        } else if (acc.length) applyToSegments(p.segs, acc, p.supFn);
      });
      if (model.kind === 'docx') return saveDocx(model, env);
      if (model.kind === 'odt') return saveZipXml(model, env, 'application/vnd.oasis.opendocument.text');
      if (model.kind === 'idml') return saveZipXml(model, env, 'application/vnd.adobe.indesign-idml-package');
      // XLIFF : fichier XML simple
      const part = model.parts[0];
      let xml = env.serialize(part.doc);
      if (!/^<\?xml/.test(xml)) xml = (part.decl ? part.decl[0] : '<?xml version="1.0" encoding="UTF-8"?>') + '\n' + xml;
      const bytes = new TextEncoder().encode(xml);
      if (!model.bom) return bytes;
      const r = new Uint8Array(bytes.length + 3); r.set([0xEF, 0xBB, 0xBF]); r.set(bytes, 3); return r;
    }
    const out = paras.map((p, i) => {
      const base = bases && bases[i] != null ? bases[i] : p.text;
      return applyText(base, accepted[i] || []) + (p.cr ? '\r' : '');
    }).join('\n');
    const bytes = new TextEncoder().encode(out);
    if (!model.bom) return bytes;
    const r = new Uint8Array(bytes.length + 3); r.set([0xEF, 0xBB, 0xBF]); r.set(bytes, 3); return r;
  }

  const API = { SCHEMA, BUILTIN_PRESETS, DEFAULT_PRESET, RULES, analyzeParagraph, analyzeOne, applyText, diff, load, analyze, save, paragraphsOf, NBSP, THIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.Prote = API;
})(typeof self !== 'undefined' ? self : this);

# Consignes pour Claude Code — Fighting Wings Digital

L'utilisateur parle français et n'est pas développeur : expliquer simplement, en français.
L'interface de la page est en anglais (comme Tiger Wings Digital et Warbirds Digital).
**Organisation du dossier (rangée le 15/11/2026, demande de l'utilisateur)** : à la racine, seulement `CLAUDE.md` et `.claude\` ;
`Documents originaux\` = les documents du jeu, jamais modifiés (`ADC\`, `Exemples de mouvement\`, `Régles, aides\`, `Scénarios\`,
`Vassal\`) ; `Application\` = l'application (`src\`, `tools\`, `build\`, `scenarios\`, `README.md`). Dans ce fichier, les chemins
`src/`, `tools/`, `build/`, `scenarios/` sont dans `Application\`, et `ADC\`, `Vassal\`, `Exemples de mouvement\`, `Scénarios\` dans
`Documents originaux\` (les scripts les trouvent par DOCS = dossier voisin « Documents originaux »).
Modifier uniquement `Application/src/` et `Application/tools/`, puis lancer `python tools/build.py` depuis `Application\` ; ne jamais
éditer `build/` à la main.
Après chaque modification, vérifier la page dans le navigateur (config « dist » de .claude/launch.json, port 8822, sert
`Application/build/dist/` ; pas d'erreur dans la console, `window.__twdErrors` vide).
Les documents du jeu, les parties (`scenarios/`) et tout `build/` sont protégés par le droit d'auteur : jamais dans un dépôt public,
SAUF les images de carte et de pions tirées du module Vassal (`build/dist/maps/`, `build/dist/counters/`), dont l'auteur du module
(utilisé aussi par l'auteur lui-même pour les parties PBEM) autorise l'usage (12/12/2026) : seules ces deux images sont suivies par
Git (`.gitignore`). La page construite (`flight-table.html`) elle-même ne contient plus aucune fiche ADC ni aucun scénario en
dur depuis le lot 8 (11/12/2026, voir plus bas) — sinon une personne qui se procure seulement l'application pourrait jouer sans
posséder le jeu ; le joueur lit ses propres PDF dans le navigateur. Les Minibox (`build/dist/boxes/`) et le reste de `build/`
restent quand même hors dépôt (construits depuis `build/data/adc.js`, les documents du jeu et les parties, tous protégés), de
même que les fiches ADC et les parties.
**Git (depuis le 15/11/2026)** : dépôt à la racine, branche `main`, distant https://github.com/xavnl/FightingWings_Digital.git
(lisible sans identifiant : à traiter comme public). `.gitignore` exclut `Documents originaux/`, `Application/build/`,
`Application/scenarios/`. Auteur des commits (config du dépôt) : xavnl, xavnl@users.noreply.github.com. Commit / push seulement
sur demande de l'utilisateur ; avant chaque commit, vérifier `git status` : aucun PDF, image, .vmod ni fichier de partie.

**Deux copies du projet (16/12/2026)** : l'autre copie est sur le SSD de l'utilisateur (`E:\Projets Jeux\FightingWings digital`, mise à jour depuis ce PC le 16/12/2026 ; version d'avant dans « … - ancienne version 13-12-2026 ») ; les commits du 26/11 au
13/12/2026 en viennent, reçus sur ce PC (« XAV ») par `git pull`. Les fichiers hors Git (`Documents originaux/`, `scenarios/`, `adc_manual/`, `build/boxes/`, `build/data/`) ne suivent pas.
Un fichier cité ici mais absent du disque : le demander sur le SSD avant de le croire perdu (« PERDU », « avait disparu » plus bas = cette cause). Le 16/12/2026, les 30 fichiers qui
manquaient ont été recopiés du SSD (Pions, Six-Pack, Vicious Bees.pdf, airpower40.vdmx, règles TW ; `rules.txt` rangé dans `Régles, aides\`). Les fiches de `adc_manual` refaites ici
ont les mêmes chiffres que les originales du SSD. `build/data/adc.js` (20 fiches) et
`counters.js` (vrais noms, airpower40.vdmx revenu) refaits le même jour. Commande complète : extract_adc.py A6M3 D3A2 F4U-1D Mk-IIB A6M2 G3M "Tempest Mk.V" "G-6U3" "75-A3" H6K4 "Ki-43" "Ki.27" "I-15bis" "I-16" "P-400".
Mettre l'autre copie à jour : copier sans effacer, après sauvegarde, et vérifier les empreintes.

## Projet (démarré le 15/11/2026)

Table de vol numérique pour **Fighting Wings** (J.D. Webster, Clash of Arms, 3e édition), copiée de **Tiger Wings Digital**
(`C:\Users\xhard\Documents\Tiger Wings digital`, voir son CLAUDE.md : même architecture, mêmes onglets, mêmes fichiers js).
Tiger Wings est une version simplifiée de Fighting Wings : le moteur de mouvement / combat repris de TW est une BASE
PROVISOIRE, à mettre aux règles FW lot par lot. Scénarios : **The Jolly Rogers** (1/11/1943) et **Vicious Bees** (22/1/1942,
mis en place le 5/12/2026, voir plus bas).

Lot 1 — **Socle FW, FAIT (15/11/2026)** :
- Carte « Blue N is UP » (tools/extract_vassal.py) ; pions du module FW ; fiches ADC FW (tools/extract_adc.py) ; Minibox des
  3 avions du scénario ; scénario Jolly Rogers avec les positions du fichier de l'utilisateur ; lignes de position avec les
  codes FW (6 banks, attitudes inversées, « [loaded] ») ; caméra Nord en haut ; puissance d'urgence ; roulis gauche / droite.

Lot 2 — **Vol FW, FAIT (15/11/2026)**, voir « Mouvement FW » plus bas.

Lot 3 — **Initiative FW, FAIT (15/11/2026)**, voir « Initiative FW » plus bas.

Lot 4 — **Combat FW, FAIT (15/11/2026)**, voir « Combat FW » plus bas.

Lot 5 — **Bombes, PV, PBEM, manuels FW, FAIT (15/11/2026)**, voir « Emports, PV, PBEM, manuels » plus bas.

Lot 6 — **Lecture de scénario PDF dans le navigateur, FAIT (12/12/2026, étendu au format « Set Up: » le 11/12/2026)**,
voir « Lecture de scénario PDF » plus bas.

Lot 7 — **Lecture de fiche ADC PDF dans le navigateur, FAIT (11/12/2026)**, voir « Lecture de fiche ADC PDF » plus bas.

Lot 8 — **Assignation automatique des fiches ADC par nom (« Select ADC folder ») et page construite vide de fiches ADC
(comme les scénarios depuis le lot 6), FAIT (11/12/2026)**, voir « Assignation automatique des fiches ADC » plus bas.

Lot 9 — **Hammerhead, volets de manœuvre, zone de danger du head-on, FAIT (12/12/2026)**, voir « Hammerhead, volets, zone de
danger du head-on » plus bas. Le tir défensif des autres bombardiers (demande initiale du même jour) n'ajoutait rien : le G3M2
Nell de Vicious Bees avait déjà ses arcs complets depuis le 5/12/2026 (voir « Scénario Vicious Bees » plus bas) — à clarifier si
l'utilisateur pensait à un autre avion.

Lot 10 — **Infobulles cliquables de l'onglet Scenario, FAIT (12/12/2026)** ; l'option de tir défensif « Tiger Wings
simplifiée » faite le même jour a été RETIRÉE le jour même (fausse distinction : la règle FW 10.5 est la seule applicable,
voir « Tir défensif Tiger Wings » plus bas).

Lot 11 — **Roulis + virage simultané (règle 5.2), FAIT (12/12/2026)**, voir « Roulis + virage simultané » plus bas.

Suite possible (rien de décidé) : voir les « Pas fait » de chaque lot (tir défensif des
bombardiers autres que D3A2 et G3M2 Nell, livret de scénarios pour les PV).

## Documents (dans le dossier du projet, jamais modifiés)

- `Régles, aides\FW_Rules_master-385_Final_with_Play_Aids.pdf` (112 p., règles 3e éd. + aides de jeu). Texte lisible
  par `pdftotext -layout` (8 400 lignes). `Exemples de mouvement\PBEM move and firing formats.pdf` = le même que pour TW.
- `Scénarios\Jolly Rogers.pdf` (Whistling Death, rev. 1/27/2026). Positions de départ de l'utilisateur :
  `C:\Users\xhard\Desktop\jolly rogers starting positions.txt` (F4U-1D, 9 Val, 9 Zero, 5 Corsair ; « Moved: » / « UP: » =
  déjà bougés / à bouger ; nom du joueur entre parenthèses après l'avion, « (Tapper) »).
- `ADC\<pays>\*.pdf` : fiches FW (format « JDW Jan06 ») et d'autres séries (ASP, OTR, WD, sets « Fighting_Wings_ADC_set_* » à
  plusieurs pages) : seules A6M3, D3A2 Val, F4U-1D sont extraites et vérifiées (`python tools/extract_adc.py A6M3 D3A2 F4U-1D`).
  Sans argument, le script lit tout ce qu'il peut (40 fiches, NON vérifiées, certaines mal lues : à contrôler avant usage).
  Lancer le script depuis PowerShell : il faut le pdftotext de poppler (scoop) ; celui du Bash (xpdf, /ucrt64) ne lit pas les tableaux.
- Fiches recopiées à la main (30/11/2026) : `Application\adc_manual\<id>.json` (hors dépôt, .gitignore), mêmes champs qu'une fiche
  lue + « counter » (pion Vassal quand le nom ne suffit pas, lu par counterFor) ; toujours ajoutées par extract_adc.py. Faites et
  vérifiées dans l'onglet ADC : Hurricane Mk.IA (Trop.) (PNG `ADC\UK\Screenshot 2026-08-23 163916.png`) et Gladiator Mk.II (scan
  `ADC\UK\Gloster Gladiator.pdf`, version finlandaise, pion « gladmkii1940t »), Macchi MC.200 « Saetta » (PNG `ADC\IT\MC 200.png`,
  copié de `Documents\Air War\Fighting Wings\ADCs\IT\`, autre dossier de fiches de l'utilisateur à regarder aussi). Pas de Minibox
  pour ces trois-là. Pions Mc.200 (Africa, Spots, Russia) et Gladiator Mk. I / Mk. II : extension Vassal `Vassal\MC200Glad.vmdx`
  (copiée de Downloads), lue par extract_vassal.py avec le module (toutes les `Vassal\*.vmdx`, image de dessus « …t.png ») ;
  `python tools/extract_vassal.py counters` = pions seuls, sans Pillow (Pillow absent des Python de cet ordinateur : la carte
  build/maps/blue.jpg ne peut pas être refaite sans l'installer). Fiche Mc.200 : « counter » = mc200africat.
  Commande actuelle (11/12/2026) : `python tools/extract_adc.py A6M3 D3A2 F4U-1D Mk-IIB A6M2 G3M "Tempest Mk.V" "G-6U3"` (+ Hurricane
  IIB trop, A6M2 m21, G3M2 m22 Nell : fiches « TW ADC 1.x » de `ADC\UK\`, vérifiées dans l'onglet ADC). Lecture ajoutée : munitions
  « 3.5 (6) » (ammoAlt), « 25 (5x5)* », groupes « LG, RG », arme à main « FG* » (handheld), en-tête « Range » sans Total, TT / HT sans
  BT / ET, « Slip / Skid FPs », équipage sur deux lignes, « Fuel (Var.) » (= ligne Normal du tableau Mission Fuel, protFuelVar), bloc
  « DEFENSIVE GUN ARCS ».
  **Ajoutées le 11/12/2026** (demande de l'utilisateur, après avoir testé la lecture de scénario PDF, lot 6 : les Minibox 3D
  manquaient pour les avions du Six-Pack) : Bf 109G-6/U3 « Gustav » (`ADC\GE\BF 109G-6U3.pdf`, id `bf-109g-6u3`) et Hawker Tempest
  Mk.V (`ADC\UK\Hawker Tempest Mk.V.pdf`, id `hawker-tempest-mk-v`) — nécessaires pour « The Good Wingman » (Six-Pack #5 Scenario
  Set 2). Minibox faites avec `tools/extract_boxes.py bf-109g-6u3 hawker-tempest-mk-v` (à l'origine : pas de couleur pays dédiée
  dans PAINT_ID, camouflage générique PAINT_OTHER, jugé acceptable — CORRIGÉ le 11/12/2026, l'utilisateur ayant trouvé les deux
  avions « tous bruns » : j'ai ajouté `Documents originaux/Pions/*.pdf`, un gros paquet de pions libres de droits qu'il a fourni
  pour ça, et mesuré les couleurs dessus/dessous dedans (`composition_Me-109_45.pdf`, `Composition_UK_Chasse_45.pdf`, pions
  Me-109G-6 et Tempest) plutôt que choisies à l'œil : désormais `PAINT["Germany"]` existe (gris-bleu, manquait tout court
  auparavant) et `PAINT["United Kingdom"]` est vert sombre (était brun-olive, trop proche du générique) ; `PAINT_ID["hurricane-
  mk-iib-trop"]` ajouté à part (désert, Dark Earth / Mid Stone — sinon ce Trop. aurait hérité du nouveau vert européen, faux pour
  un théâtre désertique ; pas mesuré, aucun pion désertique trouvé dans ce dossier, choisi par moi) ; Minibox des 3 refaites,
  comparées aux vrais pions Vassal (bf109g6t, tempestmkvtop) : bien plus proches. **Deux tons (toujours 11/12/2026, demande de
  l'utilisateur après avoir vu le résultat en jeu, « essaie à deux tons » : le dessus restait peint d'une seule couleur plate,
  pas comme un vrai camouflage disruptif)** : `View.paint()` → `View.paint2(col_a, col_b)` (bandes diagonales à 45°, 18 pixels,
  même mode « produit » que paint()) pour gauche / droite / dessus / face ; `underside()` prend aussi un col_b optionnel pour
  l'arrière (même motif) ; le dessous reste à une seule couleur (un vrai dessous d'avion n'est pas disruptif). PAINT / PAINT_ID
  passent de (dessus, dessous) à (dessus A, dessus B, dessous) : Allemagne (RLM75 gris-violet) et Royaume-Uni (Dark Earth) sont
  les vrais 2e tons historiques de l'époque ; les autres pays n'ont pas de 2e ton mesuré dans Documents originaux/Pions, juste
  une teinte plus sombre de dessus A (mouchetures approximatives). Hurricane Trop : Dark Earth / Mid Stone, les deux tons réels
  du camouflage désertique RAF. Les 8 Minibox déjà faites régénérées (`python tools/extract_boxes.py <id> …`), comparées aux
  images décodées : nettement moins « aplat », bandes bien visibles. **Dessus en vraie couleur (toujours 11/12/2026, le
  dégradé à deux tons jugé « pas génial » par l'utilisateur, qui a pointé vers WarbirdsDigital : ses Minibox sont bien plus
  jolies)** : regardé `WarbirdsDigital\tools\extract_boxes.py` — en fait ses fiches ADC sont EN COULEUR (vraies illustrations,
  cocardes et camouflage compris, juste recadrées, jamais peintes) ; impossible de faire pareil avec des fiches FW au trait.
  Mais le module Vassal a, pour la plupart des avions, un pion vu de dessus en vraie couleur déjà extrait
  (`build/counters/<id>.png`, tools/extract_vassal.py) : repris pour la face « dessus » de la Minibox (recadré sur son
  contenu, mis à l'échelle sans déformer, centré), par le même appariement par nom que `counterFor()` (02b-adc.js),
  recopié en Python (`counter_for()`) — nécessite Pillow (présent sur cet ordinateur malgré l'ancienne note du lot 1 le
  disant absent, à corriger un jour) ; sinon, ou si aucun pion ne correspond, le dessus reste peint à deux tons comme
  ci-dessus. Les 5 autres faces restent peintes (le module Vassal n'a qu'une vue de dessus par pion, pas de profil ni de
  face). Deux correctifs à la main (COUNTER_ID, comme PAINT_ID) : A6M3 et D3A2 n'ont pas d'entrée « toute seule » dans
  build/data/counters.js (juste des variantes datées, « A6M3 1943 »…) → repris les mêmes pions que le scénario Jolly Rogers
  (a6m3bvillet, d3a2coral1942top) ; Hurricane Mk.IIB (Trop.) matchait bien un pion par le nom, mais le premier de son
  groupe (hurriit) est le camouflage EUROPÉEN, faux pour cette variante désertique → hurriiegyptt (même groupe, théâtre
  Égypte) choisi à la place. Les 8 Minibox regénérées, comparées aux vrais pions : nettement plus proches (cocardes,
  mouchetures réelles). `python tools/extract_boxes.py` (tous les avions de build/data/adc.js, sans id) tente aussi des
  fiches qui n'ont jamais eu de Minibox (Gladiator Mk.II : vues mal découpées ; Hurricane Mk.IA (Trop.), Mc.200 : fiches
  PNG, pas PDF, pdftoppm échoue) — échecs préexistants, sans rapport avec ce correctif.) ; pion Vassal auto-assigné par `counterFor()`
  sans rien à ajouter (« Bf 109G-6 » et « Tempest Mk V » existent déjà dans le module FW, extraits par défaut avec les 328
  pions). Faces vérifiées (découpe propre, proportions justes). **Depuis le lot 8 (11/12/2026), le lecteur de scénario PDF
  assigne une fiche ADC par nom** — mais la page
  construite ne contient PLUS AUCUNE fiche par défaut (voir plus bas, « vide d'ADC ») : la fiche doit avoir été lue PAR LE JOUEUR
  LUI-MÊME pendant SA partie (onglet ADC, lot 7, ou bouton « Select ADC folder » de l'onglet Scenario, lot 8) pour être reconnue —
  comme le reste (côté deviné), à vérifier par le joueur. Un avion créé depuis un PDF de scénario n'a de Minibox QUE si une fiche
  a été lue ET qu'un pion Vassal ou une Minibox déjà dans la page correspond par nom (counterFor) ; `build/data/adc.js`
  (`extract_adc.py`, cette commande) reste utile pour moi (vérification, Minibox, parties partagées par tools/share.py) mais
  n'est plus dans la page générique — si le joueur préfère ne pas m'envoyer son PDF, il le lit lui-même (onglet ADC ou dossier).
  **Repéré en marge (11/12/2026, pas corrigé)** : Jolly Rogers.pdf donne « F4U-1A Corsair » (texte confirmé exact, pas une erreur de
  lecture) alors que seule la fiche F4U-1D est extraite (celle du JSON fait à la main du scénario) — aucun PDF de F4U-1A sur le
  disque de l'utilisateur (`ADC\USA\` n'a que F4U-1D et F4U-5) : la fiche F4U-1D reste utilisée comme approximation, comme déjà fait
  dans le scénario à la main.
- `Vassal\fw V60b.vmod` (zip, 194 Mo, lu sans décompresser).

## Carte agrandie (23/12/2026, demande de l'utilisateur)

- Colonnes 05 à 60 (au lieu de 10 à 50), rangées 01 à 80 (au lieu de 54) : 56 × 80 hexes, 0501 à 6080. Image 4884 × 8054 : au-delà de 8192 pixels, floue sur certaines cartes graphiques. Mêmes hex et mêmes numéros que le module Vassal, dont la carte s'arrête à 1001-5054.
- PIÈGE : les parties enregistrées gardent c compté depuis la colonne 10. `GRID.col0` reste donc 10 et c est NÉGATIF pour les colonnes 05 à 09 : utiliser `onBoard`, `COL_MIN`, `COL_MAX`, `MID_HEX`, jamais « c >= 0 ».
- Agrandir encore : `GRID` et `BOARDS.blue` (02-carte.js), `BLUE` (extract_vassal.py), puis `python tools/extract_vassal.py map`, build.py, share.py. Une page d'avant ramène au bord (10, 50 ou rangée 54) un avion situé au-delà : tous les joueurs doivent avoir la nouvelle page.
## Différences relevées FW / TW (lot 1)

- Carte (1.5, 3.1) : 1 hex = 100 yards (= 300 ft) ; « Blue N is UP » du module = couleur unie 10907 × 7170 + grille Vassal
  (dx 173.205, dy 200, sideways). C'est la grille de la carte Blue Sky de TW tournée : extract_vassal.py dessine l'image dans
  l'orientation TW (Nord à DROITE de l'image, build/maps/blue.jpg 3585 × 5454, numéros écrits tournés pour être lus Nord en
  haut), state.scen.north = 90 et la caméra (06-souris-camera.js, camAxes / camOff) se place au Sud du point visé.
  Vérifié : côtés d'hex du fichier (3130/3231, 4012/3911, 4216/4316, 3425/3525) = colonnes impaires décalées vers l'Est ;
  les Val volent SE de 3425 (scénario) à 2735 (fichier).
- Bank (5.1) : six angles LV, RB, IR, IV, IL, LB en cercle ; stockés 0, 1, 2, 3, -2, -1 (norm6, isInv dans 03-partie.js). Roulis
  au-delà de LB / RB vers le vol inversé permis (05d). bankDir : IV = pas de virage.
- Attitudes (6.0) : LVL, SHC, STC, VTC, SHD, STD, VTD (p.pitch -3…3) ; inversé = bank IR / IV / IL, écrit INV, ISHC, ISTC, ISHD,
  ISTD (format de l'utilisateur), « (SHD) » lu aussi. Une attitude inversée avec un bank à l'endroit met le bank à l'envers.
- Fiches FW : puissance « 8/9 » = normale / urgence (cellule {v, emer}) ; « 1/– » = pas d'urgence ; Banking FPs « 2/2 » du Zero
  = gauche / droite (bankFPs, bankFPsR) ; facteurs « 13 / 16 » = variante (gunAFalt) ; DG « (10x5)* » = chargeurs (mags) ;
  DEFENSIVE GUN COVERAGE (dgCover) ; Class « LD » (Val) ; nom de l'avion parfois sur la 2e ligne ; date « Service Entry Date ».
- Ligne de position : « D3A2 #1 (Tapper), 2735, SE, 14.0, 5.0+, LV, 0.0, LVL, [loaded] » → joueur = p.owner, charge = p.load
  ("" / "loaded" / "overloaded"), reste des crochets = p.mcarry (« MF », « SD » : sens à demander à l'utilisateur) ; suffixe
  collé à l'hex (« 2523sup ») ignoré ; titres « Moved: » / « UP: » ignorés à l'import.
- Puissance d'urgence : choix « Emergency » dans Maneuver (05d powerMax(…, emer), R.pemer) ; ses limites FW ne sont PAS
  appliquées.

## Scénario Jolly Rogers (scenarios/Jolly Rogers/Jolly Rogers.json)

- Fabriqué depuis le fichier de l'utilisateur (script ponctuel, pas dans tools/). Bleu = US Navy (F4U-1D), rouge = Japon.
  Pilotes du tableau du scénario : Val #1 regular, autres green ; Zero #1 et Corsair #1 veteran, autres regular.
  Vals : load « loaded », leader Val #1, formation « basic » du camp rouge (en attendant la formation fixe FW).
- Carte à 10 000 ft (altitudes 10.7 à 16.0) ; 30 tours ; pions Vassal A6M3 Bougainville, D3A2 Coral 1942, F4U-1D.
- La page démarre sur ce scénario quand aucune partie n'est gardée (DEFAULT = SCENARIOS[0]).

## Mouvement FW (lot 2 ; src/js/05d-manoeuvre.js moteur, 05e-onglet-mv.js onglet Maneuver)

- Plan p.mv = { power ("max" militaire | "emer" | "idle" | nombre : ≤ 1/3 de la militaire = Cruise, sinon Military), trans ("keep" |
  "pull:TT:2" | "push:NGHT:2"), oc (ft), end ("" | "or180" / "or150" / "or120"), freeH, fix ("nose" | "alt"), brakes (0, 5-10),
  rec ("STD" | "VD"), lines [{ h, v, act, rate, fac, keep }], ooc, dd, comp }. Actions : fly, rollL/R, snapL/R, turn, ngturn, slipL/R,
  skid, skidturn, exec, rv (reversal du code FATT, 0 FP, fac 4/5/6), free (facing gratuit 6.6, 0 FP). Roll terminé en vertical :
  fac = facing du vertical roll (5.3 ; 30° HFPs seuls, 60° mélange, 90° VFPs seuls ; montée = sens opposé au roulis), keep « back ».
- FATT (Flight Tables page 4) LUE EN IMAGE (pdftoppm page 104 du PDF des règles) et recopiée dans FATT.pull / FATT.push (codes texte
  parsés par parseFatt / fattRule). Cercle 0 LVL … 11 SHD dans le sens pull ; VC / VD : deux jeux de codes selon le bank ; le jeu
  « inversé » de VC (pull) / VD (pull) est la boîte grise du centre. Vérifié : un RV apparaît exactement quand le code fait changer
  de côté (à l'endroit / inversé) ; le RV inverse le bank (LB ↔ IL, RB ↔ IR, LV ↔ IV).
- Arrondis (6.1.2) : départ LVL ou shallow = VFPs au-dessous, HFPs au-dessus ; steep / vertical = l'inverse. « V+ » / « V- » = sens des
  VFPs ; sinon sens de l'attitude de fin (ou de départ si la fin est en palier). Code en deux parties : les n premiers FPs du type.
  Exception VFP (6.1.4) : p.lastV (VFPs du tour précédent, gardé à « Apply », null après RV, décrochage, sortie de vrille, correction NG).
- Sans transition : Standard Altitude Change Table ; MC (1/3+, 1/2+, 1/3+ selon l'attitude de DÉPART, appliqué au début) ; OC selon
  l'attitude de fin (± 1/4+ palier et pur vertical, sinon 1/3–, 1/2–, 1/3– dans le sens de l'attitude) ; « no OC+ », « Max OC– ».
- Puissance (4.1, 4.3.1) : pertes de puissance, puis sévère (−1/4), puis charge (2/3, 1/2) ; maxi atteignable selon le réglage
  (cruise F / MF : −1.0 HI+ / −1.5 MH− ; idle : 1/2 listée) ; excès de vitesse 2 × l'écart ; pas d'accel au-delà sans piqué.
  Accel / decel par 100 ft selon la vitesse (≥ 9.0 : 0.5 … ≤ 1.0 : 6) sur le changement NET (MC + VFPs + OC), comme en TW.
- Decel des virages et transitions réduit à grande vitesse (5.5.1, decelRate) ; crédit de transition (6.1.4) : moitié du pull (push)
  comptée en accel « tc » jusqu'au decel des virages positifs (NG). Steep / vertical tout le tour ou pull inversé ≥ 2 pas : Turn Chart à
  vitesse −1.0 (5.5). Turn Chart étendue jusqu'à 15.0+, FVT jusqu'à 15.0.
- Virages NG (5.9) : sens opposé au bank, F / L / MF, regular ou veteran, jusqu'à BT, vitesse mini du rythme au-dessus ; pas avec un
  pull. Upright : nez un pas vers la terre ou 100 ft par 30° (mv.fix) ; même correction après virage positif inversé en palier (5.5).
  Inversé tout le tour sans pull ni virage positif : effets NG (+3 decel si en palier). Effets NG → « IDLE » (moteur « No F.I. ») et
  « NGn » ; > 3 tours : critique « Power loss » à Apply. Roulis LB ↔ IL (RB ↔ IR) compté pour le virage en cours ; vers LV / IV : abandon.
- Décrochage (4.5) : % ≥ 60 vrille (mods stallMods) ; sinon nez 3 pas vers VD, bank D10, VFPs de piqué maxi, OC maxi vers le bas, joué
  par la page. Vrille : chute (n × mini listée + D5) × 100 ft ; sortie % ≤ 50 → STD ou VD (mv.rec), LV, mini ajustée + 0.5.
  Piqué dangereux % ≥ 95 (ddMods, report « DDn ») ; compressibilité % ≥ 60, sortie ≤ 50 (« COMPn ») ; overstress % ≥ 95 → D10 longeron /
  queue, black / red out % ≥ 95 par membre d'équipage (« GLOCn ») : à « Apply ». Charge p.load : mini +0.5 / +1, maxi et piqué −0.5 / −1.
- Reports (corrigés le 15/11/2026, après un coup refusé de l'utilisateur : A6M3 #2, trois lignes BT dont la dernière à 2 FPs sur 3) :
  une ligne de virage qui n'atteint pas les FPs du Turn Chart n'est plus une erreur, même avec « 30° » choisi : virage en cours,
  reporté en fin de mouvement (« 2BTL ») ou perdu (abandonné) si une autre action suit. Roulis : peut être abandonné à tout moment
  (5.1), même reporté ; ses FPs doivent être « défaits » (autres actions ou roulis en sens inverse, undo) avant un roulis dans l'autre
  sens ; un snap roll ne peut pas être abandonné (7.0). Vérifié : virage reporté puis terminé ou abandonné, roulis reporté terminé,
  abandonné, défait en roulant en sens inverse, snap reporté, slip et skid reportés puis exécutés.
- Rien ne reste de l'ancienne liste « Pas fait » (lots 9, 20, 29, 30, 34).
- Vérifié le 15/11/2026 (navigateur, JS) : 23 avions sans erreur ; pull HT 2 du F4U #4 (STC → ISTC, RV après le FP 5, decel EZ à 8.0) ;
  NG HT du Zero #6 (IDLE NG1, nez SHD → STD) ; roll vertical L90 ; décrochage, vrille, sortie de vrille du Val ; piqué dangereux et
  compressibilité du F4U à 11.5 ; Apply / Undo.

## Initiative FW (lot 3 ; src/js/05g-init.js)

- Ordre (8.1, SOP des Combat Tables) : X (formations fixes, camp par camp : D10 par camp, le plus bas d'abord), H, M (idem), puis F / L
  par charge (surchargés F / L, L chargés, puis L normaux et F normaux ou chargés), non repérés en dernier ; U (décroché, en vrille,
  en compressibilité) d'abord dans son groupe (D10 par camp). Le plus BAS jet bouge d'abord ; égalités : D10 sans modificateur.
  Suiveurs juste après celui qu'ils suivent, en ordre de rang (wingmen et tailers, puis leaders subordonnés) : tailing ; membres d'une
  formation fixe (toujours) ; wingman flexible dans les paramètres si l'initiative du leader est plus haute (« follow ») ; leader
  subordonné flexible 9-9-9 par radio (un seul par camp et par tour, pas si « no radio »).
- Modificateurs : recrue −4, green −2, vétéran / as / héros +1 chacun, leader immédiat héros +1 (en formation), sévèrement endommagé −1,
  « Oil on canopy » −2, −1 par héros / as de son camp abattu (automatique), +2 victoire (state.boost, automatique au combat),
  sans radio hors formation avec plus de la moitié (arrondie au-dessus) des ennemis dans l'angle mort −2 (−1 vétéran, as, héros).
- Formations (8.5) : p.lead (leader), p.form sur les leaders (« fixed » / « flexible » ; un wingman prend le type du premier leader
  qui en a un en remontant ; flexible par défaut), p.noRadio. Fixe : wingman 2-1-3 (même hex = empilé), leader subordonné 3-3-3 (100 ft
  par hex) ; flexible : wingman 6-6-6 (même hex 300 ft / 30°), subordonné 9-9-9 (pas dans l'hex du leader) ; sans radio : 3-3-3.
  « Derrière la ligne 03 / 09 » = relèvement ≥ 90°. Limites de la formation fixe (8.5.1, fixedLimits, contrôlées par le moteur de
  mouvement) : dépassées → p.fixOut = tour + 1 (hors formation) et, pour un leader, p.form = « flexible » pour de bon.
- Tailing (8.1.1) : test simple (arrière 05-07 de la cible, cible dans l'avant 11-01, portée totale ≤ 8) ou test de déflexion (avant,
  ≤ 8, au-dessus d'une cible qui pique / au-dessous d'une qui monte, déflexion finale ≤ 30°, ou ≤ 60° si l'écart vertical dépasse
  l'horizontal de 100 ft ; tailer en palier : horizontal > vertical de 100 ft ; déflexion = fonction du combat 05p, encore TW) ;
  même hex ; VC / VD ; recrue, green (12:00 sur 6:00), formation fixe, M / H vers plus agile, ami plus léger, U, cible en vrille.
- Observation (8.1.2) : non repéré = dans les angles morts de TOUS les avions adverses (blindTo : « Rear », « Rear low »,
  « 6:00 line low », vue « Poor » aveugle sur les lignes 05 / 07, cas verticaux de la table). « If a line, only one blind » : lot 31.
- Figés au jet (state.init) : ooc, unsighted, fixed, inForm. Scénario Jolly Rogers : leaders d'après l'ordre de la liste (8.5) — Val
  #1 mène #2, #3 et les leaders #4 (#5, #6) et #7 (#8, #9), formation fixe ; Zero #1 (flexible) mène #2, #3, #4 (#5, #6), #7 (#8, #9) ;
  Corsair #1 (flexible) mène #2, #4 (le #3 manque au fichier) et #5 (#6). Vérifié le 16/12/2026 (PDF, règle 8.5, formationCheck) :
  le PDF ne nomme aucun leader, l'ordre de la liste décide ; Val et Corsair conformes. Zéros : 3 × 3 gardé (permis, seul partage égal de 9), mais la
  mise en place du PDF (6 Zéros) colle mieux à 4 + 2 (#1 : #2, #3 (#4) ; #5 (#6)) : en 3 × 3, #5 y est hors formation de #4. 3 × 3 CONFIRMÉ par l'utilisateur (16/12/2026).
- Vérifié (15/11/2026, navigateur) : jet, ordre (9 Val en X d'abord, en rang), tests de tailing et d'angles morts sur des cas construits.
- Tailing (ajouté le 26/11/2026) : section « Can … tail? » de l'onglet Initiative (avion sélectionné contre tous les autres, raisons, bouton
  Declare). Moment de la déclaration (8.1.1, tailPhase) : « end » = tous les avions ont bougé → state.nextTails { turn: N + 1, tails },
  repris par initOf au tour suivant, et tailDeclared supprime le risque de collision à portée 0 (tir et empilement de 2) au combat de ce
  tour ; « init » = personne n'a bougé ni jeté les dés → I.tails ; sinon « locked » (contrôle affiché, pas de déclaration). Même hex : le
  « entré après » se lit sur le dernier tour de mouvement. PBEM : la fin de mouvement n'est pas transmise (seulement l'étape DEC).

## Combat FW (lot 4 ; src/js/05p-combat.js moteur, 05q-onglet-combat.js onglet Combat)

- Combat Tables lues : pages 1-2 en texte (pdftotext pages 91-92 du PDF), page 3 (arcs, en image : mêmes arcs qu'en TW), 4 (déflexion,
  champ vertical : identique à TW), 5 (tir défensif).
- Jet : % (dieRoll(100), 100 = « 00 » : D10 pair +130, impair −130) → Base LH Table (baseLH, symétrique) + modificateurs = LH final ;
  Combat Odds Table (HIT_ROWS) : LH plus BAS = mieux. hitChance : chance de toucher affichée. Odds : fractions vers le bas ; > 10-1 :
  −10 par odds ; < 1-6 : +5. Colonnes : tracking +1, long burst +1, demi-burst −2 (crack shot −1), beam −1, demi-point de munitions −1.
- Déflexion FW (deflection) : différence de cap puis déplacements selon les pas de nez (both level / both climbing or diving / one level /
  climber and diver), rebond à 0° et 180° ; « toward 90° » s'arrête à 90° ; 0° seulement dans l'arc sans virage (sinon 30°) ; cible en
  vrille 60° ×3 ; 12:00 sur 12:00 et ≥ 150° : facteur −1 ; gyroscope + tracking : facteur −1. Vérifié sur 4 cas du play aid.
- Modificateurs (Combat Tables page 1) : universels (NG +30, inversé +20, slip +15 / skid +30, sévère +15, sous la mini +15, snap +10,
  recrue +30, green +15, vétéran / héros −5, as / crack shot −10, blessé +20, taille −5×) ; viseur (fiche : « telescop » +15 si déflexion
  > 30°, anneau et guidon +20 sauf « backup », gyro ; viseur perdu ou huile sur la verrière +40) ; harmonisation A / B ; ailes
  déséquilibrées +15 ; LVMM +5 par pas de bank et par avion à HT+ (anneau LV RB IR IV IL LB) ; vitesses combinées > 6.0 ; rythmes G
  (F / L : TT 0, HT +10, BT +20 ; M / H : +10, +20, +30 ; utilisé ou reporté) ; excès de puissance de feu ; déflexion presque nulle −20.
- Interdits : ET, U, formation fixe au début du tour (I.fixed), cible non repérée au début du tour (I.unsighted), pilote hors de combat ;
  NG : arc sans virage, pas de tracking ni de long burst. Range 0 (10.2) ; head-on (10.3) : CRR = vitesses / 3, jet de détermination
  (≤ 90 / 80 / 70 / 50 / 30 selon la distance dans le CRR) ; zone de danger : seulement signalée. Enrayage : % brut ≥ 85 (long) / ≥ 98.
- Critiques : critCount (notes mixtes : hits distribués en cycle depuis la note la plus basse) ; zone D10 (−1 avant / −2 sur la ligne 12:00,
  +1 arrière, −1 multimoteur, crack shot ±1) ; 7 tables d'effets (critEffect) : moteur (+2 radial), carburant, cockpit (équipage :
  p.crew « WIA » / « OUT » / « KIA » ; pilote tué ou 2e blessure avec D10 ≥ 6 = abattu), ailes (bombes : D10 ≥ 6 explosion),
  équipement, commandes, + coque vide. Effets sur le vol (05d dmgOf) : longeron / queue −1.0 au piqué, ailerons « +1 Bank / Slip » sans
  snap, « Rudder out », « Elevators » (TT), « Sluggish controls » (rateCap), « Throttle: cruise max », « +1 Decel », pertes de puissance
  (> 1 pas : plus d'urgence). Deux longerons / queues : F, L détruits (trois pour M+).
- Tir défensif (defOf / defFire) : arcs des armes défensives dans DEF_ARCS (seul le D3A2, d'après la conversion du scénario Jolly Rogers :
  04-08, 6+ à 6−, ligne 6:00 plus haut seulement) ; facteur selon la ligne d'horloge de la CIBLE (plein, 2/3, 1/2, 1/3, 1/2) ; feux
  combinés : 2 hors formation, 3 en flexible, 6 en fixe, portée ≤ la plus courte + 1, une attaque par note de critique ; tireur principal ;
  modificateurs (vitesse relative, jinks de la cible, tracking contre lui −10, tir à fort angle) ; interdits (NG, snap, inversé, vertical sauf
  F / MF / D, rythme > TT, ou > HT pour F / MF / D) ; chargeurs « (10x5) » : rechargement D5 tours ; enrayage ≥ 98 → recharge D10 ≤ 7.
- Fin de tour (endChecks / doCheck) : feux mineurs / majeurs / carburant (table de progression), fuites (D10 ≤ 2, sauf cruise / idle),
  recharge, collisions (% ≥ 85 avec modificateurs ; dégâts 4D10 / 3D10 / 2D10 selon l'angle, une critique par 3 hits ; empilements sûrs
  selon la formation).
- mvT (05e) : setting, emer, anyInv (inversé à un moment), jink (facings et pas de transition à HT+).
- Pas fait à l'époque : zone de danger du head-on (fait depuis, lot 9) ; tir défensif hors D3A2 et G3M2 (fait depuis pour
  les fiches au format clock-lines, lot 21 ; les fiches en prose libre comme D3A2 restent à transcrire à la main).
  Le reste (explosions, gros calibres, roquettes, arcs en montée / piqué, fratricide…) : lot 31.
- Vérifié (15/11/2026, navigateur, JS) : LH de base, table des odds, 4 déflexions, critiques mixtes, tir du F4U sur 6 Val (enrayage,
  critiques de chaque zone, bombe qui explose), tir défensif seul et combiné (3 Val), contrôle de fuite, onglet sans erreur.

## Emports, PV, PBEM, manuels (lot 5 ; src/js/05r-emports-pv.js, 05h-mp.js, src/manuals/)

- Emport : p.bomb (texte, « » = rien ; pas dans la ligne de position). Largage (12.0) : Combat › Stores, à la Combat Phase après les tirs
  air-air ; interdit si attitude inversée en fin de mouvement ou G négatifs ce tour ; l'avion « loaded » redevient normal ; enregistré
  dans state.shots avec jett: true. Les filtres « a déjà tiré aux armes fixes » utilisent isFixedShot (ni def, ni jett).
  Critique d'aile 8 : explosion si p.bomb. Initiative : avertissement « règle spéciale 3 » (formation fixe, bombe, pas sévère).
- PV (Game › Victory points, vpOf) : HYPOTHÈSE (livret de scénarios absent) : abattu = 2e nombre « Victory Points » de la fiche,
  sévère = 1er, pilote tué = PV d'équipage 13.2 (vétéran 5, regular 3, green 1, recrue 0, +2 as / héros) ; bonus du scénario
  state.scen.bombVP { side, per } (Jolly Rogers : rouge, 1 par Val qui garde sa bombe). Parachutes : lot 34.
- PBEM : les ordres de combat portent decl (armes fixes), defDecl { turn, tgt, sel { "id:DG": true } } et jett ; « Resolve declared
  attacks » : tir défensif, puis armes fixes (ordre de mouvement), puis largages. Joueurs : « Declare defensive fire », « Declare jettison » ;
  arbitre seul : « Defensive fire (%) », « Jettison stores ». Vérifié (15/11/2026) : ordres du joueur « Jap » (tir défensif du Val #1,
  largage du Val #2) importés par l'arbitre et résolus.
- Manuels (anglais) réécrits pour FW : src/manuals/player.html, referee.html (FATT, banks, initiative FW, tir défensif, largage, PV).
- Scénario : scenarios/Jolly Rogers/Jolly Rogers.json complété directement (bomb, bombVP) : le fichier de positions du Bureau n'existe
  plus, le script ponctuel du scratchpad ne peut plus le relire. Le JSON du scénario fait foi.

## Scénario Vicious Bees (scenarios/Vicious Bees/Vicious Bees.json, 5/12/2026)

- `Documents originaux\Scénarios\Vicious Bees.pdf` (M14, JD Webster) ; fabriqué par un script ponctuel (scratchpad), le JSON fait foi.
  Joueurs (utilisateur, 5/12/2026 ; owner = surnom quand il y en a un) : Nells #1-9 « Druid » (Drew) ; Hurricanes #1-2 « Splat » (Pat M.),
  #3 « Xavier » (l'utilisateur), #4 « Bob K. », #5-6 « Jonathan » ; Zéros #1 et #6 « Meebah » (Craig), #2 et #5 « Andre », #3 et #4
  « Adder » (Daniel B.). mp.players rempli, multijoueur éteint, arbitre vide (l'arbitre se choisit dans Game).
- 9 G3M2 Nell (rouge, formation fixe : #1 mène #2, #3 et les leaders #4 (#5, #6) et #7 (#8, #9), loaded, bomb « Bombs ») ;
  6 Hurricane IIB (bleu, trois paires flexibles 1-2, 3-4, 5-6 ; leaders regular, ailiers green) ; 6 A6M2 (rouge, vics flexibles :
  #1 veteran ace mène #2, #3 en 2547 2548 2749 cap SW 20.0 RB ; #4 regular ace mène #5, #6 en 3442 3243 3444 cap NW 20.5 LB — choix
  fait d'après la forme des vics et l'ordre de la règle 4, le PDF ne dit pas quel groupe est où). 20 tours, base 15 000 ft.
- Pions : Nell = g3m2mmalt (G3M2 « Malaya », extension `Vassalirpower40.vdmx` de l'utilisateur, 5/12/2026 ; aussi g3m2mt,
  g3m2m1943t, Hurricane II hurriit / hurrii1942t / hurriiegyptt) ; hurricanemkiitop ; a6m2ak1941t.
- Minibox (l'utilisateur préfère les box 3D aux pions plats, 5/12/2026) : `python tools/extract_boxes.py hurricane-mk-iib-trop
  a6m2-zero g3m-m22-nell` (6 Minibox en tout) ; couleurs : Nell vert foncé / gris (PAINT_ID), A6M2 « Japan », Hurricane « United
  Kingdom ». Faces vérifiées (découpe propre, proportions longueur / envergure justes). Toute nouvelle fiche jouée : faire sa Minibox.
  Face ARRIÈRE (corrigée le 5/12/2026, l'utilisateur voyait l'avant à l'arrière) : silhouette pleine de la vue de face retournée
  (underside), sans hélice ni capot ; les 6 Minibox refaites, dossier de partage refait.
- « G3M BBIC and BRFP rules » (règle 2) : BARRÉES par l'auteur (utilisateur, 5/12/2026) : les arbitres gèrent les bombardiers.
- Puissance multimoteur (4.1, 05d powerMax) : accel listée par moteur × nombre de moteurs ; pertes de puissance des critiques sur un
  seul moteur (moteur par moteur depuis le lot 30).
- Tir défensif généralisé (05p DEF_ARCS) : secteurs en clock lines (lignes « ( ) » exclues), limites verticales par hex (vLim, U, A/C = 0),
  exceptions par secteur et angles morts (blind), arme à main à côté choisi (p.hhSide { side, ready } : le 1er tir désigne le côté ;
  bouton dans Combat › Defensive fire ; changer = 3 tours sans tirer). Chaque arme tire une fois par tour (shots[].guns). Mitrailleur
  par arme (gunnerIdx : « (FG) » dans le nom, sinon les « gunner » dans l'ordre) ; « Two pilots » = pilot + co-pilot, « 3 x gunners ».
  Vérifié (navigateur) : 6 positions autour d'un Nell (FG gauche / droite, TT arrière 6+ à 3+, DG (05)-(07), angles morts LG / RG),
  tir FG + TT, changement de côté sauvegardé ; Val de Jolly Rogers inchangé (ligne 6:00 plus haut seulement).
- Pas fait : pilote tué d'un avion à co-pilote (fait, lot 23), décalages verticaux des arcs (faits, lot 31), carburant Short / Long.

- **Tour 1 joué (12/12/2026)** : `Vicious Bees.json` = fin du mouvement du tour 1 (21 avions bougés, combat du tour 1 pas encore
  résolu, tir annoncé du Hurricane #1 sur le Nell #6), fiches ADC incluses (adcLib : la page n'en contient plus) ; position de
  départ gardée dans `Vicious Bees - start.json`. Zero #4 a maintenant Zero #1 pour leader (récapitulatif : une escadrille, deux
  sections). Tour suivant : coller le fichier du tour dans Maneuver › « Moved on paper instead? », « Apply these moves », exporter.

## Mouvements collés : lecture tolérante et tour entier (05t-check-move.js, 03-partie.js parseLine, 12/12/2026)

- Demande de l'utilisateur : chaque joueur écrit son mouvement à sa façon, la page ne doit pas être stricte. `cmLineStrict` d'abord,
  puis `cmLoose` (ramène la ligne à l'écriture stricte) seulement si la ligne n'est pas comprise ; `cmPowerLoose`, `cmTransLoose` ;
  l'OC est lu sur la ligne « MC / V / OC ». Lignes de position : « (-1.0, 1TTL) », « (IF) », « (Reg) », « 3444NW », « Hurricane-4 »,
  « Zero #1 » = A6M2 #1 (surnom de la fiche), « [left] » = côté de l'arme à main ; un joueur inconnu (« (Pat) ») ne remplace pas owner.
- Plusieurs avions dans le texte → `readReport` / `showReport` / `applyReport` : la DERNIÈRE position écrite d'un avion fait foi (le
  récapitulatif corrige les fautes de frappe), le moteur rejoue le mouvement pour le trajet et `mvT` ; un écart est montré, jamais
  bloquant ; un avion déjà bougé est seulement corrigé ; refusé si le numéro de tour diffère. Jets d'overstress / GLOC : lot 40.
- Vérifié avec le fichier du tour 1 : 19 avions sur 21 identiques au moteur. Pas fait : un roulis LB ↔ IL joué EN MÊME TEMPS
  qu'un nouveau virage (5.2, Zero #6) se lit maintenant dans le tableau de l'onglet Maneuver (lot 11), mais PAS encore ici si le
  joueur l'écrit comme deux codes à la suite dans son texte collé (« RR 2/2 to IR TTR 1/2 ») : `cmActions` les lit comme deux
  actions séparées et additionne leurs FPs (4 au lieu de 2 réellement joués) au lieu de les fusionner sur une seule ligne —
  reste une ligne à corriger à la main dans le tableau si un joueur écrit son mouvement ainsi.

## Lecture de scénario PDF (lot 6 ; src/lire/scenario-reader.js, src/js/05u-scenario-pdf.js, onglet Scenario, 12/12/2026,
étendu au format « Set Up: » de Jolly Rogers / Vicious Bees le 11/12/2026)

- But (demande de l'utilisateur) : éviter tout problème avec l'auteur du jeu en ne mettant plus les VALEURS d'un scénario dans
  la page construite. Même principe que Warbirds Digital (src/lire/scenario-reader.js) : la page lit elle-même le PDF du
  scénario choisi par le joueur (qui le possède), dans le navigateur (PDF.js, CDN ajouté à page.html), rien n'est envoyé ni
  gardé ; le scénario reste la propriété de son auteur. Fiches ADC : lot séparé, voir « Lecture de fiche ADC PDF » plus bas.
- Testé (12/12/2026) sur `Six-Pack#5 Scenario Set 1-4.pdf` (Air Power Publications, J.D. Webster) : mise en page magazine à
  DEUX COLONNES, plusieurs scénarios par page, un scénario pouvant commencer ou finir sur une AUTRE page ou un AUTRE fichier
  du pack. Chaque ligne de texte ET du tableau « Aircraft: » peut appartenir à l'une ou l'autre colonne, entrelacées par
  hauteur de page : impossible de lire ligne à ligne (ni `getTextContent()` simple, ni son option de regroupement par ligne),
  il faut reconstituer chaque colonne À PART par position (x, y) de chaque morceau de texte : colonne = moitié gauche / droite
  de la page (x du milieu), puis dans chaque colonne, les morceaux sont groupés en lignes par y (tolérance 3 pt) et triés par
  x — reconstitue une ligne de tableau même quand le flux du PDF ne donne pas ses cases dans l'ordre (ex. « Hex Facing » puis,
  après tout le texte d'arrière-plan du scénario suivant, « Alt. Speed Bank Pitch » de la MÊME ligne du tableau).
  IMPORTANT (bogue PDF.js trouvé sur ce PDF) : `getTextContent({disableCombineTextItems:true})` (découpage mot par mot, ce
  qu'on voudrait pour la reconstitution) COLLE parfois la fin d'une ligne du tableau au DÉBUT de la ligne suivante dans un seul
  morceau sans espace (« SHD » + « Bf 109G-6 » → « SHDBf 109G-6 », rendant le tableau illisible) ; `disableCombineTextItems:
  false` (par défaut, celui de Warbirds) n'a pas ce bogue et donne déjà des morceaux correctement espacés — utilisé à la
  place, avec le même regroupement en colonnes / lignes par position appliqué à ces morceaux (pas aux mots un par un).
- Un scénario commence à chaque ligne « Background: » (ou « Background (solitaire): »…) : sa ligne PRÉCÉDENTE est le titre
  (vérifié exact sur les 12 scénarios des 4 fichiers). Champs lus : Map:, <Nation> Ground Units: / Reinforcements: (dans les
  notes, pas créés comme avion), Aircraft: (Hex Facing [Alt. Speed Bank Pitch], une ligne par groupe, Type éventuellement
  préfixé « N x » et suffixé « * », Hex pouvant être un hex réel ou un renvoi « SR #N » = position donnée par une règle
  spéciale, pas placée : avion créé au centre de la carte avec une note dessus, à déplacer à la main), Game Length:,
  Special Rules: (notes, pas appliquées par la page). Alimente `parseLine()` (03-partie.js) directement, une ligne par avion.
- Camp deviné par bloc contigu de même type exact : même camp que le 1er bloc (Blue) si même « clé de camp », sinon Red. Clé =
  code d'opérateur en tête du type (« PAF », « IAF »…) s'il y en a (l'AVION peut être strictement le même des deux côtés —
  « Battle Over Kashmir » : Temp. II des deux camps, seul « PAF » / « IAF » les distingue, aucune nation ne les sépare) ;
  sinon nation du constructeur (table courte Bf/Fw/Me/Ju/Do/He = DE, Ki./A6M/G3M… = JP, Lav./Tu-2/Yak… = SU, MC./CR-42… = IT,
  Hurricane/Spitfire/Tempest… = UK, F4U/F6F/P-51… = US) ; sinon le type lui-même. Juste un repère interne (Blue/Red FW, sans
  rapport avec Allié/Axe) : affiché dans une zone de texte modifiable (« # blue » / « # red », avant « Create these
  aircraft ») — À VÉRIFIER par le joueur, rien d'autre n'est deviné (qualité de pilote, charge, formation : à régler à la
  main dans l'onglet Aircraft après lecture des Special Rules, affichées en lecture seule).
- Plusieurs PDF choisis à la fois (`<input multiple>`) : leurs lignes sont mises à la suite dans l'ordre des fichiers avant
  découpage en scénarios, pour le cas où un scénario commencerait sur un fichier et finirait sur le suivant.
- Titres de scénario (lus pour le choix dans la liste, pas pour les données) : un défaut de police de ce PDF fait lire en
  minuscule la lettre qui commence certains mots du titre (« Many » → « m any ») — bénin, lecture cosmétique seulement.
- Vérifié (12/12/2026, navigateur réel, PDF.js, pas seulement un prototype) : les 12 scénarios des 4 fichiers « Six-Pack #5 »
  reconstruits sans erreur (titre, fond, carte, tableau d'avions complet) ; création réelle des avions (Tapped Over Schwerin :
  2 Tempest + 1 Bf 109K-4 « SR #4 » avec sa note ; Battle Over Kashmir : 4 PAF + 4 IAF Temp. II, camps bien séparés) ;
  `window.__twdErrors` vide.
- **Bug signalé par l'utilisateur (11/12/2026)** : en lisant `Jolly Rogers.pdf` (pleine largeur, UN scénario par fichier —
  pas le format magazine « Six-Pack »), le tableau Aircraft restait VIDE, « Create these aircraft » ne faisait rien (aucune
  erreur affichée). Deux causes :
  1. Ce PDF n'a pas de tableau « Aircraft: » ligne par avion : juste un résumé par camp (« Japanese = 9 x D3A2 Val »). Les
     vraies positions sont dans une section à part, « Set Up: », une ligne PAR AVION déjà nommé, avec qualité de pilote et
     une colonne Accel en plus (Pilot Hex Facing Altitude Speed Bank Accel Attitude) : jamais lue avant ce correctif.
     Nouveau parseur `setupRow()` + mode `"setup"` dans `parseChunk()` : lit `« D3A2 m22 Val #1  reg  3425 SE 14.0 4.0 LV
     0.0 LVL »` → nom déjà complet (pas de numérotation à faire), qualité de pilote portée en commentaire de la ligne FW
     générée (« # pilot quality: reg », PAS réglée automatiquement, comme le reste) ; l'accel rejoint le format FW normal
     entre bank et pitch (`parseLine()`, 03-partie.js, est basé sur des mots-clés, pas sur des positions : accepte une ligne
     avec ou sans accel sans changement).
  2. Plus grave, trouvé en creusant : `linesOfPage()` coupait TOUJOURS la page en deux colonnes (gauche/droite du milieu),
     y compris sur une page PLEINE LARGEUR comme celle-ci — tout le texte de Jolly Rogers ET de Vicious Bees.pdf (même
     format) en sortait mélangé (phrases coupées en deux, titre du scénario éclaté en deux morceaux loin l'un de l'autre).
     Un bug déjà présent avant cette session, jamais remarqué faute d'avoir testé un PDF de ce format. Essai rejeté : deviner
     « une vs deux colonnes » PAGE PAR PAGE en regardant si le texte déborde du milieu — donne un faux positif sur une VRAIE
     page Six-Pack à deux colonnes (0,59, bien au-dessus du seuil prévu), car la grille du magazine aligne les deux colonnes
     à la même hauteur. Repère fiable retenu, décidé pour TOUT LE FICHIER (jamais mélangé dans un même PDF) : la présence,
     n'importe où dans le fichier, du texte d'en-tête du magazine (« Air Power Publications », « Six-Pack #N … Set » —
     cherché sur le texte de la page entière sans espaces, peu importe comment PDF.js l'a coupé en mots) ; absent de Jolly
     Rogers et Vicious Bees (qui citent pourtant aussi « JD Webster » en crédit, écarté comme repère pour cette raison).
  3. Pendant les essais, `pdftotext -layout` (xpdf, premier sur le PATH) donnait un décalage ligne à ligne dans le tableau
     « Set Up: » qui ressemblait à un défaut du PDF lui-même (chaque avion montrant les données du PRÉCÉDENT) — faux :
     confirmé par `pdftotext -bbox` de poppler (scoop, voir note extract_adc.py) qu'il n'y a AUCUN décalage dans le fichier
     réel (chaque ligne d'avion partage bien la même coordonnée y) ; pur artefact de xpdf, sans effet sur PDF.js (positions
     réelles, comme poppler).
  4. Repéré en testant Vicious Bees.pdf : une ligne de tableau illisible (crénage de police qui colle un hex en deux
     morceaux, « 2 028 » au lieu de « 2028 ») ne doit plus arrêter la lecture de TOUT LE RESTE du tableau comme avant (une
     seule ligne mauvaise perdait les avions suivants) : seule une ligne « Game Length: » / « Special Rules: » (toujours
     après le tableau, dans les 3 mises en page vues) le termine pour de bon ; une ligne illisible entre deux est juste
     gardée en note, visible pour correction à la main.
  5. `aircraftRow()` étendu pour Vicious Bees.pdf (même tableau « Aircraft: » que Six-Pack, deux variantes en plus) :
     compte en SUFFIXE (« G3M m22 x 9 ») en plus du PRÉFIXE Six-Pack (« 9 x … ») ; renvoi de règle spéciale avec un tiret
     (« SR-2 », parfois espacé par le crénage : « SR - 2 ») en plus du « # » Six-Pack (« SR #2 ») — normalisés en sortie
     sans espace superflu (`normSr()`), séparateur gardé (« SR #2 » / « SR-2 »).
  6. Vérifié (11/12/2026, navigateur réel) : Jolly Rogers (19 avions : 9 D3A2, 6 A6M3, 4 F4U-1A, chaque position, qualité de
     pilote et accel exacts, croisés avec `pdftotext -bbox`) et Vicious Bees (8/9 avions du tableau Aircraft:, le 9e gardé
     en note à cause du crénage ci-dessus) lus correctement par les fonctions du lecteur ; flux RÉEL de l'onglet Scenario
     testé de bout en bout pour Jolly Rogers (choix du fichier, choix du scénario, tableau Aircraft rempli, « Create these
     aircraft » → 19 avions créés) ; PAS de régression sur les 12 scénarios Six-Pack (revérifiés en entier après ce
     correctif, mêmes comptes qu'au 12/12/2026) ; `window.__twdErrors` vide dans tous les cas.
- **Ancien sélecteur retiré (12/12/2026, demande de l'utilisateur)** : `tools/build.py` ne lit plus `scenarios/*/*.json` pour
  la page générique (`scenarios()` renvoie toujours `const SCENARIOS = [];`) ; retiré aussi : la section « Scenarios » de
  l'onglet Game (`gmScen` / `gmScenGo`), son code dans `05-panneau.js`, et la ligne `DEFAULT = SCENARIOS[0]...` de
  `03-partie.js` (partie de départ sans sauvegarde : deux avions au milieu de la carte). `scenarios/Jolly Rogers/*.json` et
  `scenarios/Vicious Bees/*.json` restent sur le disque, inchangés, hors dépôt : seul `tools/share.py` les lit encore
  (chemin donné explicitement sur sa ligne de commande), pour en faire une page autonome (`window.TWD_START`) à partager —
  c'est ce qui sert à (re)démarrer ces deux parties, sans rien écrire dans la page générique. **Les parties en cours ne sont
  pas affectées** : elles se chargent depuis la sauvegarde du navigateur (`localStorage`, par dossier de la page), lue AVANT
  tout scénario ou valeur par défaut (03-partie.js) ; vérifié (12/12/2026) qu'une sauvegarde existante se charge toujours
  après ce retrait.

## Lecture de fiche ADC PDF (lot 7 ; src/lire/adc-reader.js, src/js/05v-adc-pdf.js, onglet ADC, 11/12/2026)

- Même principe et même but que le lot 6 : la page lit elle-même le PDF d'une fiche ADC choisie par le joueur (PDF.js), rien
  n'est envoyé ni gardé côté serveur ; AUCUNE valeur de fiche n'est rebakée dans la page construite. Porté depuis
  `tools/extract_adc.py` (mêmes champs, mêmes regex autant que possible) plutôt que réécrit : `pdftotext -layout` donne un texte
  en colonnes fixes (espaces = séparateurs), PDF.js donne les positions (x, y) réelles de chaque morceau de texte — la page
  reconstruit un texte équivalent en colonnes fixes (espace proportionnel à l'écart ÷ largeur moyenne d'un caractère, arrondi,
  mini 1 espace ; indentation de début de ligne pareil) : la quasi-totalité des regex de Python se réutilisent alors presque
  sans changement sur ce texte reconstruit. Pour les positions de table (facteurs d'attaque, colonnes Notes / DEFENSIVE GUN
  COVERAGE), découpage par x réel (fonction `between`) plutôt que par colonne de caractères comme en Python.
- `tableRightEdge` (bord droit du tableau des facteurs d'attaque, calculé depuis les en-têtes de colonnes du tableau lui-même,
  + 15 pt de marge) : sert à la fois à borner la lecture des facteurs d'attaque (pour qu'une Note sur la MÊME ligne physique,
  cas du G3M, ne pollue pas les chiffres) et de seuil universel pour la colonne Notes, plus fiable que la position du mot
  « NOTES » lui-même (coupé bizarrement par le crénage de certaines polices, ex. « NOTE s & VARIANT s » du A6M2 — repéré par
  `squash()`, qui retire tous les espaces avant de comparer).
- Trois mises en page de fiche gérées : fiche simple (chasseurs, pas de DEFENSIVE GUN COVERAGE), fiche bombardier D3A2
  (COVERAGE et NOTES en deux colonnes sous un même en-tête), fiche bombardier « TW » G3M (DEFENSIVE GUN ARCS séparé, un
  tir par arme, juste au-dessus d'un tableau Mission Fuel voisin à peine plus large qu'un espace : lu directement sur les
  morceaux de texte de PDF.js, pas sur le texte reconstruit, pour ne pas mélanger les deux tableaux).
- Vérifié (11/12/2026) : les 6 fiches déjà extraites par extract_adc.py (A6M3, D3A2, A6M2 m21, G3M2 m22, Hurricane Mk.IIB
  (Trop.), F4U-1D) comparées champ par champ à l'extraction Python : tout identique SAUF le texte libre (dgCover/notes, pas
  utilisé par le moteur de jeu — seul `05p-combat.js` a un DEF_ARCS écrit en dur, indépendant) qui diffère parfois d'un mot
  ou d'une phrase de fin (mise en page différente entre pdftotext et PDF.js) : jugé acceptable, la complétude prime sur
  l'ordre exact des mots.
- Fiche lue → gardée dans la partie (state.adcLib, 03-partie.js `cleanAdcLib`/`cleanGame`/`gameData`, demande de l'utilisateur
  du 15/11/2026 « où la garder ? ») plutôt que rebakée dans la page : un bouton « Add to this game's data cards » dans l'onglet
  ADC l'ajoute (identifiant unique dérivé du NOM DU FICHIER lu, comme extract_adc.py — PAS du nom imprimé sur la fiche, qui
  diffère souvent : surnom entre guillemets, « / », abréviation du constructeur — pour qu'une fiche lue ici pour un avion déjà
  extrait par moi reçoive le MÊME identifiant et retrouve sa Minibox déjà faite, build/boxes/<id>.json, sans la refaire ; BUG
  CORRIGÉ le 11/12/2026, trouvé en répondant à « l'auteur du jeu pourra-t-il voir les 3D box ? » : la version d'origine
  utilisait le nom imprimé, sans rapport avec le nom du fichier, pour 6 des 8 fiches ayant déjà une Minibox — la fiche lue en
  direct ne retrouvait jamais la bonne Minibox, silencieusement remplacée par le pion Vassal à plat) et peut l'assigner tout de
  suite à l'avion sélectionné.
  `adcById`/`adcOf`/`adcOptions` (02b-adc.js) cherchent d'abord dans state.adcLib, puis dans ADC_LIB (bakée) ; les fiches lues
  sont marquées « (read from PDF) » dans les listes déroulantes ; lien « Open the data card (PDF) » (`adcPdfUrl`, 05b, 15/12/2026) :
  PDF choisi depuis l'ouverture de la page, sinon PDF joint au dossier de partage (TWD_ADC_FILES, share.py), sinon page ouverte en file://
  depuis build/dist ; dans les autres cas (port 8822 après rechargement…) un texte dit comment rouvrir le PDF, jamais un lien mort. Une partie gardée garde donc ses fiches lues ; « New game » repart propre (sans elles), comme pour le reste de l'état.
- Vérifié (11/12/2026, navigateur réel) : lecture d'un PDF via le bouton, aperçu, ajout + assignation à l'avion sélectionné,
  rechargement de la page (la fiche et l'assignation survivent dans la sauvegarde), liste déroulante de l'onglet Aircraft à
  jour ; `window.__twdErrors` vide.

## Assignation automatique des fiches ADC (lot 8 ; src/js/05w-adc-folder.js, src/body.html, src/js/05u-scenario-pdf.js, 11/12/2026)

- Demande de l'utilisateur, après avoir remarqué (en testant le lot 6) que les avions créés depuis un PDF de scénario n'avaient
  jamais de fiche ADC ni de Minibox : bouton « Select ADC folder… » dans l'onglet Scenario, au-dessus de « Open scenario (PDF) »
  (proposition de l'utilisateur lui-même, suivie telle quelle). Le joueur choisit un DOSSIER (`<input webkitdirectory multiple>` :
  tout le dossier ET ses sous-dossiers, comme `ADC\<pays>\*.pdf`) ; la page lit chaque PDF elle-même (même lecteur que le lot 7,
  `window.FWD_ADC_READER`), rien n'est envoyé ni gardé côté serveur — même principe que les lots 6 et 7. Lecture tolérante :
  un PDF illisible est juste compté à part (« N file(s) could not be read, skipped »), ne bloque pas les autres.
- Quand le joueur crée des avions depuis un scénario PDF (« Create these aircraft »), CHAQUE avion reçoit la fiche qui correspond
  à son TYPE par nom (comme le camp Blue/Red deviné par `scPdfNation` : À VÉRIFIER, jamais imposé) — dans cet ordre : d'abord une
  fiche DÉJÀ CONNUE de LA PARTIE EN COURS (déjà lue en PDF par le joueur — onglet ADC ou ce même dossier — et gardée dans
  `state.adcLib` ; PLUS AUCUNE fiche n'est bakée dans `ADC_LIB`, voir « vide d'ADC » plus bas), pour garder son pion Vassal / sa
  Minibox déjà faits si cette fiche a déjà servi ; sinon, si rien ne correspond encore, une fiche du dossier sélectionné
  ci-dessus, alors ajoutée à `state.adcLib` (une seule fois par fichier lu, même avec plusieurs avions du même type).
  Comparaison par préfixe (`adcBestMatch`, même principe que `counterFor`, 02b-adc.js) : la désignation de la fiche (`shortName`,
  sans constructeur ni surnom, ex. « A6M3 », « Tempest Mk.V ») doit être le DÉBUT du nom de l'avion du scénario, code d'opérateur
  en tête ignoré comme pour le camp (« PAF Temp. II » ne reconnaît PAS une fiche « Tempest Mk.II » : abréviation trop différente,
  cas rare laissé de côté, fiche à assigner à la main dans l'onglet Aircraft). Aperçu (textarea de l'onglet Scenario, avant de
  cliquer) : commentaire « # data card: <nom> » sur les lignes reconnues, sans rien changer encore à la partie.
  **Aucune Minibox n'est fabriquée à la volée** (demande explicite de l'utilisateur, « on ne peux rien faire simplement avec des
  pions ou des box 3D ») : le dossier ne sert qu'à RECONNAÎTRE le type par nom et attacher ses CHIFFRES (fiche ADC), pas à créer
  une image 3D — le pion Vassal / la Minibox ne s'affichent que s'ils existent déjà dans la page sous un nom correspondant
  (`counterFor`), sinon l'avion garde ses chiffres mais reste affiché en silhouette générique ; seul `tools/extract_boxes.py`
  (hors du navigateur, avec poppler, lancé par moi sur demande) sait fabriquer une Minibox depuis les 3 vues d'une fiche.
  `ctr` n'est jamais réglé directement par ce code : laissé à `undefined` sur l'avion créé, `cleanGame` (03-partie.js) le déduit
  tout seul de la fiche assignée (`counterFor(adcLookup(q.adc))`) — il a donc fallu passer `adcLib: state.adcLib` dans l'appel
  `cleanGame({...})` de `scPdfApply()` pour qu'une fiche du dossier qui vient juste d'être ajoutée soit reconnue dès cet appel.
- **Page construite vide de fiches ADC (toujours 11/12/2026, demande de l'utilisateur après avoir comparé à Warbirds Digital,
  qui va plus loin avec un verrou chiffré — jugé disproportionné ici, voir plus bas « version simple » retenue)** : « une personne
  qui se procure l'application peut jouer sans avoir le jeu » sinon. `tools/build.py` n'insère plus `build/data/adc.js` dans
  `<!-- @data adc.js -->` : `adc_lib()` renvoie toujours `const ADC_LIB = [];` (même principe que `scenarios()`, lot 6, pour les
  scénarios). `build/data/adc.js` (donc `python tools/extract_adc.py`) reste nécessaire EN LOCAL pour moi : vérification des
  champs, `tools/extract_boxes.py` (Minibox, a besoin du chemin du PDF dans la fiche) et `tools/share.py` (partage d'UNE partie
  précise, Jolly Rogers / Vicious Bees — lit `build/data/adc.js` lui-même, à part, et n'embarque QUE les fiches de CE scénario,
  inchangé par ce lot). Les fiches lues par un joueur (onglet ADC, « Select ADC folder ») restent dans `state.adcLib`, donc dans
  SA SAUVEGARDE (reprendre une partie en cours les garde), mais jamais dans la page elle-même ni dans une AUTRE partie / « New
  game » (reparti propre, comme le reste de l'état) : à refaire à chaque nouveau scénario, pas à chaque fois qu'on rouvre la page.
- Vérifié (11/12/2026, navigateur réel, après le retrait de `ADC_LIB`) : partie neuve (« New game ») → `ADC_LIB` et `state.adcLib`
  vides ; Jolly Rogers SANS rien lire dans « Select ADC folder » → les 19 avions créés SANS AUCUNE fiche (`adc: null` partout,
  message sans « and data card »), aucune erreur ; en lisant le dossier `ADC\JAP\` (A6M3, D3A2 Val) puis en recréant les avions,
  les 9 D3A2 et 6 A6M3 reçoivent bien leur fiche (lue du dossier, ajoutée à `state.adcLib`, pion `d3a2coral1942top` trouvé par
  nom) ; `window.__twdErrors` vide dans les deux cas. Avant ce retrait, j'avais aussi vérifié (toujours en navigateur réel) la
  correspondance avec une fiche DÉJÀ CONNUE de LA PARTIE (alors bakée, par ex. `hawker-tempest-mk-v`) prioritaire sur le dossier,
  et un type encore inconnu (Bf 109K-4, Six-Pack « Tapped Over Schwerin ») lu depuis le dossier, pion trouvé par nom (`bf109k4t`)
  : ce choix de priorité (connu avant dossier) reste valable maintenant, seulement pour une fiche déjà lue PENDANT la même partie.
- Pas fait : fusionner à la main une fiche du dossier avec une fiche quasi identique déjà dans `state.adcLib` (l'utilisateur n'a
  pas demandé ce cas, jugé rare) ; une fiche du dossier reste typée « (read from PDF) » dans les listes déroulantes, comme au
  lot 7 ; pas de verrou chiffré (contrairement à Warbirds Digital) : sans PDF à donner, le joueur n'a simplement aucune fiche.

## Hammerhead, volets, zone de danger du head-on (lot 9 ; src/js/05d-manoeuvre.js, 05e-onglet-mv.js, 05g-init.js, 05p-combat.js,
05r-emports-pv.js, 03-partie.js, 12/12/2026)

- Demande de l'utilisateur, après le lot 8 : « hammerhead, volets, zone de danger du head-on, tir défensif des autres
  bombardiers ». Les trois premiers sont de nouvelles règles FW ; le quatrième n'ajoutait rien (voir plus haut, lot 9) — resté
  sans réponse de l'utilisateur à ma clarification, considéré clos pour l'instant.
- **Hammerhead (7.0)** : déclarable (case « Declare Hammerhead at end of this move », onglet Maneuver) seulement si le tour finit
  en montée verticale (VC) à la vitesse mini ajustée ± 0.5 (`R.hhOk`, calculé en fin de `simulate()` sur les champs déjà
  finalisés `R.endPitch` / `R.end` / `R.endAlt`, et sur l'absence de gouvernail détruit, 7.0). Carry « HH » (p.mcarry, comme
  « NG2 », « SPIN2L »…) porté au tour suivant. Au tour suivant : puissance et bank au choix (bank « au succès », menu dédié),
  puis jet % + modificateurs du décrochage (même table que 4.5, `stallMods`) ≤ 60 = réussite (demi-tour, piqué vertical, bank
  choisi, vitesse mini ajustée, MC = 0, vol normal ensuite — compte comme la transition du tour) ; > 60 = échec (cap et
  attitude inchangés, vitesse mini − 0.5, procédure de décrochage / vrille pour le tour). Champ dédié `mv.hhRoll` (PAS `mv.ooc`,
  déjà utilisé par le décrochage / la vrille) : un échec enchaîne sur le mécanisme de décrochage EXISTANT sans aucune
  modification de son code, puisque `mv.ooc` reste intact pour lui (vérifié par test direct, succès ET échec, voir plus bas).
  Interdits pendant le tour de déclaration (7.0) : tir aux armes fixes, tir défensif (non traité, l'avion n'est pas tireur
  principal visé) et largage de bombes (`shotOf` dans 05p-combat.js, `jettWhy` dans 05r-emports-pv.js). Initiative (8.1) : un
  Hammerhead en cours de résolution est classe « U » (`isOoc`, 05g-init.js), comme décrochage / vrille / compressibilité.
- **Volets de manœuvre (5.8.1)** : réduisent de 0.5 la vitesse mini des virages (rateMin, PAS la vitesse mini de palier) — mais
  SEULEMENT à partir du tour qui suit leur sortie (« the benefits... are not received on the turn of transit »), et jamais en
  vol NG (6.5, exclu explicitement de `rateMin`). + 1 decel tant qu'ils sont sortis OU qu'ils rentrent ce tour (5.8.1, résumé des
  Play Aids). Détection par le texte de la fiche (`hasFlaps`, pas de champ structuré dans les fiches FW) : avion ayant « flap »
  dans ses notes, sauf exclusion explicite (« only have up or landing setting », Gladiator Mk.II — testé, n'a pas le bénéfice).
  Persisté sur l'avion (`p.flaps`: "" ou "mvr", 03-partie.js, 05e `applyMove`) pour que le bénéfice du tour suivant dépende bien
  de l'état réel en fin de tour précédent. Pas fait : survitesse des volets (dégâts si au-delà de la limite ADC ou de la vitesse
  maxi de palier) — jugé disproportionné pour l'usage de l'utilisateur, à signaler si besoin plus tard.
- **Zone de danger du head-on (10.3)** : un tir frontal déclenché DANS le CRR (Collision Risk Range, déjà calculé, `S.crr` /
  `S.inside` / `S.detNeed`) active une zone de danger entre les deux avions, QUE LE TIR PARTE OU NON (`state.dz`, créée dans
  `fire()` juste après le jet de détermination). Si l'un des deux entre ensuite dans 1 hex / ± 300 ft de l'autre (contrôlé à
  chaque fin de tour, `endChecks()`, pendant le tour de déclaration ou le suivant), un contrôle de collision (3.3) est ajouté
  à la liste de l'onglet Combat, avec des modificateurs propres à la règle 10.3 en plus des modificateurs génériques déjà
  codés (taille, pilote, avant / arrière, plus lent) : « CRR range » selon le nombre de hexes dans le CRR à la déclaration
  (0 / +5 / +10 / +20 / +30), − 5 par avion en virage (bank ≠ LV / IV, approximation : la règle ne distingue pas le sens),
  − 5 par avion n'ayant pas tiré aux armes fixes sur l'autre CE TOUR, et la qualité du pilote qui a DÉCLARÉ le tir frontal
  (`dz.pq` / `dz.hero`, mémorisée à la création, séparée du modificateur générique de l'avion contrôlé). Une zone ne donne
  droit qu'à UNE tentative de contrôle (retirée de `state.dz` dès qu'elle est contrôlée, collision ou non, dans `doCheck()` —
  PAS dans `endChecks()`, appelée à chaque rendu de l'onglet : la retirer dès qu'elle apparaît dans la liste l'aurait fait
  disparaître avant que le joueur ait pu cliquer) ; sinon elle expire simplement au tour suivant sans avoir servi.
  **Simplification (remplacée au lot 39)** : la règle dit que la zone disparaît aussi dès que les deux avions ont dépassé leurs lignes
  3:00 / 9:00 respectives — pas réimplémenté (géométrie jugée trop complexe pour le bénéfice), remplacé par l'expiration au
  tour suivant ci-dessus. `state.dz` persisté (cleanGame / gameData, 03-partie.js) comme `state.shots` / `state.checks`.
- Vérifié (12/12/2026, navigateur réel, par appel direct des fonctions exposées `window.__twd.simulate / shotOf / fire /
  endChecks / doCheck`, un avion F4U-1D avec sa vraie fiche injectée) : volets — pas de bénéfice le tour de sortie (TT min
  resté à 3.0 à 2.5 kt), bénéfice dès le tour suivant si redéclarés (TT min descendu à 2.5, testé en comparant un virage à
  2.5 kt accepté avec le bénéfice et refusé sans), + 1 decel affiché correctement, persistance `p.flaps` après Apply ; un bug
  trouvé et corrigé en le testant (`applyMove()` utilisait une variable `mv` jamais déclarée → ReferenceError, le tour ne
  s'appliquait jamais : corrigé en ajoutant `const mv = planOf(p)`). Hammerhead — avion en attente (`oocNeed: "hammerhead"`,
  erreur si on tente de voler), succès (demi-tour, piqué vertical, vitesse mini), échec (vitesse mini − 0.5, enchaîne sur
  `oocNeed: "stall"` sans aucune modification du mécanisme de décrochage existant). Zone de danger — tir frontal dans le CRR
  (3 hexes dedans, seuil 70) créant la zone, PAS de candidat de collision tant que la portée réelle reste > 1 hex, candidat
  apparu dès que les deux avions sont ramenés à 1 hex d'écart (même après plusieurs appels de `endChecks()`, la zone n'est pas
  perdue avant d'être contrôlée), modificateurs CRR range / virage / tir non rendu / qualité du pilote déclarant tous vérifiés
  séparément (0 et +10 pour le CRR range selon les hexes dedans, − 5 par avion en virage, − 5 par avion n'ayant pas tiré,
  − 10 pour un pilote vétéran + héros), zone retirée après un seul contrôle (collision ou pas). `window.__twdErrors` vide dans
  tous les cas, aucune nouvelle erreur console après le correctif d'`applyMove()`.

## Tir défensif Tiger Wings (lot 10, FAIT puis RETIRÉ le 12/12/2026 ; infobulles conservées)

- Demande initiale de l'utilisateur (12/12/2026) : des parties commencent à mélanger les règles Fighting Wings et Tiger Wings ;
  il a demandé la règle de tir défensif des bombardiers de Tiger Wings (14.3) comme option décochée par défaut (case « Tiger
  Wings bomber defensive fire » dans une section « Optional rules » de l'onglet Scenario, aiguillant `renderDefFire()` entre
  deux moteurs, `defOf`/`defFire` FW et de nouvelles fonctions `defOfTW`/`defFireTW` dans 05p-combat.js, plus le branchement
  PBEM dans 05h-mp.js) — entièrement fait et vérifié (navigateur réel, moteur et UI, chiffrages comparés aux deux règles sur
  le scénario Vicious Bees).
- **Retiré le même jour** : l'utilisateur a réalisé que la règle de tir défensif des bombardiers de Tiger Wings EST celle de
  Fighting Wings (10.5) — ce n'est pas une règle distincte/simplifiée, contrairement à ce qu'il pensait en la demandant. La
  règle FW 10.5 reste donc la SEULE règle de tir défensif de l'appli, de nouveau sans option (comme avant le lot 10) : section
  « Optional rules » retirée de `src/body.html` ; `state.opts.twDefFire`, `renderDefFireTW()`/`defCandidatesTW` (05q-onglet-
  combat.js), `defFireWhyTW`/`gunMaxRange`/`defBestGunTW`/`defOfTW`/`defTextTW`/`defFireTW` (05p-combat.js), le branchement
  `p.defDecl.tw` (05h-mp.js) et la case `opts` de `cleanGame`/`gameData` (03-partie.js) supprimés ; `window.__twd` ne les
  expose plus. `Vicious Bees.json` garde encore `opts.twDefFire: true` sur le disque (champ mort, plus lu par rien) — pas
  touché : l'utilisateur avait déjà coché/décoché cette case lui-même dans sa propre partie, ce n'est pas à moi de rééditer
  son fichier de sauvegarde pour un simple réglage qu'il gère depuis la page (voir [[feedback-ui-toggles-user-does-it]]).
- **Conservées** : les infobulles cliquables (`<details class="infobox">`, CSS `.infobox`) ajoutées au même lot pour « Select
  ADC folder », « Open scenario (PDF) », « Formations (8.5) » et « Map » — demande séparée (aérer l'onglet Scenario), toujours
  valable, non concernée par ce retrait.
- Vérifié (12/12/2026, navigateur réel, build/dist/flight-table.html, config « dist », partie Vicious Bees réelle rechargée
  depuis `localStorage`) : section « Optional rules » bien absente, onglet Combat → Defensive fire affiche à nouveau
  uniquement « (10.5; resolved before the fixed gun attacks) » / « Gunners » (plus de bascule), tir défensif FW normal
  (combinaison par formation, restriction de portée) fonctionne comme avant le lot 10 ; `window.__twdErrors` vide.

## Roulis + virage simultané (lot 11 ; src/js/05d-manoeuvre.js, 05e-onglet-mv.js, 12/12/2026)

- Demande de l'utilisateur (« Ajouter la règle bank + turn qui n'est pas encore présente ») : règle 5.2, « Rolling While
  Turning » — en roulant entre LB et IL, ou entre RB et IR, les FPs dépensés pour le roulis peuvent AUSSI compter pour un
  virage dans le sens du bank. Le moteur savait déjà faire compter un roulis pour un virage DÉJÀ DÉCLARÉ (ligne « Turn »
  jouée avant le roulis, ou virage reporté du tour précédent, p.mcarry) ; il manquait le cas où le roulis est la toute
  première action du virage (pas de virage en cours) — exactement le trou relevé dans « Mouvements collés » (Zero #6,
  Vicious Bees tour 1).
- `simulate()` (bloc `rolling`) : si aucun virage n'est en cours, que le roulis est entre LB/IL ou RB/IR (`sameSideRoll`,
  pas un snap roll), et que la ligne choisit un rythme (`L.rate`), ces FPs démarrent un nouveau virage dans le sens du
  roulis — mêmes contrôles qu'une ligne « Turn » normale (vol pur vertical, transition NG, ET interdit aux recrues, rythme
  légal à la vitesse et à la bande), même paiement de decel (une fois), `R.rateMax` et `posTurns` mis à jour pareil (pour
  les effets NG inversés, 3.6). Le reste (continuer ce virage sur une ligne « Turn » séparée ensuite, le reporter au tour
  suivant via `p.mcarry`, l'abandonner en roulant vers LV/IV ou IV) réutilise tel quel le mécanisme déjà en place. Un
  rappel du progrès (« TTR turn 3/4 ») est ajouté au texte de la ligne — avec le mot « turn » exprès, pour ne pas
  ressembler au format d'une vraie ligne « Turn » (« TTR 3/4 ») et éviter qu'un texte collé relisant ce rappel le prenne
  pour une deuxième action (voir plus haut, « Mouvements collés »).
- Onglet Maneuver (05e) : les lignes « Roll left » / « Roll right » (pas les snap rolls) ont maintenant, comme « Turn »,
  un menu déroulant à côté (« no turn » ou un rythme) ; il est ignoré sans erreur si le bank du moment ne permet pas de
  virage dans ce sens (roulis depuis LV, par exemple) — le moteur s'en charge, rien à vérifier côté affichage.
- Vérifié (12/12/2026, navigateur réel, par appel direct de `window.__twd.simulate` sur une fiche de test complète,
  Hurricane Mk.IA (Trop.) rééditée pour la bande ML) : un roulis RB → IR de 3 FPs démarre bien un virage TT (decel payé une
  fois, `TTR turn 3/4`, pas d'erreur) ; enchaîné sur une ligne « Turn » séparée, le virage continue et exécute le facing
  (EZR, 2 puis 3/3, facing NNE) ; un snap roll avec un rythme choisi ne déclenche RIEN (aucun decel de virage ajouté) ;
  un rythme trop rapide pour la vitesse de départ (BT à 2.0) est refusé avec le même message qu'une ligne « Turn » normale.
  Testé aussi dans l'onglet Maneuver réel (undo puis replanification d'un G3M2 de la partie Vicious Bees en cours) : le
  menu « + EZ turn » apparaît bien à côté de « Roll right », n'ajoute aucune erreur quand le bank ne permet pas de virage
  (LV) ; l'avion a été remis exactement dans son état d'origine après coup (`p.acc` corrigé à la main, fiche de test
  retirée de `state.adcLib`) pour ne pas abîmer la partie en cours. `window.__twdErrors` vide dans tous les cas.
- **Roulis + virage dans le texte collé (toujours lot 11, 12/12/2026)** : demande de l'utilisateur après coup (« Peux-tu
  inclure un bank+turn dans la même ligne ? C'est assez courant ») — le point « Pas fait » ci-dessus (pas trouvé assez
  important pour être fait d'emblée). Vérifié que c'est bien courant : `Documents originaux/Exemples de mouvement/Moves.txt`
  (tour 3 du Zero #02, écriture réelle d'un joueur) contient exactement ce cas, « 2H/1V RR 2/2 to IR EZ 3/3 R30 to W » — la
  ligne ne déclare que 2H/1V = 3 FPs au total, alors que la lecture d'avant (`cmActions`) aurait additionné le roulis (2) et
  le virage (3) séparément = 5, soit 2 FPs de trop (les FPs du roulis et les 2 premiers FPs du virage sont LES MÊMES, 5.2,
  pas deux blocs qui s'additionnent — exactement ce que lot 11 vient d'ajouter au moteur).
  `cmActions` (05t-check-move.js) fusionne maintenant un roulis (RR/RL, pas un snap) directement suivi d'un virage : le
  roulis porte le rythme du virage (comme l'onglet Maneuver), et si le virage demande plus de FPs que le roulis n'en a
  besoin, le reste devient une ligne de virage ordinaire (avec son facing). Résultat pour l'exemple ci-dessus : ligne 1 =
  roulis RR 2 FPs (rythme EZ, termine à IR) ; ligne 2 = virage EZ ordinaire, 1 FP (3 − 2), facing R30 vers W — total 3 FPs,
  conforme à « 2H/1V ». Une note dédiée du Check move signale la fusion (« roll + turn share the same N FP(s) (5.2)… »).
  **Pas fusionné à ce stade** (gardé tel quel, comme avant ; complété juste après, voir « Virage + roulis, ordre inverse »
  plus bas) : un VIRAGE suivi d'un roulis (ordre inverse). Un autre exemple réel trouvé dans le même fichier, « 1V BT 1/1
  L30 to SW RL 3/3 to IL », a une ligne ne déclarant qu'1 FP mais un roulis qui réclame 3 FPs cumulés — ce n'est PAS un
  partage de FPs sur cette seule ligne (impossible, 3 > 1) mais un roulis qui s'accumule SILENCIEUSEMENT sur PLUSIEURS
  lignes précédentes (non noté à chaque fois par ce joueur), un style d'écriture bien plus libre que le cas « roulis puis
  virage » ci-dessus : fusionner CE cas précis (cumul sur plusieurs lignes) sans se tromper demanderait de suivre un
  roulis en arrière-plan sur TOUT le mouvement, pas seulement la ligne — jugé trop risqué à deviner sans un vrai cas qui
  échoue à corriger ; reste à faire à la main dans le tableau si un joueur écrit son mouvement ainsi (toujours vrai : un
  garde-fou, ajouté juste après, fait retomber automatiquement sur ce comportement plutôt que de fusionner à tort).
- Vérifié (12/12/2026) : par appel direct (`cmActions`/`parseCheckMove` temporairement exposés sur `window.__twd`, retirés
  ensuite) sur une page neuve (serveur de test privé, port 8824, **pas** la partie Vicious Bees en cours partagée avec
  l'autre session) — fusion correcte (2 FPs partagés + 1 FP de reste) ; rejoué en entier par `simulate()` sur une fiche de
  test (A6M3), avec un pitch de palier (LVL, pour ne pas fausser le calcul par la règle 5.5 « steep/vertical : Turn Chart
  à vitesse −1.0 », repéré en testant d'abord avec un pitch STC) : roulis RB → IR exécuté, virage EZ 2/3 puis 3/3,
  facing +30° exécuté, aucune erreur nouvelle. Puis testé dans l'onglet Maneuver RÉEL (page neuve, même serveur de test,
  A6M3 #1 par défaut, sans fiche ADC assignée) : le texte exact de Moves.txt collé dans « Moved on paper instead? » →
  Check move affiche bien la nouvelle note de fusion ; les messages « Not legal » restants viennent seulement de l'absence
  de fiche ADC et d'un bank/pitch de départ différents de ceux du vrai Zero (pas de la fusion elle-même). `window.__twdErrors`
  vide. Partie Vicious Bees en cours non touchée cette fois (serveur et port séparés).
- **Virage + roulis, ordre inverse (toujours lot 11, 12/12/2026)** : demande de l'utilisateur après coup (« Autre règle
  manquante à ajouter ? Oui le virage + roll »), avec deux exemples réels tirés par lui de ses propres fichiers de
  mouvements : « 1V BT 1/1 L30 to SW RL 3/3 to IL » (virage 1 FP < roulis 3 FP) et « 3H HT 3/3 L30 to SSW RR 3/3 to LB »
  (virage 3 FP = roulis 3 FP, confirmé verbatim dans `FW Oscars over Darwin.txt` ligne 56). `cmActions` fusionne
  maintenant les DEUX ordres (roulis puis virage, ou virage puis roulis) et les trois cas de besoin : virage > roulis
  (déjà fait, inchangé) ; virage ≤ roulis — plus de ligne « Turn » à part pour porter un facing éventuel (le roulis a
  déjà tous les FPs disponibles) : nouveau champ `L.tfac` (moteur, 05d-manoeuvre.js, distinct de `L.fac` réservé au
  facing des roulis verticaux) qui fait exécuter le facing du virage PAR LA LIGNE DE ROULIS elle-même, dès que son
  virage est terminé, avec les mêmes mécanismes qu'une vraie ligne « Turn » (decel par 30° supplémentaire, bascule
  `invPosFac`/`ngUprightFac`, remise à zéro du virage pour un éventuel cycle de 30° suivant) ; si le roulis a encore des
  FPs à jouer après (virage fini avant le roulis, 1er exemple), une 2e ligne de roulis NUE (sans rythme) les prend.
  **Garde-fou** : la fusion n'a lieu que si le TOTAL de FPs qu'elle réclame (le plus grand des deux besoins) retombe
  exactement sur les FPs DÉCLARÉS de cette ligne (« nH »/« mV » de tête) — sinon, pas de fusion (comportement d'avant,
  deux actions séparées) : c'est exactement ce qui distingue les deux exemples de l'utilisateur. Le 2e (3 FP = 3 FP)
  retombe juste et se fusionne. Le 1er, lu SEUL sur sa ligne, voudrait aussi fusionner (1 FP + 2 FP de reste = 3), mais
  dans son VRAI mouvement à 4 lignes cette ligne ne déclare que 1 FP (« 1V ») — le roulis puise en réalité sur des FPs de
  lignes PRÉCÉDENTES (non notées comme roulis par ce joueur), un cas déjà identifié ci-dessus comme trop risqué à deviner
  sans suivre un roulis en arrière-plan sur tout le mouvement : le garde-fou fait retomber automatiquement sur l'ancien
  comportement (pas de fusion, à corriger à la main) plutôt que de fabriquer 2 FPs qui n'existent pas sur cette ligne.
  **Bug du moteur trouvé et corrigé en testant le 2e exemple (RR de IL vers LB, un roulis qui « sort » d'un bank
  inversé plutôt que d'y « entrer »)** : le virage déclenché par un roulis (lot 11, gate `!turn && sameSideRoll...`)
  mémorisait `turn.dir` = la LETTRE du roulis (« R » ou « L », sens de rotation du cercle des 6 bank) au lieu du
  CÔTÉ du virage (`bankDir()`, gauche/droite) — les deux coïncident pour un roulis qui approfondit le bank (LB → IL,
  RB → IR, déjà testé en lot 11) mais PAS pour un roulis qui en ressort (IL → LB, IR → RB : lettre opposée, même virage
  en cours) — un virage à gauche en cours était abandonné par erreur dès qu'un roulis « sortant » apparaissait. Corrigé
  (`turn = {..., dir: bankDir(), ...}` à la création) ; la vérification de continuité un peu plus bas comparait aussi
  `turn.dir === dir` (la lettre de CE roulis précis) au lieu de se fier au contrôle d'abandon juste au-dessus (qui
  garantit déjà `turn.dir === bankDir()`) — simplifié en retirant cette comparaison redondante et fausse.
  Vérifié (12/12/2026, navigateur réel, par `simulate()` direct sur une fiche de test et par le Check move réel de
  l'onglet Maneuver, serveur de test privé, port 8825, **pas** la partie Vicious Bees en cours) : les deux exemples
  réels fusionnent/ne fusionnent pas exactement comme prévu (note « roll + turn share the same N FP(s) » pour le 2e,
  note « read as 2 actions » pour le 1er) ; `simulate()` sur le 2e exemple (IL → LB) exécute le bank ET le facing de
  30° sans erreur (bug du `turn.dir` ci-dessus corrigé après l'avoir trouvé exactement sur ce test) ; re-testé aussi le
  sens RB → IR (régression) et le cas roulis-puis-virage déjà committé (`a162e4e`) : inchangés. `window.__twdErrors`
  vide dans tous les cas, y compris après le retrait final de l'export de débogage temporaire.

## Test du Check move sur un vrai journal PBEM, Curtiss Hawk 75A-3 (lot 12 ; src/js/05t-check-move.js, 03-partie.js, 12/12/2026)

- Demande de l'utilisateur (« Tests mouvements », puis le fichier) : tester le moteur / le Check move sur un vrai journal de
  mouvements écrit à la main, `C:\Users\xhard\Desktop\Vassal2\FW\Training\FW Training Game.txt` (Curtiss Hawk 75A-3, avion pas
  encore utilisé dans ce projet, tours 10 à 21). Fait dans un bac à sable isolé : nouvelle config `.claude/launch.json`
  « test » (port 8825, même `build/dist/`, `localStorage` séparé de la vraie partie Vicious Bees du port 8822 — jamais touchée)
  ; fiche ADC Hawk 75A-3 extraite à part (script ponctuel du scratchpad, page 4 du PDF multi-pages `Fighting_Wings_ADC_set_12_
  French_Hawks.pdf`, hors du filtre normal de `extract_adc.py`) — UNIQUEMENT pour ce bac à sable, jamais ajoutée à
  `adc_manual/` ni à la commande d'extraction habituelle : à refaire proprement (page 4 gérée par le script) si l'avion doit
  rejoindre le projet pour de bon.
- **Quatre vraies lacunes du Check move trouvées et corrigées** (vérifiées ensuite en rejouant plusieurs tours du journal
  dans le navigateur réel du bac à sable, « No rule problem found » + fin de tour qui retombe sur celle écrite) :
  1. Roulis compact franchissant PLUSIEURS crans de bank en une seule ligne (« 2H RL 2/2 to IR » depuis IL, 2 crans par IV) :
     le moteur (05d-manoeuvre.js) ne fait avancer le bank que d'UN cran par ligne (« one line per maneuver ») ; nouvelle
     fonction `splitRollSteps()` (05t-check-move.js) qui coupe une telle ligne en autant de lignes d'un cran chacune, FPs
     répartis également (seulement si le total se divise exactement), à partir du bank RÉEL de l'avion au moment du Check
     move (`parseCheckMove(text, startBank)`, nouveau 2e paramètre, passé par `runCheckMove()` et `readReport()`).
  2. Ligne d'OC entre parenthèses (« (MC=-0.2, V=0.0, OC=0.0) = -0.2 ») non reconnue (le code attendait que la ligne commence
     littéralement par « MC » / « M ») : regex assouplie (`/^\(?\s*MC?\s*[=:]/i`).
  3. Virage / roulis en cours écrit en toutes lettres, « BT L1/2 » ou « RR 1/2 » / « RL1/2 » (rythme ou « R » générique, côté,
     fait/total), au lieu de la forme courte attendue par `parseLine` (« 1BTL », « 1RR ») : deux normalisations ajoutées
     juste avant le découpage en jetons de `parseLine` (03-partie.js), sur le même principe que celle déjà faite pour
     slip/skid dans `parseCarry` (05d-manoeuvre.js) — l'une pour les rythmes de virage (EZ/TT/HT/BT/ET), l'autre pour le
     roulis générique (« R » + côté collés, avec ou sans espace avant les chiffres : « RR 1/2 » et « RL1/2 » tous les deux).
- **Repéré, PAS corrigé (lacunes restantes, laissées de côté par prudence plutôt que de deviner une règle mal comprise)** :
  - « 1V TIFF R30 to W » et « RV to SE RL to RB » : lus depuis le lot 40.
  - Écart numérique constaté sur un tour (Turn 12 #02) entre la fin calculée et la fin écrite par le joueur, entièrement
    expliqué par une valeur de « vitesse maxi atteignable » probablement fausse dans la fiche Hawk 75A-3 extraite à la
    va-vite pour ce test (pas une erreur de moteur ni de parseur) — à revérifier si cet avion est extrait pour de bon un jour.
  - Transposition de chiffres d'hex probable dans le journal lui-même (« 3240 » écrit vs « 3420 » recalculé, Turn 12 #02) :
    coquille de recopie humaine, sans rapport avec le code.
- Config `.claude/launch.json` « test » (port 8825) laissée en place (utile pour de futurs tests isolés sans toucher la
  partie Vicious Bees en cours) ; fiche Hawk 75A-3 du bac à sable non committée nulle part (seulement dans le `localStorage`
  de ce port, hors du dépôt). `window.__twdErrors` vide dans tous les cas testés.

## Roulis étalé sur plusieurs lignes, texte collé (lot 13 ; src/js/05t-check-move.js, 05d, 05e, 12/12/2026)

- **Lettre du côté (21/12/2026)** : virage terminé = « HT 2/2 L30 to W » ; « HTL 1/2 » seulement pour le virage reporté au tour suivant (et « 1HTL » dans les crochets).
  Le moteur écrit toujours la lettre, puis l'enlève en fin de `simulate()` (`side1`). Les exemples « BTL 2/2 L30 » de ce fichier sont l'ancienne écriture, toujours lue.
- Convention d'écriture de l'utilisateur : une manœuvre de plusieurs FPs tient sur UNE ligne, FPs groupés (« 1H/1V BTL 2/2 L30 to
  N », pas « 1H BTL 1/2 » puis « 1V BTL 2/2 … »). À suivre pour tout mouvement écrit pour lui ou pour un autre joueur.
- « x/y » compte depuis le DÉBUT de la manœuvre : `cmActions(rest, lineFPs, ctx)` retire ce qui est déjà joué (ctx = roulis et
  virage en cours, suivis ligne à ligne par `cmNextCtx`, au départ le report du tour précédent, p.mcarry). Avant, « RL 1/3 » puis
  « RL 3/3 to IL » sur des lignes de virage étaient additionnés (14 FPs au lieu de 6). Un roulis qui commence sans finir prend les
  derniers FPs de la ligne ; les HFPs / VFPs déclarés sont répartis entre les actions ; « BTL turn 1/2 » (Log de la page) est lu.
  Un roulis partiel ne change plus le bank suivi par `splitRollSteps` (L.part, retiré avant le moteur).
- Vérifié : 63 mouvements réels (Moves.txt, Oscars over Darwin, tour 1 de Vicious Bees, Training Game) relus avant / après :
  62 identiques, 1 mieux lu (VFP sur la bonne ligne) ; Hurricane #3 tour 2 en 4 écritures, aller-retour par le Log compris.
- Virage + roulis plus court que lui = UNE ligne du tableau et du Log : `L.rn` sur une ligne « Roll » avec rythme (FPs du roulis :
  > 0 les derniers de la ligne, < 0 les premiers, 0 = tous) ; `simulate()` la joue en deux parties (`parts`) et réunit le texte.
  Onglet Maneuver : menus « facing » (L.tfac) et « roll: last FP… » (L.rn) sur ces lignes. Vérifié : même trajet qu'en deux lignes,
  aller-retour par le Log, changement à la main dans le tableau.
- Pas fait : roulis plus long que le virage écrit sur la même ligne (encore deux lignes du tableau).

## Notes entre crochets comptées : munitions, impacts, charge (lot 14 ; src/js/03-partie.js, 05t, 05e, 05-panneau, 12/12/2026)

- Origine : sauvegarde du tour 2 de Vicious Bees où « LG 1/5x5 », « W1 1/9 », « 1H/0C » n'étaient que du texte et où une ligne collée
  sans « [loaded] » avait retiré la charge de six Nells.
- `readNotes(a, texte)` : « arme tirés/total » (1/9 = 1 point TIRÉ, total = celui de la fiche, « 5x5 » = chargeurs, W1 = W1-L) et
  « nH/mC » ; arme ou total absent de la fiche (« RR 1/2 », « HT 1/3 ») : laissé en texte. `absorbNotes` les met dans p.ammo, p.hits,
  p.hitsLog, p.critW (critiques écrits mais inconnus de la page : affichés, effet PAS appliqué) et les retire de p.mcarry ; `lineOf`
  les réécrit d'après le compte de la page (`notesText`) : elles suivent donc les tirs.
- `mergeLine(p, d, exact)` : note ou charge absente = rien ne change ; texte collé = les munitions ne remontent pas, les hits ne
  baissent pas ; ligne éditée à la main dans Aircraft (exact) = le nombre écrit remplace (« W1 0/9 » = plein). « [unloaded] »,
  « [jettisoned] », « [no bombs] » = plus de charge ni de bombe.
- Check move d'un seul avion : bouton « Count it on this page » ; tour entier : « counted from the brackets: … » puis Apply (annulable).
- Anciennes sauvegardes : notes restées en texte comptées au chargement (cleanGame) ; une charge perdue avant n'est pas devinée.
- Partie corrigée du tour 2 : `Vicious Bees - turn 2.json` (n'existe plus ; le dossier garde « FW game - … turn 2 - 2026-12-13.json » ; servait au dossier de partage ; copie nommée
  « Vicious Bees.json » dans un dossier temporaire pour que share.py garde le nom du dossier).

## Facing gratuit combiné à un virage (TIFF, règle 6.6) (lot 15 ; src/js/05d-manoeuvre.js, 05t-check-move.js, 05e-onglet-mv.js, 13/12/2026)

- Demande de l'utilisateur, avec un exemple réel chiffré : « une transition de 2 ou plus donne droit à un transition induced
  free facing TIFF, règle 6.6. Le virage en TIFF n'est pas compté dans la ligne de puissance ». Son exemple (3 lignes, puissance
  identique sauf le decel du virage de la 3e ligne) :
  ```
  2H BTL 2/2 L30 to NNE (2539)
  1H/1V RL 1/3, BTL 2/2 L30 to N (2640)
  1H/1V RL 3/3 to IL, BTL 2/2 L30 to NNW (2739)      →  avec TIFF : 1H/1V RL 3/3 to IL, TIFF BTL 2/2 L30 to NNW (2739)
  (4p)-(6cl+4tr+9t(BT)-2TrCr)= 4-17= -13              →  avec TIFF : (4p)-(6cl+4tr+6t(BT)-2TrCr)= 4-14= -10
  ```
  Même FPs, même cap, même bank des deux côtés : seul le decel du virage de la 3e ligne change (−3, un 30° de moins facturé).
- Texte exact de la règle (6.6, `rules.txt`, scratch non suivi par Git, extraction du PDF des règles, jamais commitée) : l'avion
  banké à gauche ou à droite tout le mouvement (rouler entre droit et inversé du MÊME côté est permis, pas vers LV ni IV) et qui
  a transitionné 2 pas ou plus (dans, à travers ou hors d'une attitude steep ou vertical) a droit à UN changement de facing de 30°
  gratuit, seulement après la dépense d'un FP entièrement dans la SECONDE MOITIÉ du mouvement (FVT, arrondi au-dessus pour un
  total impair) ; sens imposé (dans le sens du bank pour une transition « pull », à l'opposé pour une « push ») ; **« The facing
  change is free... and may be combined with facing changes from normal turning »** — c'est cette dernière phrase qui manquait :
  le code existant (action « free », autonome, 0 FP, déjà juste sur toutes les autres conditions) ne savait QUE prendre ce facing
  TOUT SEUL sur sa propre ligne, jamais combiné à un virage normal qui a ses propres FPs — exactement le cas de l'exemple
  ci-dessus (3e ligne : virage BT normal de 2 FPs, auquel le TIFF s'ajoute SANS changer le trajet, juste sans son decel).
- `05d-manoeuvre.js`, branche `act === "turn" || "ngturn"` : nouveau champ de ligne `L.tiff` (posé sur le virage lui-même, PAS
  une ligne « free » à part). Si présent : mêmes contrôles que l'action « free » existante (un seul par mouvement, transition 2+
  pas steep/vertical, banké au même côté tout le mouvement, après un FP de la seconde moitié) + un contrôle de sens (`tiffDir`,
  même formule que « free » : pull → sens du bank, push → sens NG) comparé au sens RÉEL de CE virage (`dir`) — en pratique
  toujours d'accord, puisqu'un pull n'autorise que « turn » (5.9 interdit NG+pull) et un push que « ngturn » (6.5 interdit le
  positif+NG), donc les deux sens coïncident toujours quand le reste du moteur laisse la ligne s'exécuter ; gardé quand même par
  prudence. Si valide : le PROCHAIN decel de 30° de CE virage (le premier `addD` rencontré, via une petite fonction `chargeTurn`
  qui remplace les deux points de charge existants, le 1er 30° d'un nouveau cycle et les 30° « extra » de la même ligne) est
  sauté au lieu d'être facturé, `freeDone` est marqué (un seul par mouvement, comme « free ») et le texte de la ligne reçoit
  le préfixe « TIFF » + « (6.6) » (« TIFF BTL 2/2 L30 to NNW (2739) », identique à l'écriture de l'utilisateur). Le decel sauté
  n'est PAS non plus compté dans `turnTot` (sert au crédit de transition, 6.1.4) : un facing gratuit n'a pas à agrandir ce crédit.
  Si une condition échoue : erreur affichée (même texte que l'action « free », préfixé « TIFF: ») ET le decel est quand même
  facturé normalement (rien n'est perdu ni sauté par erreur).
- `05t-check-move.js` (texte collé) : la regex du virage (`cmActions`) accepte maintenant un préfixe optionnel `TIFF` ou `TIF`
  juste avant le rythme (« TIFF BTL 2/2 L30 to NNW », « TIF HT 2/3 R30 to W »), posant `a.tiff = true` sur l'action ; sans ce
  préfixe, rien ne change (même lecture qu'avant). La ligne « TIF L30 to W » SEULE (action « free » autonome, 6.6, déjà lue
  depuis le lot 2) reste reconnue par son propre code, inchangée (elle n'a pas de rythme après « TIF », ma nouvelle regex ne la
  capture pas, pas de conflit).
- Onglet Maneuver (05e) : menu « normal / TIFF: 30° free (6.6) » à côté des lignes « Turn » / « NG turn », posant `L.tiff`
  (bool) ; remis à zéro si la ligne change de type d'action.
- Vérifié (13/12/2026, navigateur réel, serveur de test privé port 8825, **pas** la partie Vicious Bees en cours ; avion de test
  avec la fiche Hurricane Mk.IA (Trop.) de `adc_manual/` injectée dans `state.adcLib`, turnDecel BT = 3, par appel direct de
  `window.__twd.simulate`) : un virage BT de 3 lignes avec une transition `pull:HT:2` (2 pas, vers steep) — sans TIFF, deux
  charges de 3 (decel « bt », total 6) ; avec TIFF sur la 3e ligne, une seule charge de 3 (la 2e sautée), texte « TIFF BTR 2/2
  R30 to SW (6.6) », MÊME trajet et MÊME hex final dans les deux cas. Rejets vérifiés séparément : TIFF trop tôt (avant la
  moitié du mouvement) → erreur, decel facturé quand même ; sans transition (2+ pas steep/vertical) → erreur ; TIFF déjà pris
  une fois dans le mouvement → 2e tentative refusée (« one free facing only »), decel facturé normalement pour cette ligne-là.
  Regex de `cmActions` testée isolément (Node) sur « TIFF BTL 2/2 L30 to NNW », « TIF BTL 2/2 L30 to NNW », la même ligne SANS
  préfixe (aucune régression), « NG HT 2/3 R30 to W » et « TIFF NG HT 2/3 R30 to W » : tiff/ng/rythme/FPs/facing tous corrects.
  `window.__twdErrors` vide dans tous les cas.
- **Cas d'un virage qui se termine DANS une ligne de roulis (même jour, demande de l'utilisateur : « Fais le cas non traité
  […] Cela arrive »)** : `L.tiff` géré aussi dans la branche `rolling` (05d-manoeuvre.js) — un roulis entre LB/IL ou RB/IR qui
  déclenche ET termine un virage en lui-même (`L.tfac`, lot 11, « RR 3/3 to IR, TIFF HT 2/2 R30 to... ») passe par les DEUX
  points de charge de CETTE branche (30° de départ déclenché par le roulis, 30° « extra » du `tfac`), mêmes conditions et même
  `chargeTurn` que la branche « turn ». Plus délicat : une ligne fusionnée qui s'étale sur deux PARTIES (lot 13, `L.rn`, roulis
  étalé sur plusieurs lignes) — le decel est payé par la partie qui déclenche RÉELLEMENT le virage (`rn>0` : la partie « turn »,
  en tête ; `rn<0` : la partie « roulis », en tête elle aussi, puisqu'elle porte `L.rate` et déclenche le virage dans la branche
  `rolling` avant même que la 2e partie ne s'exécute), mais le TEXTE final gardé n'est pas toujours celui de cette même partie
  (`join="end"`/`"start"`, 05d) : un signal `out.tiff` / `tiffUsedThisLine` relie les deux, pour que le préfixe « TIFF » /
  suffixe « (6.6) » apparaisse sur le texte réellement affiché, même quand il vient de l'AUTRE partie que celle qui a payé.
  `05t-check-move.js` (`cmActions`) : `tiff: turn.tiff` ajouté aux trois fusions roulis+virage (temps égaux, virage > roulis,
  roulis > virage) pour que le texte collé porte le TIFF jusqu'au moteur quel que soit l'ordre d'écriture. Onglet Maneuver
  (05e) : le menu TIFF apparaît aussi sur une ligne « Roll left/right » qui porte un rythme (`rollTurn && L.rate`), remis à
  zéro si « no turn » est choisi.
  Vérifié (13/12/2026, navigateur réel, même serveur de test, même fiche Hurricane) par appel direct de `simulate` : temps
  égaux (« RR 3/3 to IR, TIFF BTR 3/3 R30 to SSW (6.6) », decel BT sauté) ; virage > roulis, `rn=1` (« TIFF RR 1/2, TTR 3/3
  R30 to SSW (6.6) », decel TT sauté, payé sur la partie « turn » et reporté sur le texte de la partie « roulis » gardé) ;
  roulis > virage, `rn=-2` (« RR 2/2 to IR, TIFF TTR 3/3 R30 to SSW (6.6) », decel TT sauté, payé ET affiché sur la partie
  « roulis » qui déclenche le virage, rien à reporter). Rejets (TIFF trop tôt, pas de transition) revérifiés sur le cas à
  temps égaux : erreur affichée, decel facturé normalement, aucune régression sur les cas déjà vérifiés du lot 15 (simple
  ligne « Turn ») ni du lot 11 (fusion roulis + virage sans TIFF). `window.__twdErrors` vide dans tous les cas.

## Notation s/g du bonus de virage (règle 5.5) (lot 16 ; src/js/05d-manoeuvre.js, 05t-check-move.js, 13/12/2026)

- Demande de l'utilisateur, après l'audit du Flight Rules Summary (règles 5.5, « Turns With Gravity » et « Turns in Steep &
  Vertical Attitudes ») : « c'est une notation utilisée pour que tout le monde comprenne ». Le moteur calculait déjà
  correctement le bonus (`chartS`, lecture du Turn Chart à vitesse −1.0, lot 2) mais ne l'écrivait nulle part dans le texte
  du virage, et le lecteur de mouvement collé (Check move) ne reconnaissait pas ce préfixe s'il était écrit par un joueur.
- Préfixe collé devant le code de rythme, sans espace (« sBT », « gTT », comme l'exemple de l'utilisateur) : `R.chartPfx`
  (« s » ou « g » selon lequel des deux cas de `chartS` s'applique, 05d-manoeuvre.js) posé au même endroit que
  `R.steepBonus` ; une constante `chartPfx` (vide si aucun bonus) préfixe le rythme partout où le texte du virage est
  construit — ligne « Turn » / « NG turn » normale (en cours et en facing fini) et virage déclenché ou complété par un
  roulis (5.2, y compris la variante `L.tfac` qui ajoute juste le facing). Jamais sur le texte de la TRANSITION elle-même
  (FATT, pas affecté par chartS).
- Check move (05t-check-move.js, `cmActions`) : le préfixe optionnel `([sg])?` est inséré juste avant le code de rythme dans
  la regex du virage, lu et simplement ignoré (le moteur retrouve le bonus lui-même depuis la transition et l'attitude
  réelles de l'avion, pas depuis ce que le joueur a écrit) — pour que la ligne ne soit pas rejetée comme « non comprise ».
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8825, avion de test avec une fiche ADC minimale injectée) :
  - Bonus « steep / vertical tout le tour » (pas de transition, pitch déjà steep type STC, bank LB) : `simulate()` direct
    donne `chartPfx:"s"`, texte de ligne « sBTL 2/2 L30 to NNW » ; collé tel quel dans le Check move réel (onglet Maneuver,
    après avoir complété le mouvement avec les VFPs requis par la Standard Altitude Change Table) → « No rule problem
    found. », et la ligne réaffichée dans le tableau reste « 2H sBTL 2/2 L30 to NNW (3128) » (le préfixe est bien RECALCULÉ
    par le moteur à l'affichage, pas simplement recopié du texte collé — `mv.lines` stocke `rate:"BT"` sans préfixe).
  - Bonus « transition pull inversée avec gravité » (pull TT 2 pas depuis l'inversé en palier, bank IR) : `chartPfx:"g"`,
    texte « gBTR 2/2 R30 to NNE ».
  - Un bug de test (sans rapport avec ce lot) trouvé en testant Check move avec une fiche ADC minimale incomplète :
    `renderAdc()` (05b-onglet-adc.js, onglet ADC) suppose plusieurs champs toujours présents (`gunTotal`, `slipFPs`,
    `prot`, etc.) et plante sinon ; `mvChanged()` (appelé par Check move) rend aussi cet onglet même s'il n'est pas affiché,
    donc une fiche de test incomplète fait échouer Check move silencieusement (`$("cmMsg")` jamais mis à jour). Repéré par
    les erreurs de la console (`read_console_messages`), pas un défaut du code livré — juste une fiche de test à compléter.
  `window.__twdErrors` vide dans tous les cas.

- **Bonus « g » limité (21/12/2026, erreur signalée par l'utilisateur)** : tous les FPs de virage doivent commencer et finir sur le dos, facing compris, avant le FP qui finit le roulis vers
  l'endroit (5.5). Sinon `simulate(p, true)` rejoue le tour SANS bonus pour tous ses virages (« all turning FPs », lecture choisie) et un avertissement le dit (onglet Maneuver, Check move).
  Finir à l'endroit reste permis : virage fini en « RR 2/3 », puis « RR 3/3 to LB » sans rythme (ce dernier FP ne commence plus de virage). Collé sur une ligne (« 3H RR 3/3 to LB, gHT 2/2 L30 »), lu ainsi.

## Reprise de l'audit des règles (Flight Rules Summary) : sens du renversement (6.4.1) (lot 17 ; src/js/05d-manoeuvre.js,
05e-onglet-mv.js, 05t-check-move.js, 13/12/2026)

- Suite de l'audit du Flight Rules Summary.pdf mené dans une session précédente (fichier lu en scratch, jamais committé,
  règle par règle contre le code) : plusieurs écarts relevés, dont la notation s/g (lot 16, ci-dessus, déjà corrigée) et
  celui-ci. Les autres écarts (catégorie de pilote « Gifted », volets-fentes/Slats liés à Gifted, rafales imposées par la
  qualité du pilote 13.1, Configuration/16.3.1 volets d'atterrissage + train) restent délibérément EN ATTENTE : demande de
  l'utilisateur de faire d'abord ce correctif-ci (le plus petit), les deux gros chantiers (Gifted, Configuration) étant mis
  de côté pour une autre session.
- Règle 6.4.1 : « From a LV or IV bank, 180° is required. The A/C may rotate either way shifting into the adjacent hex
  from a hexside or remaining on a hexside if it started on one. » Le moteur calculait déjà le bon virage de 180° (bank
  LV / IV) mais imposait TOUJOURS le sens « R » (droite), dans les DEUX renversements du jeu : le renversement obligatoire
  du code FATT (action « rv », 6.4) et le renversement optionnel de fin de mouvement (« Optional reverse 180° », 6.4). Le
  cap final (180°, symétrique) ne change pas selon le sens choisi, mais le décalage de côté d'hex (`shiftToSide`, déjà
  existant, utilisé par tous les virages/roulis) EN dépend si l'avion est positionné sur un côté d'hex (hex2) : exactement
  ce que décrit la règle.
- `05d-manoeuvre.js` : `dir` lit maintenant `L.dir` (ligne « rv ») ou `mv.endDir` (renversement optionnel de fin de
  mouvement) au lieu de forcer « R » quand l'avion n'est pas banké (LV/IV) ; inchangé quand banké (le sens restait déjà
  déterminé par le sens du virage, 120°/150°). Le texte généré affiche maintenant la lettre de sens même quand l'avion
  n'est pas banké (« REV 180L to S, bank IV », « Optional reverse 180R to S, bank IV ») — avant, elle n'était affichée que
  pour les renversements bankés (150°/120°), puisque le sens était jusque-là toujours « R » en LV/IV et sans intérêt à
  montrer.
- Onglet Maneuver (05e-onglet-mv.js) : menu « turn right / turn left » ajouté à côté de la ligne « rv » (visible seulement
  si l'avion n'est pas banké) et dans les réglages « en plus » quand « Optional reverse 180° (LV / IV) » est choisi comme
  fin de mouvement ; défaut « R » (turn right, comme avant ce lot) si rien n'est choisi, pour ne rien changer aux parties
  en cours qui n'ont jamais réglé ce choix.
- Check move (05t-check-move.js) : la regex de « REV » lit maintenant la lettre de sens optionnelle après le degré (déjà
  acceptée dans l'écriture, mais jusqu'ici ignorée) et la pose sur la ligne (`L.dir`) ; sans lettre, comportement inchangé
  (« R » par défaut dans le moteur). Pas de lecture équivalente pour le renversement optionnel de fin de mouvement (réglage
  de fin de tour, pas une ligne de manœuvre écrite par le joueur — comme les aérofreins ou l'attitude de sortie de vrille,
  déjà uniquement réglables dans l'onglet, pas lus depuis un texte collé).
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8825, avion de test avec une fiche ADC minimale complète
  injectée dans `state.adcLib`) : par appel direct de `window.__twd.simulate` — renversement obligatoire (pull ET 3 depuis
  SHC, bank LV, RV after 1/2+) donnant « REV 180R to S, bank IV » et « REV 180L to S, bank IV » selon `L.dir`, même cap
  (S) et même bank final (IV) dans les deux cas ; renversement optionnel (pull ET 3 depuis LVL vers VC, fin verticale, plus
  de VFPs que d'HFPs) donnant « Optional reverse 180R to S, bank IV » / « …180L… » selon `mv.endDir`, même résultat. Onglet
  Maneuver réel (avion sélectionné, tour injecté avec une ligne « rv » et une fin « or180 ») : les deux nouveaux menus
  apparaissent bien (« turn left » reflété depuis `L.dir="L"` injecté, changement vers « turn right » pris en compte sans
  erreur), aucune nouvelle erreur de console après le changement (`window.__twdErrors` vide). Regex de Check move testée
  isolément (Node) : « REV 180L to S, bank IV », « REV 180R to S, bank IV » et l'ancienne écriture sans lettre « REV 180
  to S, bank IV » (rétrocompatible) toutes lues correctement ; cas banké « REV 150R to SW, bank LB » inchangé.

## Reprise de l'audit des règles : rafales imposées par la qualité du pilote (13.1) (lot 18 ; src/js/05p-combat.js,
05q-onglet-combat.js, 13/12/2026)

- Suite du lot 17 (demande de l'utilisateur : « fais les rafales imposées par la qualité du pilote »). Texte exact de la
  règle 13.1 : « Recruit Pilots: … Always fire long bursts even if it doesn't help. » et « Green Pilots: … May not
  deliberately use half bursts ». Restent en attente (hors demande de cette fois) : catégorie « Gifted », volets-fentes liés
  à Gifted, Configuration/16.3.1.
- **Repéré en marge, PAS corrigé** : la règle 13.1 liste aussi « [Recruits] may not attack if wounded » — un pilote recrue
  blessé (p.wia) ne devrait plus pouvoir tirer du tout, pas seulement subir le malus +20 universel (déjà appliqué à tous les
  pilotes blessés, `shotOf`). Jamais signalé dans l'audit précédent (qui listait seulement NG/snap/ET/roulis vertical/
  tailing/GLOC comme déjà faits) ; pas traité ici, hors de la demande de cette fois (seules les rafales).
- Correction nécessaire en 10.1 pour pouvoir implémenter « even if it doesn't help » : le texte exact de la règle distingue
  « To USE a long burst, all firing weapons must have 2.0 points of ammo left » (condition dure) de « To QUALIFY FOR THE
  SHIFT [+1 colonne], the target must have moved before the shooter and … field-of-fire » (condition tactique, pour le
  BONUS seulement). Le code ne faisait qu'UN SEUL flag (`S.lbOk`) combinant les deux, qui bloquait TOUT long burst tant que
  la cible n'avait pas bougé en premier — empêchant une recrue de tirer long burst « même sans le bonus » comme l'exige la
  règle. Nouveau flag `S.lbCan` (munitions + pas NG, seul réellement nécessaire pour DÉCLARER un long burst) qui remplace
  `S.lbOk` dans le message d'erreur « long burst not allowed » ; `S.lbOk` reste inchangé, utilisé SEULEMENT pour le bonus de
  colonne (ligne du calcul des modificateurs, inchangée).
- `shotOf` (05p-combat.js) : si `sh.pq === "Recruit"` et la rafale déclarée n'est pas « long », erreur bloquante (« choose
  long burst »). Si `sh.pq === "Green"` et la rafale DÉCLARÉE (`burst`, pas `S.burst` déjà résolu) est « half », erreur
  bloquante — la bascule AUTOMATIQUE vers une demi-rafale par manque de munitions (plus de la moitié des armes à 0,5 point,
  code déjà existant) n'est pas un choix délibéré et reste permise, y compris pour un pilote Green.
- Onglet Combat (05q-onglet-combat.js) : quand `o.burst` n'a jamais été réglé ET que le pilote est recrue, la rafale par
  défaut passe directement à « long » (évite l'erreur dès l'ouverture de l'onglet) ; un choix explicite ultérieur reste une
  erreur bloquante comme pour toute autre restriction 13.1 déjà dans le code (roulis, ET, virage NG…), pas une correction
  silencieuse. Pas de case grisée sur le menu déroulant lui-même (cohérent avec le reste du projet : ces restrictions sont
  toutes signalées par une erreur sous le panneau « Shot », jamais par des options désactivées).
- Le tir défensif (10.5, `defOf`/`defFire`) n'a pas de notion de rafale (pas de choix normal/demi/long) : cette règle 13.1
  ne s'applique qu'aux armes fixes du pilote (`shotOf`), pas aux armes défensives des mitrailleurs.
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8825, avion de test avec fiche ADC minimale complète + une
  arme) : par appel direct de `window.__twd.shotOf`, Regular/Recruit/Green × normal/half/long (9 cas) — Regular n'a jamais
  d'erreur de rafale (long autorisé même sans `S.lbOk`, cible n'ayant pas bougé en premier dans ce test) ; Recruit a
  l'erreur « recruits always fire long bursts… » pour normal et half, pas pour long ; Green a l'erreur « green pilots may
  not deliberately use half bursts » pour half seulement. Bascule automatique vérifiée séparément (Green, munitions à 0,5,
  rafale « normal » déclarée) : `S.burst` devient « half » sans aucune erreur. Cas limite vérifié (Recruit, munitions < 2,0,
  rafale « long » déclarée, la seule légale pour lui) : bloqué par « long burst not allowed » (pas assez de munitions) —
  une recrue sans assez de munitions pour un long burst ne peut donc plus tirer du tout, lecture stricte de la règle. Onglet
  Combat réel (avion sélectionné, Combat Phase) : rafale par défaut déjà sur « Long burst » pour une recrue sans réglage
  préalable, aucune erreur de rafale affichée ; en choisissant « Normal burst » à la main, l'erreur recrue apparaît ; en
  repassant Green + « Half burst », l'erreur green apparaît ; en repassant Veteran + « Long burst », plus aucune erreur de
  rafale. `window.__twdErrors` vide après chacun de ces changements (deux erreurs de console vues en cours de route venaient
  d'une fiche ADC de test encore incomplète pour `renderAdc()` — onglet ADC, pas de ce lot — et ont disparu une fois la
  fiche complétée).

## Reprise de l'audit des règles : catégorie de pilote Gifted (13.3), recrue blessée (lot 19 ; src/js/05d-manoeuvre.js,
05e-onglet-mv.js, 05t-check-move.js, 05p-combat.js, 03-partie.js, 05-panneau.js, src/body.html, 13/12/2026)

- Dernier des quatre écarts restants de l'audit (demande de l'utilisateur, après les lots 17 et 18) : « la catégorie de
  pilote Gifted ». Trait indépendant, pas un 5e niveau de `PQ` (13.2 : « Roll once upon becoming a regular or veteran » —
  généré une fois, mais s'applique ensuite quelle que soit la qualité courante du pilote, comme ace / hero / crack shot) :
  nouveau champ `p.gifted` (booléen, comme `p.ace` / `p.hero`), case « Gifted » dans l'onglet Aircraft (`src/body.html`,
  `05-panneau.js`), lu/nettoyé dans `cleanGame` (03-partie.js).
- **Champ d'application retenu** (lu dans `rules.txt`, scratch non suivi : 5.8, 5.8.1, 5.9, 6.1.4, 7.0, 10.3, 13.1-13.3, et
  le Flight Rules Summary condensé) — seuls les effets qui s'appliquent déjà, ou peuvent s'appliquer, à une fiche RÉELLE de
  ce projet (aucune n'a de fentes de bord d'attaque, « slats » : un seul mot « slat » trouvé dans les 19 fiches extraites,
  hors contexte « slatted wings ») :
  1. **Virages / transitions HT, BT ou ET sous la vitesse mini (13.3, avion non fenêtré)** : `rateMin()` (05d-manoeuvre.js)
     réduit la vitesse mini de 0.5 pour un rythme HT+ si `p.gifted`, EXACTEMENT comme le fait déjà `flapsBenefit(p)` pour les
     volets de manœuvre (lot 9) — même ligne, un seul `Math.max(0, v - (… ? 0.5 : 0))` : les deux ne se cumulent donc jamais
     (toujours −0.5 au plus, 5.8.1 « will never lower... by more than 0.5 »), par construction plutôt que par un garde-fou
     séparé. Jamais en vol NG (5.9 : « NG turns do not benefit... from... gifted pilots »), déjà exclu puisque la branche NG
     de `rateMin` ne passe pas par ce calcul.
  2. **+15 au tir et +1 decel forfaitaire quand ce rabais a été utilisé** : nouveau `R.giftedLow` (05d-manoeuvre.js), calculé
     une fois en fin de `simulate()` à partir de `R.gUse` (déjà rempli pour les contrôles GLOC / overstress) : vrai si un
     rythme HT+ non-NG a été joué à une vitesse sous la mini NON réduite mais au-dessus de la mini réduite, et que les volets
     n'y suffisaient pas déjà seuls (`!flapsBenefit(p)` — sinon pas de +15 ni de decel, 5.8.1 : « cancel the extra turn decel
     […] Combined use of flaps and slats negates the slats used shot mods »). **Simplification délibérée** (comme le +1/tour
     forfaitaire des volets, lot 9, plutôt que le +1 par 30° exact de la règle) : un seul `addD` forfaitaire pour tout le
     tour plutôt qu'un decel par 30° de facing/transition — jugé disproportionné pour un cas rarissime en pratique (aucune
     fiche de ce projet n'a de fentes ; seul le volet « 13.3 non fenêtré » de la règle s'applique). Persisté dans `p.mvT.
     giftedLow` (comme `ng` / `slip` / `snaps`, 05e-onglet-mv.js et 05t-check-move.js) ; lu au combat dans `universalMods`
     (05p-combat.js) : +15 « gifted pilot, turn below the adjusted minimum speed (13.3) », À CÔTÉ du +15 déjà existant
     « below the adjusted min speed » (celui-ci porte sur la vitesse mini de PALIER, perfVal "min", une notion différente —
     la règle 5.8 « Minimum Level Speeds » qui le couvrirait pour un pilote vétéran/gifted ne concerne que les avions
     FENÊTRÉS, donc non implémentée ici, voir plus bas).
  3. **MF class : attitudes verticales réservées au vétéran ou au gifted (6.1.4)** — écart trouvé en relisant la règle de
     près : `fattOptions()` (05d-manoeuvre.js) EXCLUAIT déjà entièrement la classe MF du contrôle M/H (inversé ET vertical
     libres pour n'importe quel pilote), alors que la règle ne libère que l'INVERSÉ pour MF ; le VERTICAL (positions VC/3 et
     VD/9 du cercle FATT) demande en plus un pilote vétéran ou gifted — jamais contrôlé avant ce lot (n'importe quel pilote
     MF, même recrue, pouvait aller vertical). Nouvelle condition ajoutée, séparée de celle du M/H (ne touche pas son code).
  4. **Snap roll, classe M (7.0)** : la règle distingue « M, H class may not snap roll » de « MF class or M class with
     gifted pilot may snap roll » — le code groupait M et H ensemble (M et H interdits, MF toujours permis), sans l'exception
     gifted pour M seul. Scindé : H toujours interdit, M interdit SAUF pilote gifted, MF et autres classes inchangés.
  5. **Décrochage / vrille (4.5, stallMods)** : `Veteran or gifted (each)` dans les modificateurs du Head-On Attack Table et
     dans ceux de décrochage/vrille (lus dans le Flight Rules Summary condensé) → `add(-10, "gifted pilot")` ajouté à CÔTÉ du
     −10 déjà existant pour Veteran dans `stallMods()` (05d-manoeuvre.js : addition séparée, pas un remplacement — les deux
     se cumulent si le pilote est vétéran ET gifted, « each », comme hero/ace se cumulent déjà avec Veteran dans ce même
     calcul) ; et dans `state.dz` (zone de danger du head-on, lot 9) : `gifted: !!sh.gifted` ajouté à la création de la zone
     (`fire()`), lu dans `doCheck()` à côté de `hero` (05p-combat.js) : −5 en plus du −5 déjà existant pour Veteran (« each »
     aussi, contrairement à « Hero, ace or both = −05 » qui ne se cumule pas entre hero et ace).
- **Délibérément écarté** (hors du champ retenu ci-dessus, documenté plutôt que deviné) :
  - **Vitesse mini de PALIER réduite pour avion fenêtré (5.8, « Minimum Level Speeds »)** : réservé aux avions à fentes
    (slats) — FAIT au lot 28 (le Bf 109E-3 de TestFW en a) ; à l'époque `hasSlats()` n'a pas été créé (le seul usage existant de fentes, le
    −15 au décrochage/vrille de `stallMods`, ligne 306, reste indépendant et inchangé).
  - **Spin forcé délibérément (4.5, « Deliberate Spins »)** : « Regular, veteran or any gifted pilots may roll to force a
    spin, instead of to avoid one » — une toute NOUVELLE action déclarable (pas seulement un modificateur), ouverte à
    Regular/Veteran/Gifted ensemble, pas seulement Gifted : jugée hors du périmètre de ce lot (catégorie de pilote Gifted),
    à proposer séparément si l'utilisateur la souhaite.
  - **Piqué dangereux / compressibilité, mention « Gifted pilot = +05 »** : lecture du Flight Rules Summary condensé jugée
    trop incertaine (colonnes probablement mélangées par l'extraction PDF, comme déjà vu ailleurs dans ce projet) pour être
    implémentée sans risque de contresens.
  - **Atterrissage (16.x), décollage / rejointe de formation (15.x), turn stall (4.6) durée réduite pour gifted** : ces
    mécaniques elles-mêmes ne sont pas implémentées dans la page (hors séquence tactique couverte par l'appli), donc leurs
    modificateurs liés à Gifted n'ont rien à quoi s'accrocher.
  - **Initiative (8.1)** : la règle tactique déjà implémentée (« +1 si formation menée par vétéran, as ou héros ») ne cite
    PAS Gifted ; les mentions de Gifted à l'initiative trouvées dans `rules.txt` (prise de terrain, rejointe de formation)
    appartiennent à la couche campagne/missions, non implémentée.
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8825, fiches de test synthétiques déjà utilisées aux lots
  16/18 — `test-sg3`, `test-burst` — réinjectées dans `state.adcLib`, jamais sur la partie Vicious Bees en cours) par appel
  direct de `window.__twd.simulate` / `shotOf`, et par l'onglet Maneuver réel :
  - rythme HT à vitesse mini − 0.5 : illégal pour Regular (« not allowed », mini 2.5), légal pour Gifted (mini ramenée à
    2.0, `R.giftedLow: true`, decel « gl » +1 ajouté à côté du decel de virage normal) ; à vitesse mini − 1.0 (1.9), illégal
    même pour Gifted (« minimum 2.0 ») ; volets de manœuvre ET Gifted ensemble à vitesse mini − 0.5 : légal, mais
    `R.giftedLow: false` et SEULEMENT le decel forfaitaire des volets (pas de double decel ni de +15), confirmant la
    non-cumulation.
  - MF class, attitude verticale (VC) : Regular/Green refusés (« needs a veteran or gifted pilot »), Gifted et Veteran
    acceptés — 4 combinaisons testées.
  - Snap roll : M + non-gifted refusé, M + gifted accepté, H + gifted TOUJOURS refusé, MF et F inchangés — 5 cas testés.
  - Décrochage réel (onglet Maneuver, vitesse sous la mini, pilote Regular + gifted) : ligne affichée « … (+10 single-
    engine, military power, −10 gifted pilot) … » — le modificateur apparaît bien à côté des autres.
  - `shotOf` direct : +15 « gifted pilot, turn below the adjusted minimum speed » présent seulement quand `p.mvT.
    giftedLow` est vrai pour le tour en cours, absent sinon ; coexiste avec les autres modificateurs de tir (harmonisation).
  - Case « Gifted » de l'onglet Aircraft : cochée/décochée sans erreur, persistée dans `p.gifted`.
  `window.__twdErrors` vide après chaque vérification (deux erreurs de `renderAdc()` rencontrées en cours de route venaient
  d'une fiche de test déjà ancienne et incomplète, `test-sg3`, pas de ce lot — même artefact déjà documenté au lot 18).
- Reste donc de l'audit (fait séparément depuis, voir « Changing Configuration » plus bas, lot 20).
- **Recrue blessée : interdiction d'attaquer (13.1), demande séparée de l'utilisateur le même jour, même lot** : trou
  trouvé au lot 18 (« [Recruits] may not attack if wounded »), resté en attente jusqu'ici. Une recrue blessée (`sh.pq ===
  "Recruit" && sh.wia`) ne pouvait avant ce correctif que subir le malus universel +20 (déjà appliqué à tous les pilotes
  blessés) ; elle ne peut maintenant plus tirer du tout : `shotOf()` (05p-combat.js) pousse une erreur bloquante « a wounded
  recruit may not attack (13.1) », à côté des deux autres restrictions 13.1 déjà codées au lot 18 (rafale longue imposée,
  demi-rafale interdite au vert). Portée volontairement limitée aux armes FIXES du pilote (comme les deux autres
  restrictions 13.1 de `shotOf`) : le tir défensif (`defOf`/`defFire`) n'a pas de notion de qualité de pilote (ce sont les
  mitrailleurs, pas le pilote, qui tirent) ; le largage de bombes (« attack » ne désigne pas le largage dans ce contexte,
  entouré d'autres restrictions de tir aux armes) n'est pas non plus concerné.
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8825) : par appel direct de `window.__twd.shotOf`, Recruit non
  blessé (pas d'erreur de ce type), Recruit blessé (erreur présente), Regular et Veteran blessés (aucune erreur, seul le
  +20 universel s'applique, inchangé). **Piège trouvé pendant cette vérification, propre à l'outillage de test, pas au
  code livré** : muter `window.__twd.state.planes[...]` directement ne se répercute PAS forcément sur ce que l'onglet
  Combat affiche réellement — `window.__twd` capture la variable `state` une seule fois (06-souris-camera.js), qui peut
  diverger de l'état réellement utilisé par l'interface selon le moment du chargement/de la sauvegarde ; à refaire par
  l'INTERFACE elle-même (onglet Aircraft, menu déroulant Pilot quality) pour un test fiable de bout en bout. Fait ainsi :
  avion réel (F4U-1D #1, déjà blessé par une sauvegarde de test antérieure sur ce port) passé Recruit via le menu réel →
  « a wounded recruit may not attack (13.1) » apparaît bien dans l'onglet Combat ; repassé Veteran → l'erreur disparaît.
  `window.__twdErrors` vide dans tous les cas.

## Changing Configuration : volets et train rétractable (16.3.1) (lot 20 ; src/js/05d-manoeuvre.js, 05e-onglet-mv.js,
05t-check-move.js, 03-partie.js, 13/12/2026)

- Dernier des quatre écarts relevés par l'audit du Flight Rules Summary (après les lots 17-19), demandé séparément ce
  jour-là : « Changing Configuration » (16.3.1, déplacement des volets et du train rétractable).
- **Modèle retenu** : `p.flaps` passe de deux à trois valeurs (« » relevés, « mvr » manœuvre/combat, « land »
  atterrissage, 5.8.1 + 16.3.1) ; nouveau champ `p.gear` (« » rentré, « down » sorti). Déclarés en début de mouvement
  comme la puissance (`mv.flaps` / `mv.gear`, menus déroulants de l'onglet Maneuver), persistés à l'Apply. Un seul des
  deux systèmes peut changer par tour (« Either the flaps or the gear may be activated in a single turn ») : erreur
  bloquante sinon ; rester sur le même réglage d'un système pendant qu'on change l'autre est permis.
- **Bénéfices retardés / perdus (texte exact)** : « The benefits of a new flap setting are not received on the turn of
  transit if going from a lesser to a greater setting. The benefits of a previous flap setting are lost if going from a
  greater to a lesser extended position. » Modélisé par `flapEffLv(p) = min(niveau AVANT ce tour, niveau DÉCLARÉ ce
  tour)` (0/1/2) : en MONTANT (relevé → manœuvre, manœuvre → atterrissage, relevé → atterrissage direct), seul l'ancien
  niveau (plus petit) compte ce tour ; en DESCENDANT, seul le nouveau niveau (plus petit aussi) compte — la perte est
  donc immédiate, sans code séparé, par construction de ce `min()`. `flapsBenefit(p) = flapEffLv(p) ≥ 1` (−0.5 vitesse
  MINI DE VIRAGE, 5.8.1, mvr OU land, remplace l'ancien `flapsBenefit` binaire du lot 9) ; réutilisé tel quel par
  `rateMin()` (inchangé) et par `R.giftedLow` (13.3, inchangé, continue d'éviter le double bénéfice avec le pilote
  Gifted). **Simplification délibérée** pour le second bénéfice, « Flaps down in landing setting reduce adjusted
  minimum speed by 0.5 » (vitesse mini DE PALIER, affecte le décrochage, l'initiative classe U et le modificateur de tir
  « below the adjusted min speed ») : implémenté dans `perfVal(p, band, "min")` à partir de `p.flaps === "land"`
  **persisté seulement** (pas de `mv` à ce point hors mouvement, pour que combat/initiative, qui tournent après l'Apply
  sans `p.mv`, voient le même bénéfice que le mouvement) — ignore donc le décalage d'un tour pour le cas RARE où on
  déclare la RETRAITE de l'atterrissage le même tour qu'un contrôle de décrochage/tir ; côté MONTÉE ça tombe juste quand
  même (p.flaps garde l'ANCIENNE valeur tout le tour de la déclaration, donc le nouveau bénéfice n'est de toute façon
  pas encore vu). Jugé un compromis raisonnable (edge case rarissime) plutôt que de faire transiter ce signal par
  `p.mvT` comme `giftedLow`.
- **Decel (16.3.1, texte exact)** : « Maneuver flaps set or in transit = 1 decel per game turn. Landing flaps set or in
  transit out of landing pos. = 1+1/2 start speed in decel. Landing flaps in transit toward landing pos. = 1 decel per
  game turn. » Comparant l'ancien réglage (`p.flaps`) et le nouveau déclaré (`flapTarget(p)`) : ancien = « land » (qu'on
  y reste ou qu'on en sorte, peu importe la destination) → 1 + 1/2 vitesse de départ (FVT, 3.5.1, comme ailleurs dans le
  moteur) ; sinon nouveau = « land » (on y entre) → 1 ; sinon ancien ou nouveau = « mvr » → 1 ; sinon (relevés tout le
  tour) → 0. Train : « gear down or in transit decel = 1/2 start speed » (`gearActive(p)` = sorti OU en transit dans
  l'un ou l'autre sens) → 1/2 vitesse de départ (FVT), QUEL QUE SOIT le réglage des volets. **Pilote Gifted** (texte
  exact, même bloc de règle) : « ignore extra decel if gifted pilot […] gifted pilots do not improve this [−0.5], but
  eliminate above decel » → decel des VOLETS annulé pour un pilote Gifted (note dans R.notes), mais PAS celui du train
  (clause absente de « Gear Down Effects », volontairement non étendue). Simplification héritée du lot 9 (dejà
  documentée) : decel forfaitaire par tour plutôt que par 30° de virage/transition.
- **Train et vitesse maxi atteignable** (16.3.1, « The A/C's max attainable speed is reduced by 1/3 ») : `maxAttain()`
  retranche `fvt(v, 1)` (1/3, FVT) à la vitesse maxi déjà ajustée par le réglage (militaire/urgence/croisière/idle)
  quand `gearActive(p)`, AVANT tout calcul d'accel/decel (comme listedMax / maxL ailleurs dans le moteur).
- **Détection par le texte de la fiche** (pas de champ structuré) : `hasFlaps` = « flap » dans les notes, SAUF « No
  Flaps » (I-15bis, I-16 Type 5 : **bug trouvé en marge**, présent depuis le lot 9, le mot « flap » apparaît aussi dans
  « No Flaps » — l'ancienne regex ne l'excluait pas, ces deux avions auraient eu à tort le bénéfice des volets de
  manœuvre ; corrigé au passage). `hasMvrFlaps` = `hasFlaps` sauf « only have up or landing setting » (Gladiator Mk.II)
  ou « no maneuver setting » (exclusions déjà là depuis le lot 9) — Gladiator garde donc maintenant le réglage « land »
  seul (pas « mvr »), alors qu'avant ce lot il n'avait AUCUN bénéfice volet (exclu en bloc). `hasGear` = PAS « fixed
  landing gear » ni « floats » dans les notes — confirmé sur les fiches réelles du projet : D3A2 Val, Gladiator Mk.II et
  I-15bis ont un train fixe (`extract_adc.py`/`adc_manual`, vérifié par script) ; F4U-1D et Ki-43 Oscar ont des volets
  de manœuvre réels (texte de fiche confirmé). Pas fait : les dégâts de survitesse (« Over-Speeding Flaps & Gear ») et
  l'effet des critiques « Gear / flap systems hit » / « Flaps jammed » / « Landing gear damaged » (déjà enregistrés
  comme critiques depuis le lot 4, mais sans effet sur le mouvement — jamais consommés par `dmgOf()`) : simplifications
  déjà dans l'esprit du lot 9 (« jugé disproportionné »), gardées pour celui-ci.
- **Plafond du Gladiator Mk.II fait à la main (même jour, demande séparée de l'utilisateur)** : le texte de sa fiche,
  « landing setting cannot reduce minimum speed to < 1.0 », était laissé de côté ci-dessus comme « texte libre, cas
  unique ». Repris comme une règle GÉNÉRIQUE plutôt qu'une exception par identifiant d'avion (cohérent avec le reste de
  cette section, tout lu dans les notes) : `flapMinFloor(p)` cherche ce même tour de phrase dans les notes de N'IMPORTE
  QUELLE fiche (regex, capture le nombre après « < ») ; `perfVal(p, band, "min")`, quand `p.flaps === "land"`, retranche
  0.5 puis applique `Math.max(plancher, résultat)` si un plancher est trouvé, sinon la simple soustraction d'avant. Si
  aucune autre fiche du projet n'a cette phrase, le plancher ne s'applique qu'au Gladiator — mais le code lui-même ne le
  sait pas et n'a pas besoin de connaître son identifiant.
  **Bug trouvé en testant** : la première regex capturait le nombre avec `[\d.]+` (chiffres ET points), qui avalait
  aussi le POINT DE FIN DE PHRASE du texte de la fiche (« < 1.0. » → capturé « 1.0. », pas « 1.0 ») ; `+"1.0."` donne
  `NaN`, silencieusement transformé en `null` par `JSON.stringify` pendant le test — corrigé par une vraie forme
  numérique (`\d+(?:\.\d+)?`), qui s'arrête avant le point final.
  Vérifié (13/12/2026, navigateur réel, serveur de test port 8825, fiche de test synthétique avec la phrase exacte du
  Gladiator et une vitesse mini de base abaissée à 1.2 pour forcer le plafond à intervenir) : sans volets, 1.2 inchangé ;
  volets d'atterrissage stables, base 1.2 → 1.0 (le plafond empêche de descendre à 0.7) ; même test avec une base de
  2.0 → 1.5 (le plafond n'intervient pas, −0.5 simple, comme pour un avion sans cette phrase). `window.__twdErrors`
  vide dans les deux cas.
- Onglet Maneuver (05e) : menu déroulant « Flaps » (réglages selon `hasMvrFlaps`) et « Landing gear » (up/down),
  affichés seulement si la fiche a l'un ou l'autre ; décrits en toute lettre (retardé / perdu / decel) plutôt que par un
  renvoi de règle seul. `p.flaps`/`p.gear` ajoutés à `UNDO_KEYS` (Undo les restaure) ; persistés par `cleanGame`
  (03-partie.js, 3e valeur « land » acceptée, nouveau champ `gear`). Mouvement collé (05t-check-move.js,
  `applyReport`) : comme pour les volets de manœuvre déjà depuis le lot 9, remis à « » à chaque application d'un tour
  entier (le texte collé ne déclare pas de configuration) — limitation déjà existante, étendue au train par cohérence.
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8825, fiche de test synthétique `test-burst` avec des
  notes modifiées en direct) : par appel direct de `window.__twd.simulate` sur des avions clonés — les 7 combinaisons
  de réglage de volets (aucun changement, montée vers mvr, mvr stable, mvr→land, land stable, land→mvr, land→relevés)
  donnent exactement les decels attendus par le texte de la règle (land stable à vitesse 6.0 : decel 4 = 1 + 1/2×6,
  confirmé) et la bonne vitesse mini ajustée (−0.5 seulement quand `p.flaps` est déjà « land ») ; train sorti (decel
  3 = 1/2×6, vitesse maxi 9.0 → 6.0 = −1/3) ; les deux systèmes déclarés le même tour → erreur bloquante, mais PAS si
  un seul des deux change réellement de réglage ; pilote Gifted → decel des volets annulé (note ajoutée), decel du
  train inchangé. Puis par l'onglet Maneuver RÉEL (A6M3 #1, non-Gifted) : menus « Flaps » / « Landing gear » affichés,
  decel « wing flaps, maneuver setting… » visible dans le tableau accel/decel et dans la formule, vitesse maxi
  atteignable affichée réduite de 9.0 à 6.0 train sorti, erreur « only flaps or gear may transit… » affichée en
  déclarant les deux à la fois, réglage persisté dans `p.flaps` après Apply (vérifié par lecture directe de l'état) ;
  sur F4U-1D #1 (Gifted, résiduel d'une session antérieure sur ce port) la note « Gifted pilot: flap decel waived »
  est apparue dès la déclaration d'un changement de volets, confirmant l'exception en conditions réelles. Fiche de
  test repassée à « No Flaps. Fixed landing gear. » (cas I-15bis) : les deux menus disparaissent bien de l'onglet
  Maneuver. `window.__twdErrors` vide dans tous les cas.

## Étiquettes des avions en 3D (barre caméra, 11/12/2026)

- Menu « Labels: on / translucent / off » (src/body.html, src/js/04-scene.js `labelMode`, src/js/06-souris-camera.js),
  à côté de « Models: Minibox / counters » : demande de l'utilisateur, l'étiquette (nom · altitude · vitesse) au-dessus
  de chaque avion gênait la Minibox en zoomant dessus (sprite Three.js, taille fixe dans le monde 3D : elle grossit à
  l'écran en zoomant, comme l'avion). « translucent » = `label.material.opacity = 0.35` ; « off » = `label.visible =
  false` ; gardé dans ce navigateur (`localStorage`, clé `fwd-label`, comme `fwd-model`). Vérifié (11/12/2026,
  navigateur réel) : les 3 états s'affichent correctement, `window.__twdErrors` vide.

## Décalage de tous les avions (onglet Map, 11/12/2026)

- Bouton « Shift » (onglet Map, src/js/05-panneau.js, `shiftPos` / `mapShiftGo`) : décale tous les avions en jeu, et leur
  trace des 3 derniers tours (p.trail, pour que le vol dessiné ne se détache pas de l'avion), de N hexes dans une direction
  boussole (Nord / Est / Sud / Ouest) — demande de l'utilisateur, pour une règle spéciale « shift all A/C to keep them in
  play » (Vicious Bees, règle 2.0) ou pour recentrer un scénario qui tombe près du bord après une lecture de PDF (lot 6) ou
  une mise en place à la main. Confirmation en deux clics (10 s, comme « New game… ») ; un avion déjà au bord de la carte
  dans cette direction s'arrête là plutôt que de sortir.
- Direction boussole → angle carte (`stepFrom`, 02-carte.js) : `a = state.scen.north + angle boussole` (0 Nord, 90 Est,
  180 Sud, 270 Ouest). PIÈGE DE GÉOMÉTRIE (trouvé par test, pas évident) : sur cette grille d'hexagones, une direction est
  soit le long d'un CÔTÉ d'hex (0, 60, 120… ; un stepFrom = un hex entier), soit le long d'un SOMMET (cap entre deux côtés,
  4.2.2 ; un stepFrom n'avance que jusqu'au milieu du côté suivant). Comme state.scen.north = 90 pour la carte du module
  (« Blue N is UP »), Nord / Sud tombent TOUJOURS sur un sommet et Est / Ouest TOUJOURS sur un côté (90 n'est jamais
  multiple de 60, quel que soit north) : décaler Nord / Sud d'un nombre IMPAIR de hexes retomberait sur un côté d'hex
  (hex2), pas un centre. Vérifié par le calcul (hexDist, 02-carte.js) : deux stepFrom de suite sur un sommet avancent de
  DEUX hexes, pas un (un sommet n'est aligné avec aucun des 6 côtés) — donc un nombre pair de hexes tombe pile sur un
  centre, un nombre impair est arrondi au-dessus (+1), et le message affiché dit toujours le nombre réellement appliqué.
  Confirmé par le navigateur (avions F4U-1D / A6M3 par défaut) : Est et Ouest tombent pile sur le nombre demandé ; Nord et
  Sud arrondissent 1→2 et 3→4, jamais de hex2 en résultat ; bord de la carte (999 hexes) : arrêt propre, pas d'erreur ; un
  clic de trop dans les 10 s de la confirmation réarme au lieu de décaler une seconde fois.

## Tir défensif dérivé automatiquement de la fiche, pour tout bombardier (lot 21 ; src/js/05p-combat.js, 13/12/2026)

- Demande de l'utilisateur : « Fais le tir défensif des bombardiers autres que D3A2 et G3M2 Nell ». Le tir défensif
  (`DEF_ARCS`, lot 4 / Vicious Bees) n'était câblé qu'à la main, avion par avion, et seuls ces deux-là en avaient une
  entrée ; AUCUN autre bombardier n'est pour l'instant présent dans le projet (ni Jolly Rogers ni Vicious Bees) — déjà
  relevé au lot 9 (« à clarifier si l'utilisateur pensait à un autre avion », resté sans réponse). Demandé une seconde
  fois ce jour, j'ai posé la question directement : un avion précis à transcrire à la main (comme pour le D3A2 et le
  G3M2), ou un mécanisme AUTOMATIQUE pour n'importe quel bombardier futur, quitte à être moins fiable que le travail
  manuel ? Réponse : automatique.
- **Pourquoi « moins fiable » était inévitable** : la règle 10.5 dit que le champ de tir d'une arme défensive est listé
  sur SA fiche « en terme de clock-code lines » — une grammaire fixe que lit déjà, presque mot pour mot, le `dgCover`
  des fiches au format « TW » (G3M2 m22 : « FG: 10 - 11 (left), or 01 - 02 (right), 3+ to 3- / TT: 360°, 6+ to A/C
  except 05 - 07 = 6+ to 3+ / … »). Mais la fiche D3A2, au format OFFICIEL « DEFENSIVE GUN COVERAGE », écrit la même
  information en PROSE libre (« DG: Rear +30, high to low, except 6:00 line is high+ only. ») — sans grammaire fixe,
  donc pas automatisable sans deviner ce que chaque auteur de fiche a voulu dire. Les deux formats sont lus par
  `extract_adc.py` (lot 7) mais produisent un texte de nature différente dans `dgCover`.
- **Mécanisme retenu** : `defArcOf(p, g)` cherche d'abord dans `DEF_ARCS` (toujours écrit à la main : D3A2 et G3M2 Nell,
  gardés tels quels, PLUS FIABLES — le D3A2 ne passera jamais par un parseur, sa fiche est en prose) ; si l'avion n'y est
  pas, `autoDefArcs(a)` tente de lire SON PROPRE `dgCover` avec un parseur de la grammaire clock-lines du 10.5 (une
  ligne « CODE: arc[, arc2 (left/right)], hi+ to lo- [except [blind] arc2b (=|,) hi2+ to lo2-] » par arme, séparées par
  « / », exactement la forme que produit `extract_adc.py` pour les fiches « TW »). Une arme dont le texte ne suit pas
  cette grammaire (fiche en prose comme D3A2) n'a simplement pas de champ de tir connu — EXACTEMENT le comportement
  déjà existant pour tout avion avant ce lot (`defGunOn` affiche déjà « no field of fire known for <arme> » dans ce
  cas) : aucune régression possible, cette aide ne fait qu'ajouter des avions qui n'avaient AVANT ce lot rien du tout.
  `arcs` (secteurs), `sides` (arme à main gauche/droite, comme le FG du G3M2), `hi`/`lo` (limites verticales par hex,
  signe propre à chaque nombre — pas toujours + en haut / - en bas, ex. l'exception du TT « 6+ to 3+ » du G3M2) et
  `ex` (exceptions de secteur, dont `blind` = angle mort) sont reconstruits avec la même structure que `DEF_ARCS` écrit
  à la main. « Switching sides takes N turns » (texte des NOTES, pas dans `dgCover` : trouvé pour le FG du G3M2 lui-
  même) donne le `swap` d'une arme à main détectée — pas de valeur universelle dans les règles, c'est propre à chaque
  fiche qui a un hand-weapon changeable de côté ; sans cette phrase, `swap` reste absent (changement de côté immédiat).
- Vérifié (13/12/2026, par appel direct de `window.__twd.defArcOf` recalculé à la main via trace du code, puis par
  `window.__twd.defOf` en conditions réelles, serveur de test port 8825, jamais la partie en cours) :
  - Reconstruction manuelle, ligne par ligne, du `dgCover` RÉEL du G3M2 m22 Nell (FG, TT, DG, LG, RG) par le nouveau
    parseur : les 5 armes retombent exactement sur les valeurs de `DEF_ARCS["g3m-m22-nell"]` écrites à la main (secteurs,
    limites verticales avec leurs signes propres, exceptions, angle mort), à une seule différence cosmétique sans
    conséquence (DG : 12+ lu littéralement au lieu du U choisi à la main en 2025, qui ne change rien en jeu — cette
    fiche garde de toute façon son entrée écrite à la main, DEF_ARCS prioritaire).
  - En conditions réelles (navigateur) : une fiche de bombardier SYNTHÉTIQUE, SANS entrée dans `DEF_ARCS`, avec
    `dgCover: "DG: 04 - 08, 6+ to 6- / FN: 09 - 01, 6+ to 6-"` assignée à un avion existant de la partie de test — plus
    d'erreur « no field of fire known » ; une cible à portée et dans l'arc (DG, bearing 11:00 hors de 04-08 ; FN, même
    bearing, dans 09-01) est acceptée ou rejetée EXACTEMENT comme attendu selon l'arme choisie (`T.defOf` renvoie
    « not in the 04 - 08 clock lines (11:00) » pour DG, rien de tel pour FN à la même position).
  - Arme à main à côté choisi : fiche synthétique `dgCover: "FG: 10 - 11 (left), or 01 - 02 (right), 3+ to 3-"` +
    notes « Switching sides takes 3 turns… » — `hhSide.side = "L"` accepte un tir à bearing 11:00 (dans 10-11) ; forcé à
    "R" (01-02), le même bearing est rejeté avec « not in the 01 - 02 clock lines (11:00) ».
  `window.__twdErrors` vide dans tous les cas, aucune régression sur D3A2 / G3M2 Nell (gardent leur entrée à la main).
- Pas fait (hors de portée de cette demande) : les fiches en prose libre (format officiel « DEFENSIVE GUN COVERAGE »,
  comme le D3A2) restent à transcrire à la main dans `DEF_ARCS` si un futur bombardier en a une ; une seule exception
  par arme reconnue par le parseur (toutes les fiches vues jusqu'ici n'en ont qu'une) ; les décalages verticaux des
  arcs en montée / piqué (faits au lot 31) et les autres points déjà listés « Pas fait » du lot 4 / Vicious Bees restent inchangés.

## Zone de danger du head-on déclenchée par le tir défensif (lot 22 ; src/js/05p-combat.js, 05q-onglet-combat.js,
13/12/2026)

- Demande de l'utilisateur, après le lot 21 : « Fais la zone de danger du head-on pour tous les bombardiers aussi ».
  La zone de danger (10.3, lot 9) marchait déjà pour N'IMPORTE QUEL avion, sans restriction de type — mais seulement
  via une arme FIXE (`fire()`), et la plupart des bombardiers n'ont pas d'arme fixe vers l'avant. Confirmé par une
  question posée directement à l'utilisateur : il manquait le cas où c'est une arme DÉFENSIVE de face qui déclenche la
  zone — exactement ce que prévoit la règle 10.5, « Defensive fire may occur during the Movement Phase in response to
  a head-on attack » (10.3 ne parle QUE des armes fixes : « When A/C with fixed guns fire at each other... »).
- `defOf()` calcule maintenant `S.headOn` de la même façon que `shotOf()` pour les armes fixes (déflexion finale ≥ 150°
  ET la cible dans l'arc avant du TIREUR SELON LA CIBLE, `bT = relBearing(target, ps) ≤ 30°` — déjà calculé pour
  `S.front`/`S.rear`) : CRR (1/3 de la vitesse combinée, `ps`/`target`), distance dedans, LH de détermination
  (`[90,80,70,50,30]` selon la distance), modificateurs de pilote (recrue +10, green +5, vétéran −5, héros/as −5— même
  table que pour l'arme fixe). Range 0 toujours interdit en head-on (10.3). Le PILOTE qui jette, et dont la qualité
  compte, est celui de l'avion qui tire (`ps`, le tireur principal), PAS le mitrailleur (10.3 : « Roll ... for each
  involved pilot », c'est bien le pilote de l'avion, pas l'homme à la mitrailleuse).
- `defFire()` fait le jet de détermination AVANT de résoudre le tir (comme `fire()`) : la zone de danger
  (`state.dz`) est créée que le tir parte ou non ; en cas d'échec, le tir est abandonné (aucune munition dépensée,
  aucun jet de dégâts) et le texte du Log dit « the pilot aborts the shot ». La collision elle-même (3.3, `endChecks`/
  `doCheck`) réutilise tel quel le mécanisme déjà existant depuis le lot 9 — aucune modification nécessaire là, une
  zone créée par un tir défensif est traitée exactement comme une zone créée par un tir fixe.
- Onglet Combat (05q), panneau « Defensive fire » : les avertissements (`S.warns`, dont le nouveau message CRR/
  détermination) sont maintenant affichés à côté des erreurs, comme pour le panneau des armes fixes (`cbErrs`) —
  avant ce lot, seules les erreurs (`S.errs`) y étaient montrées, le joueur n'aurait pas vu venir le jet de
  détermination avant de cliquer sur « Fire ».
- Vérifié (13/12/2026, par appel direct de `window.__twd.defOf` / `defFire`, serveur de test port 8825, jamais la
  partie en cours) : une fiche de bombardier synthétique avec une arme défensive de face (`dgCover: "FN: 09 - 01, 6+
  to 6-"`, arc auto-dérivé du lot 21) et une cible positionnées pour une déflexion de 180° à portée 6, vitesses
  combinées 20 (CRR 7, 2 hexes dedans) → `S.headOn: true`, `S.warns` avec le bon texte CRR/détermination (seuil 80,
  pilote Regular, mod 0) ; `defFire` répété (en effaçant le tir déjà loggé entre chaque essai, sinon « already
  attacked this turn » bloque la suite comme pour tout tir défensif) : un jet ≤ 80 tire normalement (« fires », Log
  normal), un jet > 80 avec un pilote Recruit (mod +10) abandonne (« the pilot aborts the shot »), et dans LES DEUX
  cas une entrée est ajoutée à `state.dz` (vérifié par comptage avant/après) — conforme à « que le tir parte ou non ».
  `window.__twdErrors` vide dans tous les cas.
- Pas fait : les autres simplifications déjà actées pour la zone de danger du tir fixe (lot 9 : expiration au tour
  suivant plutôt que les lignes 3:00/9:00 exactes) s'appliquent pareil ici, sans changement.

## Aperçu du tir aux armes fixes dans l'onglet Log, sans jet de dé (lot 24 ; src/js/05l-log.js, 13/12/2026)

- Demande de l'utilisateur, avec un exemple chiffré de ce que les arbitres écrivent à la main (Range, FP, Initial/
  Final Defl, Defence, Initial/Final odds, Modifiers, Final shot) : d'abord compris comme « changer le format du
  calcul de combat », corrigé en cours de route par l'utilisateur (« Stop. La page combat génère le log correctement,
  simplement le rajouter au log de la page LOG ») — le détail déjà calculé par `shotOf`/`shotText` (05p-combat.js,
  identique en substance à l'exemple de l'utilisateur : portée, déflexion initiale/finale, attaque, modificateurs,
  colonne finale) était déjà correct et déjà écrit dans `p.logs` (onglet Log, section « Previous turns ») UNE FOIS
  le tir réellement résolu (bouton Fire) — vérifié par un test en navigateur réel avant de répondre. Ce qui manquait
  (confirmé par l'utilisateur, « Ajoute juste le texte sans le jet de dé pour le moment ») : ce même détail n'était
  visible NULLE PART avant la résolution du tir — pendant qu'un tir est en préparation dans l'onglet Combat (cible et
  armes choisies, mais bouton Fire pas encore cliqué), l'onglet Log ne montrait toujours que le mouvement du tour,
  jamais le tir prévu.
- `renderLog()` : si l'avion sélectionné a un tir aux armes fixes EN PRÉPARATION dans l'onglet Combat (`cbOpt[p.id]`,
  objet non gardé de 05q-onglet-combat.js, une cible choisie) et n'a PAS ENCORE tiré ses armes fixes ce tour-ci
  (`isFixedShot`, comme le reste du code qui détecte un tir déjà résolu), `shotOf`/`shotText` sont recalculés (mêmes
  fonctions, mêmes modificateurs que `$("cbPreview")` de l'onglet Combat — AUCUN changement au moteur de calcul lui-
  même, exactement ce que l'utilisateur a demandé de ne pas toucher) et ajoutés, préfixés « Planned shot (not yet
  rolled): », dans la section « This turn » de l'onglet Log, à côté du texte de mouvement déjà présent. Dès que le
  tir est réellement résolu (Fire), cet aperçu disparaît de « This turn » (la garde `isFixedShot` bascule) et le texte
  complet, jet de dé compris, apparaît à sa place normale dans « Previous turns » (p.logs, inchangé depuis toujours).
  Pas de jet de dé dans l'aperçu : il n'y en a pas encore eu, exactement comme demandé.
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8825, jamais la partie Vicious Bees en cours) : avion de
  test avec cible choisie dans l'onglet Combat (sans cliquer Fire) → onglet Log, section « This turn », montre bien
  « Planned shot (not yet rolled): » suivi du détail complet (Range, Initial/Final Deflection, Attack, Mods, Final),
  sans aucun jet ; après avoir cliqué Fire, l'aperçu disparaît de « This turn » et le texte complet (avec le jet, les
  munitions, les critiques) apparaît dans « Previous turns », comme avant ce lot. `window.__twdErrors` vide dans les
  deux cas.
- Pas fait (hors de la demande explicite, « pour le moment ») : pas d'aperçu équivalent pour le tir défensif (dfOpt,
  pas demandé) ; pas de jet de dé ajouté à cet aperçu (demande explicite de l'utilisateur de s'en passer pour l'instant).

## Pilote tué d'un avion à co-pilote (lot 23 ; src/js/05p-combat.js, 05r-emports-pv.js, 13/12/2026)

- Demande de l'utilisateur : le trou relevé au lot 19 (« pilote tué d'un avion à co-pilote (encore « abattu ») »). Jusqu'ici,
  `crewHit()` traitait TOUJOURS l'indice 0 de l'équipage comme « le » pilote (mort ou disabled = avion abattu), même sur une
  fiche « Two pilots » (G3M2 m22 Nell, H6K4 Mavis — déjà dans ce projet, Vicious Bees) où l'indice 1 est un vrai CO-PILOTE
  (`crewNames`, lot 4) capable de voler l'avion seul : sa propre mort n'avait AUCUN effet spécial (traité comme un simple
  membre d'équipage, une blessure l'envoyait direct « OUT » sans jamais abattre l'avion), et la mort du pilote PRINCIPAL
  abattait l'avion MÊME SI le co-pilote était encore valide. Fondement trouvé dans `rules.txt` (11.3, « Crew Losses ») :
  « In A/C with no pilots left, a bombardier or navigator may take-over... ». Cette dernière clause (prise de commande par
  un bombardier/navigateur sans rôle pilote, jet ponctuel ≤ 40%) n'a PAS été implémentée (hors demande, qui ne visait que les
  avions À CO-PILOTE) — seul le cas où un AUTRE pilote déclaré (co-pilote) peut continuer à voler est traité ici.
- `pilotIdxs(p)` (nouveau, à côté de `crewNames`/`crewSt`) : indices d'équipage dont le nom est « pilot » OU « co-pilot »
  (c'est exactement ce que produit déjà `crewNames` pour « Two/three pilots »). `activePilot(p)` : le premier indice pilote
  encore capable de voler (ni KIA ni OUT) ; `undefined` si plus aucun. `shotOf()` (tir aux armes fixes) utilise maintenant
  `activePilot(sh) === undefined` au lieu de regarder seulement `crew[0]` — un avion dont le pilote principal est mort mais
  dont le co-pilote vole encore peut donc continuer à tirer.
- `crewHit()` généralisé : la progression de blessure du pilote (1re = blessé +20, 2e = jet de disabling D10 ≤5 OUT / ≥6
  KIA) s'applique maintenant à N'IMPORTE QUEL indice pilote touché par le hasard (pilote OU co-pilote), pas seulement
  l'indice 0 ; un pilote déjà disabled (OUT) retouché meurt directement, comme avant pour l'indice 0 seul. L'avion n'est
  abattu (`shotDown`) que lorsque TOUS les indices pilotes sont KIA ou OUT (`downIfNoPilot`, vérifié à chaque mort ou
  disabling d'un pilote) — pour un avion à un seul pilote, ce test retombe exactement sur l'ancien comportement (mort du
  seul pilote = abattu), aucune régression. `tg.wia` (modificateur +20 universel, existant) reste posé dès qu'UN SEUL
  pilote (principal ou co-pilote) est blessé une première fois, et ne redescend jamais — simplification délibérée, cohérente
  avec son fonctionnement déjà à sens unique pour les avions à un seul pilote (jamais remis à faux ailleurs dans le code).
- Points de victoire (`vpOf`, 05r-emports-pv.js, HYPOTHÈSE du lot 5) : « pour CHAQUE pilote perdu » (13.2) — la boucle
  compte maintenant chaque indice pilote tué séparément (pilote ET co-pilote, s'ils meurent tous les deux), au lieu de
  seulement l'indice 0 ; le bonus as / héros (`p.ace`/`p.hero`, qualités du PILOTE nommé sur la fiche, pas du co-pilote)
  ne s'applique qu'à l'indice 0.
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8826 — port 8825 occupé par une autre session ce jour-là —
  fonctions `crewHit`/`crewNames`/`pilotIdxs`/`activePilot`/`vpOf` exposées temporairement sur `window.__twd` pour le test,
  RETIRÉES avant la build finale) : fiche synthétique « Two pilots » (crew = `pilot`, `co-pilot`, 3 autres) — `pilotIdxs` =
  `[0, 1]` ; pilote(0) blessé deux fois (D10 forcé ≤5 via `Math.random`) → disabled (OUT), avion PAS abattu, `activePilot`
  passe à 1 (co-pilote), `shotOf` ne bloque plus le tir fixe ; co-pilote(1) ensuite blessé deux fois (D10 forcé ≥6) → tué,
  et SEULEMENT à ce moment (plus aucun pilote) l'avion est abattu (« is shot down (pilot killed) »). Avion à un seul pilote
  (fiche par défaut « Pilot ») : mort directe du pilote → abattu immédiatement, comme avant (pas de régression). VP : fiche
  de test avec `vp: "3 - 6"`, pilote Veteran + ace, co-pilote mort aussi → lignes séparées « pilot killed (veteran, ace): 7 »
  et « co-pilot killed (veteran): 5 », total cohérent avec la ligne « destroyed: 6 ». `window.__twdErrors` vide dans tous
  les cas, aucune régression sur les tests de tir (shotOf) des lots 18/19 (condition équivalente pour un avion à un pilote).
- Pas fait (hors de cette demande) : prise de commande par un bombardier/navigateur sans rôle pilote quand PLUS AUCUN pilote
  déclaré ne reste (11.3, jet ≤ 40%) ; qualité de pilote distincte pour le co-pilote (règle 13.2 : « one quality level less
  than the Pilot » à la génération aléatoire, non gérée ici — l'avion garde une seule `p.pq` pour tout l'équipage, comme
  avant ce lot). Le « bogue » du seuil D10 (pilote blessé deux fois) noté ici n'en était pas un : ≥ 6 = tué est la règle (lot 28).

## Prise de commande par un bombardier / navigateur sans pilote (lot 24 ; src/js/05p-combat.js, 03-partie.js, 13/12/2026)

- Demande de l'utilisateur, après le lot 23 : le reste de la clause finale de 11.3 laissée de côté (« prise de commande par
  un bombardier/navigateur sans rôle pilote »). Texte exact (`rules.txt`, 11.3, « Crew Losses ») : « In A/C with no pilots
  left, a bombardier or navigator may take-over and fly the A/C as if a WIA recruit if they make a one-time percentile
  roll of ≤ 40. » Ne s'applique qu'une fois : « one-time » — un seul avion n'a droit qu'à UNE tentative pour toute la partie.
- `bombNavIdx(p)` (à côté de `pilotIdxs`/`activePilot`) : premier membre d'équipage encore valide (ni KIA ni OUT) dont le
  nom contient « bomb » ou « nav » (`crewNames`, insensible à la casse — couvre « navigator », « bomb-aimer » et
  « bombardier-nav. » des fiches du projet, G3M2 m22 Nell et H6K4 Mavis). `crewHit()` : quand `downIfNoPilot` constate que
  PLUS AUCUN pilote (ni le pilote, ni un éventuel co-pilote, lot 23) ne peut plus voler, au lieu d'abattre l'avion tout de
  suite : si la tentative a déjà eu lieu cette partie (`tg.bnRoll`, déjà vrai) OU qu'aucun bombardier/navigateur valide ne
  reste, abattu direct comme avant (aucun changement pour un avion sans ce rôle, ou qui a déjà raté sa tentative) ; sinon
  jet % unique (`tg.bnRoll` posé à vrai dans tous les cas, succès ou échec, pour ne jamais retenter) : ≤ 40 = prise de
  commande réussie, > 40 = échec, avion abattu comme si personne n'avait tenté.
- « fly the A/C as if a WIA recruit » : repris littéralement en posant `p.pq = "Recruit"` et `p.wia = true`, à CE MOMENT ET
  POUR DE BON — aucun code séparé n'était nécessaire ailleurs : toutes les restrictions 13.1 de la recrue (pas de snap roll,
  ET, virage NG, roulis vertical, aucun tailing, rafale toujours longue, **aucune attaque si blessé** — donc le bombardier
  aux commandes ne peut plus tirer d'armes fixes, lecture littérale de « WIA recruit pilots may not make attacks of any
  kind », lot 18) et le +20 blessé (tir, décrochage/vrille) s'appliquent déjà partout dans le moteur via `p.pq` / `p.wia`,
  sans savoir qui pilote réellement. Les qualités propres au PILOTE D'ORIGINE (`p.ace`, `p.hero`, `p.gifted`, `p.crack`,
  champs de l'avion entier, pas par membre d'équipage) sont remises à zéro au moment de la prise de commande : un
  bombardier improvisé n'est pas l'as inscrit sur la fiche. Les restrictions de tailing du recrue (8.1.1, déjà codées au
  lot 3) et le malus d'initiative (−4, déjà codé) suivent aussi automatiquement, via `p.pq`.
- `tg.bnRoll` persisté (`cleanGame`, 03-partie.js, comme `wia`/`severe`) pour qu'une tentative déjà faite (réussie ou
  ratée) ne soit jamais retentée après Apply ou rechargement de la partie.
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8826 — même fonctions temporairement exposées sur
  `window.__twd`, retirées avant la build finale) : fiche synthétique « Two pilots, bombardier-nav. (FG)… » (comme le
  G3M2 Nell) — pilote et co-pilote déjà morts, bombardier-nav(2) valide ; dernier pilote tué (jet % forcé ≤ 40 via
  `Math.random`) → `pq: "Recruit"`, `wia: true`, `ace`/`crack` remis à zéro, `bnRoll: true`, avion PAS abattu, texte
  « bombardier-nav. (FG) takes over the controls: % 01 ≤ 40… » ; même mise en place avec le jet forcé > 40 → avion abattu
  (« no pilot left: % 100 > 40… fails to take over »), `pq` inchangé ; tentative déjà faite (`bnRoll` déjà vrai) → abattu
  direct SANS nouveau jet, même si le jet aurait réussi ; avion à un seul pilote, fiche par défaut sans bombardier ni
  navigateur → abattu direct comme avant ce lot (aucune régression sur le comportement du lot 23). `window.__twdErrors`
  vide dans tous les cas.
- Pas fait (hors de cette demande) : qualité de pilote distincte par membre d'équipage (toujours une seule `p.pq` pour tout
  l'avion, comme déjà noté au lot 23) ; aucune autre clause de 11.3 ou de 13.1 touchée.

## Qualité de pilote du co-pilote (lot 25 ; src/js/05p-combat.js, 03-partie.js, 05-panneau.js, src/body.html, 13/12/2026)

- Demande de l'utilisateur, après le lot 24 : le seul point concret resté « pas fait » dans ce lot (« qualité de pilote
  distincte par membre d'équipage »). Texte exact (`rules.txt`, 13.2, génération d'équipage) : « Copilots on multi-pilot
  A/C will be of one quality level less than the Pilot (but not < recruit). » Jusqu'ici l'avion gardait une seule `p.pq`
  pour tout l'équipage : quand le co-pilote prenait les commandes (lot 23), il volait avec la qualité du pilote PRINCIPAL
  mort, pas la sienne.
- `p.pq2` (nouveau champ, comme `p.pq`) : qualité propre au co-pilote. Défaut calculé dans `cleanGame` (03-partie.js) —
  un niveau de moins que `p.pq` dans l'ordre `PQ = ["Recruit","Green","Regular","Veteran"]`, jamais en dessous de Recruit —
  mais reste à la valeur choisie à la main dès qu'il en a une (comme les autres champs par défaut de ce projet : recalculé
  seulement tant qu'aucun choix explicite n'a été fait). `pilotQty(p, idx)` (05p-combat.js, à côté de `pilotIdxs`) : la
  qualité à l'indice donné (le pilote principal → `p.pq`, un autre indice pilote → `p.pq2` ou son défaut si absent).
- `crewHit()` : `downIfNoPilot` (lot 23) ne se contente plus de VÉRIFIER qu'un pilote vole encore — si c'est le CAS mais que
  ce n'est plus le pilote principal (le co-pilote a pris le relais), `p.pq` passe à `pilotQty(p, co-pilote)` (sa propre
  qualité, 13.2) et un message est ajouté au Log (« co-pilot takes the controls (green, 13.2) »). Comme pour la prise de
  commande d'un bombardier/navigateur (lot 24), les qualités propres au pilote D'ORIGINE (`p.ace`, `p.hero`, `p.gifted`,
  `p.crack`) sont remises à zéro à ce moment : elles appartiennent au pilote mort, pas au co-pilote qui prend sa place.
  Toutes les restrictions 13.1 déjà keyées sur `p.pq` partout dans le moteur (NG, ET, roulis vertical, snap, tailing,
  initiative, rafales, tir d'un recrue blessé…) s'appliquent alors automatiquement au co-pilote, sans code séparé —
  exactement le même principe que pour la prise de commande d'un bombardier.
- Onglet Aircraft (`src/body.html`, 05-panneau.js) : menu « Co-pilot quality » à côté de « Pilot quality », affiché
  SEULEMENT si l'avion sélectionné a un co-pilote déclaré (`pilotIdxs(p).length > 1`, comme les champs Flaps/Landing gear
  du lot 20 qui n'apparaissent que si la fiche en a).
- Vérifié (13/12/2026, navigateur réel, serveur de test port 8826, fiche synthétique « Two pilots » — fonctions
  temporairement exposées sur `window.__twd`, retirées avant la build finale) : défaut `pq2` calculé par `cleanGame`
  (Veteran → Regular, un niveau de moins) ; pilote (Veteran, ace, héros, double crack shot) tué directement → co-pilote
  (pq2 = Regular) prend les commandes, `p.pq` passe à « Regular », `ace`/`hero`/`crack` remis à zéro, avion PAS abattu,
  texte « co-pilot takes the controls (regular, 13.2) » ; co-pilote ensuite blessé une fois (WIA, pas de changement de
  `pq`, aucun message de prise de commande superflu) puis une seconde fois (disabled, D10 forcé ≤5) → plus aucun pilote,
  pas de bombardier/navigateur valide dans cette fiche de test (déjà mort) → avion abattu comme avant ce lot (aucune
  régression). Onglet Aircraft réel : champ « Co-pilot quality » affiché et à la bonne valeur pour l'avion à deux pilotes,
  absent pour un avion à un seul pilote (F4U-1D). `window.__twdErrors` vide dans tous les cas.
- Pas fait (hors de cette demande) : qualité par membre d'équipage au-delà du couple pilote / co-pilote (un 3e pilote
  théorique, « three pilots », prendrait la qualité du co-pilote, `pilotQty` ne distingue pas au-delà de l'indice 0).

## Dégâts de survitesse des volets et du train (lot 26 ; src/js/05d-manoeuvre.js, 05e-onglet-mv.js, 13/12/2026)

- Demande de l'utilisateur : le point « pas fait » laissé de côté au lot 20 (16.3.1, texte exact `rules.txt` ~l.7685-7692) :
  « Non-combat flaps in landing / maneuver setting are damaged if A/C speed exceeds listed min. +2.0 / listed min. +3.0,
  respectively. […] Damaged flaps jam in place, offer no benefits, but incur normal decel. […] Gear down or in transit
  […] Gear damaged if speed exceeds listed min. +3.0. Damaged gear = landing incident. » « Listed min. » = la vitesse
  mini LISTÉE de la fiche (`perfRaw`, non ajustée par les dégâts, la charge ou le bénéfice des volets), pas la vitesse
  mini AJUSTÉE utilisée partout ailleurs dans le moteur — distinction explicite du texte de règle.
- Contrôlé à chaque tour où les volets sont dans (ou transitent vers/depuis) le réglage manœuvre ou atterrissage, et où
  le train est sorti ou en transit (mêmes conditions que le decel de configuration déjà codé, lot 20) : si la vitesse de
  DÉPART dépasse `perfRaw(p, band, "min")` + 2.0 (volets en réglage atterrissage) ou + 3.0 (volets en réglage manœuvre ;
  train, même seuil +3.0), un dégât est posé — une seule fois, pas de cumul (« jam in place » = un état, pas un compteur).
  Comme `R.oilStarve` (lot 2, oil starvation 3.6) : `simulate()` ne pose qu'un DRAPEAU DE RÉSULTAT (`R.flapsOverspeed` /
  `R.gearOverspeed`), jamais `p.crits` directement — `simulate()` tourne aussi en simple aperçu, avant toute décision du
  joueur ; la mutation réelle (`p.crits.concat(...)`) n'a lieu qu'à l'Apply (`applyMove()`, 05e-onglet-mv.js), exactement
  au même endroit et sur le même principe que `R.oilStarve`.
- Réutilise les noms de critique DÉJÀ TIRÉS par les tables de critiques du combat (05p-combat.js, depuis le lot 4) :
  « Flaps jammed » et « Landing gear damaged » — jusqu'ici posés par un coup au but mais JAMAIS consommés par le moteur
  de vol (`dmgOf()`), trou relevé dès le lot 20 (« l'effet des critiques […] jamais consommés par dmgOf() »). En
  réutilisant ces mêmes noms pour la survitesse, un seul `count(p, "Flaps jammed")` sert pour les DEUX causes (critique de
  combat ou survitesse) et ce lot referme du même coup ce trou-là, pas seulement celui demandé. `flapsJammed(p)` (nouvelle
  fonction, 05d-manoeuvre.js) : volets coincés (`count(p, "Flaps jammed") > 0`), consommé par `flapsBenefit()` (plus de
  bénéfice de vitesse mini de virage, 5.8.1) ET par `perfVal(p, band, "min")` (plus de −0.5 vitesse mini de PALIER du
  réglage atterrissage) — « offer no benefits » couvre donc les deux bénéfices existants des volets, pas un seul ; le
  decel de configuration (lignes `addD` déjà codées au lot 20) reste inchangé, non filtré par `flapsJammed` : « incur
  normal decel » — l'avion garde le poids mort de volets coincés sortis. Volets coincés : toute tentative de DÉCLARER un
  changement de réglage est refusée (« flaps are jammed: stuck in the current setting »), rester dans le même réglage ne
  déclenche aucune erreur — lecture littérale de « jam in place ». Train endommagé (« Gear damaged = landing incident ») :
  seulement enregistré (critique + note) sans comportement supplémentaire, aucune séquence d'atterrissage n'étant
  modélisée dans ce projet (pas de « jam in place » explicite pour le train dans le texte de la règle, contrairement aux
  volets — pas étendu par analogie).
- Simplification délibérée, documentée plutôt que devinée : la nuance « Combat-flaps in combat setting = No damage if
  speed ≤ max level, or per ADC notes » (le texte appelle le réglage manœuvre « combat setting », cf. « Specify landing,
  maneuver (combat) or up setting ») n'est pas implémentée — seuil unique +3.0 pour le réglage manœuvre, sans l'exemption
  « tant que la vitesse ne dépasse pas la vitesse maxi de palier » ni la clause « or per ADC notes » (aucune fiche de ce
  projet n'a une telle note). Si cette exemption devait un jour changer un résultat observable (`listed min + 3.0` sous
  la vitesse maxi de palier d'un avion donné), la lecture actuelle serait légèrement plus stricte que la règle.
- Vérifié (13/12/2026, par appel direct de `window.__twd.simulate` / `perfVal` / `flapsBenefit`, serveur de test port
  8826, fiche synthétique « Test Flaps », volets de manœuvre, mini listée 3.0) : volets manœuvre à 6.5 (> 3.0+3.0) →
  `R.flapsOverspeed: 3`, note correcte ; à 5.5 (≤ seuil) → rien. Volets atterrissage à 5.5 (> 3.0+2.0) → `R.flapsOverspeed:
  2` ; à 4.5 → rien. Train sorti à 6.5 (> 3.0+3.0) → `R.gearOverspeed: true` ; à 5.5 → rien. Volets déjà « Flaps jammed » :
  `flapsBenefit` passe à `false`, `perfVal(…, "min")` ne retranche plus 0.5 (3.0 au lieu de 2.5) ; tentative de changer de
  réglage → erreur bloquante ; rester dans le même réglage → aucune erreur. `window.__twdErrors` vide dans tous les cas ;
  la consommation réelle à l'Apply (`p.crits`) n'a pu être revérifiée dans l'UI réelle (un avion de test mis en place par
  mutation directe de l'état, en contournant les actions normales du joueur, ne redéclenche pas le rendu du panneau
  Maneuver, qui reste figé sur un instantané pris à l'ouverture de l'onglet pour ce tour — artefact de l'outillage de
  test, sans rapport avec ce correctif) : le code de consommation est la copie exacte, ligne pour ligne, du mécanisme
  déjà en production pour `R.oilStarve`, au même endroit du même fichier.

## Bandeau du tour et « What to do now? » comme Warbirds (lot 27 ; src/js/05s-tour.js, 05h-mp.js, 05x-quoi-faire.js, 15/12/2026)

- Demande de l'utilisateur (capture de Warbirds Digital à l'appui). Le bandeau solo existait (11/12/2026, 3 phases des règles FW, gardées :
  pas les 9 phases de Warbirds) ; « What to do now » n'avait jamais été porté.
- Bandeau : rangée des phases (`sopStrip`) aussi dans la barre multijoueur (`MP_PHASE` : étape PBEM → phase) ; ordre de mouvement en
  pastilles cliquables (`orderStrip`), aussi en solo avec « n / N moved » et « Moving: » ; point orange de l'onglet aussi en multijoueur.
  `state.phase` est maintenant sauvegardé (il revenait à Initiative au rechargement) ; « Next game turn » de Maneuver remet la phase à Initiative.
- Barre multijoueur : « Done: pass to next aircraft » grisé tant que l'avion n'a pas bougé (ou n'est pas hors jeu) ; nom qui n'est pas un
  joueur de la partie signalé ; pas de « Send my orders » dans une copie sans joueur.
- « What to do now? » : bouton de l'en-tête (orange plein, classe go = cette copie a quelque chose à faire), panneau sous le bandeau
  (`wtdSolo` / `wtdMulti` : done true / false / null = facultatif) ; ses boutons cliquent ceux des barres (une seule logique). Ouvert d'office
  au chargement s'il y a à faire et qu'il n'a pas été fermé pour cette étape (localStorage « fwd-wtd-seen: »). `mp.fileSent` = fichier envoyé.
- Fiches manquantes : 1re ligne du panneau ; « Select ADC folder » (05w) donne maintenant aussi leur fiche, par nom, aux avions DÉJÀ en jeu
  qui n'en ont pas (avant : seulement aux avions créés ensuite). Son bouton « Choose folder… » (23/12/2026) ouvre
  directement le choix du dossier, sans changer d'onglet ; avancement et résultat affichés dans le panneau (`adcFolderSay`).
- Vérifié (port 8825) : tour PBEM complet (joueur, arbitre, copie sans nom), solo avec un mouvement réel, rechargement, fiches A6M3 / F4U-1D.

## Six points de règles air-air restants (lot 28 ; 05d, 05e, 05g, 05p, 05q, 05r, 03, 05h, 05s, 05t, 15/12/2026)

- Suite d'un audit des règles de vol et de combat air-air (« Oui, corrige les six »).
- **Becs de bord d'attaque (5.8)** : `hasSlats` (texte de la fiche), `slatLevel`, `lowBenefit`, `stallMin`, `lowExtra`. Virages −0.5 sous la
  mini sauf vert / recrue non gifted ; palier −0.5 pour vétéran ou gifted, D5 de « wallowing » (`mv.wallow`) sauf vétéran gifted ; +1 decel
  par 30° ou pas de nez (remplace le forfait du lot 19, aussi pour Gifted), +15 au tir (`R.giftedLow`), sans cumul avec les volets.
- **Pilote évanoui (5.7, 5.7.1)** : `pilotGone` (vol) / `pilotOutNow` (combat). `randomSim` construit le mouvement avec 3 D10 (`mv.rnd`),
  réglages verrouillés ; un contrôle par membre d'équipage (`glocC` = dernier tour) ; ni tir, ni largage, ni tailing ; bouge en premier de
  sa classe. Un mouvement au hasard qui sort de la carte est refusé : décaler les avions (Map › Shift). Texte collé : `mv.rndPlan` (le
  mouvement écrit est rejoué tel quel).
- **Pilote blessé deux fois (11.3)** : D10 ≥ 6 tué, sinon valide encore 2 × D10 tours ; `p.dis { indice: dernier tour }`, modificateurs
  doublés ; échéance dans `advanceTurn()`, SEUL endroit où le tour avance (ne plus écrire `state.turn++`).
- **Critiques** : manette bloquée (`powerLock`, réglage de `mvT.pw`), câbles (`mv.cab`, impair = TT au plus), gear / flap systems (train
  qui traîne), synchronisation (D10 ≤ 3 après un tir de nez = hélice perdue), oxygène (`o2turn`, `o2out`, contrôle de fin de tour).
- **Abattu par le tir défensif (8.3)** : `killedStep = "def"` → plus de tir aux armes fixes ce tour (`canShoot`).
- **Moteur grippé (11.3)** : `seize` ; plus de puissance, vitesse maxi réduite, hélice en moulinet 2 decel par moteur.
- `applyLocks` (05h) réactivait les menus Power / Transition / OC verrouillés par `renderMv` : corrigé.
- Vérifié (port 8825, fiches TestFW) : 21 168 vols au hasard sans erreur ; 60 000 mouvements comparés à la version d'avant (seuls becs et
  Gifted diffèrent) ; chaque critique, GLOC par les boutons, Undo, oxygène, sauvegarde relue.
- Pas fait (moteurs et vrille volontaire : faits aux lots 29 et 30) :
  décès ultérieur des blessures ; armes de nez d'un monomoteur supposées synchronisées (tour entier collé : lot 40).

## Turn stall et derniers points de vol (lot 29 ; 05d, 05e, 05g, 05h, 05p, 05t, 03, 16/12/2026)

- **Turn stall (4.6)**, demande de l'utilisateur : « la page doit permettre le décrochage en virage, les erreurs ça arrive ». Un virage ou une
  transition sous la vitesse mini de son rythme reste une erreur affichée, mais `R.tsOffer` donne le bouton « Fly it as a turn stall » (tsgo) :
  jets `mv.ts {d5, dir, rf}`, la ligne fautive devient `act: "tstall"` (rate, ng, tr = transition, slip = erreur et non volontaire), les
  suivantes sont retirées. Aussi volontaire (action de ligne), ou forcé (virage reporté trop rapide : `R.tsNeed`, 1re ligne).
- La page calcule H / V de la ligne (VFPs d'abord) ; cases verrouillées (`data-auto`, respecté par `applyLocks`). Reports : « TS3 » (FPs
  restants, 1re ligne du tour suivant), « TSC » (recrue désorientée : `flyRandom` → `randomSim`). Classe U ; collision à portée 0 (`endChecks`
  kind « ooc », aussi vol au hasard / décrochage). Aucun interdit de tir écrit pour le turn stall : pas bloqué. Relu depuis le Log collé.
- Vrille volontaire (4.5, `mv.dspin`) ; slip −100 ft (5.4, `L.drop`) ; charge sous les ailes (12.0, `p.wingLoad`, onglet Maneuver) ;
  aérofreins gardés (`p.brakes`) ; volets et train repris du tour précédent par `defaultPlan` ; nez vers la terre selon le bank de FIN
  (`earthStep`, avant : faux après un roulis passant de l'endroit à l'inversé).
- Vérifié (port 8825) : 40 000 mouvements comparés à la version d'avant (seuls les virages reportés trop lents diffèrent), 1 512 turn stalls
  joués jusqu'au bout sans erreur, bouton, Apply, Undo, Log relu.
- Le reste (MC « continu », moteurs) est fait au lot 30.

## MC continu et moteurs un par un (lot 30 ; 05d, 05e, 05p, 05h, 03, 05-panneau, 16/12/2026)

- **MC continu (6.1.3)** : `mv.mcc` (0 = tout au départ, 1 ou 2 incréments par FP) ; VFPs opposés refusés tant que le MC n'est pas fini.
  Même altitude finale, seul le trajet change. Lu dans un mouvement collé depuis le lot 40.
- **Un état par moteur** : `engState(p)` (05d), calculé depuis `p.crits` (« Power loss (E2) », numéro seulement sur un multimoteur ;
  critique sans numéro = ancienne partie ou monomoteur : premier moteur possible), `p.eng[i]` { so, off, ft, fe, fo, hits } (arrêt, hélice
  en drapeau, fin du feu ; pas annulé par Undo, dés jetés) et `mv.eng` / `p.eth` (réglage à part cruise / idle, gardé). `count()` ignore
  le numéro : utiliser `critBase` pour comparer un nom de critique.
- Vitesse maxi : arrêté 5 pas, idle 4, cruise 2 ; puissance = somme des moteurs. Puissance dissymétrique : `unbAdd` (+0.5 / +1.0, +1.0 si
  gouvernail perdu EN PLUS d'une dissymétrie : lecture choisie), turn stall au lieu du décrochage, +20 au jet de vrille.
- Plafond abaissé par les pertes de puissance (aussi monomoteur) ; fiche sans plafond surchargé (Nell) : le dernier plafond connu sert.
  Puissance nulle à plus de 3 000 ft au-dessus du plafond (12.0).
- Feux, fuites et 2e coup comptés par moteur ; un feu n'est contrôlé qu'à partir du tour suivant (avant : `fireNew` n'était jamais rempli) ;
  deux feux mineurs sur le même moteur = feu majeur.
- Vérifié (port 8825) : 10 000 mouvements d'avions intacts identiques à la version d'avant, 4 000 séries de critiques sur un Nell sans
  erreur, arrêt, drapeau, réglage, Apply, Undo et relecture de sauvegarde par les boutons.
- Pas fait : moteurs réels à pas fixe non notés sur la fiche (le bouton « Feather » se fie au texte de la fiche) ; taux de montée (non modélisé).

## Combat : calibres, roquettes, explosions, fratricide, arcs défensifs (lot 31 ; 05pz-armes.js nouveau, 05p, 05q, 05h, 05g, 03, 05-panneau, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de combat restants ». Cas particuliers dans 05pz ; le tir reste dans 05p.
- **Calibres** (`calib`, lu dans le nom de l'arme) : 30 à 35 mm = une critique sur deux double ; 37 mm et plus = 2e attaque du même tir
  (`shotOf` → `S.second`, −5 LH par hit des petites armes), dégâts et critiques × 2 (× 3 dès 50 mm) ; MK 108 / ShKAS : enrayage dès 85 ;
  rafale de réglage (10.2.1, `opt.sight`). `applyHits` reçoit maintenant les ARMES (plus les notes seules).
- **Explosions** (11.3, `explode`, `p.boom`) : 1-1 à portée 0, 1-4 à portée 1, amis compris ; armes emportées = équipage tué et −10 % de la
  force « soft » (`p.bombSoft`, à saisir dans Aircraft ; roquettes calculées). Épave à portée 0 (3.3) : `p.wreck`, contrôle kind « wreck ».
- **Roquettes** (10.7, table `RKT`) : `p.rkt { t, n }` (onglet Aircraft, gardé), panneau Combat › Rockets, zone de danger, salve commune des
  avions empilés, `decl.rk` en multijoueur (`attackOf` / `attack`) ; `shots[].rkt` compte comme le tir fixe du tour. Largage et critique
  d'aile 8 : `storesTxt` (bombes et roquettes).
- **Tir défensif** : arcs décalés en steep / vertical (`vShift`, plus de 9 = illimité), tourelles jusqu'à HT (`defFireWhy(p, g)`), tourelle de 4 armes +1
  hit, temps d'acquisition (`crossedArcs`), « If on a line » (`lineBlind`, tirage `state.lineDraw`), ordre par classe, fratricide (`fratList`,
  `fratRoll`, `fratFire`, avant tout autre tir). Observation 8.1.2 : deux « 6:00 line low » aveugles = un seul l'est.
- Vérifié (port 8825) : 6 000 tirs au hasard (armes fixes et défensives) identiques à la version d'avant ; chaque règle sur un cas construit ;
  roquettes et fratricide par les boutons, déclaration et résolution PBEM, sauvegarde relue.
- Choix de lecture : les mitrailleuses d'une rafale de réglage gardent leur force de tir à leur portée (« they add no firepower » = au-delà).
- Le reste (éclatement des WGr.21, tail stinger, armes fixes rechargeables) est fait au lot 33.

## Mitrailleur de queue tué : angle mort arrière (lot 32 ; 05p, 05g, 05b, 16/12/2026)

- Règle 8.1.2 : homme le plus en arrière tué → « None » devient « Rear » (mêmes règles de vue et d'attitude verticale), sauf dans le champ de
  tir (secteur ET hauteur) d'une autre arme défensive dont le mitrailleur est valide. Tout est déduit de `p.crew` (rien de plus à sauvegarder).
- `tailManIdx` : mitrailleur du TG / TS, sinon de l'arme au secteur le plus étroit couvrant la ligne 6:00 (Nell : DG = « gunner 1 » ; choix de
  lecture, la fiche ne le dit pas), sinon le dernier de l'équipage. `rearCovered` / `gunCovers` (05p), lu par `blindTo` (05g).
- « Tué » au sens strict (KIA) : un mitrailleur seulement blessé (OUT) ne rend pas aveugle, mais son arme ne couvre plus pour un autre.
- Affiché dans le Log du combat et l'onglet ADC. Vérifié (port 8825) sur un Nell : DG tué seul = la tourelle TT couvre encore en haut derrière.

## Armes rechargeables, éclatement des WGr.21, tail stinger (lot 33 ; 05p, 05pz, 05q, 05h, 05b, adc-reader, share.py, 16/12/2026)

- **Recharge (10.1)** : `g.rc` sur chaque arme de la fiche (true / false, absent = inconnu). Le lecteur lit le SOULIGNEMENT du nom de l'arme
  dans les tracés du PDF (`underlinesOfPage`, page 1 ; l'A6M2 a un trait par lettre, recollés) ; case « Recharge » dans l'onglet ADC. Fiche
  déjà dans une partie : relire son PDF (`rcFill`, fiche ou dossier) ou cocher. Dossiers de partage : `build/data/recharge.json` (hors dépôt).
  Vérifié sur 11 fiches : soulignées = A6M2, A6M3, Ki-43, F4U-1D, Hawk 75A-3, P-39D, Bf 109G-6/U3, D3A2 (aussi Bf 109E-3, page 4 vue à
  part) ; pas soulignées = Hurricane IIB Trop, P-38E, Nell (que des armes défensives, toujours rechargeables).
- `rechargeList` : conditions du tour maintenant contrôlées, aussi pour les armes défensives ; l'essai attend le premier tour qui convient ;
  un seul essai par enrayage, un groupe par homme et par tour.
- **WGr.21** : `burstZone` (zone au point d'éclatement, amis compris, choix « concentrated burst ») ; toutes les roquettes qui n'ont pas touché.
- **Tail stinger** (`isStinger`, `stingOf`, `stingFire`) : arme TS, hors du tir défensif normal ; boutons dans Combat, joué tout seul par
  « Resolve declared attacks ». Aucune fiche du projet n'en a : vérifié sur une fiche de test seulement.
- Rafale de réglage (10.2.1) relue : lecture du lot 31 gardée.
- Piège de test : le cap d'un avion est `p.head` ; sélectionner par `select(p)`.
- Pas fait : lecture du soulignement sur une fiche qui n'est pas en page 1 de son PDF (cocher à la main).

## Sauts en parachute, nuages, incendies de cockpit (lot 34 ; 05ra-sauts-nuages.js nouveau, 05d, 05e, 05g, 05p, 05q, 05r, 05s, 03, 04, body, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de règles restants ».
- **Sauts (13.5, 13.6)** : `p.downT` / `p.downWhy` (tour et cause de la perte, choisit la ligne de la table), `p.bail` { n, n0, fails, men },
  équipage « BAIL » dans `p.crew`. Panneau Combat › Bail outs ; en vol, annonce dans Maneuver (`p.bailDecl`) : pilote qui saute = vol au
  hasard. PIÈGE : `crewSt(p)` refait `p.crew` à chaque appel, ne jamais garder l'ancien tableau (utiliser `setCrew`).
  Chute libre et descente dans `advanceTurn` (`bailTurn`). Sort après la partie : territoire dans Scenario (`scen.terr`, `scen.fateMod`).
- PV d'équipage (`crewVP`, 13.2) : perdu → à l'adversaire, revenu → à son camp ; `p.pilot0` = qualités du pilote d'origine (avant :
  perdues quand le co-pilote ou le bombardier prenait les commandes).
- **Nuages (16.2)** : `scen.clouds` [{ b, t }] en ft, saisis ou tirés au sort (Scenario), dessinés en 3D ; `cloudHides` lu par `blindTo`,
  tailing, formations, armes fixes et défensives ; désorientation tirée à Apply (`cloudCheck`, report « DISO », vol au hasard tant que
  l'avion commence dans un nuage) ; `p.noInst` (Aircraft) ; cinq tours caché = signalé, pas retiré.
- **Incendie de cockpit (17.1)** : `pitFire` (note de la fiche, Hurricane, Spitfire, I-15 / 153 / 16), `p.pitHits`.
- **Volets / train (16.3.1)** : volets de combat abîmés seulement au-delà de la vitesse maxi listée en palier (corrige le lot 26) ; train
  abîmé : D10 ≤ 3 à chaque manœuvre = bloqué (« Landing gear jammed »).
- **Moteurs (17.4)** : `engPlace` (P-39, P-63, jets monomoteurs : aucun modificateur avant / arrière ; pusher inversé ; Do 335 −1). Équipage de
  8 ou plus : deux jets de cockpit, 7 ou plus au second = vide.
- Lectures choisies : premier saut raté d'office à ≥ 10.0 (texte ; la table dit > 10.0) ; parachute emmêlé sur 10 (table ; le texte dit 1) ;
  désorientation jugée sur tout le mouvement dès qu'un FP est dans un nuage.
- Vérifié (port 8825, copie de Vicious Bees) : 1 600 pertes jouées (taux de réussite conformes), saut en vol par les boutons, 3 000 tirages de
  météo, 199 mouvements dans les nuages, incendies, train, volets, moteurs, sauvegarde relue.
- Pas fait : mouvements secrets des avions cachés (16.2) ; atterrissage, planeurs, attaque au sol, campagne (hors du combat tournant).

## Nuit, surpuissances, armes synchronisées et obliques, tir sur un parachutiste (lot 35 ; 05rb-nuit-boost.js nouveau, adc-reader, extract_adc, 05d, 05e, 05g, 05p, 05ra, 05t, 05b, 03, body, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de règles restants ».
- **Lecture des fiches** : « 8 / 9 (11) », « (– / 3) [4] », « 7.0 [7.5] » étaient lus comme deux colonnes (puissances décalées) ; cellule
  { v, emer, bst, par } / { v, alt, sq }, `climbDecelB`, `diveAccelB`. Aussi : en-tête « (Totals) », colonnes « (N3) » d'une variante (lues depuis le lot 43),
  critique « 1.5 », chargeurs « ( 9x3) ». Avant, les Bf 109G-6/U3 et K-4 n'avaient AUCUN facteur d'attaque. 84 fiches relues avant / après :
  66 identiques, 16 mieux lues, 2 illisibles. Une fiche déjà dans une partie doit être relue depuis son PDF.
- **Surpuissance (17.5)** : `mv.power = "boost"` (réglage « emer », `R.boost`) ; `boostCard` (notes + cellule bst), `boostInfo` (bande, réserve),
  `maxRaw` ; `p.bst` et jets pour le moteur à Apply (`boostEnd` : A-8, 15 tours sûrs ; D-9, MW-50 en MH).
- **Armes** : `syncWing` / `noseLike` / `propGun` (Fw 190 « * ») ; obliques OU / OD (`obliqueOf`) ; ailes en flèche (`swept`).
- **Nuit (32.3)** : `scen.night`, `scen.nv` (jeté au choix puis tours 5, 10, 15…), `p.nt`, `p.lit`. `unseenWhy(v, q)` = nuages OU nuit : l'utiliser à la
  place de `cloudHides`. `nightRisks` / `cloudCheck` (désorientation), `nightLow` (≤ 200 ft), `nightReply` (riposte des mitrailleurs).
- **Parachutiste (13.5)** : `chuteShot` / `fireChute`, position gardée dans `p.bail.men[i]`, compte comme le tir du tour ; `p.chuteOk` (D10 ≥ 7, une fois).
- Corrigé : +30 au décrochage dans les nuages ; « Emergency » sans valeur d'urgence comptait 0 au lieu de la puissance militaire annoncée.
- Vérifié (port 8825) : de jour, 4 094 tirs identiques et seuls les mouvements du cas ci-dessus diffèrent ; chaque règle sur un cas construit ;
  menu, Apply, Undo, sauvegarde relue. Armes obliques et ailes en flèche : fiches de test seulement (aucune fiche du projet n'en a).
- `Application\adc_manual` avait disparu du disque (constaté le 16/12/2026, cause inconnue) : les 3 fiches recopiées le même jour (`hurricane-mk-ia-trop`,
  `gladiator-mk-ii`, `mc-200-saetta`, avec `rc`), chiffres relus sur les images. Même jour : `build/data/counters.js` était revenu au 15/11/2026
  (179 pions au lieu de 328) et les extensions Vassal manquaient. RÉPARÉ : `MC200Glad.vmdx` recopié ; `airpower40.vdmx` est PERDU, ses noms
  (imprimés sur les pions) sont dans `KNOWN` et ses deux Hawk français dans `KEEP` (extract_vassal.py) : ne jamais vider `build/counters/`
  (copie suivie par Git dans `build/dist/counters/`). `counterFor` : un nom fini par un chiffre ne vaut plus pour un numéro plus long (P-40 / P-400).
- Le reste (capteurs de nuit, variantes d'armement « (N3) ») est fait aux lots 36 et 43.

## Surprise, rupture du combat, éperonnage, capteurs de nuit, tir frontal en cours de mouvement (lot 36 ; 05rc-surprise-rupture-eperon.js nouveau, 03, 05d, 05e, 05g, 05p, 05q, 05r, 05rb, 05h, 05t, body, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de règles restants si il en reste ».
- **Surprise (14.6, 32.3.2)** : `p.surp` { k: day / night, t } ; `surprised(p)` calcule l'état, `surpLimits` contrôle le mouvement (fin de `simulate`) ; de nuit, ni tir
  fixe ni tir défensif, jet de vue en fin de tour (`surpTurn`). Réglée par camp (Scenario) ou par avion (Aircraft).
- **Rupture (8.4)** : `p.brk` { t, n, bad, end } ; compte dans `beforeMove` / `afterMove` (Apply et texte collé), annulation et sortie dans `breakTurn` (`advanceTurn`) ;
  `brkUnit` = formation qui doit partir ensemble. Nouveau statut « broke off » (`LEFT`) : hors jeu mais PAS une perte (PV, initiative) ; tout test « avion perdu » doit l'exclure.
- **Éperonnage (ch. 23)** : `p.kami`, `p.ram` { turn, k }, cibles atteintes dans `mvT.ram` ; contrôle kind « ram » dans `endChecks`, qui remplace celui d'empilement
  (`ramClears`) sauf si le pilote renonce. `scen.year` limite les cas (0 = inconnue : tout permis).
- **Nuit (32.3, 32.4)** : `p.nf` (saisi à la main, aucune fiche du projet ne le donne), `sensorSees` lu par `unseenWhy`, `state.det` (radar arrière, canons à radar), fusées `scen.flares`,
  projecteurs `scen.sl` ; `isLit` en tient compte ; dessinés en 3D. Panneau Combat › Night sensors and lights.
- **Tir frontal pendant le mouvement (10.3)** : `opt.mid` = numéro du FP ; `midShot` rejoue le tireur à ce point et à sa vitesse de départ (`mvT.s0`, `pts[].b`) ; refusé si la cible a bougé depuis.
  Compte comme le tir fixe du tour.
- Lectures choisies : suivi radar = cible vue (tir permis) ; un avion parti avec sa bombe compte encore pour le bonus de Jolly Rogers.
- Vérifié (port 8825, copie de Vicious Bees) : 3 000 mouvements et 1 433 tirs au hasard identiques à la version d'avant ; chaque règle sur un cas construit, 120 éperonnages, boutons, Undo, sauvegarde relue.
- Tir frontal en cours de mouvement déclaré par un joueur PBEM : fait au lot 38. Pas fait :
  atterrissage, planeurs, attaque au sol, campagne, mouvements secrets (hors du combat tournant).

## Charges, soutes, réacteurs, relief, ballons, bombes air-air (lot 37 ; 05rd-charges-relief-jets.js nouveau, 03, 05d, 05e, 05h, 05p, 05q, 05r, 05ra, 05rb, 05rc, 05t, 05-panneau, body, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de règles restants ».
- **Réservoirs largables (12.0)** : `p.tanks` { n, st = coincés, pm = coincés pour de bon }, `p.jettWhat` (tout / réservoirs / bombes, aussi dans les ordres PBEM). `loadTxt` =
  `storesTxt` + réservoirs ; la charge (aussi « overloaded ») n'est retirée que s'il ne reste rien à bord, sinon au joueur de la régler (points de charge inconnus de la page).
- **Soute (12.0)** : `p.bay` (saisi dans Aircraft, vide par défaut : rien ne change pour les parties en cours), `bayS`, `bayT`, `mv.bay` ; `bayWhy` bloque le largage, 1 decel.
- **Relief (16.1)** : `scen.ground`, `scen.hills` ; `groundAt(q)` remplace partout le test « altitude ≤ 0 » ; tout le trajet est contrôlé (`hitGround`).
- **Ballons (16.4)** : `scen.bal`, câbles rencontrés dans `moveEnd` (Apply et texte collé ; Undo rend dégâts et ballon, `balU`), fin de tour `loadTurn` ; tir `balShot`.
- **Bombes air-air (20.7)** : `p.fuse`, `state.aab` ; panneau Combat › Air-to-air bombs and balloons ; force « soft » à saisir dans Aircraft.
- **Réacteurs (4.3.1), Me 163 (17.3)** : `isJet`, `isRkt` (texte de la fiche), `p.rk` ; un cran de puissance par tour, pas de perte de vitesse à l'idle. Aucune fiche du projet : vérifié
  sur des fiches de test. GM-1 du F-4/Z : 10 minutes de suite (`boostCard().cont`), vérifié sur sa vraie fiche.
- Tableau 17.2 (quadrimoteurs) : relu, conforme au moteur du lot 30.
- Vérifié (port 8825) : 3 000 mouvements et 1 433 tirs au hasard identiques à la version d'avant ; chaque règle sur un cas construit ; 1 953 mouvements au hasard entre collines et
  ballons (147 câbles touchés, 42 écrasements) sans erreur ; boutons, Undo, sauvegarde relue.
- Pas fait : soleil et traînées (14.8, carte tactique seulement), planeurs (17.6), décollage et atterrissage (16.3), attaque au sol, campagne, mouvements secrets.

## Tir frontal pendant le mouvement, par courriel, et réponse de la cible (lot 38 ; 05rc, 05h, 05p, 05q, 05x, body, manuels, 16/12/2026)

- Demande de l'utilisateur : ce tir devait être joué à la main par l'arbitre. Maintenant le joueur le déclare (`p.decl.mid`) et « Done: pass » devient « Send to the referee:
  head-on attack » : `mp.hold` = id du tireur, rien ne bouge plus dans sa copie (ni Apply, ni Undo, ni autre tir), et le tour ne passe pas tant que `midPend()` est vrai.
- Arbitre : « Resolve the head-on attack (%) » (`resolveMid`), puis « Done: pass » envoie le fichier au joueur suivant. Tir devenu impossible : raison affichée, « Cancel this attack ».
- **Réponse de la cible (10.3)**, manquante jusque-là, aussi en solo (bouton Fire) : `midResp` (armes défensives, formation comprise, puis armes fixes), cochée d'office, à décocher si
  le joueur de la cible refuse (`midNo`, non gardé). `midFire` : défense d'abord, puis tirs fixes simultanés, déflexion la plus défavorable (`opt.wd`), une seule zone de danger.
  Une réponse défensive (`shots[].mid`) n'empêche pas une autre attaque contre le même avion à la Combat Phase, avec d'autres armes.
- `atMid(sh, n, fn)` replace le tireur à son FP n le temps de `fn`, puis le remet.
- Vérifié (port 8825, copie de Vicious Bees) : échange complet joueur → arbitre → joueur suivant, refus, arbitre qui joue lui-même, dernier avion, avion suivant perdu, tir impossible, solo ;
  une centaine de tirs au hasard, tireur, cible ou les deux abattus.

## Sol, atterrissage, planeurs, zone de danger pas à pas, équipages au hasard, dispersion (lot 39 ; 05re-sol-equipages.js nouveau, 03, 05d, 05e, 05g, 05p, 05r, 05rb, 05rc, 05rd, body, manuels, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de règles restants ».
- **Au sol (16.3)** : `p.gnd` (null = en vol ; onglet Aircraft, « On the ground »), action du tour `mv.ga`. `simulate()` passe la main à `groundSim`, qui rejoue le moteur sur
  une copie à 100 ft (`onG` : ni mini ni décrochage) puis ramène au sol ; `R.ground` = mouvement automatique. En l'air dans `gndTurn` (`advanceTurn`). Un avion au sol n'est ni tireur ni cible.
- **Poser** : `mv.land` (numéro du FP), `mv.landS` (surface) ; contrôle `landLimits`, jets à Apply (`landEnd`, `landIncident`, `crashCrew`), annulables par Undo (`landUndo` garde tout ce que les
  dés peuvent changer : y ajouter tout nouveau champ touché par `critEffect`). La page ne connaît pas la taille du terrain : bouton « Leaves the landing area ».
- **Zone de danger (10.3)** : fin de la simplification du lot 9. `dzRun` suit les mouvements FP par FP (`z.mid`, `z.by` : tir pendant le mouvement) jusqu'au croisement ; un tir de la Combat Phase ne donne
  plus de contrôle le tour même, seulement au tour suivant ; collision jugée à l'endroit où l'avion est entré.
- **Volets sortis (5.8.1, 16.3.1)** : +1 decel par 30° et par pas de nez (`flapTurn`, dans `turnDecel`), qui manquait ; pas pour Gifted.
- **Planeurs (17.6)** : `isGlider`, d'après le texte de la fiche ; aucune fiche du dossier, vérifié sur une fiche de test. Remorquage : lot 43.
- **Onglet Scenario** : tirage des pilotes (13.2, `genCrew`), dispersion (14.7, `scatter` : donne le nombre, les décalages se font à la main). **Game › Wounded crew** (11.3, `p.live`).
- Vérifié (port 8825) : 3 000 mouvements et 1 433 tirs identiques à la version d'avant ; 567 atterrissages au hasard, décollage, roulage, 74 tirs frontaux suivis, 4 000 pilotes tirés, Undo, sauvegarde relue.
- Pas fait (porte-avions : lot 43 ; attaque au sol : lot 42) : mouvements secrets (16.2), campagne, soleil et traînées (poser collé : lot 40, vol simplifié : lot 41).

## Mouvements collés : atterrissage, jets d'un tour entier, écritures abrégées (lot 40 ; 05t, 05d, 05e, body, manuels, 16/12/2026)

- Demande de l'utilisateur : corriger les trois points « à améliorer dans la page » (mouvements collés).
- **Lu en plus** : poser (« Touch-down at 2244, grass », « lands at … », sur sa ligne, en fin de ligne de manœuvre ou après la position finale ; `cmLandFrom`, `cmLand` retrouve le FP sur le trajet) ;
  MC étalé (`mcc`) ; train et volets (`cmConfig` ; le Log de la page écrit maintenant « Configuration: gear down ») ; roulage, décollage, mise en route (`cmGa`).
- **Jets d'un tour entier** : `moveChecks` (05e, commun à Apply et au texte collé) ; case « roll here » par avion (`P.due` : overstress, black-out, panne d'huile, poser), cochée d'office ; un jet déjà
  écrit dans le texte n'est pas refait (`rc.diced`), ses dégâts restent à saisir. PIÈGE : l'annonce « check … at « Apply » » du Log n'est pas un jet. Nuages et vol de nuit à basse altitude : lot 41.
- **Écritures abrégées** (`cmTerse`) : « BT R1/2 », « HTs », « stBT », « RL to IR » ou « TT L30 to N » sans compte (toute la ligne), « SkR », « RV to E LB », « 1V TIFF R30 to W » (le FP, puis le facing gratuit).
  Roulis écrit seulement où il finit (`cmBackRoll`) : ses premiers FPs sont repris aux virages ou au vol droit d'avant, seulement si tout retombe juste ; une note le dit.
- « Mil. (0) » : militaire au maximum (et non croisière) si c'est la puissance maxi du tour.
- **Moteur corrigé (05d)** : virage fini pendant un roulis qui ressort de l'inversé (IL → LB, IR → RB) : le facing partait du mauvais côté (lettre du roulis au lieu du sens du virage) ; un roulis avec un
  rythme après un virage fini gardait l'ancien rythme.
- Vérifié (port 8825) : 86 mouvements réels des journaux de l'utilisateur (31 mieux lus, aucun moins bien ; 2 lignes Tiger Wings restent incomprises) ; 2 324 mouvements au hasard écrits par le Log et relus
  (2 écarts, roulis défaits) ; 1 433 tirs identiques, 3 000 mouvements identiques sauf le cas corrigé ; poser, Undo, décollage, jets lancés, décochés ou déjà écrits.

## Vol simplifié, et fin des manques des mouvements collés (lot 41 ; 05rf-vol-simplifie.js nouveau, 03, 05d, 05e, 05g, 05h, 05ra, 05rb, 05rc, 05t, manuels, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de règles restants ».
- **Vol simplifié (16.5)** : `p.sfr` (cases dans Initiative et Maneuver, gardé d'un tour à l'autre, transmis dans les ordres PBEM de l'étape DEC) ; plan `mv.sfSlow`, `mv.sfAtt`, `mv.sfBank`.
  `simulate()` passe la main à `sfrSim` quand `sfrOn(p)` ; `sfrWhy` = raisons de voler normalement ce tour (inversé, vrille, au sol, sous la mini…). Le report d'accel `p.acc` est gardé tel quel.
- Initiative : pas de jet individuel (`I.sfr`, figé au jet) ; dans chaque classe ils bougent en premier, les deux camps se départagent au D10 (`I.sides.S`).
- **Formation d'un coup** : « Apply to the whole formation » (`sfrRoll`) joue le même mouvement pour tous les avions menés (mêmes vitesse, demi-FP, attitude, bank, cap, report) ; les autres sont listés avec la raison.
  En multijoueur : arbitre seulement. `applyMove` / `undoMove` sont découpés en `applyPlane(p)` / `undoPlane(p)`, qui ne touchent ni à la sélection ni à l'affichage.
- **Mouvements collés** : « undo RR 1 FP » seul sur sa ligne ; jets de désorientation et de vol de nuit à basse altitude dans « roll here » (`P.due` : dis, low) ; un résultat déjà écrit (désorienté, écrasé) est appliqué, pas refait.
- Corrigé : un slip ou skid exécuté au bord de la carte arrêtait la page ; message normal.
- Lectures choisies : au-dessous du maxi, la vitesse s'arrête 0.5 avant le maxi atteignable, sauf en piqué (attitude de départ ou de fin) ; le ± 0.5 par 500 ft compte l'altitude totale changée dans le tour.
- Vérifié (port 8825) : 3 000 mouvements normaux et 300 ordres d'initiative identiques à la version d'avant ; 1 792 mouvements simplifiés au hasard écrits par le Log et relus sans écart ; formation de 9 Nells et annulation.
- Pas fait : mouvements secrets (16.2), campagne (le reste : lots 42 et 43).

## Attaque au sol et DCA (lot 42 ; 05rg-sol-bombes-dca.js nouveau, 03, 05-panneau, 05e, 05h, 05p, 05pz, 05q, 05rd, 05s, 05x, body, manuels, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les points de règles restants ». Forces des bombes, des cibles et des canons : dans le livret de scénarios (absent du dossier), donc saisies par le joueur.
- **Cibles** : `scen.tg` (onglet Scenario), `gUnits()` y ajoute les avions posés ; `gHits` (blindé : pas de cumul ; canon touché : supprimé D5 tours). Modificateurs de terrain : `GTER`.
- **Visée** : `p.aim` (3 derniers tours, écrit par `aimNote` dans `moveEnd`, annulé par Undo), comptée à rebours par `aimFps` ; menu « Aiming » pour la corriger à la main.
- **Attaques** (`gCalc` / `gGo`) : mitraillage `strafeOf` (aussi pendant le mouvement, `atMid`), roquettes `grktOf` (table `ATG`), bombes `bombOf` / `dropBombs` / `explodeBombs` (tables `RP` par façon de bombarder, dispersion `SCAT`).
  Enregistrées dans `state.shots` avec `gatk` et `chute: true` (bloque les autres tirs du tour). Déclarées par un joueur PBEM : `p.gd`, résolues par `resolveGround`, après les largages.
- `state.gb` = bombes en l'air (explosent au tour `at`), `state.bz` = souffles, `scen.pall` = fumées, `state.fo` = ordres de tir de la DCA lourde ; dessinés en 3D par `drawGround`.
- **DCA** : jusqu'à 57 mm, tir visé ou de réaction (`aaGroups`, `aaShoot`) ; au-delà, barrage (`foFire`). Dégâts par `applyHits` avec une arme fictive (`aaGun`).
- Lectures choisies : pas de bonus « excess firepower » contre le sol (règle écrite pour les avions) ; limite de dispersion arrondie au-dessus (texte ; la table dit au-dessous) ; largage sans visée = bombes au hasard ;
  au premier tir dispersé d'un barrage, la page choisit le décalage à la place du camp visé.
- Vérifié (port 8825) : 3 000 mouvements et 1 500 tirs identiques à la version d'avant ; 7 000 attaques au sol au hasard sans erreur ; DCA, bombes, souffles, déclaration PBEM, Undo, décalage de carte, sauvegarde relue.
- Pas fait : navires, torpilles, ricochet (21.1), canons de 75 mm et plus, mitraillage aux armes défensives, unités dans un bâtiment, bombardement en formation, campagne, mouvements secrets.

## Variantes d'armement, remorquage de planeurs, porte-avions (lot 43 ; 05rh-remorque-porte-avions.js nouveau, adc-reader, extract_adc, 02b, 03, 05-panneau, 05b, 05d, 05e, 05g, 05p, 05rc, 05rd, 05re, 05t, 05v, body, manuels, 16/12/2026)

- Demande de l'utilisateur : « On continue avec les petits points air-air sauf le mouvement secret des avions ».
- **Variantes d'armement** : `card.varGuns` (armes entre parenthèses « (N3) », « (W1-L) », ou « R1=W1 »), `gunTotalAlt` ; case « Variant armament » (`p.arm`, distincte de `p.var`). `adcOf(p)` rend alors une COPIE
  de la fiche (`armCard`, gardée dans `ARM`) : vider `ARM` après toute modification d'une fiche. Effets écrits dans les notes (K-4/R5 : puissance −1, vitesses −0.5, Banking FPs après la barre) : `armNums`.
  Une fiche déjà dans une partie doit être relue depuis son PDF (`rcFill` complète la fiche).
- **Lecteur corrigé** : colonne « N4* » (le P-38E n'avait AUCUN facteur d'attaque) ; Banking FPs « 2 / 3 » du K-4 = standard / variante, et non gauche / droite (`bankSides`, seulement si les notes le disent : Zero).
  `extract_adc.py` suit, sauf ce que pdftotext coupe en deux lignes (N3 du K-4, DG du Ju 52) : la page, elle, les lit.
- **Remorquage (17.6)** : `p.tow` (sur le planeur), `p.towMax`, `p.light`, `p.towU`. `towFollow` (fin de `afterMove`) recopie le trajet du remorqueur ; l'annuler annule le planeur. Charge du remorqueur : lire `ldSt(p)`,
  pas `p.load`, pour la performance et l'initiative.
- **Porte-avions (16.3, 29.2)** : `scen.cv` (onglet Scenario), `p.gnd.cv` / `dk` (hex de pont, −1 = sous le pont) / `cat` / `wire` / `ab`. `cvWhy` (un avion par tour), `cvGo` (course, catapulte), `cvFate`, `cvLandEnd`,
  `cvCrash` (pont hors service), `cvTurn` dans `advanceTurn`. `s.act` garde l'avion du tour et l'état du pont pour Undo.
- Choix de lecture : avion qui dépasse la proue sans la vitesse de vol = rien dans les règles, la course continue et un bouton permet de le perdre en mer ; un accident au-delà de la barrière ne s'annule pas.
- Vérifié (port 8825) : 6 000 mouvements, 1 500 tirs et 60 ordres d'initiative identiques à la version d'avant ; 9 fiches relues ; chaque résultat des tables sur un cas construit ; actions de pont au hasard ; Undo, texte collé,
  décalage de carte, sauvegarde relue. Planeur : fiche de test seulement.
- Pas fait : mouvements secrets (16.2, écartés par l'utilisateur), bataille navale, attaque au sol restante (lot 42), campagne.

## Cycle des virages « 2-1 » / « 3-2 » (règle 5.2 ; 05d `splitReq` / `splitNext`, 05e, 20/12/2026)

- Trouvé en contrôlant le tour 2 du Zero #1 (Vicious Bees) : après le premier facing, la page acceptait le petit nombre à chaque fois (2-1-1). La règle :
  le grand nombre une ou plusieurs fois, puis UNE fois le petit, et le cycle recommence (2-1-2-1, 2-2-1). Corrigé aussi pour un virage fini dans un roulis,
  et dans le tableau « Turns at start speed » (totaux 60° / 90°).
- Cycle gardé au tour suivant quand le dernier facing finit exactement le mouvement : report « 0BTR* » (`cs.cyc`, à part de `cs.turn` : sinon decel compté comme payé,
  turn stall forcé, malus « turn carry »). Perdu si autre chose qu'un virage vient d'abord, comme dans un même mouvement. Texte collé : jamais signalé comme un écart, et
  ajouté tout seul quand la fin écrite est celle du mouvement rejoué. Vitesse différente au tour suivant : le petit nombre reste permis si la ligne du Turn Chart est un « split »
  (lecture choisie, la règle n'en dit rien).

## Avions en feu sur la carte 3D (04b-feu.js, 20/12/2026)

- Demande de l'utilisateur. Flammes et fumée tant que p.crits contient « Minor fire », « Major fire » ou « Fuel fire » (au moteur touché sur un multimoteur), mot « FIRE » dans
  l'étiquette. Rien à sauvegarder : `firesOf` déduit tout ; `updateFire` (updatePlane) refait les images si les feux changent, `fireTick` (loop) les anime (fixe si mouvements réduits).
- Feu seulement ÉCRIT entre crochets (« Minor engine fire », p.mcarry) : dessiné, mais ses effets ne sont pas appliqués.

## Notation « un FP par ligne » et bloc de tir collés (05t `cmCount`, `CM_INTO`, `cmShot`, 05q, 21/12/2026)

- Exemple donné par l'utilisateur (Ki.27 Nate #3, John M.) : « H, BTL (1/1) 30L fall into 3725 NNW, Track C2 », « V = 0.3, OC = +0.0 », « Remain in CL », « 1V + 3H »,
  « Power = 7 » (réglage retrouvé : maximum militaire, urgence, sinon la valeur). Avant : aucune de ces lignes de manœuvre n'était lue, et l'OC sans MC était perdu.
- Bloc de tir après le mouvement (« Firing at C2 », « Tracking, Long Burst », « In Range 3 », « Combat Odds 1 : 4 », « Final Odds 1 : 1 », « Mod 0 ») : `cmSetShot` remplit l'onglet Combat (rien n'est tiré) ;
  les chiffres écrits (`o.wr`, non gardé) y sont comparés à ceux de la page une fois le mouvement appliqué. « C2 » = seul ennemi n° 2 dont le type, constructeur ou surnom commence par C. Aussi dans un tour entier collé.
- L'exemple est joué aux règles TIGER WINGS (CL, montée 1 par 100 ft, pas de MC, « 3ca » = decel de montée de la fiche) : hex, caps et tir identiques à la page, mais fin 10.1 / 4.5+ / −3.0 contre
  10.3 / 4.0+ / −2.5 en FW (MC +0.2, montée 1.5 par 100 ft). Écart normal, à ne pas « corriger ». Les pas de nez TW (« P+2 to LVL ») ne sont pas lus.
- Vérifié (port 8825) : 357 blocs des journaux relus avant / après, seuls l'OC et la puissance de 10 blocs de ce joueur changent ; tir de l'exemple identique (portée 3, 30°, 1-4 → 1-1, mod 0).

- **24/12/2026** (Zero #1, tour 3 de Vicious Bees) : « Idle to 4.5, Free pull to ISTD 1V3H », « … and 2/2 RR to LB », préfixes « S-3 » / « E-3 » (départ / fin) lus. Roulis reporté qui a déjà
  assez de FPs parce que la vitesse a baissé (« 1SRR », puis « 2/1 ») : fini au 1er FP du tour, comme un virage (5.2) ; avant, refusé à tort (`roll.cf`, 05d).

## Champs de tir défensifs en 3D, « Def Arc » (04c-arcs-def.js, 25/12/2026)

- Demande de l'utilisateur. Bouton de la barre caméra (localStorage « fwd-defarc »), dessin refait par `refresh()` : armes défensives de l'avion sélectionné, une couleur par arme, légende cliquable ;
  un chasseur sélectionné ensuite laisse en place les arcs du dernier bombardier. Mêmes données que le combat (`defArcOf`, `vLim`, `vShift`) : toute fiche sans champ de tir lisible n'est pas dessinée.
- Autour du CAP, pas du bank (règle en clock lines). Contour hexagonal ; une exception d'une seule ligne (6:00 du Val) = tranche fine de 5°. `arcSlices` comparé à `defGunOn` sur 1,6 million de positions :
  identique, sauf sur les bords exacts (ligne ou limite d'un angle mort) ; avion sur un côté d'hex : approché.
- Couleurs (`ARC_COL`) choisies par calcul pour les daltoniens et le fond bleu : écart mini entre deux des 5 premières 24 (2,6 avant) ; en changer une = refaire ce calcul. Étiquettes au fond de la couleur (`o.bg`).

## Cibles suggérées pour les bombardiers (05qa-cibles.js, 25/12/2026)

- Demande de l'utilisateur (l'arbitre joue les bombardiers). Combat › Defensive fire › « Suggested targets » : `sugFor(p)` = cibles classées de l'avion choisi, `sugPlan(camp)` = plan de tous les bombardiers du camp
  (chaque arme une fois, une attaque annoncée par avion, moins de 5 % écarté). « Use » remplit cible et mitrailleurs ; « Declare the attacks… » (arbitre, seulement ses avions ou ceux sans joueur) ; rien n'est tiré.
- Règles : uniquement celles de `defOf` / `defGunOn` / `defFireWhy`. Valeur = part moyenne des dégâts manquants avant « severe » (ou destruction) × jet frontal 10.3 × (1 + chance de la cible de toucher un bombardier).
  Choix voulu : le danger vient des positions, jamais des tirs déclarés par les joueurs (secrets). Critiques et zone de danger du head-on non comptées dans la valeur (le head-on est signalé).
- Recherche approchée (pas toutes les combinaisons). Vérifié sur des positions au hasard (9 Nells) : aucune attaque interdite ni arme en double ; valeur moyenne 99,8 % de la meilleure trouvée par tirage au hasard.

## Aides à l'arbitre : tirs déclarés, « Roll all », compte rendu (05ia-arbitre.js, 25/12/2026)

- `declTable` (barre de l'arbitre, étapes END et CPO) : `declReview()` contrôle les tirs déclarés sans rien changer, dans l'ordre de `resolveDeclared` (`defRank` commun aux deux : toute règle ajoutée à la
  résolution doit l'être ici) ; message à copier pour les joueurs. Vérifié : 442 déclarations au hasard, mêmes tirs annulés qu'à la résolution.
- « Roll all » (Combat › End of turn checks) : seulement si tous ont bougé et si aucun tir déclaré n'attend ; la liste est refaite après chaque jet.
- Compte rendu `repText()` : « … - GT3 - Report - to all players.txt », enregistré par « Next game turn » de la barre multijoueur, ou à la main (aussi en solo, fin de l'onglet Combat). Jamais un tir encore en attente.
  Impacts d'un tir lus dans son texte (« → 2 hits », `repResult`) ; sinon « see the details ».

## Mode debug (05n-debug.js, 22/12/2026, repris de Warbirds Digital)

- Onglet Game, sous Multiplayer : case « Debug mode » = clics, valeurs saisies (mouvements collés compris), touches, erreurs, avec onglet, avion et tour ; copie de la partie au début et à chaque
  nouveau tour (6 au plus). « Export debug log » = « FW debug - … .json », « Clear » en deux clics. Gardé par dossier (localStorage « fwd-debug: »), jamais dans la partie ; limité à 1,5 million
  de caractères (DBG_CHARS) pour laisser la place à la partie. Le fichier contient la partie et ses fiches ADC : jamais dans le dépôt.

## Ordre de mouvement publié, « OOM » (05i-oom.js, 22/12/2026)

- Demande de l'utilisateur, d'après le message habituel des arbitres (`Bureau\T14 OOM.txt`). « Roll initiative and start the moves » enregistre maintenant deux fichiers : la partie (premier joueur) et
  « … - GT14 - OOM - to all players.txt » (tous). Refait à tout moment : barre de l'arbitre, « What to do now? », onglet Initiative (aussi en solo : enregistrer, copier, aperçu).
- `oomText` / `oomTable` (tableau récapitulatif dans la barre de l'arbitre) déduisent tout de la partie ; jamais les tirs déclarés (secrets). Ordre = `mp.order` en multijoueur, sinon `orderOf()`.
- Munitions CONSOMMÉES (utilisateur : « 3MG » = 3 munitions tirées sur le total de départ) : « ammo used W1 1/9 », comme les crochets d'une ligne de position ; rien d'écrit pour une arme pleine. « <<< Up Next » : un seul avion (le fichier de partie passe un par un).

## Partage d'une partie (tools/share.py, 5/12/2026, comme Warbirds Digital)

- `python tools/share.py "scenarios/Vicious Bees/Vicious Bees.json"` (depuis Application\, lance build.py) → `build/partage/<nom du JSON>/` :
  flight-table.html en UN fichier (window.TWD_START = la partie, lue par 03-partie.js quand le navigateur n'a pas de partie pour ce
  dossier, « New game » y revient ; window.TWD_INLINE = carte, pions et Minibox du scénario, pas de .js à côté ; window.TWD_ADC_ROOT =
  "ADC/" pour le lien de l'onglet ADC), ADC/<pays>/ = fiches des avions, Manuals/, README.txt (anglais, liste des avions et joueurs),
  et `build/partage/<nom>.zip` à envoyer (Vicious Bees ≈ 3,6 Mo). Prévisualisation : config « partage-vb » (port 8823).
- Après une correction de la page, relancer share.py pour les dossiers déjà envoyés.
  Vicious Bees : partir d'une copie, nommée « Vicious Bees.json », du fichier de partie du tour voulu (tour 3 « corrected » le 23/12/2026).
  Prévisualisation de tous les dossiers : config « partage-tous » (port 8832).
- Fiches absentes du JSON (Jolly Rogers, plus ancien que le lot 8) : share.py les prend dans build/data/adc.js et les met dans l'adcLib de la
  page partagée ; le JSON n'est pas modifié. Prévisualisation : config « partage-jr » (port 8828).

## Scénario TestFW « Over Macho Grande » (15/12/2026)

- `scenarios/TestFW/TestFW.json` : départ neutre donné par l'utilisateur (il remplace la position du tour 4 lue d'abord dans la
  sauvegarde Vassal `Bureau\Vassal2\FW\Training\FW_OverMachoGrande003_2025_07_23_T04.vsav`) : tour 1, 10 000 ft, vitesse 5.0, LV, LVL ;
  2 Hawk 75A-3 bleus (Xavier, 3521 et 3421, E) / 2 Bf 109E-3 (late) rouges (Kent, 3032 et 2932, W). Partage : `tools/share.py`,
  prévisualisation « partage-testfw » (port 8827).
- Lire une .vsav : zip ; `savedGame` = « !VCSK » + clé (2 chiffres hexa) + octets hexa à combiner (XOR) avec la clé ; commandes
  séparées par ESC ; pour chaque pion, traits et états séparés par des tabulations, dans le même ordre (PROP;Altitude, acdc,
  Speed en dixièmes ; Bank 1-6 = LV RB IR IV IL LB ; AttitudeText 1-7 = LVL SHC STC VTC VTD STD SHD ; DirectionValue 1-12 = W, NW,
  NNW…). Cette carte (« Sky North is Up ») : colonne = 24 + (3205 − y) / 129.33, rangée = 26 + (x − 3806) / 149.33 (− 0.5 si
  colonne impaire). Recoupé avec les feuilles Excel (Hawk #1 : 3325, S ; son DirectionValue disait NW, à tort).
- Fiche Bf 109E-3 (late) = page 4 de `ADC\GE\FW_ADC_set_3_Early_Bf_109E.pdf` (extract_adc.py ne lit que la page 1) : lue par script
  ponctuel, gardée dans l'adcLib du JSON ; Minibox `build/boxes/bf-109e-3-emil-late.json` faite de même, dessus = pion bf109etop
  sans son texte imprimé (relancer extract_boxes.py ne saurait pas la refaire).

## Scénario Scrap over Malta (20/12/2026)

- `scenarios/Scrap over Malta/Scrap over Malta.json` : partie en cours au DÉBUT du tour 6, d'après `Bureau\Scrap over Malta.txt` (positions et
  joueurs seulement) ; 2 Gladiator II et 3 Hurricane I (bleu) / 9 Mc.200 (rouge) ; ailiers #2 de #1 et #6 de #4 (« IF »). Le fichier ne donne ni
  qualité des pilotes (tous Regular), ni munitions, ni dégâts. Mc.200 #3 « 4/? TS » (turn stall, FPs restants inconnus) et #7 « MF » restent
  en texte. Hurricane : fiche Mk.IA (Trop.), hélice Rotol. Partage : share.py, prévisualisation « partage-malta » (port 8829).
- Minibox des trois fiches de `adc_manual` : extract_boxes.py lit maintenant les fiches PNG ou scannées (`ZONE_ID`, zone des 3 vues en fractions
  de la page) ; `no_text` retire le nom imprimé sur le pion (les Minibox d'avant ne sont pas refaites) ; `GAP_ID` a un `min_h`.

## Scénario TestFW A6M5 / Spitfire Mk.VC, partage sans fiches, fiches scannées (23/12/2026)

- `scenarios/TestFW - A6M5 vs Spitfire/` : départ neutre de TestFW ; 2 Spitfire bleus (John), 2 A6M5 rouges (Xavier). Partage :
  `python tools/share.py "<JSON>" --sans-fiches` (demande de l'utilisateur : page vide, ni valeurs ni dossier ADC ; chaque joueur montre son
  dossier avec « Select ADC folder »). Prévisualisation « partage-zero-spit » (port 8831).
- Demande du même jour : `--avec-pdf` en plus = dossier `ADC/` avec les deux PDF lisibles (page toujours sans valeurs ; le joueur montre ce dossier).
  L'utilisateur préfère TOUJOURS les box 3D aux pions plats : sans fiche, la Minibox vient du pion (`window.TWD_BOX_OF`, share.py ; `boxIds`, 04-scene.js).
  Refaire : `python tools/share.py "scenarios/TestFW - A6M5 vs Spitfire/TestFW - A6M5 vs Spitfire.json" --sans-fiches --avec-pdf`.
- Fiches SCANNÉES illisibles par la page : `tools/readable_pdf.py` refait le PDF, même image et même nom, avec un texte invisible recopié à la main
  dans `adc_manual/pdf/<nom>.txt` (hors dépôt) → `build/ADC lisibles/`. Faits : A6M5 Zero, Spitfire Mk.VC (Trop., RAAF). Autres scans sans
  texte dans `Documents\Wargames\Air War\Fighting Wings\ADCs` : Bf 109F-2-R3, G-6-R3, F1M2, I-16 Type 18 et 24, Gladiator Mk.II, P-40E, C.202.
- `Select ADC folder` écarte et nomme une fiche sans texte ou à moins de 4 bandes d'altitude ; code d'opérateur (« RAAF ») ignoré aussi sur la fiche.
- « Speeds in ( ) allowed only if emergency power used » (`emParen`, 05rb) et « Flaps have only up or landing » (`hasMvrFlaps`) lus.
- Minibox des deux avions faites par `box()` sur les scans (absents de `build/data/adc.js` : extract_boxes.py seul ne les refait pas).
- Manuels : à relire à chaque fonction ajoutée ou RETIRÉE (« Game › Scenarios », retiré le 12/12, y était encore).

## Repris tel quel de Tiger Wings

Structure de la page, sauvegarde, Log, dés, carte 3D, Minibox (tout adapté au fil des lots).
Les identifiants internes gardent « TWD » / « __twd » (fonctions window.TWD_MAP, TWD_CTR, TWD_BOX écrites par build.py) ;
clés du navigateur et fichiers : « fwd-… », « Fighting Wings Digital ».

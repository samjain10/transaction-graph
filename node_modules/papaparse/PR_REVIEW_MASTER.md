# Triatge dels PR amb destinació master — PapaParse

## Punt de continuació

### Revisió del PR #1193 (corregeix la issue #1192)

- Head revisat: `8c04b89cf5f7718c7425fbd55b4171db233c6772`, branca `baozdemir/PapaParse:empty-delimiter-fallback`.
- Afegeix `delim === ''` a la validació del parser intern perquè caigui al delimitador coma. No modifica BAD_DELIMITERS, que també usa unparse.
- Risc baix: canvia deliberadament l'entrada invàlida del parser intern; l'autodetecció de Papa.parse amb delimiter:'' continua funcionant.
- Els quatre tests sí aporten regressió funcional: abans del canvi tres casos superen el límit de 50 ms de VM (cometes, callback i candidat buit); el cas sense cometes retorna caràcters individuals. Després, tots quatre retornen les files correctes; el candidat buit manté UndetectableDelimiter.
- Proves antigues executades amb timeout de VM i heap limitat a 128 MB, sense esperar RangeError ni consum de GB.
- Controls: autodetecció de punt i coma amb Papa.parse delimiter:'' correcta; unparse delimiter:';' sense canvis.
- Lint correcte; Node 265 passing / 25 pending. No s'ha executat navegador ni build.
- Recomanació: acceptar el canvi mantenint els tests; no és només una optimització. No s'ha eliminat ni pujat res.
- Worktree temporal: `/tmp/papaparse-1193-PgIMID`.

### Revisió del PR #1195 (tests i comentari retirats amb autorització)

- Actualització posterior: l'usuari ha demanat eliminar els tres tests afegits i el comentari de headerCount, mantenint el canvi funcional.
- Pujat el commit `bb38fc91e0cd19113590a7b73205277ff3274578` a `baozdemir/PapaParse:duplicate-header-rename-linear`. GitHub confirma que el PR només modifica `papaparse.js` (assignació del comptador i retirada del comentari).
- Comprovacions després de retirar-los: lint i diff --check correctes; Node 261 passing / 25 pending. PR encara obert, sense fusionar.

- Head revisat: `98bfad807d1a38a59a886ac3cfdcc338bb7d3f72`, branca `baozdemir/PapaParse:duplicate-header-rename-linear`.
- Canvi: guardar el següent sufix disponible (`headerCount[header] = suffixCount`) en lloc d'incrementar només el nombre de repeticions. Evita recórrer de nou sufixos ja ocupats; usedHeaders només creix, de manera que no es perd cap candidat lliure que l'algoritme anterior pogués escollir.
- Risc baix per a capçaleres string; no canvia les dades ni l'API. El comentari de headerCount queda desactualitzat: ara és un cursor de cerca, no un recompte estricte.
- Lint correcte. Tests Node amb els 3 nous: 264 passing / 25 pending. Sense els 3 nous: 261 passing / 25 pending.
- Cobertura V8 sobre la mateixa branca: 497 rangs en totes dues execucions; cap rang abans no executat passa a executar-se amb els tests nous. És cobertura Node, no una prova completa de navegador ni una garantia d'equivalència.
- Els dos tests petits passen també sense el canvi. Un mutant off-by-one (`suffixCount + 1`) ja és rebutjat pels quatre tests existents de capçaleres duplicades.
- El test gran sí aporta una regressió de rendiment (timeout de Mocha) que els tests petits existents no garanteixen; no cobreix línies noves però detecta el cost quadràtic.
- Comprovació independent de cerques Set.has: k=1000 passa de 1.001.000 a 2.000; k=2000 de 4.002.000 a 4.000, amb resultats idèntics.
- Recomanació inicial: retirar els dos petits i conservar el gran. Decisió posterior de l'usuari: retirar-los tots i eliminar el comentari; ja aplicat i pujat com s'indica a dalt.
- Worktree de revisió temporal: `/tmp/papaparse-1195-vMR3Dk`.

### Actualització del PR #1194

- Afegit `Fixes #1198` a la descripció del PR, perquè la issue es tanqui en fusionar-lo a master.
- Comentari publicat a #1198: el cas original de cometes/whitespace correspon a #1194; el cas posterior de capçaleres duplicades correspon a #1195.
- Amb autorització de l'usuari, eliminats només els quatre tests afegits (84 línies) i pujat el commit `6fd4214410e1a080c77bd791676cff6b0bcbb960` a `baozdemir/PapaParse:malformed-quote-whitespace-linear`.
- Confirmat a GitHub: el diff del PR només modifica una línia a `papaparse.js` (`trim` per `trimStart`). PR encara obert, no fusionat.
- Comprovacions locals a la branca: lint correcte, Node 261 passing / 25 pending, diff --check correcte. No s'ha executat la suite de navegador.
- Treball fet en worktree temporal separat; els informes del directori principal no s'han inclòs al commit.


La revisió de sota és la instantània original, anterior als tancaments. Ja s'han fet aquestes accions a GitHub amb autorització de l'usuari:

- Tancats #1176, #1188, #1158, #1017, #1107, #593, #989, #534 i #746 amb `Already solved by <hash complet>` i el commit indicat a les taules.
- Afegits comentaris explicatius addicionals a #989, #534 i #746:
  - #989: “This issue is already fixed by #1058 and #1135, which avoid rewriting the input and correctly identify headers after pause/resume.”
  - #534: “You can already quote only strings using `quotes: value => typeof value === 'string'`.”
  - #746: “You can already skip initial lines using the `skipFirstNLines` option in `Papa.parse()`.”
- Tancat #942 amb “FileReader already defaults to UTF-8 when no encoding is specified.”
- En total, 10 PR tancats. No s'han recuperat tests ni modificat codi.

**Pendent per continuar:** els tres parells de duplicats de la secció 3 i els solapaments parcials de la secció 4. No s'ha publicat cap acció sobre aquests grups. Abans d'actuar, comprovar-ne l'estat actual a GitHub; no repetir els tancaments anteriors.

L'informe queda guardat en aquest fitxer fora de `/tmp`. Les dades brutes i els scripts de comprovació de `/tmp/papaparse-pr-review/` no s'han arxivat; si calen, es poden tornar a obtenir amb `gh`. El repositori remot és `mholt/PapaParse`, `gh` està configurat i autenticat.

## Abast i metodologia

- Repositori: mholt/PapaParse. Instantània: 70 PR oberts amb base `master`.
- Referència revisada: `origin/master` = `0fe7ba3654dac9d530c93c0e9ddaa16b8cbaa0ba` (també HEAD local).
- Exclosos: #1179 i #1146, els dos PR amb destinació v6.
- Revisió de descripcions, diffs, comentaris de conversa i historial local. Els fitxers generats/minificats no s'han auditat línia per línia. #1100 és una reescriptura extensa: s'ha classificat per abast, no se n'ha fet una auditoria completa.
- Validacions puntuals sobre master, no una execució completa dels tests de cada PR ni proves de navegador. No és una aprovació per fusionar els PR restants.
- Durant el triatge inicial no es va publicar cap acció a GitHub. Els tancaments posteriors estan registrats al punt de continuació de dalt. Cap canvi al codi de treball.

## 1. Solució ja present a master: candidats clars a tancar

| PR | Evidència | Proposta |
|---|---|---|
| [#1176](https://github.com/mholt/PapaParse/pull/1176) | `a50fe19` ja condiciona la cerca de `nextNewline` exactament com proposa el PR. Els dos tests afegits passen sobre master. | Tancar com a resolt; valorar recuperar els tests. |
| [#1188](https://github.com/mholt/PapaParse/pull/1188) | `a50fe19` també incorpora la condició de `nextDelim` després d'una fila entre cometes. Els tres tests afegits passen sobre master. | Tancar com a resolt; valorar recuperar els tests. |
| [#1158](https://github.com/mholt/PapaParse/pull/1158) | #1164, commit `b1ca63c`, incorpora el mateix control de null/undefined. Reproducció comprovada sense error. | Tancar com a resolt per #1164. |
| [#1017](https://github.com/mholt/PapaParse/pull/1017) | #1058 (`4af6882`) elimina la reescriptura de l'entrada que feia necessària la compensació del cursor. Els dos tests originals del PR passen sobre master. | Tancar com a superat per #1058. |
| [#1107](https://github.com/mholt/PapaParse/pull/1107) | #1135 (`a869cd9`) passa `needsHeaderRow()` al parser i declara explícitament que resol #998/#985. El test original del PR passa sobre master. | Tancar com a resolt per #1135. |
| [#593](https://github.com/mholt/PapaParse/pull/593) | El cas `a\|3,4\|b\nc\|3,4\|d` ja detecta `\|` i conserva els decimals. Hi ha una correcció directa `f6b1b36` i la revisió posterior #687 (`792641e`). La proposta antiga de maximitzar delta no s'ha de reintroduir. | Tancar com a resolt/superat. |

## 2. Necessitat coberta amb una altra implementació o API

| PR | Situació | Proposta |
|---|---|---|
| [#989](https://github.com/mholt/PapaParse/pull/989) | #1058 elimina la modificació d'input; #1135 resol #985 i les capçaleres en pause/resume. El PR també canvia l'API interna de Parser i el tractament de meta.fields: això no és una funcionalitat equivalent integrada literalment. | Tancar com a superat quant al problema original; no fusionar la refactorització antiga. |
| [#534](https://github.com/mholt/PapaParse/pull/534) | #703 (`80a1044`) ja permet `quotes: value => typeof value === 'string'`. Comprovat amb la sortida esperada del PR. | Tancar explicant l'API equivalent; no existeix l'opció onlyQuoteStrings. |
| [#746](https://github.com/mholt/PapaParse/pull/746) | #1021 i #1046 aporten `skipFirstNLines`. Comprovats els dos exemples amb aquesta opció via Papa.parse. Els tests antics usen skipLines al parser intern, que no és la mateixa API. | Tancar com a proposta superada, indicant el nom i punt d'entrada correctes. #1159 continua sent necessari per al cas entre chunks. |
| [#942](https://github.com/mholt/PapaParse/pull/942) | Només explicita UTF-8 a readAsText quan no hi ha encoding; ja és el valor per defecte de FileReader. No s'ha fet prova de navegador. | Proposar tancament com a canvi innecessari, no com a correcció integrada. |

## 3. Duplicats entre PR oberts

### #1180 i #1145 — mode estricte del worker

El canvi funcional és el mateix: anteposar `'use strict';` al Blob generat. #1145 afegeix explicació i dos tests; #1180 només el canvi mínim.

**Proposta:** conservar #1145 com a fil principal (és l'anterior i inclou cobertura), simplificar-ne els comentaris si convé i tancar #1180 com a duplicat. Encara no està resolt a master.

### #1170 i #1147 — cursor després de pause/resume

Tots dos retornen el cursor en l'estat paused i actualitzen `_baseIndex`. #1147 limita l'actualització al cas paused; #1170 també la fa en abort. Tots dos declaren resoldre #1054.

**Proposta:** conservar #1147 com a fil principal i portar-hi qualsevol test útil de #1170. No són pedaços textualment idèntics; cal validar pause/resume i abort abans de fusionar-ne un. Encara no està resolt a master.

### #1026 i #1142 — BOM al primer chunk

Mateixa necessitat i mateix punt central: eliminar el BOM al primer parseChunk. #1142 incorpora tests i centralitza el tractament, retirant la neteja separada de CsvToJson. #1026 és anterior i no té tests.

**Proposta:** consolidar-los en un únic PR; tècnicament #1142 és el candidat més complet. Reconèixer la contribució anterior de #1026. No tancar com a resolt: master només neteja strings i capçaleres, no tota l'entrada en streaming sense header.

## 4. Solapaments que NO s'han de tancar com a duplicats complets

- **#1127 / #1169 / #1178:** comparteixen el fals InvalidQuotes amb CRLF tallat. #1127 ajorna el cas sense newline; #1169 retira errors de files suspeses i tracta també errors duplicats; #1178 accepta espais fins a EOF, inclòs un CR final real. Consolidar la cobertura del CRLF, però preservar les necessitats diferents. Fusionar-ne un no garanteix que els altres siguin innecessaris.
- **#1150 / #1156 / #1190 / #1186 / #1175 / #1196:** preview presenta problemes diferents: complete amb step, lectura de streams, pressupost entre chunks, files buides, comentaris i cost de split. #1150 només neteja streams en el camí step, mentre #1156 cobreix la finalització sense step. No són sis alternatives a la mateixa correcció.
- **#1133 / #1099 / #909:** mateixa família UTF-8, però camins diferents. #1133 modifica ReadableStreamStreamer; #1099 modifica FileStreamer; #909 prova NODE_STREAM_INPUT/DuplexStreamStreamer. El cas original de #909 encara produeix `Fran��ois` a master. No tancar #909 per #1133.
- **#1195 / #1173:** rendiment de desduplicació contra col·lisions de noms transformats; complementaris.
- **#1149 / #1161:** patró de fórmula multilínia contra estat lastIndex d'una regex personalitzada; complementaris. `d74b764` corregeix la serialització d'arrays/objectes, no aquests dos problemes.
- **#1151 / #1172:** quoting de Date a unparse contra preservació de strings de dates invàlides en parse. #1140 només va corregir la representació ISO/anys expandits.
- **#1129 / #1160 / #1177:** quoting innecessari de cometes literals, substitucions amb `$` i solapament de delimitadors multicaràcter. #1124 no resol aquests tres casos.
- **#875 / #978:** objectiu ESM compartit però arquitectures diferents (reescriptura/build contra wrappers). Triar una estratègia i consolidar després; cap solució ESM està distribuïda per l'actual package.json.
- **#1100:** projecte v6 extens amb destinació master; pot solapar-se amb moltes funcionalitats, però no és evidència que aquestes ja estiguin resoltes a master. No utilitzar-lo per tancar les correccions de v5.
- **#1101:** reproducció antiga de transformHeader. #1130 ja evita les crides dobles: comprovades tres crides per tres capçaleres. Retornar null no elimina columnes; ara genera claus null/null_1. Actualitzar o retirar l'script/log obsolet, però no donar per implementat el filtratge de columnes.
- **#992:** el comptador de capçaleres ja usa Object.create(null), però els objectes de dades no. Comprovat que __proto__ no queda com a propietat pròpia. Parcialment superat, no resolt.

## 5. Inventari complet dels 70 PR

«Sense duplicat identificat» vol dir que no s'ha detectat en aquest triatge, no que el PR sigui correcte o estigui preparat per fusionar.

| PR | Classificació / observació |
|---|---|
| #1197 | Sense duplicat identificat: rendiment greedy skipEmptyLines. |
| #1196 | Complementari al grup preview; rendiment del recorregut de línies. |
| #1195 | Complementari a #1173; comptador de sufixos lineal. |
| #1194 | Sense duplicat identificat: extraSpaces/trimStart; interactua amb #1178. |
| #1193 | Sense duplicat identificat: delimitador buit. |
| #1191 | Sense duplicat identificat: acumulació de resultats en streams. |
| #1190 | Grup preview: pressupost entre chunks. |
| #1189 | Sense duplicat identificat: delimitador amb newline final. |
| #1188 | Solució integrada a a50fe19. |
| #1187 | Sense duplicat identificat: POST amb body buit. |
| #1186 | Grup preview: files buides. |
| #1185 | Sense duplicat identificat: separadors al voltant de files omeses a unparse. |
| #1183 | Sense duplicat identificat: cometa escapada a EOF. |
| #1182 | Sense duplicat identificat: missatges d'error de xarxa. |
| #1181 | Sense duplicat identificat: transformHeader a unparse; no confondre amb parse. |
| #1180 | Duplicat funcional de #1145. |
| #1178 | Solapament parcial amb #1127/#1169; també EOF real. |
| #1177 | Sense duplicat identificat: delimitadors multicaràcter a unparse. |
| #1176 | Solució integrada a a50fe19. |
| #1175 | Grup preview: comentaris en fast mode. |
| #1173 | Complementari a #1195; col·lisions de noms transformats. |
| #1172 | Sense duplicat identificat: dates invàlides en dynamicTyping. |
| #1171 | Sense duplicat identificat: cache dynamicTyping amb noms heretats. |
| #1170 | Mateix problema/solució principal que #1147, diferència en abort. |
| #1169 | Solapament parcial #1127/#1178; també deduplicació d'errors. |
| #1168 | Sense duplicat identificat: comments:true igual al delimitador. |
| #1167 | Sense duplicat identificat: FieldMismatch per fila al worker. |
| #1166 | Complementari a #1169: numeració absoluta, no deduplicació. |
| #1165 | Sense duplicat identificat: documentació de chunks en strings. |
| #1162 | Complementari a preview: neteja específica d'abort. |
| #1161 | Complementari a #1149: estat de regex personalitzada. |
| #1160 | Sense duplicat identificat: substitució literal del quote escapçat. |
| #1159 | Sense duplicat identificat: skipFirstNLines entre chunks. |
| #1158 | Solució integrada per #1164. |
| #1156 | Grup preview: parar lectura Node sense step. |
| #1152 | Complementari a #1126: detecció de delimitador, no newline. |
| #1151 | No resolt per #1140: quoting de Date. |
| #1150 | Grup preview: step/complete i neteja. |
| #1149 | Complementari a #1161; no resolt per d74b764. |
| #1147 | Consolidar amb #1170; candidat principal. |
| #1145 | Consolidar amb #1180; candidat principal. |
| #1142 | Consolidar amb #1026; candidat amb tests. |
| #1133 | UTF-8 Readable; no substitueix #1099 ni #909. |
| #1129 | No resolt per #1124; cometa literal amb quoteChar propi. |
| #1127 | Solapament parcial #1169/#1178. |
| #1126 | Complementari a #1152: detecció de newline. |
| #1125 | Sense duplicat identificat; comentari existent assenyala supressió indeguda d'avisos en delimitadors mixtos. |
| #1107 | Resolt per #1135; test original passa. |
| #1101 | Reproducció parcialment obsoleta; filtratge null no implementat. |
| #1100 | Reescriptura v6; triatge d'abast, no auditoria completa. |
| #1099 | UTF-8 FileStreamer; diferent de #1133/#909. |
| #1076 | Sense duplicat identificat: resultats complete amb chunk/worker. |
| #1065 | Sense duplicat identificat: Chartbrew a lovers.js. |
| #1026 | Duplicat funcional de #1142. |
| #1017 | Superat per #1058; dos tests originals passen. |
| #992 | Parcialment superat; __proto__ a les dades continua pendent. |
| #989 | Problema original cobert per #1058/#1135; refactorització no equivalent literal. |
| #978 | Alternativa ESM a #875; consolidació estratègica pendent. |
| #976 | Sense duplicat identificat: globalThis al wrapper UMD. |
| #953 | Sense duplicat identificat: funcions al worker mitjançant eval; requereix revisió pròpia. |
| #942 | Redundant amb el default UTF-8 de FileReader. |
| #909 | Reproducció encara falla; camí Duplex diferent de #1133. |
| #898 | Sense duplicat identificat: capçalera a partir de múltiples files. |
| #875 | Alternativa ESM a #978; autor diu que no té temps per continuar. |
| #836 | Sense duplicat identificat: evitar quoting per espais inicials/finals. |
| #832 | Sense duplicat identificat: gestió HTTP 416 i Range. |
| #746 | Necessitat coberta amb skipFirstNLines; API dels tests obsoleta. |
| #730 | Sense duplicat identificat: opció strictQuote i recuperació d'errors. |
| #593 | Reproducció resolta i algoritme superat. |
| #534 | Necessitat coberta amb callback quotes des de #703. |

## Ordre proposat

1. Tancar els sis casos clars ja resolts.
2. Tancar #989, #534 i #746 amb una explicació de la solució/API actual. Valorar #942 separadament com a canvi redundant.
3. Consolidar els tres parells: workers (#1145/#1180), cursor (#1147/#1170) i BOM (#1142/#1026). Es pot reduir la cua en tres PR sense perdre cap línia de treball, després d'acordar el PR principal.
4. Revisar conjuntament els grups CRLF i preview sense confondre conflictes de codi amb duplicació funcional.

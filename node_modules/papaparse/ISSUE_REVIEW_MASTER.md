# Revisió d'issues obertes — PapaParse

## Punt de continuació

- Instantània: **185 issues obertes**, 12 de novembre de 2026. Repositori: `mholt/PapaParse`.
- Inventari durable: `ISSUES_OPEN.json`, amb número, títol, descripció, URL i dates de cada issue.
- Master verificat amb fetch HTTPS: `0fe7ba3654dac9d530c93c0e9ddaa16b8cbaa0ba`, igual que HEAD local.
- **Actualització posterior autoritzada per l'usuari:** tancades com a completades les onze issues #1029, #994, #868, #532, #734, #681, #600, #474, #657, #455 i #726, cadascuna amb el missatge `This has been resolved with <hash complet>` indicat a la secció 1.
- Els onze tancaments per resolució han estat confirmats per `gh`. No repetir-los. #1116 no s'ha modificat.
- **Tancaments posteriors per suport, també autoritzats:** #883, #934, #741, #823, #784, #755, #644, #639, #653, #1067 i #809, com a `not planned`, amb el mateix comentari a totes: `This issue tracker is reserved for bug reports. We do not provide usage support.` Els onze han estat confirmats per `gh`; no repetir-los.
- Preferència de l'usuari per a consultes de suport: missatge genèric sense explicar com solucionar el problema. En total s'han tancat 22 issues en aquesta revisió (11 resoltes i 11 de suport).
- L'inventari de 185 issues i `ISSUES_OPEN.json` són la instantània anterior als tancaments, no l'estat actual.
- **11 candidats ja tancats**, detallats a continuació. Els missatges publicats són una sola frase i inclouen el hash complet.
- Llegides les descripcions de les 185 issues obertes i els comentaris de 28 casos candidats o ambigus. S'ha consultat també l'inventari de 637 issues tancades i les descripcions dels casos relacionats; no és una auditoria detallada de totes les issues tancades.
- Comprovacions puntuals amb Node i versions històriques. No s'ha executat la suite completa ni tots els navegadors o serveis externs. No s'ha modificat codi de la llibreria.

## 1. Issues ja tancades i missatges publicats

### [#1029 — transformHeader called twice](https://github.com/mholt/PapaParse/issues/1029)

La reproducció original fa quatre crides al pare del commit i dues al commit i a master. PR #1130; mateix defecte que la issue ja tancada #1083.

> This has been resolved with 8dd3318267cda5569d57fe8e2873e9006c332c9a

### [#994 — Cursor amb capçaleres duplicades](https://github.com/mholt/PapaParse/issues/994)

La reproducció original retorna cursor=21 al pare i cursor=15 al commit i a master. PR #997. #1058 elimina posteriorment la reescriptura d'input.

> This has been resolved with b5365550968b46c5ec4a9fa37ea26365c92c9a15

### [#868 — Capçalera d'unparse amb dades buides](https://github.com/mholt/PapaParse/issues/868)

`unparse([], {columns:['foo','bar'], header:true})` retorna cadena buida al pare i `foo,bar` al commit i a master. PR #1148; mateixa necessitat que la issue tancada #932.

> This has been resolved with e78dddce4764a3465e86f3a2fddd0a1bcfc854be

### [#532 — Quote only strings](https://github.com/mholt/PapaParse/issues/532)

`quotes: value => typeof value === 'string'` produeix la sortida demanada des de #703; el pare ignora el callback. No s'ha implementat l'opció `onlyQuoteStrings`: és una API equivalent. Comprovat al commit i a master amb strings i un número.

> This has been resolved with 80a1044f1bb86500201f15411a3b14c5dca408f8

### [#734 — skipEmptyLines en Node streams](https://github.com/mholt/PapaParse/issues/734)

Comparació `NODE_STREAM_INPUT`, amb header i files buides: el pare conserva files buides amb `true` i falla amb `greedy` (`s.join is not a function`); el commit i master retornen només les dades amb tots dos modes. PR #714, que resolia #672.

> This has been resolved with 6f7e43edd375133d813336cceef1dbda38584ebf

### [#681 — Delimitador amb camps multilínia](https://github.com/mholt/PapaParse/issues/681)

L'exemple original `Field1;Field2;"F\ni,e,l,d\n,3"` tria coma i una sola columna al pare; al commit i master tria punt i coma i retorna tres camps sense errors. PR #687. No s'ha validat tot l'HTML dels comentaris posteriors.

> This has been resolved with 792641e36b8ceb681989cff53085463aef7b9a2b

### [#600 — Comes als noms de capçalera](https://github.com/mholt/PapaParse/issues/600)

L'exemple original es corregeix a `f6b1b36c3f8faf5ab8e436709925e1563b0f75de` (13 camps, delimitador `;`). L'exemple invers afegit als comentaris encara falla al pare de #687 i es corregeix a `792641e` (7 files de 3 camps, delimitador `,`). Tots dos funcionen a master; el missatge usa el commit posterior que completa els dos casos.

> This has been resolved with 792641e36b8ceb681989cff53085463aef7b9a2b

### [#474 — API de streams Node amb pipe](https://github.com/mholt/PapaParse/issues/474)

PR #494 introdueix `NODE_STREAM_INPUT` i el stream retornat per parse; no existeix al pare. Comprovat `.pipe()` des d'un Readable i recepció de `{a:'c', b:'d'}` al commit i a master.

> This has been resolved with 392408edcc4d03d6e30aa80fffa1982231cd1303

### [#657 — POST per descarregar CSV](https://github.com/mholt/PapaParse/issues/657)

XHR simulat amb `downloadRequestBody:'query=value'`: el pare fa GET sense body; el commit i master fan POST amb aquest body. El body buit és un cas diferent i continua pendent al PR #1187.

> This has been resolved with e934deb1f61e2df8cdf6878513ada051b526d620

### [#455 — Worker carregat des d'un CDN](https://github.com/mholt/PapaParse/issues/455)

La implementació antiga crea el worker des de `https://cdn.example/papaparse.js?papaworker`; el commit i master el creen des d'un URL `blob:` de l'origen de l'aplicació. Verificat amb Worker/URL simulats, no en JSFiddle ni en un navegador real. Les restriccions CSP sobre blob són un problema diferent.

> This has been resolved with 4ecae0b5bbcc76a16abecded59792ed9cea750cb

### [#726 — Enllaços jsperf del README que fallen](https://github.com/mholt/PapaParse/issues/726)

PR #986 retira exactament els enllaços jsperf mencionats a la issue. És un tancament per documentació corregida, no una afirmació que s'hagi reparat el benchmark extern.

> This has been resolved with e728bfe0f719a43ead95c33e941d514981cf24d1

## 2. Aclariment de documentació, no correcció del comportament

### #1116 — Mostra de guessDelimiter i preview

`4843fc2021bbe04bdc176e71f4c9f8f8388af7bc` (#1157) documenta que preview limita els resultats retornats, no la mostra de detecció, i recomana indicar delimiter explícitament. La mostra continua sent de 10 files.

Es podria tancar com a **pregunta aclarida**, si aquest és el criteri de manteniment, amb:

> This behavior is documented in 4843fc2021bbe04bdc176e71f4c9f8f8388af7bc; preview limits returned rows, not the delimiter-detection sample.

No està inclosa als onze candidats amb el missatge “resolved”: seria ambigu si es volgués canviar la mostra.

## 3. Casos que no s'han de donar per resolts

- **#1132:** quatre defectes; només les capçaleres al resume estan resoltes per #1135.
- **#1098:** #1130 evita crides dobles, però retornar null no filtra columnes.
- **#1016:** l'exemple string+step funciona també a 5.4.1; falta reproduir la demo/File exacta i identificar el commit.
- **#1006:** falta el CSV que provocava un header de tipus funció; la correcció de #1029 no és prova suficient.
- **#1003:** l'adjunt actual no genera InvalidQuotes, però té un TooFewFields final i no s'ha atribuït el canvi.
- **#1082 i #936:** els adjunts originals encara produeixen errors o delimitador incorrecte a master.
- **#651:** l'adjunt de 36 KB es parseja en desenes de mil·lisegons, però falta identificar la correcció responsable. El pare d'a50fe19 també és ràpid.
- **#688:** el reporter va provar #687 i va indicar que no resolia el seu adjunt; no tancar-lo per semblança amb #681.
- **#713:** #728 corregeix índexs, però el reporter deixa pendent strictQuote; PR #730 encara obert.
- **#422 i #164:** hi ha correccions històriques de pause/resume, però no s'ha atribuït una resolució completa de tots els casos. Una prova petita completa tant a master com al pare d'ae73d2a.
- **#1198:** no resolt per a50fe19; extraSpaces segueix sent un camí diferent. PR #1194 obert.
- **#908 / #751:** UTF-8 encara pendent; no confondre Duplex, Readable i File.
- **#1054 / #321:** cursor al pause/resume encara pendent (#1147/#1170).
- **#618 / #352 / #765 / #228 / #711 / #708:** problemes de preview amb PR oberts i abasts diferents.

## 4. Referències històriques consultades

S'han contrastat especialment les descripcions de les issues tancades #1083, #1085, #1007, #1052, #985, #998, #1024, #1068, #1113, #918, #738, #636, #911, #685, #727, #624, #932, #980, #736, #768, #588 i #1061, a més dels commits relacionats.

No s'ha donat per solucionada una issue només perquè una altra de semblant estigui tancada. Per exemple, #768 està tancada però el cursor en pause/resume encara té correccions pendents a master.

## 5. Com continuar

1. Els onze candidats ja estan tancats amb autorització; no repetir els comentaris ni els tancaments.
2. Per a noves propostes, actualitzar l'inventari d'issues obertes i comprovar els commits a master.
3. Per ampliar la neteja, prioritzar #1016/#1006/#1003/#651, que requereixen atribució més precisa.
4. La resta amb PR oberts es pot reprendre amb `PR_REVIEW_MASTER.md`.

Els scripts i adjunts de comprovació són temporals. Les conclusions, els hashes i l'inventari complet queden guardats en aquest fitxer i `ISSUES_OPEN.json`.

## 6. Inventari complet de les 185 issues

Les descripcions originals són a `ISSUES_OPEN.json`. «Sense commit de resolució verificat» inclou preguntes i peticions: no significa que s'hagi confirmat un bug actual. No proposo tancar aquests casos.

| Issue | Títol | Resultat |
|---|---|---|
| [#1198](https://github.com/mholt/PapaParse/issues/1198) | PapaParse — quadratic parsing time in quoted fields (CPU denial of service) | No resolt per a50fe19; PR #1194 pendent. |
| [#1192](https://github.com/mholt/PapaParse/issues/1192) | Empty-string delimiter makes the parser loop until it throws RangeError | Pendent: PR #1193 encara no resol aquest cas a master. |
| [#1174](https://github.com/mholt/PapaParse/issues/1174) | unparse(): keys that only appear after the first object are silently dropped | Inferència continua basada en el primer objecte; columns és workaround. |
| [#1132](https://github.com/mholt/PapaParse/issues/1132) | Four streaming defects: chunk-boundary UTF-8 corruption, cached line-ending guess, header dedupe on resume, and no backpressure under pause() | Només parcialment resolta; no tancar. |
| [#1122](https://github.com/mholt/PapaParse/issues/1122) | Bug: `worker: true` returns malformed parse results in Vite v8 production builds | Pendent: PR #1145/#1180 encara no resol aquest cas a master. |
| [#1121](https://github.com/mholt/PapaParse/issues/1121) | [Feature] Add automatic header detection | Sense commit de resolució verificat; no proposat per tancar. |
| [#1116](https://github.com/mholt/PapaParse/issues/1116) | "guessDelimiter" checks 10 rows, ignoring "preview" property | Documentació aclarida (#1157); no canvi de la mostra. Vegeu secció 2. |
| [#1112](https://github.com/mholt/PapaParse/issues/1112) | Per-row validation | Sense commit de resolució verificat; no proposat per tancar. |
| [#1111](https://github.com/mholt/PapaParse/issues/1111) | False positive UndetectableDelimiter error when parsing single-column CSV | Pendent: PR #1125 encara no resol aquest cas a master. |
| [#1103](https://github.com/mholt/PapaParse/issues/1103) | parse stream will emit an error when newline is \r\n and the chunk data end with \r. | Pendent: PR #1127/#1169/#1178 encara no resol aquest cas a master. |
| [#1098](https://github.com/mholt/PapaParse/issues/1098) | transformHeader renaming and ignoring not working as expected | Crides dobles corregides, però filtratge de columnes per null no implementat. |
| [#1089](https://github.com/mholt/PapaParse/issues/1089) | [Feature Request] receiving data as object WITHOUT having header row | Sense commit de resolució verificat; no proposat per tancar. |
| [#1088](https://github.com/mholt/PapaParse/issues/1088) | Papaparse 5.5.2 in GraalVM Papa is not exported to globalscope | Pendent: PR #976 encara no resol aquest cas a master. |
| [#1084](https://github.com/mholt/PapaParse/issues/1084) | question on dynamic typing for boolean types when encountering title cases (ie: True/False) | True/False continuen sent strings a master; correcció només proposada per v6. |
| [#1082](https://github.com/mholt/PapaParse/issues/1082) | Incorrect handling of windows line endings | L'adjunt original encara produeix errors a master. |
| [#1081](https://github.com/mholt/PapaParse/issues/1081) | Automatic CSV delimiter detection  | Sense commit de resolució verificat; no proposat per tancar. |
| [#1078](https://github.com/mholt/PapaParse/issues/1078) | `dynamicTyping` treating "713752e1" as a number | Sense commit de resolució verificat; no proposat per tancar. |
| [#1074](https://github.com/mholt/PapaParse/issues/1074) | Parse a large uploaded gzipped csv file in the browser | Sense commit de resolució verificat; no proposat per tancar. |
| [#1073](https://github.com/mholt/PapaParse/issues/1073) | One-line large CSV file is not chunked | Sense commit de resolució verificat; no proposat per tancar. |
| [#1072](https://github.com/mholt/PapaParse/issues/1072) | Papa.parse(): comments donot support newline | Sense commit de resolució verificat; no proposat per tancar. |
| [#1071](https://github.com/mholt/PapaParse/issues/1071) | Can't parse CSV with quoted values | Requereix comprovar el CR final/EOF; no s'ha atribuït una correcció. |
| [#1070](https://github.com/mholt/PapaParse/issues/1070) | Dynamic typing  not work with exponent notation for positive number like "+1.5E-3" | Pendent: PR #1146 (v6, no master) encara no resol aquest cas a master. |
| [#1069](https://github.com/mholt/PapaParse/issues/1069) | newline should accept regex | Sense commit de resolució verificat; no proposat per tancar. |
| [#1067](https://github.com/mholt/PapaParse/issues/1067) | Bug: wrong dynamic typing when first rows are of a different type | Sense commit de resolució verificat; no proposat per tancar. |
| [#1063](https://github.com/mholt/PapaParse/issues/1063) | Please indicate in documentation what default value is for config.encoding | No s'ha incorporat un aclariment identificat sobre encoding; PR #1154 no fusionat. |
| [#1056](https://github.com/mholt/PapaParse/issues/1056) | RollupError when deploying to Cloudflare | Sense commit de resolució verificat; no proposat per tancar. |
| [#1055](https://github.com/mholt/PapaParse/issues/1055) | Incorrect parse row in CSV | Sense commit de resolució verificat; no proposat per tancar. |
| [#1054](https://github.com/mholt/PapaParse/issues/1054) | Step meta.cursor not correctly outputting current byte correctly when using parser.pause() 5.3.2 | Pendent: PR #1147/#1170 encara no resol aquest cas a master. |
| [#1053](https://github.com/mholt/PapaParse/issues/1053) | How to add empty string as value so that all rows have the same number of fields | Sense commit de resolució verificat; no proposat per tancar. |
| [#1051](https://github.com/mholt/PapaParse/issues/1051) | FR: Option to choose _how many_ rows are used to autodetect columns | Inferència de la unió de claus encara no implementada. |
| [#1050](https://github.com/mholt/PapaParse/issues/1050) | use this in quickjs? | Pendent: PR #976 encara no resol aquest cas a master. |
| [#1049](https://github.com/mholt/PapaParse/issues/1049) | Safer Dynamic Typing? | Sense commit de resolució verificat; no proposat per tancar. |
| [#1039](https://github.com/mholt/PapaParse/issues/1039) | Option to Disable Auto-Escaping During Parsing | Sense commit de resolució verificat; no proposat per tancar. |
| [#1038](https://github.com/mholt/PapaParse/issues/1038) | Do not discard embedded metadata stored in comments as per W3C recommendation | Sense commit de resolució verificat; no proposat per tancar. |
| [#1037](https://github.com/mholt/PapaParse/issues/1037) | Demo page appears to be failing with errors (large file, streaming and/or with headers) | Sense commit de resolució verificat; no proposat per tancar. |
| [#1036](https://github.com/mholt/PapaParse/issues/1036) | transformHeader for unparse? | Pendent: PR #1181 encara no resol aquest cas a master. |
| [#1035](https://github.com/mholt/PapaParse/issues/1035) | Non-quote quoteChar still quotes quotes | Pendent: PR #1129 encara no resol aquest cas a master. |
| [#1031](https://github.com/mholt/PapaParse/issues/1031) | `Papa.parse()`: `comments` option breaks for quoted cells | Sense commit de resolució verificat; no proposat per tancar. |
| [#1030](https://github.com/mholt/PapaParse/issues/1030) | nrows / skiprows | Sense commit de resolució verificat; no proposat per tancar. |
| [#1029](https://github.com/mholt/PapaParse/issues/1029) | transformHeader called twice | Candidat a tancar: 8dd3318; missatge a la secció 1. |
| [#1023](https://github.com/mholt/PapaParse/issues/1023) | Autodetect of date formats | Sense commit de resolució verificat; no proposat per tancar. |
| [#1016](https://github.com/mholt/PapaParse/issues/1016) | Parsing data with duplicate headers in streaming mode results in empty result | Sense atribució fiable; el cas string+step funciona també a 5.4.1. |
| [#1014](https://github.com/mholt/PapaParse/issues/1014) | Preview of first row fails with "UndetectableDelimiter" error if file is too large | No verificat amb l'original de 700 MB. |
| [#1011](https://github.com/mholt/PapaParse/issues/1011) | Feature Request: progress callback + complete callback with the bulk of the parsed entries | Sense commit de resolució verificat; no proposat per tancar. |
| [#1008](https://github.com/mholt/PapaParse/issues/1008) | Error in dynamic import in web component  | Sense commit de resolució verificat; no proposat per tancar. |
| [#1006](https://github.com/mholt/PapaParse/issues/1006) | transformHeader returns function instead of string: trim is not a function | Manca CSV original; no assumir que #1130 resol tot el cas. |
| [#1003](https://github.com/mholt/PapaParse/issues/1003) | Header columns in double quotes ends up with an InvalidQuotes error when I dont think it should | Adjunt sense InvalidQuotes, però amb TooFewFields final; falta atribució. |
| [#994](https://github.com/mholt/PapaParse/issues/994) | Different from the actual file cursor when processing duplicate headers with header auto | Candidat a tancar: b536555; missatge a la secció 1. |
| [#977](https://github.com/mholt/PapaParse/issues/977) | ESM support | Pendent: PR #978/#875 encara no resol aquest cas a master. |
| [#975](https://github.com/mholt/PapaParse/issues/975) | error Cannot set properties of undefined (setting 'Papa') | Pendent: PR #976 encara no resol aquest cas a master. |
| [#974](https://github.com/mholt/PapaParse/issues/974) | When detecting \r\n line endings and using { header: true }, the last header name contains \r at the end | Detecció de newline en chunks no resolta globalment. |
| [#966](https://github.com/mholt/PapaParse/issues/966) | Suggestion: parse function does not return the results  | Sense commit de resolució verificat; no proposat per tancar. |
| [#964](https://github.com/mholt/PapaParse/issues/964) | When using chunks callback, complete callback parameters are undefined | Pendent: PR #1076 encara no resol aquest cas a master. |
| [#957](https://github.com/mholt/PapaParse/issues/957) | Support asynchronous iteration? | Sense commit de resolució verificat; no proposat per tancar. |
| [#955](https://github.com/mholt/PapaParse/issues/955) | chunk + worker does not work | Sense commit de resolució verificat; no proposat per tancar. |
| [#951](https://github.com/mholt/PapaParse/issues/951) | Handling CSV "sep" metadata | Sense commit de resolució verificat; no proposat per tancar. |
| [#949](https://github.com/mholt/PapaParse/issues/949) | Add the ability to define columns when the file has no header | Sense commit de resolució verificat; no proposat per tancar. |
| [#947](https://github.com/mholt/PapaParse/issues/947) | If data contains # then unparsing halts | Sense commit de resolució verificat; no proposat per tancar. |
| [#944](https://github.com/mholt/PapaParse/issues/944) | Support Blob instead of File in browser context | Manca prova de navegador i un commit corrector identificat. |
| [#941](https://github.com/mholt/PapaParse/issues/941) | Space in front of quotation doesn't recognise a field with multiple entries separated by common delimiter | Sense commit de resolució verificat; no proposat per tancar. |
| [#940](https://github.com/mholt/PapaParse/issues/940) | Wrong shared errors data in step callback when using worker mode | Pendent: PR #1167 encara no resol aquest cas a master. |
| [#939](https://github.com/mholt/PapaParse/issues/939) | Cannot be used in a Node.js ESM environment: Named export 'parse' not found | Sense commit de resolució verificat; no proposat per tancar. |
| [#936](https://github.com/mholt/PapaParse/issues/936) | unable to parse a 3 line with 14 column ; separated file with error: Too few fields: expected 14 fields but parsed 1 | L'adjunt encara es detecta incorrectament a master. |
| [#935](https://github.com/mholt/PapaParse/issues/935) | [Feature Request] Command line tool which can be used with npx to give the results without actually writing any code (Feature Suggestion) | Sense commit de resolució verificat; no proposat per tancar. |
| [#934](https://github.com/mholt/PapaParse/issues/934) | while the file is empty papa parse is parsing some error values | Sense commit de resolució verificat; no proposat per tancar. |
| [#931](https://github.com/mholt/PapaParse/issues/931) | Chunk size is ignored when EOF is not a new line using ReadableStream | Sense commit de resolució verificat; no proposat per tancar. |
| [#929](https://github.com/mholt/PapaParse/issues/929) | Row number mismatch for different errors | Pendent: PR #1166 encara no resol aquest cas a master. |
| [#927](https://github.com/mholt/PapaParse/issues/927) | Code formatter | Sense commit de resolució verificat; no proposat per tancar. |
| [#920](https://github.com/mholt/PapaParse/issues/920) | InvalidQuotes reported, though quotes arn't invalid | Sense commit de resolució verificat; no proposat per tancar. |
| [#908](https://github.com/mholt/PapaParse/issues/908) | Break multi bytes UTF-8 characters when parsing in Node-style | Pendent: PR #909 (test; no correcció) encara no resol aquest cas a master. |
| [#902](https://github.com/mholt/PapaParse/issues/902) | RangeError: Invalid string length while unparsing big json file | Sense commit de resolució verificat; no proposat per tancar. |
| [#900](https://github.com/mholt/PapaParse/issues/900) | beforeFirstChunk inconsistent chunk size | Sense commit de resolució verificat; no proposat per tancar. |
| [#897](https://github.com/mholt/PapaParse/issues/897) | Minified Package (papaparse-min) | Sense commit de resolució verificat; no proposat per tancar. |
| [#895](https://github.com/mholt/PapaParse/issues/895) | workers and webpack, SyntaxError: The URI is malformed. | Sense commit de resolució verificat; no proposat per tancar. |
| [#887](https://github.com/mholt/PapaParse/issues/887) | how to change encoding on-the-fly ? | Sense commit de resolució verificat; no proposat per tancar. |
| [#884](https://github.com/mholt/PapaParse/issues/884) | Can't fully process a AWS S3 ReadStream with Papa | Sense commit de resolució verificat; no proposat per tancar. |
| [#883](https://github.com/mholt/PapaParse/issues/883) | Property '$papa' does not exist on type | Sense commit de resolució verificat; no proposat per tancar. |
| [#882](https://github.com/mholt/PapaParse/issues/882) | Quote errors are accumulated when use chunks | Pendent: PR #1169 encara no resol aquest cas a master. |
| [#881](https://github.com/mholt/PapaParse/issues/881) | Wrong row number for `InvalidQuotes` when use chunks | Pendent: PR #1166 encara no resol aquest cas a master. |
| [#880](https://github.com/mholt/PapaParse/issues/880) | Guess Delimiter Length Limit | Sense commit de resolució verificat; no proposat per tancar. |
| [#878](https://github.com/mholt/PapaParse/issues/878) | Wrong error message thrown on parsing a large file (> 500mb) | Sense commit de resolució verificat; no proposat per tancar. |
| [#868](https://github.com/mholt/PapaParse/issues/868) | [Feature request] unparse's header parameter does not force header row for empty data array | Candidat a tancar: e78dddc; missatge a la secció 1. |
| [#855](https://github.com/mholt/PapaParse/issues/855) | First and Last CSV column issues | Sense commit de resolució verificat; no proposat per tancar. |
| [#849](https://github.com/mholt/PapaParse/issues/849) | Parse csv file with 'gbk' encoding error | Sense commit de resolució verificat; no proposat per tancar. |
| [#847](https://github.com/mholt/PapaParse/issues/847) | newline guess fails in nodeJs with stream input | Sense commit de resolució verificat; no proposat per tancar. |
| [#839](https://github.com/mholt/PapaParse/issues/839) | streaming database to CSV | Sense commit de resolució verificat; no proposat per tancar. |
| [#835](https://github.com/mholt/PapaParse/issues/835) | CORS issue when trying to parse from any external address | Sense commit de resolució verificat; no proposat per tancar. |
| [#831](https://github.com/mholt/PapaParse/issues/831) | Better Chunk loading handling to avoid HTTP 416 (Range Not Satisfiable) Error | Pendent: PR #832 encara no resol aquest cas a master. |
| [#825](https://github.com/mholt/PapaParse/issues/825) | Meta cursor stops to change when skipLines is greedy | Sense commit de resolució verificat; no proposat per tancar. |
| [#823](https://github.com/mholt/PapaParse/issues/823) | How to parse and unparse an array of strings that contain quotes and commas | Sense commit de resolució verificat; no proposat per tancar. |
| [#821](https://github.com/mholt/PapaParse/issues/821) | Getting errors when used with es modules in karma -- "root" is undefined | Sense commit de resolució verificat; no proposat per tancar. |
| [#814](https://github.com/mholt/PapaParse/issues/814) | Feature Request: Deno Support | Sense commit de resolució verificat; no proposat per tancar. |
| [#813](https://github.com/mholt/PapaParse/issues/813) | ES6 module for PapaParse | Pendent: PR #978/#875 encara no resol aquest cas a master. |
| [#809](https://github.com/mholt/PapaParse/issues/809) | PapaParsing a Google Sheet yields CORS error | Sense commit de resolució verificat; no proposat per tancar. |
| [#797](https://github.com/mholt/PapaParse/issues/797) | Bundling with rollup | Sense commit de resolució verificat; no proposat per tancar. |
| [#795](https://github.com/mholt/PapaParse/issues/795) | Papaparse reports TooFewFields in row zero instead of row 1 | Sense commit de resolució verificat; no proposat per tancar. |
| [#792](https://github.com/mholt/PapaParse/issues/792) | Possible bug: after stream a file, the file becomes empty | Sense commit de resolució verificat; no proposat per tancar. |
| [#784](https://github.com/mholt/PapaParse/issues/784) | Error loading the content of csv file in react-native  | Sense commit de resolució verificat; no proposat per tancar. |
| [#774](https://github.com/mholt/PapaParse/issues/774) | adding step param makes complete param undefined | Sense commit de resolució verificat; no proposat per tancar. |
| [#773](https://github.com/mholt/PapaParse/issues/773) | add columns infered types into meta field | Sense commit de resolució verificat; no proposat per tancar. |
| [#766](https://github.com/mholt/PapaParse/issues/766) | Papaparse in Cordova (Android , iOS) | Sense commit de resolució verificat; no proposat per tancar. |
| [#765](https://github.com/mholt/PapaParse/issues/765) | Parsing always aborts when header = false, preview > 0, and step() and complete() are used. | Pendent: PR #1150 encara no resol aquest cas a master. |
| [#762](https://github.com/mholt/PapaParse/issues/762) | When target file is blocked by CORS policy strange error message received: [object ProgressEvent] | Pendent: PR #1182 encara no resol aquest cas a master. |
| [#761](https://github.com/mholt/PapaParse/issues/761) | Error using transformHeader with header: true and worker: true | Pendent: PR #953 encara no resol aquest cas a master. |
| [#755](https://github.com/mholt/PapaParse/issues/755) | Passing File to complete callback when parsing remote file | Sense commit de resolució verificat; no proposat per tancar. |
| [#754](https://github.com/mholt/PapaParse/issues/754) | Errors and meta fields when streaming | Sense commit de resolució verificat; no proposat per tancar. |
| [#753](https://github.com/mholt/PapaParse/issues/753) | Worker: true error Failed to execute 'open' on 'XMLHttpRequest': Invalid URL | Sense commit de resolució verificat; no proposat per tancar. |
| [#752](https://github.com/mholt/PapaParse/issues/752) | promises? | Sense commit de resolució verificat; no proposat per tancar. |
| [#751](https://github.com/mholt/PapaParse/issues/751) | ReadableStreamStreamer sometimes breaks UTF8-characters to �� | Pendent: PR #1133 (Readable; no tots els camins) encara no resol aquest cas a master. |
| [#750](https://github.com/mholt/PapaParse/issues/750) | Incorrect decoding of Windows-1252/ISO-8859-15 | Sense commit de resolució verificat; no proposat per tancar. |
| [#748](https://github.com/mholt/PapaParse/issues/748) | 💡PapaParse 6.0 | Sense commit de resolució verificat; no proposat per tancar. |
| [#741](https://github.com/mholt/PapaParse/issues/741) | Not managing to scrap .csv.gz on a remote server from a node server | Sense commit de resolució verificat; no proposat per tancar. |
| [#734](https://github.com/mholt/PapaParse/issues/734) | skipEmptyLines not working | Candidat a tancar: 6f7e43e; missatge a la secció 1. |
| [#731](https://github.com/mholt/PapaParse/issues/731) | Data is surrounded by Quotes | Sense commit de resolució verificat; no proposat per tancar. |
| [#726](https://github.com/mholt/PapaParse/issues/726) | Tests fail with errors | Candidat a tancar: e728bfe; missatge a la secció 1. |
| [#717](https://github.com/mholt/PapaParse/issues/717) | Two issues with worker: complete callback not getting file, papa only parsing once | Sense commit de resolució verificat; no proposat per tancar. |
| [#713](https://github.com/mholt/PapaParse/issues/713) | Quote handling issue | Pendent: PR #730 encara no resol aquest cas a master. |
| [#712](https://github.com/mholt/PapaParse/issues/712) | Missing quotes when parsing. | Sense commit de resolució verificat; no proposat per tancar. |
| [#711](https://github.com/mholt/PapaParse/issues/711) | skipEmptyLines not working as expected | Pendent: PR #1186 encara no resol aquest cas a master. |
| [#708](https://github.com/mholt/PapaParse/issues/708) | Preview loading entire file | Pendent: PR #1156/#1196 encara no resol aquest cas a master. |
| [#700](https://github.com/mholt/PapaParse/issues/700) | Work causing DataCloneError | Sense commit de resolució verificat; no proposat per tancar. |
| [#691](https://github.com/mholt/PapaParse/issues/691) | Demo Throwing Errors | Sense commit de resolució verificat; no proposat per tancar. |
| [#690](https://github.com/mholt/PapaParse/issues/690) | Firefox stops after the first chunk | Sense commit de resolució verificat; no proposat per tancar. |
| [#688](https://github.com/mholt/PapaParse/issues/688) | Different, incorrect delimiter guess between version 4.6.2 and 4.6.3/5.0.0 | El reporter va provar #687 sense resoldre el seu cas. |
| [#684](https://github.com/mholt/PapaParse/issues/684) | Unparse uses both double and single quotes on first data row date | Sense commit de resolució verificat; no proposat per tancar. |
| [#683](https://github.com/mholt/PapaParse/issues/683) | Add an option columnNumber | Sense commit de resolució verificat; no proposat per tancar. |
| [#681](https://github.com/mholt/PapaParse/issues/681) | Delimiter not auto-detected correctly when quoted fields contains more than one new line char | Candidat a tancar: 792641e; missatge a la secció 1. |
| [#675](https://github.com/mholt/PapaParse/issues/675) | Issues in new version of papaparse | Sense commit de resolució verificat; no proposat per tancar. |
| [#674](https://github.com/mholt/PapaParse/issues/674) | Neither LocalChunkSize, or RemoteChunkSize work | Sense commit de resolució verificat; no proposat per tancar. |
| [#671](https://github.com/mholt/PapaParse/issues/671) | No newLine at csv end | Sense commit de resolució verificat; no proposat per tancar. |
| [#663](https://github.com/mholt/PapaParse/issues/663) | Example code for "Papa Parse for Node" section | Exemple general al README, però no l'exemple Node complet demanat. |
| [#661](https://github.com/mholt/PapaParse/issues/661) | Unexpected token < with worker | Sense commit de resolució verificat; no proposat per tancar. |
| [#657](https://github.com/mholt/PapaParse/issues/657) | How to using post method to download csv file？ | Candidat a tancar: e934deb; missatge a la secció 1. |
| [#653](https://github.com/mholt/PapaParse/issues/653) | No errors for missing or extra columns | Sense commit de resolució verificat; no proposat per tancar. |
| [#652](https://github.com/mholt/PapaParse/issues/652) | Nodejs stream - support object mode | Sense commit de resolució verificat; no proposat per tancar. |
| [#651](https://github.com/mholt/PapaParse/issues/651) | Slow delimeter autodetect if CSV file contains quotes | Adjunt ara ràpid; commit responsable no identificat. |
| [#649](https://github.com/mholt/PapaParse/issues/649) | delimiter as regexp | Sense commit de resolució verificat; no proposat per tancar. |
| [#644](https://github.com/mholt/PapaParse/issues/644) | Best way to manage errors when parsing from an uploaded csv file? | Sense commit de resolució verificat; no proposat per tancar. |
| [#641](https://github.com/mholt/PapaParse/issues/641) | `unparse` method attempting & failing to cast `13e65088` to a number | Sense commit de resolució verificat; no proposat per tancar. |
| [#639](https://github.com/mholt/PapaParse/issues/639) | Error callback in config doesn't get called when there are more data rows than header columns | Sense commit de resolució verificat; no proposat per tancar. |
| [#638](https://github.com/mholt/PapaParse/issues/638) | Support async iterator protocol | Sense commit de resolució verificat; no proposat per tancar. |
| [#634](https://github.com/mholt/PapaParse/issues/634) | If the header row is indented, the first property name gets a leading space. | Sense commit de resolució verificat; no proposat per tancar. |
| [#633](https://github.com/mholt/PapaParse/issues/633) | Lines are not skipped when there is data in non-header columns | Sense commit de resolució verificat; no proposat per tancar. |
| [#626](https://github.com/mholt/PapaParse/issues/626) | Losing encoding in large local files | Sense commit de resolució verificat; no proposat per tancar. |
| [#623](https://github.com/mholt/PapaParse/issues/623) | Failed to execute 'postMessage' on 'Worker' when worker:true and using transformHeader function | Pendent: PR #953 encara no resol aquest cas a master. |
| [#618](https://github.com/mholt/PapaParse/issues/618) | preview + step never completes | Pendent: PR #1150 encara no resol aquest cas a master. |
| [#616](https://github.com/mholt/PapaParse/issues/616) | chunkSize do not have any effect, defaults to around 65KB | Sense commit de resolució verificat; no proposat per tancar. |
| [#612](https://github.com/mholt/PapaParse/issues/612) | [Idea/Suggestion] Improved support for "header" lines in input files | Pendent: PR #898 encara no resol aquest cas a master. |
| [#610](https://github.com/mholt/PapaParse/issues/610) | [Feature Request] Add a way to retrieve the line number and original line from row/error objects | Sense commit de resolució verificat; no proposat per tancar. |
| [#600](https://github.com/mholt/PapaParse/issues/600) | Issue with "," in the header | Candidat a tancar: 792641e; missatge a la secció 1. |
| [#568](https://github.com/mholt/PapaParse/issues/568) | Streaming to unparse or csv file. | Sense commit de resolució verificat; no proposat per tancar. |
| [#564](https://github.com/mholt/PapaParse/issues/564) | Unable to stop streaming while using chunk | Cal validar el cas exacte; neteja d'abort pendent a #1162. |
| [#552](https://github.com/mholt/PapaParse/issues/552) | Add support for URL downloading in NodeJS | Sense commit de resolució verificat; no proposat per tancar. |
| [#551](https://github.com/mholt/PapaParse/issues/551) | Bugs with UTF-32 parsing | Sense commit de resolució verificat; no proposat per tancar. |
| [#550](https://github.com/mholt/PapaParse/issues/550) | ReadableStream support | Sense commit de resolució verificat; no proposat per tancar. |
| [#545](https://github.com/mholt/PapaParse/issues/545) | Maintain our own ts definitions? | Sense commit de resolució verificat; no proposat per tancar. |
| [#532](https://github.com/mholt/PapaParse/issues/532) | Quote only strings and not numbers | Candidat a tancar: 80a1044; missatge a la secció 1. |
| [#485](https://github.com/mholt/PapaParse/issues/485) | Run tests against multiple browsers | Sense commit de resolució verificat; no proposat per tancar. |
| [#475](https://github.com/mholt/PapaParse/issues/475) | beforeFirstChunk cannot be asynchronous | Sense commit de resolució verificat; no proposat per tancar. |
| [#474](https://github.com/mholt/PapaParse/issues/474) | Node.js stream API support | Candidat a tancar: 392408e; missatge a la secció 1. |
| [#469](https://github.com/mholt/PapaParse/issues/469) | "allocation size overflow" error on large files | Sense commit de resolució verificat; no proposat per tancar. |
| [#468](https://github.com/mholt/PapaParse/issues/468) | [Feature] Add option to detect and fix improperly escaped quotes | Recuperació de quotes malformades no implementada. |
| [#466](https://github.com/mholt/PapaParse/issues/466) | ReferenceError: FileReaderSync is not defined on the backend (NodeJS) | Sense commit de resolució verificat; no proposat per tancar. |
| [#465](https://github.com/mholt/PapaParse/issues/465) | row.meta.cursor in step always same value when parsing in worker mode | Cursor de worker continua compartit per lot. |
| [#455](https://github.com/mholt/PapaParse/issues/455) | Worker error on JSFiddle | Candidat a tancar: 4ecae0b; missatge a la secció 1. |
| [#447](https://github.com/mholt/PapaParse/issues/447) | Local file parsing adds an extra row | Sense commit de resolució verificat; no proposat per tancar. |
| [#432](https://github.com/mholt/PapaParse/issues/432) | Wrong row reported for `InvalidQuotes` | Pendent: PR #1166 encara no resol aquest cas a master. |
| [#422](https://github.com/mholt/PapaParse/issues/422) | parser.pause with node filestream is unable to resume | Manca atribuir la resolució exacta del cas original. |
| [#385](https://github.com/mholt/PapaParse/issues/385) | Suggestion for website FAQ: Working Code Example for Loading Bar using a Worker | Sense commit de resolució verificat; no proposat per tancar. |
| [#354](https://github.com/mholt/PapaParse/issues/354) | Get a chunk "on-demand" | Sense commit de resolució verificat; no proposat per tancar. |
| [#352](https://github.com/mholt/PapaParse/issues/352) | Complete callback does not fire when Step and Preview used together | Pendent: PR #1150 encara no resol aquest cas a master. |
| [#350](https://github.com/mholt/PapaParse/issues/350) | encode null/missing values in unparse | Sense commit de resolució verificat; no proposat per tancar. |
| [#348](https://github.com/mholt/PapaParse/issues/348) | Translation of error messages | Sense commit de resolució verificat; no proposat per tancar. |
| [#324](https://github.com/mholt/PapaParse/issues/324) | Return common file information in meta object | Sense commit de resolució verificat; no proposat per tancar. |
| [#321](https://github.com/mholt/PapaParse/issues/321) | meta.cursor value is incorrect if you use parser.pause() and parser.resume() | Pendent: PR #1147/#1170 encara no resol aquest cas a master. |
| [#268](https://github.com/mholt/PapaParse/issues/268) | Pause Stream untill ajax request complete | Eliminació del plugin jQuery no equival a resoldre la petició. |
| [#265](https://github.com/mholt/PapaParse/issues/265) | Add chunkHandler callback for use inside worker thread. | Sense commit de resolució verificat; no proposat per tancar. |
| [#244](https://github.com/mholt/PapaParse/issues/244) | Accessing current file being parsed from within chunk handler | Callback chunk no-worker continua rebent dos arguments. |
| [#240](https://github.com/mholt/PapaParse/issues/240) | Start file streaming from an arbitrary csv row | Sense commit de resolució verificat; no proposat per tancar. |
| [#229](https://github.com/mholt/PapaParse/issues/229) | Preview loads more data than needed | Sense commit de resolució verificat; no proposat per tancar. |
| [#228](https://github.com/mholt/PapaParse/issues/228) | Preview parses more lines than it should when using chunks | Pendent: PR #1190 encara no resol aquest cas a master. |
| [#189](https://github.com/mholt/PapaParse/issues/189) | Add file size to returned meta information in step callback | Sense commit de resolució verificat; no proposat per tancar. |
| [#182](https://github.com/mholt/PapaParse/issues/182) | Upgrade XHR to use the fetch API | Sense commit de resolució verificat; no proposat per tancar. |
| [#164](https://github.com/mholt/PapaParse/issues/164) | There is an issue with .pause/.resume | Diversos casos històrics; resolució completa no confirmada. |
| [#144](https://github.com/mholt/PapaParse/issues/144) | Add .version or .VERSION property to Papa object | Sense commit de resolució verificat; no proposat per tancar. |


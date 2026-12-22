/** Reading checks for 2nd grade: full passages and one multiple-choice question. */

export const LESEN_MIN_CHARS = 80;
export const LESEN_MAX_CHARS = 700;

export const LESEN_PASSAGES = [
  {
    id: "l1-pumptrack",
    level: 1,
    text: "Am Samstag fährt Luca mit dem Velo zum Pumptrack hinter der Schule. Seine Schwester Nora bleibt zu Hause und backt mit Mama einen Kuchen. Luca trägt einen blauen Helm und eine gelbe Jacke. Nora hat ihren roten Helm im Schrank liegen lassen.",
    prompt: "Wer fährt zum Pumptrack?",
    answer: "Luca",
    wrong: ["Nora", "Mama"],
  },
  {
    id: "l1-uetliberg",
    level: 1,
    text: "Papa und Lea wandern am Sonntag auf den Uetliberg. Mama bleibt mit dem Hund zu Hause im Garten. Lea trägt den Rucksack mit den Äpfeln und dem Brot. Papa hat die grosse Wasserflasche in der Hand.",
    prompt: "Wer trägt den Rucksack mit den Äpfeln?",
    answer: "Lea",
    wrong: ["Papa", "Mama"],
  },
  {
    id: "l1-waldtiere",
    level: 1,
    text: "Im Wald hinter der Schule stehen drei Tiere am schmalen Weg. Ein Reh frisst Gras neben dem alten Baumstumpf. Ein Fuchs schleicht leise hinter einem dichten Busch. Ein Eichhörnchen sitzt hoch oben auf einer Tanne.",
    prompt: "Welches Tier sitzt hoch oben auf der Tanne?",
    answer: "Das Eichhörnchen",
    wrong: ["Das Reh", "Der Fuchs"],
  },
  {
    id: "l1-pause",
    level: 1,
    text: "In der Pause spielt Tim Fussball auf dem Platz. Sara sitzt auf der Bank und isst einen Apfel. Nina malt mit Kreide bunte Kreise auf den Boden. Die Lehrerin steht bei der Tür und schaut zu.",
    prompt: "Wer isst in der Pause einen Apfel?",
    answer: "Sara",
    wrong: ["Tim", "Nina"],
  },
  {
    id: "l1-tisch",
    level: 1,
    text: "Am Abend deckt Ben den Tisch in der hellen Küche. Mama kocht Gemüsesuppe auf dem warmen Herd. Papa stellt die Teller und die Gläser hin. Die kleine Lena legt die Löffel neben jeden Teller auf den Tisch.",
    prompt: "Wer legt die Löffel neben die Teller?",
    answer: "Lena",
    wrong: ["Ben", "Papa"],
  },
  {
    id: "l1-schnee",
    level: 1,
    text: "Heute schneit es stark über dem ganzen Dorf. Finn baut mit Opa einen grossen Schneemann im Garten. Oma holt eine Karotte aus der warmen Küche. Die Schwester Lara sucht zwei dunkle Steine für die Augen.",
    prompt: "Wer sucht die Steine für die Augen?",
    answer: "Lara",
    wrong: ["Finn", "Oma"],
  },
  {
    id: "l1-see",
    level: 1,
    text: "Im Sommer geht die ganze Familie an den See. Emma schwimmt mit Papa im kühlen Wasser. Mama liegt auf der Decke und liest ein Buch. Der Bruder Leo baut eine hohe Burg aus nassem Sand.",
    prompt: "Wer baut die Burg aus Sand?",
    answer: "Leo",
    wrong: ["Emma", "Papa"],
  },
  {
    id: "l1-weitsprung",
    level: 1,
    text: "Im Turnen übt die Klasse Weitsprung in der grossen Halle. Jonas springt am weitesten über die Matte. Mia landet knapp hinter ihm im Sand. Tim bleibt hinter der Linie stehen und wartet auf seinen Versuch.",
    prompt: "Wer springt am weitesten?",
    answer: "Jonas",
    wrong: ["Mia", "Tim"],
  },
  {
    id: "l1-guetzli",
    level: 1,
    text: "Am Mittwoch backen Nina und Oma Guetzli in der warmen Küche. Nina rührt den Teig in der grossen Schüssel. Oma holt das Mehl aus dem Schrank. Papa stellt später das Blech in den warmen Ofen.",
    prompt: "Wer rührt den Teig in der Schüssel?",
    answer: "Nina",
    wrong: ["Oma", "Papa"],
  },
  {
    id: "l1-karte",
    level: 1,
    text: "Luca und Sara finden im Schopf eine alte Karte. Darauf ist ein Weg zum Bach hinter dem Wald gezeichnet. Luca und Sara nehmen eine Taschenlampe und gehen zusammen los. Am Bach liegt ein rostiger Schlüssel unter einem flachen Stein.",
    prompt: "Wo liegt der rostige Schlüssel?",
    answer: "Unter einem flachen Stein",
    wrong: ["Im Schopf auf der Karte", "Hinter der Taschenlampe"],
  },
  {
    id: "l1-velo",
    level: 1,
    text: "Nach der Schule putzt Mia ihr Velo vor dem Haus. Der Bruder Tim ölt die trockene Kette mit einem Lappen. Mama prüft die Bremsen am Lenker. Papa pumpt beide Reifen mit der Pumpe fest auf.",
    prompt: "Wer ölt die Kette?",
    answer: "Tim",
    wrong: ["Mia", "Papa"],
  },
  {
    id: "l1-voegel",
    level: 1,
    text: "Beim Spaziergang am Nachmittag sieht Nora drei Vögel auf der Wiese. Eine Amsel sitzt ruhig auf dem Holzzaun. Ein Spatz hüpft über den Kiesweg neben dem Zaun. Eine Elster fliegt laut über die Wiese davon.",
    prompt: "Welcher Vogel sitzt auf dem Holzzaun?",
    answer: "Die Amsel",
    wrong: ["Der Spatz", "Die Elster"],
  },
  {
    id: "l1-kiosk",
    level: 1,
    text: "In der grossen Pause kauft Leo ein Brötchen am Kiosk. Seine Freundin Emma trinkt Tee aus der blauen Flasche. Der Lehrer Marco steht beim Schultor und spricht mit einer Mutter. Leo setzt sich danach auf die Treppe und isst.",
    prompt: "Was kauft Leo am Kiosk?",
    answer: "Ein Brötchen",
    wrong: ["Eine Flasche Tee", "Einen Apfel"],
  },
  {
    id: "l1-schulweg",
    level: 1,
    text: "Am Morgen liegt frischer Schnee auf dem ganzen Schulweg. Sara zieht die warmen Stiefel an der Haustür an. Ihr Bruder Ben nimmt den Schlitten aus dem Keller. Mama gibt beiden eine dicke Mütze und Handschuhe mit.",
    prompt: "Wer nimmt den Schlitten aus dem Keller?",
    answer: "Ben",
    wrong: ["Sara", "Mama"],
  },
  {
    id: "l1-znacht",
    level: 1,
    text: "Zum Znacht kocht Papa Reis und buntes Gemüse in der Pfanne. Mama schneidet den Salat am Küchentisch. Die Tochter Lea deckt den Tisch im Wohnzimmer. Der Sohn Jonas holt die Gläser aus dem Schrank in der Küche.",
    prompt: "Wer deckt den Tisch im Wohnzimmer?",
    answer: "Lea",
    wrong: ["Jonas", "Mama"],
  },
  {
    id: "l2-helm",
    level: 2,
    text: "Zuerst packt Mia den Helm und die Handschuhe in den Rucksack. Danach füllt Mia die Flasche mit kaltem Wasser aus dem Hahn. Dann holt Mia das Velo aus dem dunklen Keller. Zuletzt winkt Mia Mama und fährt zum Pumptrack hinter der Schule. Unterwegs trifft Mia Luca am Brunnen beim Schulhaus.",
    prompt: "Was macht Mia zuerst?",
    answer: "Mia packt den Helm in den Rucksack.",
    wrong: [
      "Mia füllt die Flasche mit Wasser.",
      "Mia holt das Velo aus dem Keller.",
      "Mia trifft Luca am Brunnen.",
    ],
  },
  {
    id: "l2-obst",
    level: 2,
    text: "Im Korb auf dem Tisch liegen sechs Äpfel, vier Birnen und zwei Bananen. Lea nimmt drei Äpfel für die grosse Pause in der Schule. Tim nimmt zwei Birnen für den Heimweg am Nachmittag. Mama legt die zwei Bananen in den Kühlschrank. Die restlichen Früchte bleiben im Korb auf dem Tisch liegen.",
    prompt: "Wie viele Äpfel nimmt Lea mit?",
    answer: "Drei Äpfel",
    wrong: ["Sechs Äpfel", "Vier Birnen", "Zwei Bananen"],
  },
  {
    id: "l2-turnhalle",
    level: 2,
    text: "Um acht Uhr beginnt die Schule im Klassenzimmer mit dem Morgenkreis. Um neun Uhr geht die ganze Klasse in die Turnhalle. Um zehn Uhr ist Pause auf dem Platz hinter dem Schulhaus. Um elf Uhr liest die Lehrerin eine Geschichte vor. Um zwölf Uhr gehen die Kinder nach Hause zum Mittagessen.",
    prompt: "Um wie viel Uhr geht die Klasse in die Turnhalle?",
    answer: "Um neun Uhr",
    wrong: ["Um acht Uhr", "Um zehn Uhr", "Um elf Uhr"],
  },
  {
    id: "l2-wanderung",
    level: 2,
    text: "Zuerst bindet Jonas die Wanderschuhe vor dem Haus. Danach packt Jonas die Jacke und die Mütze in den Rucksack. Dann steigt Jonas mit Papa in den Bus zum Waldrand. Später essen Jonas und Papa das Brot auf der Bank beim Bach. Zuletzt gehen Jonas und Papa den steilen Weg zur Alp hinauf.",
    prompt: "Was passiert, nachdem Jonas die Jacke eingepackt hat?",
    answer: "Jonas steigt mit Papa in den Bus.",
    wrong: [
      "Jonas bindet die Wanderschuhe.",
      "Jonas isst das Brot beim Bach.",
      "Jonas geht den steilen Weg zur Alp.",
    ],
  },
  {
    id: "l2-baeckerei",
    level: 2,
    text: "In der Bäckerei kauft Mama vier Brötchen, zwei Gipfeli und ein grosses Brot. Sara trägt die vier Brötchen in der Papiertüte nach Hause. Tim trägt das Brot unter dem Arm. Die zwei Gipfeli bleiben in Mamas Tasche. Zu Hause legt Mama das Brot auf das Holzbrett in der Küche neben den Ofen.",
    prompt: "Was trägt Sara nach Hause?",
    answer: "Die Brötchen",
    wrong: ["Das Brot", "Die Gipfeli", "Das Holzbrett"],
  },
  {
    id: "l2-waldlauf",
    level: 2,
    text: "Beim Waldlauf startet die Klasse um zwei Uhr beim Schulhaus. Nach zehn Minuten erreichen die Kinder den Bach am Waldrand. Nach zwanzig Minuten stehen die Kinder bei der grossen Eiche. Nach dreissig Minuten sind die Kinder wieder auf dem Pausenplatz. Nora kommt als Erste an, Leo kommt als Zweiter an.",
    prompt: "Wo sind die Kinder nach zwanzig Minuten?",
    answer: "Bei der grossen Eiche",
    wrong: ["Beim Schulhaus", "Beim Bach", "Auf dem Pausenplatz"],
  },
  {
    id: "l2-schlitten",
    level: 2,
    text: "Am Hang stehen drei Schlitten bereit: der rote gehört Finn, der blaue gehört Lara, der gelbe gehört Opa. Zuerst fährt Lara mit dem blauen Schlitten den Hang hinunter. Danach fährt Finn mit dem roten Schlitten. Opa bleibt oben und hält den gelben Schlitten fest, während Mama unten mit warmem Tee wartet.",
    prompt: "Wer fährt zuerst den Hang hinunter?",
    answer: "Lara",
    wrong: ["Finn", "Opa", "Mama"],
  },
  {
    id: "l2-garten",
    level: 2,
    text: "Im Garten pflanzt Emma fünf Tulpen neben den Holzzaun. Leo setzt drei Sonnenblumen an die warme Mauer. Mama giesst die neuen Pflanzen mit der grünen Kanne. Papa holt noch zwei Säcke Erde aus dem Schopf hinter dem Haus. Am Abend stehen die Tulpen und die Sonnenblumen fest in der Erde.",
    prompt: "Wie viele Tulpen pflanzt Emma?",
    answer: "Fünf Tulpen",
    wrong: ["Drei Sonnenblumen", "Zwei Säcke Erde", "Eine grüne Kanne"],
  },
  {
    id: "l2-bibliothek",
    level: 2,
    text: "Nach der Schule geht Nina zuerst in die Bibliothek neben dem Schulhaus. Dort leiht Nina ein Buch über Füchse aus. Danach trifft Nina Tim vor dem Brunnen auf dem Platz. Zusammen gehen Nina und Tim zum Veloständer hinter der Turnhalle. Tim hat sein Velo schon aufgeschlossen, Nina sucht noch den Schlüssel in der Jacke.",
    prompt: "Wohin geht Nina zuerst nach der Schule?",
    answer: "In die Bibliothek",
    wrong: ["Zum Brunnen", "Zum Veloständer", "In die Turnhalle"],
  },
  {
    id: "l2-kueche",
    level: 2,
    text: "Für den Kuchen braucht Mama drei Eier, 200 Gramm Mehl und 100 Gramm Zucker. Lea schlägt die drei Eier in die grosse Schüssel. Ben wiegt das Mehl auf der Waage neben dem Herd. Papa holt den Zucker aus dem oberen Schrank. Um vier Uhr kommt der fertige Teig in den Ofen.",
    prompt: "Wer wiegt das Mehl auf der Waage?",
    answer: "Ben",
    wrong: ["Lea", "Mama", "Papa"],
  },
  {
    id: "l2-seeufer",
    level: 2,
    text: "Am Seeufer liegen zwei Boote: das grüne Boot gehört dem Fischer, das weisse Boot gehört der Badi. Um drei Uhr fährt das weisse Boot zur Insel in der Mitte des Sees. Das grüne Boot bleibt am Steg liegen. Emma sitzt auf dem Steg und zählt die Enten, während Leo Muscheln im Sand sucht.",
    prompt: "Welches Boot fährt um drei Uhr zur Insel?",
    answer: "Das weisse Boot",
    wrong: ["Das grüne Boot", "Das Boot vom Fischer", "Das Boot am Steg"],
  },
  {
    id: "l2-turnbeutel",
    level: 2,
    text: "Im Turnbeutel von Jonas liegen ein Seil, ein Ball und die Hallenschuhe. Das Seil ist blau, der Ball ist rot, die Hallenschuhe sind weiss. Zuerst holt Jonas das blaue Seil aus dem Beutel. Danach nimmt Jonas den roten Ball. Die weissen Hallenschuhe bleiben im Beutel, bis die Klasse in die Halle geht.",
    prompt: "Was holt Jonas zuerst aus dem Beutel?",
    answer: "Das blaue Seil",
    wrong: ["Den roten Ball", "Die weissen Hallenschuhe", "Den leeren Beutel"],
  },
  {
    id: "l2-markt",
    level: 2,
    text: "Auf dem Markt kauft Oma sechs Eier, ein Kilo Äpfel und einen Bund Karotten. Den Eierstand findet Oma links beim Brunnen. Die Äpfel liegen in der Mitte beim Käse. Die Karotten holt Oma ganz rechts beim Blumenstand. Danach trägt Oma den vollen Korb langsam zur Tramhaltestelle am Ende der Gasse.",
    prompt: "Wo kauft Oma die Karotten?",
    answer: "Ganz rechts beim Blumenstand",
    wrong: ["Links beim Brunnen", "In der Mitte beim Käse", "Bei der Tramhaltestelle"],
  },
  {
    id: "l2-regen",
    level: 2,
    text: "Am Morgen scheint die Sonne über dem Schulhaus, und in der Pause ziehen dunkle Wolken auf. Um elf Uhr beginnt es zu regnen, deshalb stellen die Kinder die Velos unter das Dach. Nach dem Regen hängt ein Regenbogen über dem Pumptrack. Mia zeigt mit dem Finger darauf und ruft die anderen Kinder.",
    prompt: "Wann beginnt es zu regnen?",
    answer: "Um elf Uhr",
    wrong: ["Am Morgen", "In der Pause", "Nach dem Regen"],
  },
  {
    id: "l2-zug",
    level: 2,
    text: "Die Familie wartet am Perron auf den Zug nach Chur. Zuerst steigt Papa mit dem grossen Koffer ein. Danach steigt Mama mit der blauen Tasche ein. Lea hält den Teddy fest und steigt als Dritte in den Zug. Ben bleibt noch kurz auf dem Perron stehen und winkt dem Zugchef.",
    prompt: "Wer steigt als Dritte in den Zug?",
    answer: "Lea",
    wrong: ["Papa", "Mama", "Ben"],
  },
  {
    id: "l3-platt",
    level: 3,
    text: "Tim will am Nachmittag auf den Pumptrack hinter der Schule fahren. Das Velo steht im Keller, aber der hintere Reifen ist ganz platt. Die Pumpe liegt in der Garage neben Papas Werkzeugkiste. Tims Helm hängt an der Garderobe neben der gelben Jacke. Mama sagt, Tim darf erst fahren, wenn der Reifen wieder hart ist. Tim geht deshalb zuerst in die Garage und holt die Pumpe, bevor Tim den Helm aufsetzt.",
    prompt: "Warum holt Tim zuerst die Pumpe?",
    answer: "Weil der Reifen platt ist und Tim erst mit hartem Reifen fahren darf.",
    wrong: [
      "Weil der Helm noch an der Garderobe hängt.",
      "Weil Mama die gelbe Jacke in der Garage sucht.",
      "Weil das Velo nicht im Keller steht.",
    ],
  },
  {
    id: "l3-huette",
    level: 3,
    text: "Lea und Papa wandern zur Berghütte oberhalb des Waldes. In Leas Rucksack sind zwei Äpfel, eine Flasche Wasser und die Regenjacke. Papas Rucksack ist schwerer, weil das Picknick und die Karte darin sind. Kurz vor der Hütte beginnt es zu tropfen, und der Weg wird nass. Lea zieht die Regenjacke an, Papa spannt den Schirm auf. In der Hütte essen Lea und Papa das Picknick am Fenster und schauen auf den Wald.",
    prompt: "Welche Aussage stimmt?",
    answer: "Lea zieht die Regenjacke an, als es zu tropfen beginnt.",
    wrong: [
      "Papa trägt die Äpfel und die Regenjacke in seinem Rucksack.",
      "Lea spannt den Schirm auf, bevor es tropft.",
      "Das Picknick liegt in Leas Rucksack.",
    ],
  },
  {
    id: "l3-fuchs",
    level: 3,
    text: "Am Waldrand sieht die Klasse kleine Spuren im nassen Boden. Die Spuren führen zu einem Bau unter den Wurzeln einer alten Buche. Neben dem Bau liegt eine Feder, aber keine Nussschale und kein Nest. Die Lehrerin sagt, ein Fuchs jagt oft in der Dämmerung und schläft am Tag im Bau. Ein Eichhörnchen würde Nüsse verstecken, ein Vogel würde im Nest sitzen. Die Kinder gehen leise weiter, damit das Tier im Bau nicht aufwacht.",
    prompt: "Warum gehen die Kinder leise weiter?",
    answer: "Damit das Tier im Bau nicht aufwacht.",
    wrong: [
      "Damit die Feder nicht kaputtgeht.",
      "Damit das Eichhörnchen die Nüsse findet.",
      "Damit die Lehrerin die Spuren fotografieren kann.",
    ],
  },
  {
    id: "l3-pause-ball",
    level: 3,
    text: "In der Pause will Sara mit dem roten Ball auf dem Platz spielen. Der Ball liegt sonst in der Kiste beim Geräteraum, aber die Kiste ist abgeschlossen. Tim hat den Schlüssel nicht, Nina auch nicht. Die Lehrerin ist im Lehrerzimmer und hat den Ersatzschlüssel in der Schublade. Sara wartet am Geräteraum, während Tim die Lehrerin holt. Ohne Schlüssel bleibt der rote Ball in der Kiste, und Sara kann noch nicht spielen.",
    prompt: "Was stimmt nicht?",
    answer: "Sara spielt schon mit dem roten Ball auf dem Platz.",
    wrong: [
      "Die Kiste beim Geräteraum ist abgeschlossen.",
      "Tim holt die Lehrerin aus dem Lehrerzimmer.",
      "Der Ersatzschlüssel liegt in der Schublade.",
    ],
  },
  {
    id: "l3-suppe",
    level: 3,
    text: "Mama kocht am Abend eine Gemüsesuppe für die ganze Familie. Die Karotten sind schon geschält, die Kartoffeln aber noch hart und roh im Topf. Ben soll den Tisch im Wohnzimmer decken, Lena soll die Gläser aus dem Schrank holen. Papa kommt erst um halb sieben nach Hause. Mama sagt, die Suppe ist fertig, wenn die Kartoffeln weich sind. Deshalb stellt Mama den Topf noch nicht auf den Tisch im Wohnzimmer.",
    prompt: "Warum stellt Mama den Topf noch nicht auf den Tisch?",
    answer: "Weil die Kartoffeln noch nicht weich sind.",
    wrong: [
      "Weil Ben den Tisch schon fertig gedeckt hat.",
      "Weil Lena die Gläser schon hingestellt hat.",
      "Weil Papa schon um halb sieben am Tisch sitzt.",
    ],
  },
  {
    id: "l3-lawine",
    level: 3,
    text: "Finn und Lara wollen mit dem Schlitten zum steilen Hang hinter der Kirche. Am Morgen hat es stark geschneit, und der Weg zur Kirche ist tief verschneit. Opa schaut aus dem Fenster und schüttelt den Kopf. Opa sagt, der steile Hang ist heute gefährlich, der flache Hang beim Sportplatz aber sicher. Finn nimmt den Schlitten, Lara nimmt die warmen Handschuhe aus dem Korb. Die beiden gehen zum Sportplatz und nicht zur Kirche.",
    prompt: "Warum gehen Finn und Lara zum Sportplatz?",
    answer: "Weil Opa den steilen Hang heute gefährlich findet.",
    wrong: [
      "Weil der Schlitten bei der Kirche eingeschlossen ist.",
      "Weil Lara die Handschuhe am Sportplatz vergessen hat.",
      "Weil es am Morgen gar nicht geschneit hat.",
    ],
  },
  {
    id: "l3-badi",
    level: 3,
    text: "Emma und Leo sind am Nachmittag in der Badi am See. Emma darf im tiefen Becken schwimmen, weil Emma das Seepferdchen schon hat. Leo hat das Seepferdchen noch nicht und bleibt deshalb im Kinderbecken. Mama sitzt unter dem Sonnenschirm und passt auf beide Kinder auf. Um vier Uhr ruft Mama die Kinder zum Glace-Stand neben dem Eingang. Leo kommt sofort, Emma schwimmt noch eine Bahn im tiefen Becken und kommt danach.",
    prompt: "Welche Aussage stimmt?",
    answer: "Leo bleibt im Kinderbecken, weil Leo das Seepferdchen noch nicht hat.",
    wrong: [
      "Emma bleibt im Kinderbecken, weil Emma das Seepferdchen noch nicht hat.",
      "Mama schwimmt mit Leo im tiefen Becken.",
      "Emma kommt vor Leo zum Glace-Stand.",
    ],
  },
  {
    id: "l3-staffel",
    level: 3,
    text: "Beim Sporttag läuft die Klasse eine Staffel auf der roten Bahn. Jonas läuft die erste Runde und gibt den Stab an Mia weiter. Mia läuft die zweite Runde und gibt den Stab an Tim weiter. Tim läuft die letzte Runde und kommt als Dritter ins Ziel. Die Lehrerin stoppt die Zeit genau dann, als Tim die Linie überquert. Sara steht neben der Bahn und feuert die ganze Klasse laut an.",
    prompt: "Wer gibt den Stab an Tim weiter?",
    answer: "Mia",
    wrong: ["Jonas", "Sara", "Die Lehrerin"],
  },
  {
    id: "l3-brot",
    level: 3,
    text: "Nina backt mit Oma ein Brot für das Abendessen. Der Teig muss zuerst eine Stunde ruhen, sonst geht das Brot im Ofen nicht auf. Nina deckt die Schüssel mit einem Tuch zu und stellt den Wecker auf dem Tisch. Oma heizt in dieser Zeit den Ofen in der Küche vor. Nach dem Klingeln formt Nina den Teig und legt ihn auf das Blech. Erst dann schiebt Oma das Blech in den heissen Ofen.",
    prompt: "Was braucht der Teig als Nächstes, bevor Nina ihn formt?",
    answer: "Der Teig muss eine Stunde ruhen.",
    wrong: [
      "Der Teig muss sofort in den heissen Ofen.",
      "Nina muss den Wecker in den Kühlschrank legen.",
      "Oma muss das Brot schon auf den Tisch stellen.",
    ],
  },
  {
    id: "l3-hoehle",
    level: 3,
    text: "Luca und Sara entdecken hinter dem Holzstapel eine kleine Höhle im Felsen. Drinnen ist es dunkel, deshalb holt Luca die Taschenlampe aus dem Rucksack. Sara bleibt am Eingang stehen und hält das Seil fest. In der Höhle findet Luca eine alte Blechdose, aber keinen Schatz aus Gold. Luca ruft Sara zu, dass die Dose leer ist und nur Staub darin liegt. Die beiden legen die Dose zurück an ihren Platz und gehen nach Hause.",
    prompt: "Was stimmt nicht?",
    answer: "Luca findet in der Dose einen Schatz aus Gold.",
    wrong: [
      "Luca holt die Taschenlampe aus dem Rucksack.",
      "Sara bleibt am Eingang und hält das Seil fest.",
      "Die beiden legen die Dose zurück.",
    ],
  },
  {
    id: "l3-kette",
    level: 3,
    text: "Vor der Velotour merkt Mia, dass die Kette quietscht und ganz trocken ist. Das Öl steht im Keller neben der Pumpe, der Helm liegt oben im Zimmer auf dem Stuhl. Papa sagt, Mia soll zuerst die Kette ölen und erst danach den Helm holen. Mia geht in den Keller, nimmt das Öl und tropft es auf die Kette. Danach dreht Mia die Pedale, und die Kette läuft wieder leise. Erst jetzt holt Mia den Helm aus dem Zimmer und setzt ihn auf.",
    prompt: "Was macht Mia, nachdem die Kette wieder leise läuft?",
    answer: "Mia holt den Helm aus dem Zimmer.",
    wrong: [
      "Mia holt das Öl aus dem Keller.",
      "Mia tropft das Öl auf die Kette.",
      "Mia pumpt zuerst den Reifen auf.",
    ],
  },
  {
    id: "l3-igel",
    level: 3,
    text: "Im Herbst findet Nora unter der Hecke im Garten einen Igel. Der Igel ist wach, rollt sich aber sofort zu einer stacheligen Kugel. Nora weiss, dass man einen wachen Igel nicht füttern und nicht hochheben soll. Nora legt eine flache Schale mit Wasser neben die Hecke, aber kein Brot und keine Milch. Dann holt Nora Mama, und beide schauen aus einiger Entfernung zu. Der Igel bleibt unter der Hecke und trinkt später vom Wasser.",
    prompt: "Warum legt Nora kein Brot neben die Hecke?",
    answer: "Weil man einen wachen Igel nicht füttern soll.",
    wrong: [
      "Weil der Igel schon Brot im Maul hat.",
      "Weil Mama das Brot in die Küche gebracht hat.",
      "Weil der Igel unter der Hecke schläft und nichts braucht.",
    ],
  },
  {
    id: "l3-hausaufgaben",
    level: 3,
    text: "Nach dem Znüni setzt sich Leo an den Schreibtisch im Kinderzimmer. Zuerst rechnet Leo die Aufgaben im Matheheft, danach liest Leo die Geschichte im Deutschbuch. Das Etui liegt rechts neben dem Heft, der Spitzer liegt in der Schublade. Als der Bleistift stumpf wird, holt Leo den Spitzer aus der Schublade. Emma klopft an die Tür und fragt, ob Leo schon fertig ist. Leo sagt, Leo muss noch die Geschichte im Deutschbuch zu Ende lesen.",
    prompt: "Welche Aussage stimmt?",
    answer: "Leo liest die Geschichte, nachdem Leo die Matheaufgaben gerechnet hat.",
    wrong: [
      "Leo liest die Geschichte, bevor Leo das Matheheft öffnet.",
      "Leo ist schon fertig, als Emma an die Tür klopft.",
      "Der Spitzer liegt rechts neben dem Heft.",
    ],
  },
  {
    id: "l3-winterjacke",
    level: 3,
    text: "Am kalten Morgen sucht Ben die Winterjacke für den Schulweg zur Bushaltestelle. Die blaue Jacke hängt im Keller, die rote Jacke hängt an der Garderobe. Ben zieht die rote Jacke an, weil die blaue Jacke noch nass vom Schnee vom Vortag ist. Mama gibt Ben die Handschuhe aus der Schublade. Der Schal liegt auf dem Bett, den nimmt Ben auch mit. Draussen ist der Boden glatt, deshalb geht Ben langsam zur Bushaltestelle.",
    prompt: "Warum zieht Ben die rote Jacke an?",
    answer: "Weil die blaue Jacke noch nass vom Schnee ist.",
    wrong: [
      "Weil die rote Jacke im Keller hängt.",
      "Weil Mama die rote Jacke in die Schublade gelegt hat.",
      "Weil Ben den Schal nicht findet.",
    ],
  },
  {
    id: "l3-picknick",
    level: 3,
    text: "Die Familie plant ein Picknick am Waldrand hinter dem Dorf. Mama packt Brot und Käse ein, Papa packt die Decke und die Flaschen. Lea soll die Äpfel holen, Jonas soll den Ball aus dem Keller mitnehmen. Als alle am Waldrand ankommen, merkt Jonas, dass der Ball noch im Keller liegt. Die Decke, das Brot und die Äpfel sind da, nur der Ball fehlt. Deshalb spielen Lea und Jonas zuerst Verstecken zwischen den Bäumen und nicht Ball.",
    prompt: "Warum spielen Lea und Jonas zuerst Verstecken?",
    answer: "Weil der Ball noch im Keller liegt.",
    wrong: [
      "Weil die Decke noch zu Hause liegt.",
      "Weil Mama die Äpfel vergessen hat.",
      "Weil Papa die Flaschen im Wald verloren hat.",
    ],
  },
];

function clampLevel(level) {
  return level < 2 ? 1 : level > 2 ? 3 : 2;
}

function sentenceCount(text) {
  return String(text || "")
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

function wordCount(text) {
  return String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function poolFor(level, used) {
  const lv = clampLevel(level);
  const pool = LESEN_PASSAGES.filter((item) => item.level === lv);
  if (!(used instanceof Set) || used.size === 0) return pool;
  const open = pool.filter((item) => !used.has(item.id));
  return open.length ? open : pool;
}

function remember(item, used) {
  if (used instanceof Set && item?.id) used.add(item.id);
}

export function buildLesenTask(item, rng) {
  const labels = rng.shuffle([item.answer, ...item.wrong]);
  const choices = labels.map((label, index) => ({
    id: String.fromCharCode(97 + index),
    label,
  }));
  const answer = choices.find((choice) => choice.label === item.answer)?.id;
  return {
    type: "pick",
    module: "lesen",
    skill: "read-q",
    level: item.level,
    lehrplan: "D.2.C.1",
    passageId: item.id,
    text: item.text,
    prompt: item.prompt,
    choices,
    answer,
  };
}

export function generateLesen(skill, level, rng, opts = {}) {
  const lv = clampLevel(level);
  const used = opts.usedLesen;
  const item = rng.pick(poolFor(lv, used));
  remember(item, used);
  return buildLesenTask(item, rng);
}

export function generateLesenLadder(level, rng, opts = {}) {
  return generateLesen("read-q", clampLevel(level), rng, opts);
}

function blobOf(task) {
  const labels = Array.isArray(task?.choices) ? task.choices.map((choice) => choice.label).join(" ") : "";
  return `${task?.text || ""} ${task?.prompt || ""} ${labels}`;
}

export function validLesen(task) {
  if (!task || task.module !== "lesen") return false;
  const text = String(task.text || "").trim();
  const prompt = String(task.prompt || "").trim();
  if (!text || text.length < LESEN_MIN_CHARS || text.length > LESEN_MAX_CHARS) return false;
  if (!prompt) return false;
  if (!Array.isArray(task.choices) || task.choices.length < 3 || task.choices.length > 4) return false;
  const labels = task.choices.map((choice) => String(choice.label || "").trim());
  if (labels.some((label) => !label)) return false;
  if (new Set(labels).size !== labels.length) return false;
  const ids = task.choices.map((choice) => choice.id);
  if (new Set(ids).size !== ids.length) return false;
  if (!task.choices.some((choice) => choice.id === task.answer)) return false;
  if (/\u00df/.test(blobOf(task))) return false;
  return true;
}

export function lesenStats(item) {
  return {
    sentences: sentenceCount(item.text),
    words: wordCount(item.text),
    chars: String(item.text || "").length,
  };
}

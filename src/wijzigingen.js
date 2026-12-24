// Wat is er nieuw (Bob, vaste werkwijze §6): per versie een korte uitleg in gewone taal. Het scherm (src/bijwerken.js) verschijnt één keer
// vanzelf na een update en opent ook als je op het versienummer rechtsonder tikt.
//
// BIJ ELKE LIVE-ZETTING: zet bovenaan een nieuw blok (de nieuwste staat altijd bovenaan). Korte zinnen, Nederlands op B1, geen vaktaal,
// geen bestandsnamen. `wanneer` = de dag (en eventueel de tijd) zoals in "versie 6-12, 22:07"; `titel` = in een paar woorden wat er nieuw is.
// Het scherm komt vanzelf terug zodra het bovenste blok anders is dan wat iemand al gezien heeft (titel + wanneer). Een kleine reparatie
// zonder iets om te vertellen: geen nieuw blok, dan komt het scherm ook niet.
export const WIJZIGINGEN = [
  { wanneer: "25-12", titel: "Worms-stemmen", punten: [
    "Af en toe roept iemand een kreet uit Worms: bij een cobra, een klap, een plons in de rivier of een mooie vis.",
  ] },
  { wanneer: "18-12", titel: "Lampen op de heli", punten: [
    "De reddingshelikopter heeft nu echte lampen: rood, groen en een witte flitser. 's Nachts schijnt zijn zoeklicht op het water.",
    "In het gastenhuis staat de tv nu met het scherm naar de bank.",
  ] },
  { wanneer: "18-12", titel: "Nieuwe spullen van Paul", punten: [
    "Op de buitentafel liggen een slof en een pakje Marlboro naast een gele asbak. Jan en Nicole bietsen hun sigaretten nu uit dat rode pakje.",
    "Op het gras ligt een tennisbal. Schop hem weg en een teckel rent erachteraan.",
    "Tegen het schuurtje van de ezel staan een riek, een schop, een schep, een hark en een schoffel. Je kunt ze oppakken.",
    "In de keuken staan eieren en jam van Jean en Nicole, in de slaapkamer een rek vol spijkerbroeken. In het gastenhuis staat een oude telefoon.",
    "Ligt er iemand in het zwembad en fluit Bob, dan komt soms een reddingshelikopter boven het bad hangen. Ligt er iemand in de rivier, dan komt soms de reddingsboot van de brandweer.",
  ] },
  { wanneer: "17-12", titel: "Soepeler aan de steiger", punten: [
    "Bij de steigertalk loopt het spel weer soepel. De mensen bewegen precies hetzelfde, maar de telefoon hoeft veel minder te doen.",
  ] },
  { wanneer: "16-12", titel: "Echte meervallen op de LiveScope", punten: [
    "De meervallen op de LiveScope zien eruit als op Bobs scherm: een felle kop en een lange staart.",
    "Ze zwemmen vloeiend: ze draaien in een boog, glijden uit en schieten soms even weg.",
    "Nieuwsgierige meervallen blijven vlak bij je aas hangen.",
    "Bij een aanbeet slaat de vis om zich heen en blijft er een wolk in het water hangen.",
    "Hangt er een meerval aan je lijn, dan komt er soms een tweede achteraan.",
    "Andere vissen zijn alleen vage vlekjes. 's Nachts is het water op het scherm donkerder.",
  ] },
  { wanneer: "16-12", titel: "LiveScope op het hele scherm", punten: [
    "Kijk je alleen naar de LiveScope, dan zijn de stuurknop en de spelknoppen weg. Zo kun je de knoppen van het toestel zelf gebruiken.",
    "Kies je Omlaag of Perspectief, dan draait de transducer aan de stang ook echt mee.",
    "De bodem op de LiveScope is roder en vlekkeriger, zoals op Bobs scherm.",
  ] },
  { wanneer: "16-12", titel: "De meter van Wim", punten: [
    "Speel je Wim, dan laat hij met een knop zien hoe groot die vis was. Soms doen de anderen het na.",
  ] },
  { wanneer: "16-12", titel: "De LiveScope als Bobs Garmin", punten: [
    "Het scherm van de LiveScope werkt nu zoals Bobs Garmin GPSMAP 923, volgens de handleiding.",
    "Tik op het streepje onderin het scherm en dan op Menu. Daar stel je de versterking, het bereik, de kleuren, de sporen, het raster en meer in.",
    "Kies Vooruit, Omlaag of Perspectief (van boven) bij Installatie, Oriëntatie.",
    "Zoom in met twee vingers. Rechtsboven zie je dan het hele beeld klein.",
    "Het beeld is scherper en de vissen zien er rafeliger en echter uit. Je instellingen blijven bewaard.",
  ] },
  { wanneer: "16-12", titel: "Bobs hoodie met capuchon", punten: [
    "Bobs hoodie lijkt nu echt op zijn foto: grijsgroen en ruim, en dicht tot tegen de nek.",
    "De capuchon ligt dik in zijn nek en op zijn rug, en beweegt mee als hij loopt of gooit.",
    "De trekkoorden hangen uit de capuchon over zijn borst.",
  ] },
  { wanneer: "15-12", titel: "Minder haperen", punten: [
    "Het spel doet het zware werk nu tijdens het laden. Daarna hapert het startscherm niet meer en ben je na Start sneller in het spel.",
  ] },
  { wanneer: "14-12", titel: "Meten hoe snel het loopt", punten: [
    "Het spel meet stil hoe snel het loopt, zodat we het beter kunnen maken. Je ziet er niets van.",
  ] },
  { wanneer: "13-12", titel: "Starten en draaien gerepareerd", punten: [
    "Na Start ben je meteen in het spel. Eerst duurde dat soms een minuut.",
    "Het spel hapert niet meer af en toe tijdens het spelen.",
    "Draai je de telefoon, dan vult het spel weer het hele scherm.",
    "Valt er iets in de rivier, dan staat het na een paar tellen weer op zijn plek.",
  ] },
  { wanneer: "13-12", titel: "Nog soepeler en sneller starten", punten: [
    "Bomen en grond die je niet ziet, worden niet meer getekend.",
    "Auto's, de zitmaaier en planten ver weg zijn lichter. Van dichtbij zie je ze zoals altijd.",
    "Het startscherm komt eerder. De kamers van de duiventil en de kerstspullen komen daarna vanzelf.",
  ] },
  { wanneer: "13-12", titel: "Soepeler op de telefoon", punten: [
    "Het spel hoeft per beeld veel minder te tekenen. Op de telefoon loopt het daardoor soepeler.",
    "Wat dichtbij is, ziet er precies hetzelfde uit: even scherp en even mooi.",
    "Spullen binnen in de huizen worden pas getekend als je in de buurt komt.",
    "Planten ver weg zijn lichter gemaakt. Van dichtbij zie je de gewone plant.",
  ] },
  { wanneer: "9-12", titel: "Bob in zijn hoodie", punten: [
    "Bob draagt nu zijn olijfgroene hoodie met rits, zoals op zijn foto met de meerval.",
  ] },
  { wanneer: "9-12", titel: "Lichter voor de telefoon", punten: [
    "De blikjes bij de tent en de lege flesjes op de steiger worden nu in één keer getekend. Dat scheelt rekenwerk, vooral na een lange steigertalk.",
  ] },
  { wanneer: "9-12", titel: "Kerstmuts en lampjes", punten: [
    "De kerstmuts zit nu over het hoofd getrokken, met de punt en het witte bolletje naar achteren.",
    "In de kerstboom branden 90 gekleurde lampjes die om de beurt knipperen.",
  ] },
  { wanneer: "8-12", titel: "Spelen in de keuken", punten: [
    "Doe de koelkast open en pak een biertje. Wim pakt een Fristi. Daarna kun je drinken, proosten en het flesje neerzetten.",
    "Bak een ei: het ei sist in de pan en wordt langzaam gaar. Doe het op een bord en eet het op.",
    "Zet koffie: de mok loopt vol onder het apparaat. Pak de mok en drink.",
    "Bij de afstandsbediening in de woonkamer zet je de tv aan en uit.",
  ] },
  { wanneer: "8-12", titel: "De badkamer en de slaapkamer zoals in het echt", punten: [
    "Het toilet in de hoek is nu een echte badkamer. De deur staat open. Rechts zie je de wasbak met kraan, links de douche met een glazen deur.",
    "Achter de douche staat de wc. Tegenover de deur zit een raam van glas met draad erin.",
    "De slaapkamer heeft geen buitendeur meer, maar een raam.",
  ] },
  { wanneer: "8-12", titel: "Betere kerstmuts en kerstboom", punten: [
    "De kerstmuts heeft nu een punt die naar beneden hangt, met een wit bolletje.",
    "De kerstboom is groen, met een rode slinger en knipperende lampjes.",
    "Ga je naar een andere app, dan stopt het geluid van Peppie meteen (het liedje speelde eerst door).",
    "Het blauwe bootje ligt niet meer onder de buitentafel, maar een stuk verderop naast de struiken.",
    "De stoeltjes, de kratten en de blikjes bier staan nu rondom de karpertent. Tijdens de steigertalk komen er steeds meer lege flesjes bier op de steiger te liggen.",
  ] },
  { wanneer: "7-12", titel: "Cobra's", punten: [
    "Speel je Bob, dan kun je cobra's gooien. Tik op de knop met het vuurwerk (met de controller: R1).",
    "Bob steekt de lont aan, gooit, en bukt met zijn handen voor zijn oren. Dan volgt de knal.",
    "Gooi je er een op de steiger, dan vliegen de stoelen omhoog. Wie vlakbij staat of zit, valt achterover en krabbelt weer op. Niemand raakt gewond.",
  ] },
  { wanneer: "7-12", titel: "Kerst", punten: [
    "Iedereen draagt een kerstmuts.",
    "Op het veld vóór de buitentafel staat een kerstboom met lichtjes.",
    "Langs de muur van het witte huis hangt een groene slinger met gekleurde lampjes.",
  ] },
  { wanneer: "7-12", titel: "Intro", punten: [
    "Op het startscherm speelt het nummer \"Peppi en Kokki\" zodra je het scherm aanraakt. Ga je spelen, dan wordt het zachtjes stil. Ga je terug naar het startscherm, dan speelt het opnieuw.",
  ] },
  { wanneer: "7-12", titel: "De keuken en de slaapkamer van de duiventil", punten: [
    "Door het gangetje loop je nu de keuken in: aanrecht onder het raam, fornuis, koelkast, eettafel met vier stoelen en de buffetkast.",
    "Achter de keuken ligt de slaapkamer, en in de hoek het toilet.",
  ] },
  { wanneer: "7-12", titel: "Reddingsboei", punten: [
    "Gooit Bob vanuit het torentje de reddingsboei, dan loopt het spel gewoon door. Eerst bleef het beeld daar hangen.",
  ] },
  { wanneer: "7-12", titel: "Nicoles worp, kip in het water, nachtvissen", punten: [
    "Nicole slingert een vis met haar schepnet in een echte boog terug de rivier in. Landt hij op het gras, dan raapt ze hem op en brengt hem naar de kant.",
    "Een kip die in paniek van de rand valt, belandt in het water.",
    "'s Nachts in de bellyboat schijnt je hoofdlamp op het water, de Garmin geeft licht, en de meervallen bijten beter.",
  ] },
  { wanneer: "7-12", titel: "Versie en wijzigingen", punten: [
    "Tik op het versienummer rechtsonder op het startscherm: dan zie je wat er nieuw is.",
    "Is er een nieuwe versie, dan zie je een oranje bolletje op de menuknop. Op het startscherm staat dan bovenaan de knop om bij te werken.",
    "Bijwerken gebeurt alleen als jij erop tikt. Je karakter, je spullen en je score blijven bewaard.",
  ] },
  { wanneer: "6-12, 23:41", titel: "De steigers zoals op de foto's", punten: [
    "De middelste steiger heeft nu zilvergrijs, verweerd hout met grijze kuipstoelen, zoals op Wims foto.",
    "De linker steiger heeft een stenen trap naar boven.",
  ] },
  { wanneer: "6-12, 22:07", titel: "Met stoel en al het water in", punten: [
    "Schop tegen een stoel met iemand erop aan de waterkant: stoel en persoon vliegen samen de Lot in. Hij zwemt naar een trapje en klimt eruit.",
    "Zijn stoel drijft weg. Je kunt hem uit het water vissen en terugzetten.",
    "Sta je op uit de steigertalk, dan blijven de anderen zitten en kletsen.",
  ] },
  { wanneer: "6-12, 20:53", titel: "Het zwembad", punten: [
    "Het zwembad heeft kleine blauwe mozaïektegeltjes en een rand van grijze steen.",
    "Er dobbert een thermometer met een wit zeehondje.",
    "De dikke pad loopt door de tuin en springt soms in het bad. Nicole vist hem eruit.",
  ] },
  { wanneer: "6-12, 17:27", titel: "Steigertalk met Jan en Nicole", punten: [
    "Jan en Nicole doen mee aan de steigertalk.",
    "Zit Jan of Nicole er zonder de ander, dan vraagt die steeds een sigaret aan Paul of Dave.",
    "Jan drinkt rode wijn, en veel. Is de fles leeg, dan valt hij van zijn stoel. Nicole drinkt witte wijn.",
    "Af en toe een boer of een scheet.",
  ] },
  { wanneer: "6-12, 17:10", titel: "Dave wakker slaan, door je eigen ogen", punten: [
    "Sla of schop de slaper in de toren: hij schrikt, valt uit bed, moppert en kruipt terug.",
    "Kijk overal door je eigen ogen, binnen en buiten. De knoppen staan rechtsboven.",
    "Je loopt niet meer door het bed en het nachtkastje.",
  ] },
  { wanneer: "6-12, 14:05", titel: "Geen vastloper meer", punten: [
    "Bij de reddingsboei bleef het beeld soms stilstaan. Nu loopt het spel altijd door.",
    "Beeld Laag is lichter voor de telefoon.",
  ] },
  { wanneer: "6-12, 12:59", titel: "De duiventil beneden", punten: [
    "De voordeur zit nu naast de toren. Binnen staan de lamp, de tv, het bankje en de trap naar boven.",
    "Naast de trap gaat een deur naar het gangetje en de achterdeur.",
  ] },
  { wanneer: "6-12, 06:37", titel: "Sneller laden, Nicole en de teckels", punten: [
    "Het spel start veel sneller. Na een update haalt het alleen op wat nieuw is.",
    "Bij Beeld Vanzelf liep het spel soms vast op de iPhone. Dat is opgelost.",
    "Nicole ruimt de hoopjes op met een schep en een poepzakje. De teckels zijn groter.",
    "Het madentafeltje kun je oppakken en ergens anders neerzetten.",
    "Je loopt niet meer door stoelen, kratten, tassen, het stalen bootje en boomstammen.",
  ] },
  { wanneer: "5-12, 17:37", titel: "Kies je karakter", punten: [
    "Kies op het startscherm wie je speelt. Jan en Nicole doen ook mee; Jan rijdt op zijn zitmaaier.",
    "Beeld: Vanzelf, Laag, Gewoon of Hoog, onder het tandwiel rechtsboven.",
    "Rustiger geluid: de kippen en de haan minder vaak.",
    "Bij de steigertalk een klein sprekend kopje rechtsboven.",
  ] },
];

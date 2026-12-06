# Wijzigingen

## 6-12-2026 · Steigertalk met Jan en Nicole

- **Jan en Nicole doen mee aan de steigertalk.** Speel je een van hen, dan kun je met de knop 🍺 bij de rest gaan zitten (zonder hengel).
  Als bewoner komen ze soms ook vanzelf. Met Jan of Nicole erbij staan er vijf stoelen, met allebei zes.
- **Sigaretten bietsen:** zit Jan of Nicole er zonder de ander, dan vraagt die steeds een sigaret aan Paul of Dave. Die gooit het pakje
  Marlboro, er gaat met de lippen een sigaret uit, het pakje gaat terug, opsteken (echte aansteker), roken met af en toe een trek en
  wat rook, en is hij op, dan schiet hij hem weg en vraagt een nieuwe. Zitten ze er allebei, dan vragen ze niets.
- **Wijn:** Jan drinkt rode wijn uit de fles, en veel: elke paar seconden een slok. Is de fles leeg, dan valt hij van zijn stoel: hij
  wankelt, glijdt op zijn kont op de steiger, krabbelt op, pakt geknield een nieuwe fles van naast zijn stoel en gaat weer zitten. De lege
  flessen blijven liggen. Nicole drinkt witte wijn uit een glas; haar fles staat naast haar stoel.
- **Boeren en scheten:** met enige regelmaat, bij wie het doet (Jan het vaakst), met een klein gebaar van het lijf. Stil zodra iemand
  in de chat gaat typen, net als de stemmen.
- Echte modellen (Sketchfab, CC BY) en echte opnames (Freesound, CC0); bronnen in `assets/bronnen.json`. Alle getallen in
  `assets/gedrag.json` (steigertalk).
- Getest met `node tools/talkjn.cjs` (20 controles), `tools/talkgeluid.cjs`, `tools/laadcheck.cjs`, `tools/controllermenu.cjs`;
  schermafbeeldingen op iPhone-formaat met `tools/talkjn-beeld.cjs`.

## 5-12-2026 · Beeld, rustiger geluid, kleine sprekende kop

- **Beeld: Vanzelf** (zoals in Homo game): tandwiel rechtsboven op het startscherm, keuze Vanzelf/Laag/Gewoon/Hoog, standaard Vanzelf.
  Telefoon = Gewoon (zoals altijd), computer = Hoog; loopt het spel 5 tellen te traag, dan een stand lager. Keuze blijft bewaard.
- **Rustiger geluid:** achtergrond zachter; kippen en haan vanzelf alleen af en toe; schoppen en slaan klinken altijd.
- **Sprekende kop:** klein fotootje rechtsboven, alleen tijdens steigertalk; geen verhalen van Jan meer in de chat.

## 5-12-2026 · Kies karakter, Jan en Nicole speelbaar

- **Startscherm:** het karakter dat je speelt staat groot in beeld, met een plaatje van zijn eigen 3D-figuur. Met **Kies karakter**
  open je een paneel met alle karakters; tik op een karakter om hem te kiezen. Werkt ook met een controller (kruis, A, B).
  De sprekende kop bij de stemmen gebruikt dezelfde plaatjes.
- **Jan is speelbaar:** rondlopen, zwemmen en maaien op zijn zitmaaier (een oude Sears-tuintrekker). Waar hij rijdt, wordt het gras
  kort en lichter met maaistrepen; het groeit langzaam weer aan. Echt motorgeluid.
- **Nicole is speelbaar:** de hoopjes van de teckels opruimen, zwemmen, slaan en schoppen.
- Jan en Nicole vissen niet: geen hengels, boten, stoelen met hengel of steigertalk. Speel je een van hen, dan loopt die niet ook
  nog als bewoner rond.
- Steigertalk kent nu ook Jan en Nicole (samen spelen).
- Getest met `node tools/karakter.cjs`, `tools/test.cjs`, `tools/laadcheck.cjs`, `tools/controllermenu.cjs`; schermafbeeldingen met
  `tools/karakterbeeld.cjs`.

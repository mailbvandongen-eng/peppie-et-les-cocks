# Besturing

## Op het scherm (telefoon)
- **Joystick linksonder:** lopen of sturen. Sleep over het beeld om rond te kijken.
- **Grote knop rechtsonder:** de actie van het moment. Het icoon laat zien wat het is: instappen (vlot of boot), werpen, aanslaan (haak), indraaien (rood), proosten, zitten, oppakken, gooien en zo verder.
- **Kleinere knop ernaast:** de tweede actie, zoals uitstappen, proosten, "ga je mee?" of "blijf hier".
- **Vechten:** vuist (slaan), laars (schoppen), hardloper (rennen aan/uit) en bankje (steigertalk).
- **Cobra** (alleen als je Bob speelt): staaf vuurwerk boven de vuist; ook toets C.
- **Meter** (alleen als je Wim speelt): twee handen met een vis, boven de vuist; ook toets M. Wim laat zien hoe groot die vis was; de rest doet het soms na.
- **Linksboven:** menu, chat, dag/nacht. **Rechtsboven in de bellyboat:** weergave hoog (camera), zelf (oog) en scope (sonar).
- Er staat geen tekst op de knoppen (Bob 30-11). De actie staat in `data-t` en `aria-label`, voor de tests en schermlezers.
- Iconen: game-icons.net (CC BY 3.0, Lorc en Delapouite), in `src/iconen.js`.

## Losse controller (`src/controller.js`)
Werkt met elke controller die de browser als "standaard" kent:
- PlayStation (DualShock 4, DualSense)
- Xbox
- controllers die je om je telefoon klemt (Backbone, Razer Kishi, GameSir)
- MFi-controllers op de iPhone, via Bluetooth of USB-C

Zodra je de controller gebruikt, verdwijnen de joystick en de vechtknoppen van het scherm. Tik je op het scherm, dan komen ze terug.

| Knop (PlayStation / Xbox) | Wat het doet |
|---|---|
| Linkerstick | lopen, varen, sturen |
| Rechterstick | rondkijken; in de bellyboat met scope: de sonar draaien |
| ✕ / A | de actie van het moment (grote knop) |
| ○ / B | de tweede actie (kleine knop) |
| □ / X | slaan |
| △ / Y | schoppen |
| R2 / RT (vasthouden) | indraaien (de rode knop) |
| R1 / RB, ↑ | aas omhoog; als Bob bij vrij rondlopen (R1): een cobra gooien |
| L1 / LB, ↓ | aas omlaag; als Wim bij vrij rondlopen of de steigertalk (L1): de meter |
| L2 / LT of L3 (vasthouden) | rennen |
| ← / → | slip losser / vaster |
| Share / View | weergave wisselen (hoog, zelf, scope) |
| Options / Menu | naar het menu |
| PS-knop / touchpad | steigertalk |
| R3 | camera recht zetten |

Een nieuw merk dat niet als "standaard" wordt herkend, krijgt een eigen indeling in `maakController`, op basis van `gamepad.id`.

// De karakters die je kunt spelen (Bob 5-12: "Kies karakter"). Nieuwe karakters komen hier bij: naam (= het model assets/mensen/<naam>.glb
// en het plaatje assets/karakter/<naam>.png, gemaakt met node tools/karakterportret.cjs) en titel (zoals hij in het menu heet).
// visser: vist en heeft een bellyboat (de vier Cocks). Jan maait het gras op de zitmaaier; Nicole ruimt de stront van de Pleurisbeesten op.
// talk: doet mee aan de steigertalk zonder te vissen (Bob 5-12: Jan met rode wijn, Nicole met witte wijn, en ze bietsen sigaretten; src/rookwijn.js).
export const KARAKTERS = [
  { naam: "paul", titel: "Paul", visser: true },
  { naam: "dave", titel: "Dave", visser: true },
  { naam: "bob", titel: "Bob", visser: true },
  { naam: "wim", titel: "Wim", visser: true },
  { naam: "jan", titel: "Jan", bewoner: true, maait: true, talk: true },
  { naam: "nicole", titel: "Nicole", bewoner: true, ruimt: true, talk: true },
];
export const karakter = (naam) => KARAKTERS.find((k) => k.naam === naam) ?? null;
/** Mag dit karakter aan de steigertalk (de knop 🍺)? De vissers, en Jan en Nicole (Bob 5-12). */
export const magTalk = (naam) => !!(karakter(naam)?.visser || karakter(naam)?.talk);
/** Een bekende naam, anders Paul (ook voor een oude of kapotte waarde in localStorage). */
export const geldig = (naam) => (karakter(naam) ? naam : "paul");
export const plaatje = (naam) => (window.vv ?? ((a) => a))(`assets/karakter/${naam}.png?v=${window.VERSIE ?? ""}`);   // window.vv (src/opstart.js): het eigen kenmerk van het bestand

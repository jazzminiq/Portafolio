import { language } from "./data";
export type Sheet = "index" | "profile" | "work" | "contact" | "career";
export type Lang = keyof typeof language;
export type Chapter = {
  art: string;
  place: string;
  heading: string;
  body: string;
  action: string;
  sheet: Sheet;
  project?: number;
  focus: number;
  right?: boolean;
};

export function chapters(lang: Lang): Chapter[] {
  const en = lang === "en",
    l = language[lang];
  return [
    {
      art: "valle-de-mala",
      place: l.chapter + " · " + l.date,
      heading: l.headline,
      body: l.story,
      action: l.about,
      sheet: "profile",
      focus: 60,
    },
    {
      art: "studio",
      place: en ? "I · Barcelona, 1920s" : "I · Barcelona, años 20",
      heading: en ? "Where words begin" : "El origen de las palabras",
      body: en
        ? "An old photograph takes me back to a writer’s desk. I studied communications in Lima, where I learned how much a good question can change a story."
        : "Una fotografía me lleva al escritorio de un escritor. En la Universidad de Lima estudié Comunicación y aprendí cuánto puede cambiar una historia con una buena pregunta.",
      action: en ? "My education" : "Mi formación",
      sheet: "career",
      focus: 74,
    },
    {
      art: "santa",
      place: en
        ? "II · Santa Anna, late 1940s"
        : "II · Santa Anna, finales de los 40",
      heading: en ? "Stories that connect us" : "Historias que nos conectan",
      body: en
        ? "In the Sempere bookshop window I see three chapters of my career. I listened to teams at HAUG, shaped the employee experience at Secure Soft and now lead internal communications at Canvia."
        : "En la vitrina de los Sempere reconozco tres etapas. En HAUG escuché a los equipos, en Secure Soft diseñé la propuesta de valor al colaborador y en Canvia coordino la comunicación interna.",
      action: en ? "Explore my career" : "Ver trayectoria",
      sheet: "career",
      right: true,
      focus: 28,
    },
    {
      art: "city",
      place: "III · Barcelona, 1957",
      heading: en ? "Threads of memory" : "Los hilos de la memoria",
      body: en
        ? "Each lit window stands for one of the 40 culture ambassadors in the network I built at Canvia. They bring their teams’ feedback into a change affecting over 1,300 people."
        : "Cada ventana se enciende por uno de los 40 embajadores de la red que creé en Canvia. Sus equipos aportan ideas a un cambio que alcanza a más de 1.300 personas.",
      action: en ? "Forty voices" : "Cuarenta voces",
      sheet: "work",
      project: 1,
      focus: 69,
    },
    {
      art: "archives",
      place: en
        ? "IV · Barcelona, late 1950s"
        : "IV · Barcelona, finales de los 50",
      heading: en
        ? "A labyrinth of experiences"
        : "El laberinto de las experiencias",
      body: en
        ? "Beyond the door lies the Cemetery of Forgotten Books. Each volume holds a question from my work. How do people experience change? Where does a service let them down?"
        : "Tras la puerta está el Cementerio de los Libros Olvidados. Cada libro guarda una pregunta de mi trabajo. ¿Cómo se vive un cambio? ¿En qué punto deja de funcionar un servicio?",
      action: en ? "Explore seven projects" : "Explorar siete proyectos",
      sheet: "work",
      right: true,
      focus: 30,
    },
    {
      art: "future",
      place: en ? "V · Barcelona, today" : "V · Barcelona, hoy",
      heading: en ? "The city of tomorrow" : "La ciudad del mañana",
      body: en
        ? "The ink turns into data. At Canvia I introduced generative AI into our communications workflows. We cut our operational workload by 50%."
        : "La tinta se convierte en datos. En Canvia incorporé IA generativa a las campañas y los procesos de comunicación. Así redujimos un 50 % la carga operativa del área.",
      action: en ? "Time reclaimed" : "El tiempo recuperado",
      sheet: "work",
      project: 2,
      focus: 73,
    },
    {
      art: "sunrise",
      place: en ? "Epilogue · Daybreak" : "Epílogo · Amanecer",
      heading: l.invitation,
      body: en
        ? "I reach the blank pages just as daylight fills the room. What would you like to change about the way your team works?"
        : "Llego a las páginas en blanco cuando amanece. ¿Qué te gustaría cambiar en la forma en que trabaja tu equipo?",
      action: en ? "Get in touch" : "Conversemos",
      sheet: "contact",
      right: true,
      focus: 22,
    },
  ];
}

export const career = {
  es: [
    [
      "Universidad de Lima",
      "Licenciatura en Ciencias de la Comunicación. Más adelante estudié experiencia de usuario en Centrum PUCP, gestión estratégica de IA en USIL y diseño estratégico en Colectivo 23.",
    ],
    [
      "HAUG",
      "Diseñé encuestas de clima y cultura y creé una red de embajadores internos.",
    ],
    [
      "Secure Soft",
      "Desarrollé la propuesta de valor al colaborador y facilité talleres de Management 3.0.",
    ],
    [
      "Canvia",
      "Coordino la comunicación interna y lidero iniciativas de cultura y adopción alineadas con los objetivos del negocio.",
    ],
  ],
  en: [
    [
      "Universidad de Lima",
      "I earned a degree in Communications and went on to study UX at Centrum PUCP, AI strategy at USIL and strategic design at Colectivo 23.",
    ],
    [
      "HAUG",
      "I designed workplace culture surveys and built a network of internal ambassadors.",
    ],
    [
      "Secure Soft",
      "I developed the employee value proposition and facilitated Management 3.0 workshops.",
    ],
    [
      "Canvia",
      "I coordinate internal communications and lead culture and adoption initiatives aligned with business goals.",
    ],
  ],
};

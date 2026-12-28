import { language } from "./data";
export type Sheet = "index" | "profile" | "work" | "contact" | "career" | "experience";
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
      place: "I · Universidad de Lima",
      heading: en ? "Why I chose communications" : "Cómo elegí Comunicación",
      body: en
        ? "I chose to study communications at the University of Lima because I loved writing and wanted to become a screenwriter. A course on internal communication audits led me to specialize in corporate communications.\n\nI earned my professional degree with outstanding marks for a communications plan focused on emotional support and disconnecting from work digitally during the pandemic."
        : "Entré a Comunicación en la Universidad de Lima porque me gustaba escribir y quería ser guionista de cine. Un curso de Auditoría en Comunicación Interna me llevó a especializarme en Comunicación Corporativa.\n\nObtuve mi licenciatura con una calificación sobresaliente por un plan de comunicación centrado en la contención emocional y la desconexión digital durante la pandemia.",
      action: en ? "My education" : "Mi formación",
      sheet: "career",
      focus: 74,
    },
    {
      art: "santa",
      place: "II · Lima",
      heading: en ? "Professional experience" : "Experiencia profesional",
      body: en
        ? "My first job started with a bus ride to Haug’s site in Lurín. There I learned to communicate with both shop-floor and office teams, and worked with local communities. Lurín was the first stop on my career journey."
        : "Un bus rumbo a Lurín me llevaba a mi primer trabajo en Haug. Allí aprendí a comunicarme con equipos de planta y de oficina, y trabajé con las comunidades de la zona. Esa fue la primera parada de mi trayectoria.",
      action: en ? "Explore my experience" : "Ver mi trayectoria",
      sheet: "experience",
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

type EducationEntry = [
  program: string,
  institution: string,
  year: string,
];

export const education: Record<Lang, EducationEntry[]> = {
  es: [
    ["Licenciada en Ciencias de la Comunicación", "Universidad de Lima", "2011–2016"],
    ["PEA en Gestión Estratégica de la Comunicación Corporativa", "Universidad de Lima", "2019–2020"],
    ["Especialización en User Experience", "Centrum PUCP", "2020"],
    ["Management 3.0", "Centrum PUCP", "2023"],
    ["P.E. en Gestión Estratégica de la Inteligencia Artificial", "USIL", "2024"],
    ["Strategic & Business Design 2026", "Colectivo 23", "2026"],
    ["Especialización en Cultura y Comunicación Interna en la Estrategia Corporativa", "Universidad de Lima", "2026"],
    ["Web Development Fundamentals: HTML, CSS y JavaScript", "Universidad de Michigan", "2026"],
  ],
  en: [
    ["Degree in Communication Sciences", "Universidad de Lima", "2011–2016"],
    ["Program in Strategic Management of Corporate Communication", "Universidad de Lima", "2019–2020"],
    ["Specialization in User Experience", "Centrum PUCP", "2020"],
    ["Management 3.0", "Centrum PUCP", "2023"],
    ["Program in Strategic Management of Artificial Intelligence", "USIL", "2024"],
    ["Strategic & Business Design 2026", "Colectivo 23", "2026"],
    ["Specialization in Culture and Internal Communication in Corporate Strategy", "Universidad de Lima", "2026"],
    ["Web Development Fundamentals: HTML, CSS and JavaScript", "University of Michigan", "2026"],
  ],
};

type ExperienceEntry = {
  company: string;
  role: string;
  highlights: string[];
};

export const experience: Record<Lang, ExperienceEntry[]> = {
  es: [
    {
      company: "Haug · 2016",
      role: "Practicante profesional de Comunicación Interna",
      highlights: [
        "Preparé un boletín impreso para 1.000 colaboradores y participé en campañas de comunicación para eventos de responsabilidad social.",
        "Organicé el primer comité de Corresponsales de la Comunicación, un grupo interno para reforzar la cultura en el área administrativa.",
      ],
    },
    {
      company: "Secure Soft",
      role: "Analista de Comunicación Interna",
      highlights: [
        "Lideré los eventos anuales de Secure Soft y Gtd para un total de 500 personas. Organicé la presentación de resultados en el cine de El Polo, conducida por Damián y el Toyo, y un evento de integración de equipos y reconocimientos.",
        "Ejecuté una campaña interna para dar a conocer a los colaboradores de Secure Soft la propuesta de valor de Gtd, su empresa matriz.",
        "Facilité un taller de Management 3.0 para el equipo de Gestión Humana.",
      ],
    },
    {
      company: "Canvia · 2024–actualidad",
      role: "Analista Senior de Comunicación Interna → Coordinadora de Comunicación Interna",
      highlights: [
        "Facilité la cocreación de la nueva propuesta de valor al empleado con líderes y preparé su campaña interna de lanzamiento.",
        "Participé en el rediseño de Kanvi Bot como servicio de autoservicio con IA generativa.",
        "Lideré la Semana DEI y participé en las iniciativas Mujeres en STEM y Values Day.",
        "Diseñé y lidero una red de 40 embajadores de cultura para impulsar la adopción de iniciativas y recoger comentarios de los equipos.",
        "Incorporé IA generativa en campañas y procesos de comunicación interna, lo que redujo un 50 % la carga operativa del área.",
      ],
    },
  ],
  en: [
    {
      company: "Haug · 2016",
      role: "Internal Communications Intern",
      highlights: [
        "I produced a print newsletter for 1,000 employees and supported communications campaigns for corporate social responsibility events.",
        "I organized the first Communications Correspondents committee, an internal group that helped strengthen workplace culture in the administrative team.",
      ],
    },
    {
      company: "Secure Soft",
      role: "Internal Communications Analyst",
      highlights: [
        "I led annual events for 500 people across Secure Soft and Gtd, including a business results event at the El Polo cinema hosted by Damián y el Toyo, and a team-building and recognition event.",
        "I ran an internal campaign to introduce the value proposition of Gtd, Secure Soft’s parent company, to Secure Soft employees.",
        "I facilitated a Management 3.0 workshop for the HR team.",
      ],
    },
    {
      company: "Canvia · 2024–present",
      role: "Senior Internal Communications Analyst → Internal Communications Coordinator",
      highlights: [
        "I facilitated workshops with leaders to co-create the new employee value proposition and prepared its internal launch campaign.",
        "I helped redesign Kanvi Bot as an employee self-service tool powered by generative AI.",
        "I led DEI Week and contributed to the Women in STEM and Values Day initiatives.",
        "I built and lead a network of 40 culture ambassadors to support adoption of new initiatives and gather feedback from teams.",
        "I introduced generative AI into campaigns and internal communications workflows, reducing the team's operational workload by 50%.",
      ],
    },
  ],
};

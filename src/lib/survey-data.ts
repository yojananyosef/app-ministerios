import type { DemographicQuestion, Ministry, SurveyQuestion } from "@/lib/types";

export const MINISTRIES: Ministry[] = [
  {
    id: "aproas",
    name: "Aproas",
    username: "aproas",
    sharedPassword: "aproas123",
    leaderPin: "9090",
    leaderDetailedEnabled: false,
  },
  {
    id: "manos-obra",
    name: "Manos a la Obra",
    username: "manosalaobra",
    sharedPassword: "manos123",
    leaderPin: "8080",
    leaderDetailedEnabled: false,
  },
  {
    id: "mapu",
    name: "Mapu",
    username: "mapu",
    sharedPassword: "mapu123",
    leaderPin: "7070",
    leaderDetailedEnabled: false,
  },
  {
    id: "aromos",
    name: "Aromos",
    username: "aromos",
    sharedPassword: "aromos123",
    leaderPin: "6060",
    leaderDetailedEnabled: false,
  },
  {
    id: "consultorio-biblico",
    name: "Consultorio Biblico",
    username: "consultoriobiblico",
    sharedPassword: "cb123",
    leaderPin: "5050",
    leaderDetailedEnabled: false,
  },
  {
    id: "puma",
    name: "Puma",
    username: "puma",
    sharedPassword: "puma123",
    leaderPin: "4040",
    leaderDetailedEnabled: false,
  },
];

export const DEMOGRAPHIC_QUESTIONS: DemographicQuestion[] = [
  {
    id: "tiempo-ministerio",
    label: "¿Cuánto tiempo tiene tu ministerio?",
    options: ["Meses", "1 - 3 años", "4 - 6 años", "7 o más años"],
  },
  {
    id: "tu-tiempo-en-ministerio",
    label: "¿Cuánto tiempo tienes tú en este ministerio?",
    options: ["Soy el/la fundador/a", "Meses", "1 - 3 años", "4 - 6 años", "7 o más años"],
  },
  {
    id: "realizacion-ministerio",
    label: "¿Te sientes completamente realizado/a con lo que tu ministerio es, hace y representa para la obra laico misionera de la IASD?",
    options: ["Si", "No", "Tal vez", "Prefiero no responder"],
  },
  {
    id: "desistir-ministerio",
    label: "En algún momento de tu experiencia, ¿has pensado en desistir de este ministerio?",
    options: ["Si", "No", "Tal vez", "Prefiero no responder"],
  },
  {
    id: "conocimiento-ministerio",
    label: "¿Crees que tu ministerio es suficientemente conocido por la hermandad adventista al punto de lograr influir en la multiplicación de ministerios laicos?",
    options: ["Sí", "No", "Tal vez", "Prefiero no responder"],
  },
];

export const FE_STUDY_QUESTIONS: DemographicQuestion[] = [
  {
    id: "fe-1",
    label:
      "Segun tu comprension, cual de estas alternativas describe mejor que es FE Chile?",
    options: [
      "A) Es un ministerio que busca hacer redes con otros ministerios a fin de avanzar con la obra misionera de la IASD.",
      "B) Es una organizacion disidente que trabaja en funcion de atraer miembros adventistas a su proyecto y hacerse conocida nacionalmente.",
      "C) Se trata de un movimiento misionero que busca involucrar a emprendedores con sus recursos en proyectos diversos.",
      "D) Se trata de una agrupacion de laicos liberales que buscan fortalecer la obra laica de la IASD apoyando proyectos y ministerios sociales; e incentivando a los emprendedores, empresarios y profesionales adventistas a tener la mision como su estilo de vida.",
    ],
  },
  {
    id: "fe-2",
    label:
      "Segun tu comprension, cual de estas alternativas describe correctamente lo que FE representa para la IASD?",
    options: [
      "A) FE representa la obra laico-misionera de la IASD, dando a conocer el impacto evangelistico que los dones, talentos, recursos y tiempo de cada miembro adventista pueden llegar a alcanzar una vez que sean implicados a la mision que Cristo nos confio.",
      "B) FE representa el grupo de profesionales adventistas que desean formar redes que expandan sus negocios en el medio adventista.",
      "C) FE no tiene una representacion relevante para la IASD actualmente.",
      "D) FE representa un ministerio de la organizacion que busca maneras de conseguir recursos para los proyectos que conoce.",
    ],
  },
  {
    id: "fe-3",
    label: "Segun tu comprension, que significa ser un Ministerio de FE?",
    options: [
      "A) Significa recibir apoyo economico para solventar necesidades del ministerio.",
      "B) Significa desarrollarse bajo criterios y reglamentos dictados por FE para la ejecucion de proyectos misioneros.",
      "C) Significa trabajar en unidad de proposito, aunque con diferentes iniciativas misioneras, con el objetivo de inspirar e impulsar a los miembros adventistas a vivir la mision en su dia a dia.",
      "D) La verdad es que aun no comprendo lo que conforma hacer parte de FE con mi ministerio.",
    ],
  },
  {
    id: "fe-4",
    label:
      "Segun tu comprension, como FE logra contribuir con los ministerios de apoyo de la IASD?",
    options: [
      "A) FE los hace visibles desde sus redes sociales para que los ministerios sean mas conocidos.",
      "B) FE visibiliza a los ministerios difundiendo sus proyectos y testimonios, creando redes de apoyo con otros ministerios, orientando y capacitando en diferentes areas de desarrollo, recaudando fondos en instancias especificas en las que profesionales y emprendedores adventistas deciden contribuir con sus iniciativas misioneras.",
      "C) Consiguiendo recursos para mantener a los ministerios activos en la mision.",
      "D) Ayudando a los ministerios a formalizarse y crear su persona juridica para desarrollar proyectos confiables.",
    ],
  },
  {
    id: "fe-5",
    label:
      "En tu comprension, con que fundamentos FE se desarrolla y busca involucrarse con los miembros adventistas laicos?",
    options: [
      "A) FE se desarrolla conforme lo oriente la Union Chilena desde cada campo y sus necesidades locales.",
      "B) FE se fundamenta en un ideal misionero de multiplicar y ejecutar proyectos adventistas.",
      "C) FE se rige por principios de unidad, fidelidad y mision, resguardando estatutos legales que son reconocidos por la Division Sur Americana y de esta manera busca apoyar a la IASD con el total involucramiento de los laicos adventistas en la mision de manera continua, permanente y alineados a los principios y creencias biblicos.",
      "D) FE se desarrolla de acuerdo con lo que dicten sus fundadores.",
    ],
  },
];

export const SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: "ministerio-1",
    dimension: "ministerio",
    orderInDimension: 1,
    text: "Entiendo como ministerio aquellas actividades que realizamos junto a la iglesia anualmente, como impacto esperanza, evangelismo, grupos pequeños, etc.",
    reverseScored: false,
  },
  {
    id: "ministerio-2",
    dimension: "ministerio",
    orderInDimension: 2,
    text: "Tengo cargos en la iglesia que asisto y este es el ministerio del cual entiendo que Dios quiere que realicemos.",
    reverseScored: false,
  },
  {
    id: "ministerio-3",
    dimension: "ministerio",
    orderInDimension: 3,
    text: "Entiendo como ministerio aquellas diversas iniciativas de exponer el evangelio a diferentes públicos, de forma constante y permanente en el tiempo.",
    reverseScored: false,
  },
  {
    id: "ministerio-4",
    dimension: "ministerio",
    orderInDimension: 4,
    text: "Entiendo que un ministerio de apoyo es una extensión misionera de la iglesia adventista, liderado por laicos intencionados en alcanzar personas para Cristo.",
    reverseScored: false,
  },
  {
    id: "ministerio-5",
    dimension: "ministerio",
    orderInDimension: 5,
    text: "Mi ministerio trabaja en función de apoyar a la IASD con estrategias misioneras que favorecen el alcance de personas para la iglesia y para el reino de Dios.",
    reverseScored: false,
  },
  {
    id: "ministerio-6",
    dimension: "ministerio",
    orderInDimension: 6,
    text: "Un ministerio de apoyo depende menos de la cantidad de sus miembros que de la dependencia y fidelidad de estos a Dios.",
    reverseScored: false,
  },
  {
    id: "mision-1",
    dimension: "mision",
    orderInDimension: 1,
    text: "Mi ministerio cuenta con proyectos sociales cuyo principal fin es llegar a las personas con un estudio bíblico.",
    reverseScored: false,
  },
  {
    id: "mision-2",
    dimension: "mision",
    orderInDimension: 2,
    text: "A lo largo del año en mi ministerio desarrollamos instancias de estudios bíblicos a las personas que alcanzamos con las acciones sociales que realizamos.",
    reverseScored: false,
  },
  {
    id: "mision-3",
    dimension: "mision",
    orderInDimension: 3,
    text: "Cada año al menos 1 persona es bautizada como resultado de nuestros esfuerzos e iniciativas como ministerio.",
    reverseScored: false,
  },
  {
    id: "mision-4",
    dimension: "mision",
    orderInDimension: 4,
    text: "Tenemos dificultades para concretar estudios bíblicos y bautismos en las actividades que realizamos.",
    reverseScored: true,
  },
  {
    id: "mision-5",
    dimension: "mision",
    orderInDimension: 5,
    text: "En realidad, llegar a estudios bíblicos es la parte que corresponde a la iglesia mientras que, como ministerio, somos un puente para llegar a la gente.",
    reverseScored: true,
  },
  {
    id: "mision-6",
    dimension: "mision",
    orderInDimension: 6,
    text: "Mis colegas de trabajo y amigos seculares también forman parte del blanco misionero que mi ministerio visualiza como objetivo fundamental, lo veo plasmado en los resultados de nuestras actividades.",
    reverseScored: false,
  },
  {
    id: "gestion-1",
    dimension: "gestion",
    orderInDimension: 1,
    text: "Mi ministerio subsiste únicamente por medios propios, ya sea por mensualidades de los miembros o estrategias de sustentabilidad que creamos.",
    reverseScored: false,
  },
  {
    id: "gestion-2",
    dimension: "gestion",
    orderInDimension: 2,
    text: "Recorremos a la unión, asociación/misión a fin de conseguir recursos que apoyen el desarrollo de nuestras actividades y proyectos.",
    reverseScored: false,
  },
  {
    id: "gestion-3",
    dimension: "gestion",
    orderInDimension: 3,
    text: "El liderazgo de mi ministerio ha ejercido una influencia discipuladora de forma que otros miembros están bien preparados para dirigir nuestras actividades y asegurar nuestro mantenimiento.",
    reverseScored: false,
  },
  {
    id: "gestion-4",
    dimension: "gestion",
    orderInDimension: 4,
    text: "Mi ministerio está organizado de una forma que asegura la claridad de rol en su gestión y en su enfoque misionero, de tal manera que todos los involucrados son capaces de responder sobre nuestra misión, visión y objetivos.",
    reverseScored: false,
  },
  {
    id: "gestion-5",
    dimension: "gestion",
    orderInDimension: 5,
    text: "Cuesta trabajo organizar mi ministerio de manera que nuestro crecimiento se vea progresivo ya sea en alcance, en recursos y/o proyectos.",
    reverseScored: true,
  },
  {
    id: "gestion-6",
    dimension: "gestion",
    orderInDimension: 6,
    text: "La organización de nuestras actividades se planifica y se ejecuta dentro de plazos previamente establecidos, atendiendo con precisión las necesidades de las personas y/o iglesias.",
    reverseScored: false,
  },
  {
    id: "espiritualidad-1",
    dimension: "espiritualidad",
    orderInDimension: 1,
    text: "Contamos con un grupo de oración intercesora que se dedica a la oración por nuestras actividades, personas alcanzadas, miembros del ministerio y planes a corto o largo plazo.",
    reverseScored: false,
  },
  {
    id: "espiritualidad-2",
    dimension: "espiritualidad",
    orderInDimension: 2,
    text: "Contamos con una especie de capellanía que vela por el apoyo espiritual de los involucrados con el ministerio, incentivando la intimidad y dependencia de Dios.",
    reverseScored: false,
  },
  {
    id: "espiritualidad-3",
    dimension: "espiritualidad",
    orderInDimension: 3,
    text: "Es debidamente claro que los logros de mi ministerio están asociados a mi/nuestra fidelidad a Dios.",
    reverseScored: false,
  },
  {
    id: "espiritualidad-4",
    dimension: "espiritualidad",
    orderInDimension: 4,
    text: "Los miembros de mi ministerio y yo necesitamos apoyo espiritual externo para seguir adelante.",
    reverseScored: true,
  },
  {
    id: "espiritualidad-5",
    dimension: "espiritualidad",
    orderInDimension: 5,
    text: "Realizamos actividades y creamos instancias internas de enriquecimiento espiritual para fortalecer e inspirar nuestros miembros a permanecer en Cristo.",
    reverseScored: false,
  },
  {
    id: "espiritualidad-6",
    dimension: "espiritualidad",
    orderInDimension: 6,
    text: "Participamos de las jornadas espirituales realizadas por FE, entendiendo que son instancias importantes para animarnos mutuamente en la constante relación con Dios.",
    reverseScored: false,
  },
];
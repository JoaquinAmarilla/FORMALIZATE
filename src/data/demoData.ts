import type { Opportunity, ProfessionalProfile } from "../domain/types";

export const demoProfile: ProfessionalProfile = {
  id: "demo-worker",
  fullName: "Alex Fernández",
  headline: "Albañil · Mantenimiento y terminaciones",
  location: "Buenos Aires, Argentina",
  bio: "Trabajador independiente con experiencia en obras, mantenimiento y terminaciones. Mi perfil reúne trabajos realizados, habilidades y referencias.",
  roles: ["worker", "contractor"],
  phone: "+5491100000000",
  skills: [
    { id: "s1", name: "Mampostería", level: "Avanzado", evidence: "supported" },
    { id: "s2", name: "Preparación de mezclas", level: "Avanzado", evidence: "declared" },
    { id: "s3", name: "Revoques", level: "Intermedio", evidence: "declared" },
    { id: "s4", name: "Impermeabilización", level: "Intermedio", evidence: "certified" }
  ],
  experiences: [
    { id: "e1", role: "Oficial albañil", organization: "Obras particulares", description: "Ejecución de mampostería, revoques y reparaciones.", period: "2022 – Actualidad" },
    { id: "e2", role: "Ayudante de obra", organization: "Equipo independiente", description: "Preparación de materiales, tareas generales y terminaciones.", period: "2020 – 2022" }
  ],
  activity: [
    { id: "a1", description: "Reparación y terminación de pared interior.", mediaLabel: "2 fotos del trabajo", createdAt: "Hace 2 días" },
    { id: "a2", description: "Trabajo de impermeabilización en terraza.", mediaLabel: "Video del proceso", createdAt: "Hace 1 semana" }
  ],
  references: [
    { id: "r1", authorName: "María G.", relationship: "Cliente particular", message: "Cumplió con los plazos acordados y realizó un trabajo prolijo.", status: "accepted", publicProfileAccepted: true },
    { id: "r2", authorName: "Carlos P.", relationship: "Encargado de obra", message: "Responsable y buen compañero de equipo.", status: "pending", publicProfileAccepted: false }
  ]
};

export const demoOpportunities: Opportunity[] = [
  {
    id: "o1", type: "employment", title: "Oficial albañil para obra residencial",
    description: "Incorporación para tareas de mampostería, revoques y terminaciones. Jornada completa.",
    location: "Villa Devoto, CABA", skills: ["Mampostería", "Revoques"], peopleNeeded: 2,
    publisher: "Constructora Norte", contactPhone: "+5491100000000"
  },
  {
    id: "o2", type: "service", title: "Reparación de humedad y pintura",
    description: "Trabajo puntual en vivienda. Se solicita experiencia demostrable y disponibilidad esta semana.",
    location: "Almagro, CABA", skills: ["Impermeabilización", "Pintura"], peopleNeeded: 1,
    publisher: "Consorcio Independencia", priceMode: "quote", contactPhone: "+5491100000000"
  },
  {
    id: "o3", type: "service", title: "Colocación de cerámicos en cocina",
    description: "Servicio de colocación. Precio de referencia publicado; materiales a conversar.",
    location: "Lanús, Buenos Aires", skills: ["Revestimientos"], peopleNeeded: 1,
    publisher: "Particular", priceMode: "public", publicPrice: "$180.000", contactPhone: "+5491100000000"
  }
];

 
export const demoCandidates: ProfessionalProfile[] = [
  demoProfile,
  {
    ...demoProfile,
    id: "demo-candidate-2",
    fullName: "Lucía Benítez",
    headline: "Electricista · Instalaciones domiciliarias",
    location: "Avellaneda, Buenos Aires",
    bio: "Instaladora independiente. Experiencia en mantenimiento eléctrico domiciliario y resolución de fallas.",
    phone: "+5491100000000",
    skills: [
      { id: "l1", name: "Instalaciones eléctricas", level: "Avanzado", evidence: "supported" },
      { id: "l2", name: "Tableros eléctricos", level: "Intermedio", evidence: "declared" },
      { id: "l3", name: "Mantenimiento", level: "Avanzado", evidence: "certified" }
    ],
    experiences: [
      { id: "le1", role: "Electricista independiente", organization: "Servicios particulares", description: "Instalaciones, mantenimiento y diagnóstico de fallas.", period: "2021 – Actualidad" }
    ],
    references: [
      { id: "lr1", authorName: "Consorcio Mitre", relationship: "Cliente", message: "Trabajo responsable y cumplimiento de lo acordado.", status: "accepted", publicProfileAccepted: true }
    ]
  },
  {
    ...demoProfile,
    id: "demo-candidate-3",
    fullName: "Diego Sosa",
    headline: "Pintor · Terminaciones de obra",
    location: "San Martín, Buenos Aires",
    bio: "Pintura interior y exterior, preparación de superficies y terminaciones.",
    phone: "+5491100000000",
    skills: [
      { id: "d1", name: "Pintura", level: "Avanzado", evidence: "supported" },
      { id: "d2", name: "Preparación de superficies", level: "Avanzado", evidence: "declared" },
      { id: "d3", name: "Reparaciones", level: "Intermedio", evidence: "declared" }
    ],
    experiences: [
      { id: "de1", role: "Pintor independiente", organization: "Clientes particulares", description: "Pintura y terminaciones en viviendas y locales.", period: "2019 – Actualidad" }
    ],
    references: []
  }
];

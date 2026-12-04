"use strict";

/**
 * Berlin landscape — one list for the map and the assistant connector.
 *
 * Edit an org here. Logo: src/assets/berlin-landscape/logos/<id>.webp
 * (round, 200×200). tags are "science", "safety", and "frontier".
 * outskirts: true keeps a place on the map without setting the first view.
 * The page imports this through berlinLandscape.ts.
 */

const LANDSCAPE_AREAS = [
  // pin: a real cluster, or a campus worth naming. Sparse Kieze stay unlabeled.
  { name: "Mitte", lat: 52.5215, lng: 13.4005, pin: true, tone: "mitte" },
  { name: "Charlottenburg", lat: 52.5085, lng: 13.3050, pin: true, tone: "charlottenburg" },
  { name: "Kreuzberg", lat: 52.4960, lng: 13.4030, pin: true, tone: "kreuzberg" },
  { name: "Friedrichshain", lat: 52.5145, lng: 13.4520 },
  { name: "Prenzlauer Berg", lat: 52.5440, lng: 13.4230 },
  { name: "Treptow", lat: 52.4885, lng: 13.4620, pin: true, tone: "treptow" },
  { name: "Moabit", lat: 52.5290, lng: 13.3400 },
  { name: "Wedding", lat: 52.5500, lng: 13.3600, pin: true, tone: "wedding" },
  { name: "Dahlem", lat: 52.4580, lng: 13.2900, pin: true, tone: "dahlem", outskirts: true },
  { name: "Adlershof", lat: 52.4350, lng: 13.5400, pin: true, tone: "adlershof", outskirts: true },
  { name: "Potsdam", lat: 52.3990, lng: 13.1150, pin: true, tone: "potsdam", outskirts: true },
];

const LANDSCAPE_ORGS = [
  {
    id: "foresight",
    name: "Foresight Institute – Berlin Node",
    blurb: "Grants, compute and desks for AI-for-science and AI safety researchers. The Berlin Node opened at CIC in 2026.",
    tags: [
      "science",
      "safety",
      "frontier"
    ],
    address: "CIC Berlin, Lohmühlenstraße 65, 12435 Berlin",
    lat: 52.49439,
    lng: 13.44633,
    website: "https://foresight.org",
    outskirts: false
  },
  {
    id: "aethos",
    name: "Æthos",
    blurb: "Responsible-AI foundation hosting the AI safety coworking space and policy panels at CIC.",
    tags: [
      "safety"
    ],
    address: "CIC Berlin (3rd floor), Lohmühlenstraße 65, 12435 Berlin",
    lat: 52.49439,
    lng: 13.44633,
    website: "https://aethos.org",
    outskirts: false
  },
  {
    id: "aisb",
    name: "AI Safety Berlin",
    blurb: "Berlin's AI safety community: resident desks, fortnightly lunch and coworking, talks and reading groups.",
    tags: [
      "safety"
    ],
    address: "Æthos space, CIC Berlin, Lohmühlenstraße 65",
    lat: 52.49439,
    lng: 13.44633,
    website: "https://aisafety.berlin",
    outskirts: false
  },
  {
    id: "saige",
    name: "SAIGE – Safe AI Germany",
    blurb: "National AI safety research and field-building initiative; runs fellowships and the Frontier AI Safety Day in Berlin.",
    tags: [
      "safety"
    ],
    address: "Programmes run at CIC Berlin (no own office)",
    lat: 52.49439,
    lng: 13.44633,
    website: "https://safeaigermany.org",
    outskirts: false
  },
  {
    id: "cimc",
    name: "California Institute for Machine Consciousness",
    blurb: "Machine-consciousness research group with visiting researchers in residence at the Foresight Berlin Node.",
    tags: [
      "science",
      "safety"
    ],
    address: "Foresight Node, CIC Berlin",
    lat: 52.49439,
    lng: 13.44633,
    website: "https://cimc.ai",
    outskirts: false
  },
  {
    id: "kira",
    name: "KIRA Center for AI Risks & Impacts",
    blurb: "Independent think tank working to make advanced AI go well, from EU AI Act guidance to policymaker boot camps.",
    tags: [
      "safety"
    ],
    address: "Prenzlauer Allee 186, 10405 Berlin",
    lat: 52.5365,
    lng: 13.4225,
    website: "https://kira.eu",
    outskirts: false
  },
  {
    id: "interface",
    name: "interface",
    blurb: "Tech-policy think tank (formerly Stiftung Neue Verantwortung) covering AI governance, chips and platform oversight.",
    tags: [
      "safety"
    ],
    address: "c/o Publix, Hermannstraße 90, 12051 Berlin",
    lat: 52.4712,
    lng: 13.429,
    website: "https://www.interface-eu.org",
    outskirts: false
  },
  {
    id: "algowatch",
    name: "AlgorithmWatch",
    blurb: "Non-profit watchdog on algorithmic decision-making and AI accountability.",
    tags: [
      "safety"
    ],
    address: "Boyenstraße 41, 10115 Berlin",
    lat: 52.53676,
    lng: 13.37052,
    website: "https://algorithmwatch.org",
    outskirts: false
  },
  {
    id: "hertie",
    name: "Hertie School – Centre for Digital Governance",
    blurb: "Policy school researching AI governance; co-hosts SAIGE's Berlin governance fellowship.",
    tags: [
      "safety"
    ],
    address: "Friedrichstraße 180, 10117 Berlin",
    lat: 52.5105,
    lng: 13.3895,
    website: "https://www.hertie-school.org",
    outskirts: false
  },
  {
    id: "hiig",
    name: "Alexander von Humboldt Institute for Internet and Society",
    blurb: "Research on AI and society, platform governance and public-interest AI.",
    tags: [
      "safety"
    ],
    address: "Französische Straße 9, 10117 Berlin",
    lat: 52.5148,
    lng: 13.3915,
    website: "https://www.hiig.de",
    outskirts: false
  },
  {
    id: "weizenbaum",
    name: "Weizenbaum Institute",
    blurb: "Germany's internet institute, researching the societal impact of digitalisation and AI.",
    tags: [
      "safety"
    ],
    address: "Hardenbergstraße 32, 10623 Berlin",
    lat: 52.509,
    lng: 13.3275,
    website: "https://www.weizenbaum-institut.de",
    outskirts: false
  },
  {
    id: "bifold",
    name: "BIFOLD",
    blurb: "Berlin Institute for the Foundations of Learning and Data – one of Germany's national AI competence centres.",
    tags: [
      "science"
    ],
    address: "Franklinstraße 28/29, 10587 Berlin",
    lat: 52.51751,
    lng: 13.32506,
    website: "https://www.bifold.berlin",
    outskirts: false
  },
  {
    id: "scioi",
    name: "Science of Intelligence",
    blurb: "TU/HU Cluster of Excellence studying natural and artificial intelligence together.",
    tags: [
      "science"
    ],
    address: "Marchstraße 23, 10587 Berlin",
    lat: 52.5163,
    lng: 13.3233,
    website: "https://www.scienceofintelligence.de",
    outskirts: false
  },
  {
    id: "tu",
    name: "Technische Universität Berlin",
    blurb: "Host of BIFOLD and Science of Intelligence; Berlin's machine-learning powerhouse.",
    tags: [
      "science"
    ],
    address: "Straße des 17. Juni 135, 10623 Berlin",
    lat: 52.5125,
    lng: 13.3266,
    website: "https://www.tu.berlin",
    outskirts: false
  },
  {
    id: "hu",
    name: "Humboldt-Universität zu Berlin",
    blurb: "Co-host of Science of Intelligence, with computer science and AI-and-society research.",
    tags: [
      "science"
    ],
    address: "Unter den Linden 6, 10117 Berlin",
    lat: 52.5178,
    lng: 13.3935,
    website: "https://www.hu-berlin.de",
    outskirts: false
  },
  {
    id: "charite",
    name: "Charité – Universitätsmedizin Berlin",
    blurb: "Europe's largest university hospital; clinical AI and medical machine learning.",
    tags: [
      "science"
    ],
    address: "Charitéplatz 1, 10117 Berlin",
    lat: 52.5255,
    lng: 13.3775,
    website: "https://www.charite.de",
    outskirts: false
  },
  {
    id: "bih",
    name: "Berlin Institute of Health at Charité",
    blurb: "Translational research including digital health and computational medicine.",
    tags: [
      "science"
    ],
    address: "Anna-Louisa-Karsch-Straße 2, 10178 Berlin",
    lat: 52.5213,
    lng: 13.4025,
    website: "https://www.bihealth.org",
    outskirts: false
  },
  {
    id: "mdc",
    name: "Max Delbrück Center – BIMSB",
    blurb: "Systems biology and machine-learning genomics at the Berlin Institute for Medical Systems Biology.",
    tags: [
      "science"
    ],
    address: "Hannoversche Straße 28, 10115 Berlin",
    lat: 52.5283,
    lng: 13.383,
    website: "https://www.mdc-berlin.de",
    outskirts: false
  },
  {
    id: "dfki",
    name: "DFKI Berlin",
    blurb: "Berlin site of the German Research Center for Artificial Intelligence.",
    tags: [
      "science"
    ],
    address: "Alt-Moabit 91c, 10559 Berlin",
    lat: 52.5223,
    lng: 13.3475,
    website: "https://www.dfki.de",
    outskirts: false
  },
  {
    id: "hhi",
    name: "Fraunhofer Heinrich Hertz Institute",
    blurb: "Explainable and trustworthy AI research, with BIFOLD.",
    tags: [
      "science",
      "safety"
    ],
    address: "Einsteinufer 37, 10587 Berlin",
    lat: 52.517,
    lng: 13.324,
    website: "https://www.hhi.fraunhofer.de",
    outskirts: false
  },
  {
    id: "fokus",
    name: "Fraunhofer FOKUS",
    blurb: "AI testing, assurance and public-sector AI.",
    tags: [
      "science",
      "safety"
    ],
    address: "Kaiserin-Augusta-Allee 31, 10589 Berlin",
    lat: 52.5262,
    lng: 13.317,
    website: "https://www.fokus.fraunhofer.de",
    outskirts: false
  },
  {
    id: "ecdf",
    name: "Einstein Center Digital Future",
    blurb: "Cross-university centre for digitalisation research across Berlin's universities.",
    tags: [
      "science"
    ],
    address: "Wilhelmstraße 67, 10117 Berlin",
    lat: 52.5165,
    lng: 13.3818,
    website: "https://www.digital-future.berlin",
    outskirts: false
  },
  {
    id: "mpib",
    name: "Max Planck Institute for Human Development – Center for Humans & Machines",
    blurb: "Studies machine behaviour, human–AI cooperation and AI's effects on society.",
    tags: [
      "science",
      "safety"
    ],
    address: "Lentzeallee 94, 14195 Berlin",
    lat: 52.4684,
    lng: 13.30183,
    website: "https://www.mpib-berlin.mpg.de/chm",
    outskirts: true
  },
  {
    id: "fu",
    name: "Freie Universität Berlin",
    blurb: "Computer science, bioinformatics and AI research in Dahlem; Science of Intelligence partner.",
    tags: [
      "science"
    ],
    address: "Kaiserswerther Straße 16–18, 14195 Berlin",
    lat: 52.4482,
    lng: 13.2868,
    website: "https://www.fu-berlin.de",
    outskirts: true
  },
  {
    id: "zib",
    name: "Zuse Institute Berlin",
    blurb: "Applied mathematics and high-performance computing; AI for optimisation and science.",
    tags: [
      "science"
    ],
    address: "Takustraße 7, 14195 Berlin",
    lat: 52.45569,
    lng: 13.29445,
    website: "https://www.zib.de",
    outskirts: true
  },
  {
    id: "fhi",
    name: "Fritz Haber Institute (Max Planck)",
    blurb: "Physical chemistry using machine learning for materials and catalysis discovery.",
    tags: [
      "science"
    ],
    address: "Faradayweg 4–6, 14195 Berlin",
    lat: 52.45,
    lng: 13.284,
    website: "https://www.fhi.mpg.de",
    outskirts: true
  },
  {
    id: "hpi",
    name: "Hasso Plattner Institute",
    blurb: "IT systems engineering and AI research in Potsdam-Babelsberg.",
    tags: [
      "science"
    ],
    address: "Prof.-Dr.-Helmert-Str. 2-3, 14482 Potsdam",
    lat: 52.3937,
    lng: 13.1328,
    website: "https://hpi.de",
    outskirts: true
  },
  {
    id: "sprind",
    name: "SPRIND",
    blurb: "Federal Agency for Breakthrough Innovation (Leipzig); funds moonshots and AI challenges. Foresight Node partner.",
    tags: [
      "science",
      "frontier"
    ],
    address: "Lagerhofstraße 4, 04103 Leipzig",
    lat: 51.345,
    lng: 12.37,
    website: "https://www.sprind.org",
    outskirts: true
  },
  {
    id: "cic",
    name: "CIC Berlin",
    blurb: "13,000 m² campus in the L65 factory. Home of the Foresight Node, Æthos, AI Safety Berlin and the #ai_berlin hub. Venture Café meets here on Thursdays.",
    tags: [
      "frontier"
    ],
    address: "Lohmühlenstraße 65, 12435 Berlin",
    lat: 52.49439,
    lng: 13.44633,
    website: "https://cic.com/berlin/",
    outskirts: false
  },
  {
    id: "aiberlin",
    name: "#ai_berlin hub",
    blurb: "Berlin Partner's public AI platform. The hub at CIC hosts events, workshops and office hours, and ai.berlin keeps a directory of the city's AI companies and labs.",
    tags: [
      "frontier"
    ],
    address: "c/o CIC Berlin, Lohmühlenstraße 65",
    lat: 52.49439,
    lng: 13.44633,
    website: "https://ai.berlin",
    outskirts: false
  },
  {
    id: "motionlab",
    name: "MotionLab.Berlin",
    blurb: "Hardtech and deep-tech hub with Europe's largest prototyping space.",
    tags: [
      "frontier"
    ],
    address: "Bouchéstraße 12, Halle 20, 12435 Berlin",
    lat: 52.49184,
    lng: 13.45107,
    website: "https://motionlab.berlin",
    outskirts: false
  },
  {
    id: "merantix",
    name: "Merantix AI Campus",
    blurb: "6,000 m² AI campus home to 80+ AI teams and hundreds of events a year.",
    tags: [
      "frontier"
    ],
    address: "Max-Urich-Straße 3, 13355 Berlin",
    lat: 52.53937,
    lng: 13.38418,
    website: "https://www.merantix-aicampus.com",
    outskirts: false
  },
  {
    id: "momentum",
    name: "Merantix Momentum",
    blurb: "Applied machine-learning research and engineering arm of Merantix.",
    tags: [
      "frontier"
    ],
    address: "Max-Urich-Straße 3, 13355 Berlin",
    lat: 52.53937,
    lng: 13.38418,
    website: "https://www.merantix-momentum.com",
    outskirts: false
  },
  {
    id: "circuit",
    name: "CIRCUIT (formerly w3.hub)",
    blurb: "Frontier-tech hub for AI, robotics, quantum and Web3, with coworking and event lofts.",
    tags: [
      "frontier"
    ],
    address: "Möckernstraße 120, 10963 Berlin",
    lat: 52.498,
    lng: 13.3803,
    website: "https://www.w3hub.berlin",
    outskirts: false
  },
  {
    id: "futura",
    name: "Futura House",
    blurb: "Open canal-side house for builders. Membership is curated, and they run Futura Camp, a co-living residency at Funkhaus.",
    tags: [
      "frontier",
      "residency"
    ],
    address: "Paul-Lincke-Ufer 39–40, 10999 Berlin",
    lat: 52.49542,
    lng: 13.42402,
    website: "https://futura.house",
    outskirts: false
  },
  {
    id: "cbase",
    name: "c-base",
    blurb: "Berlin's legendary hackerspace; hosts regular AI hackathons and meetups.",
    tags: [
      "frontier"
    ],
    address: "Rungestraße 20, 10179 Berlin",
    lat: 52.5128,
    lng: 13.4202,
    website: "https://c-base.org",
    outskirts: false
  },
  {
    id: "factory",
    name: "Factory Berlin Mitte",
    blurb: "Tech campus and community; hosts AI Builders hack days.",
    tags: [
      "frontier"
    ],
    address: "Rheinsberger Straße 76/77, 10115 Berlin",
    lat: 52.537,
    lng: 13.39713,
    website: "https://www.factoryberlin.com",
    outskirts: false
  },
  {
    id: "futurium",
    name: "Futurium",
    blurb: "House of futures: museum, lab and forum on how we want to live tomorrow.",
    tags: [
      "frontier"
    ],
    address: "Alexanderufer 2, 10117 Berlin",
    lat: 52.5234,
    lng: 13.37375,
    website: "https://futurium.de",
    outskirts: false
  },
  {
    id: "aleph",
    name: "Aleph Alpha",
    blurb: "Sovereign-AI company building European large language models.",
    tags: [
      "frontier"
    ],
    address: "Wallstraße 16, 10179 Berlin",
    lat: 52.5117,
    lng: 13.4075,
    website: "https://aleph-alpha.com",
    outskirts: false
  },
  {
    id: "parloa",
    name: "Parloa",
    blurb: "Berlin-born AI agent platform for customer service.",
    tags: [
      "frontier"
    ],
    address: "Schönhauser Allee 9, 10119 Berlin",
    lat: 52.5302,
    lng: 13.4113,
    website: "https://www.parloa.com",
    outskirts: false
  },
  {
    id: "n8n",
    name: "n8n",
    blurb: "AI workflow-automation platform, headquartered in Berlin.",
    tags: [
      "frontier"
    ],
    address: "Novalisstraße 10, 10115 Berlin",
    lat: 52.5292,
    lng: 13.3867,
    website: "https://n8n.io",
    outskirts: false
  },
  {
    id: "langdock",
    name: "Langdock",
    blurb: "Berlin AI platform for rolling out AI safely across organisations.",
    tags: [
      "frontier"
    ],
    address: "Greifswalder Straße 212, 10405 Berlin",
    lat: 52.53,
    lng: 13.4262,
    website: "https://langdock.com",
    outskirts: false
  },
  {
    id: "molecule",
    name: "Molecule / DeSci Berlin",
    blurb: "Decentralised-science platform and home of the DeSci Berlin community.",
    tags: [
      "frontier"
    ],
    address: "Alexandrinenstraße 118–121, 10969 Berlin",
    lat: 52.5,
    lng: 13.401,
    website: "https://molecule.xyz",
    outskirts: false
  },
  {
    id: "okf",
    name: "Open Knowledge Foundation DE / Prototype Fund",
    blurb: "Open-data non-profit; its Prototype Fund backs public-interest open-source software.",
    tags: [
      "frontier"
    ],
    address: "Singerstraße 109, 10179 Berlin",
    lat: 52.5155,
    lng: 13.429,
    website: "https://okfn.de",
    outskirts: false
  },
  {
    id: "adlershof",
    name: "Adlershof Science & Technology Park",
    blurb: "Berlin's science city: research institutes, university campus and tech companies.",
    tags: [
      "frontier"
    ],
    address: "Rudower Chaussee 17, 12489 Berlin",
    lat: 52.43035,
    lng: 13.53127,
    website: "https://www.adlershof.de",
    outskirts: true
  },
  {
    id: "scistart",
    name: "Science & Startups",
    blurb: "Joint startup service of FU, HU, TU and Charité, incl. the AI NATION programme.",
    tags: [
      "frontier"
    ],
    address: "Wegedornstraße 32, 12489 Berlin",
    lat: 52.42891,
    lng: 13.52682,
    website: "https://www.science-startups.berlin",
    outskirts: true
  },
  {
    id: "google",
    name: "Google AI Center Berlin",
    blurb: "DeepMind, Google Research and Google Cloud in the Gropius building. Opened in 2026, with a demo space and public talks.",
    tags: [
      "science",
      "frontier"
    ],
    address: "Tucholskystraße 2, 10117 Berlin",
    lat: 52.523102,
    lng: 13.392253,
    website: "https://blog.google/intl/de-de/unternehmen/inside-google/google-ai-center-berlin-eroeffnung/",
    outskirts: false
  },
  {
    id: "tesla",
    name: "Tesla Center Reinickendorf",
    blurb: "Tesla's Berlin sales and service center. The Gigafactory is east of the city, in Grünheide.",
    tags: [
      "frontier"
    ],
    address: "Roedernallee 3, 13407 Berlin",
    lat: 52.579098,
    lng: 13.347664,
    website: "https://www.tesla.com/findus/list/stores/Germany",
    outskirts: true
  },
  {
    id: "tesla-de",
    name: "Tesla Germany",
    blurb: "Registered office of Tesla Germany and the Schönefeld center. Gigafactory Berlin-Brandenburg is just east, in Grünheide.",
    tags: [
      "frontier"
    ],
    address: "Ludwig-Prandtl-Straße 27–29, 12526 Berlin",
    lat: 52.392718,
    lng: 13.541199,
    website: "https://www.tesla.com/de_de/contact",
    outskirts: true
  },
  {
    id: "medulla",
    name: "Medulla",
    blurb: "Thirty desks in a courtyard between Mitte and Kreuzberg. Dark Matter Labs works from here. Write for a desk when you are in town.",
    tags: [
      "frontier",
      "residency"
    ],
    address: "Dresdener Straße 113B, 10179 Berlin",
    lat: 52.504865,
    lng: 13.413972,
    website: "https://medulla.city/spaces",
    outskirts: false
  },
  {
    id: "reethaus",
    name: "Reethaus",
    blurb: "Reed hall on the Rummelsburg Spree, open for listening and gatherings. Hotel rooms and member desks are the next part of the Flussbad campus, still being built. Write before you visit.",
    tags: [
      "residency"
    ],
    address: "Köpenicker Chaussee 3a, 10317 Berlin",
    lat: 52.490667,
    lng: 13.491117,
    website: "https://flussbad.com/campus/",
    outskirts: false
  },
  {
    id: "futura-camp",
    name: "Futura Camp",
    blurb: "Curated two-week co-living residency for researchers and builders, usually in June at Funkhaus. Apply on the site.",
    tags: [
      "residency"
    ],
    address: "Funkhaus Berlin, Nalepastraße 18, 12459 Berlin",
    lat: 52.479546,
    lng: 13.500286,
    website: "https://futura.camp/",
    outskirts: false
  },
  {
    id: "moos",
    name: "MOOS",
    blurb: "The house by Treptower Park where people live and work, in the old bathtub factory. Drop by.",
    tags: [
      "residency"
    ],
    address: "Moosdorfstraße 7–9, 12435 Berlin",
    lat: 52.487997,
    lng: 13.460445,
    website: "https://moos.space/about/",
    outskirts: false
  }
];

module.exports = { LANDSCAPE_AREAS, LANDSCAPE_ORGS };

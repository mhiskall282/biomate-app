// Ported verbatim from the Android prototype (Curriculum.kt). Source: Ghana MoE SHS Biology
// Teacher's Manual / Learner Material. Summaries only; the textbook remains the primary reference.

export interface CurriculumTopic {
  id: string;
  week: number;
  section: string;
  title: string;
  summary: string;
  learningIndicator: string;
  subtopics: string[];
  referenceNotes?: string;
  labId?: string;
}

export const TOPICS: readonly CurriculumTopic[] = [
  {
    "id": "rhizopus",
    "week": 1,
    "section": "Biology as the Science of Life",
    "title": "Rhizopus: characteristics, life processes and economic importance",
    "summary": "Study the structure, life processes and economic importance of Rhizopus.",
    "learningIndicator": "Describe distinctive characteristics, life processes and economic importance of Rhizopus.",
    "subtopics": [
      "Structure and hyphae",
      "Life processes",
      "Economic importance",
      "Experiential culture activity"
    ]
  },
  {
    "id": "mosses",
    "week": 2,
    "section": "Biology as the Science of Life",
    "title": "Mosses: characteristics and life processes",
    "summary": "Explore moss structure, reproduction, life processes and ecological/economic importance.",
    "learningIndicator": "Describe distinctive characteristics and life processes of mosses.",
    "subtopics": [
      "Structure",
      "Seven life processes",
      "Alternation of generations",
      "Economic importance"
    ]
  },
  {
    "id": "ferns",
    "week": 3,
    "section": "Biology as the Science of Life",
    "title": "Ferns: characteristics and life processes",
    "summary": "Explore fern structure, reproduction, life processes and importance.",
    "learningIndicator": "Describe distinctive characteristics and life processes of ferns.",
    "subtopics": [
      "Fronds and rhizomes",
      "Sori and spores",
      "Life cycle",
      "Economic importance"
    ]
  },
  {
    "id": "crop-production",
    "week": 4,
    "section": "Biology as the Science of Life",
    "title": "Biological concepts and crop production",
    "summary": "Apply biological concepts and cultural practices to improve crop production.",
    "learningIndicator": "Explain how biological concepts and cultural practices can improve crop production.",
    "subtopics": [
      "Cultural practices",
      "Plant nutrition",
      "Pests and disease",
      "Local farming applications"
    ]
  },
  {
    "id": "cell-structure",
    "week": 5,
    "section": "Cytology",
    "title": "Cell theory and cell structures",
    "summary": "Connect cell structure to function and classify specialised cells.",
    "learningIndicator": "Apply knowledge of cell theory and structure to classify cells and relate adaptations to function.",
    "subtopics": [
      "Cell theory",
      "Plant and animal cells",
      "Organelles",
      "Specialised cells and adaptations"
    ],
    "referenceNotes": "The supplied material presents the three core statements of cell theory and relates specialised cell structures such as root hair, palisade mesophyll, xylem, red blood and muscle cells to function.",
    "labId": "mitosis"
  },
  {
    "id": "cell-transport",
    "week": 6,
    "section": "Cytology",
    "title": "Movement of substances across cell membranes",
    "summary": "Investigate active transport, endocytosis and exocytosis.",
    "learningIndicator": "Apply cell structure and function to movement of substances in and out of cells.",
    "subtopics": [
      "Active transport",
      "Concentration gradients",
      "Endocytosis",
      "Exocytosis",
      "Bulk transport"
    ],
    "referenceNotes": "The supplied Teacher's Manual describes active transport as movement against the concentration gradient, requiring ATP, and covers endocytosis and exocytosis as bulk transport. The learner material contrasts active transport, osmosis and facilitated diffusion in terms of energy and direction.",
    "labId": "transport"
  },
  {
    "id": "dna",
    "week": 7,
    "section": "Cytology",
    "title": "DNA and the Watson-Crick model",
    "summary": "Understand DNA structure and its significance in eukaryotic cells.",
    "learningIndicator": "Describe the Watson-Crick model of DNA and state its significance.",
    "subtopics": [
      "Nucleotides",
      "Base pairing",
      "Double helix",
      "DNA significance"
    ],
    "referenceNotes": "The supplied material describes DNA as a nucleic acid made of nucleotides containing deoxyribose, phosphate and nitrogenous bases. The Watson-Crick model is a double helix with complementary base pairing.",
    "labId": "genetics"
  },
  {
    "id": "dna-replication",
    "week": 8,
    "section": "Cytology",
    "title": "DNA replication",
    "summary": "Explore how DNA is copied and why replication matters.",
    "learningIndicator": "Examine DNA replication and its relevance in living things.",
    "subtopics": [
      "Helicase",
      "Primase",
      "Polymerase",
      "Leading and lagging strands",
      "Okazaki fragments"
    ],
    "referenceNotes": "The supplied material identifies helicase, primase, DNA polymerase and ligase and explains leading/lagging strand synthesis and Okazaki fragments."
  },
  {
    "id": "rna-transcription",
    "week": 9,
    "section": "Cytology",
    "title": "RNA transcription",
    "summary": "Relate DNA and RNA structure to transcription and gene expression.",
    "learningIndicator": "Relate DNA/RNA structure to their relevance in living things.",
    "subtopics": [
      "RNA structure",
      "RNA polymerase",
      "Transcription",
      "mRNA"
    ],
    "referenceNotes": "The supplied material explains RNA structure and transcription, including RNA polymerase and the formation of mRNA from a DNA template."
  },
  {
    "id": "protein-synthesis",
    "week": 10,
    "section": "Cytology",
    "title": "Protein synthesis and the genetic code",
    "summary": "Trace genetic information from DNA through RNA to protein.",
    "learningIndicator": "Describe protein formation and explain its relevance in living things.",
    "subtopics": [
      "Genetic code",
      "Translation",
      "Codons and anticodons",
      "tRNA",
      "Ribosomes"
    ],
    "referenceNotes": "The supplied material explains the genetic code, codons, anticodons, tRNA, ribosomes and translation of mRNA information into a protein chain."
  },
  {
    "id": "grain-weevil",
    "week": 11,
    "section": "Diversity of Living Things",
    "title": "Grain weevil: features, life cycle and economic importance",
    "summary": "Study the structure, development and economic effects of grain weevils.",
    "learningIndicator": "Describe distinctive features, life cycle, characteristics and economic importance of grain weevil.",
    "subtopics": [
      "Structure",
      "Life cycle",
      "Adaptations",
      "Post-harvest losses"
    ]
  },
  {
    "id": "butterfly",
    "week": 12,
    "section": "Diversity of Living Things",
    "title": "Butterfly: features, life cycle and economic importance",
    "summary": "Explore complete metamorphosis and the ecological/economic importance of butterflies.",
    "learningIndicator": "Describe distinctive features, life cycle, characteristics and economic importance of butterfly.",
    "subtopics": [
      "Body structure",
      "Egg-larva-pupa-adult",
      "Metamorphosis",
      "Pollination"
    ]
  },
  {
    "id": "housefly",
    "week": 13,
    "section": "Diversity of Living Things",
    "title": "Housefly: features, life cycle and economic importance",
    "summary": "Investigate housefly biology, disease transmission and control.",
    "learningIndicator": "Describe distinctive features, life cycle, characteristics and economic importance of housefly.",
    "subtopics": [
      "Structure",
      "Life cycle",
      "Disease transmission",
      "Control measures"
    ]
  },
  {
    "id": "honeybee",
    "week": 14,
    "section": "Diversity of Living Things",
    "title": "Honeybee: features, life cycle and economic importance",
    "summary": "Explore colony organisation, life cycle, pollination and beekeeping value.",
    "learningIndicator": "Describe distinctive features, life cycle, characteristics and economic importance of honeybee.",
    "subtopics": [
      "Caste system",
      "Colony organisation",
      "Pollination",
      "Honey and beeswax"
    ]
  },
  {
    "id": "tropical-rainforest",
    "week": 15,
    "section": "Ecology",
    "title": "Tropical rainforest habitat and adaptations",
    "summary": "Explore rainforest conditions and organism adaptations.",
    "learningIndicator": "Describe characteristic features of tropical rainforest and adaptations of organisms.",
    "subtopics": [
      "Climate",
      "Stratification",
      "Adaptations",
      "Ghanaian rainforest examples"
    ]
  },
  {
    "id": "savannah-desert",
    "week": 16,
    "section": "Ecology",
    "title": "Savannah and desert habitats",
    "summary": "Compare environmental conditions and adaptations in savannah and desert habitats.",
    "learningIndicator": "Describe habitat characteristics and adaptations of organisms in savannah and desert habitats.",
    "subtopics": [
      "Abiotic factors",
      "Water conservation",
      "Feeding adaptations",
      "Population relationships"
    ]
  },
  {
    "id": "lagoon-estuary",
    "week": 17,
    "section": "Ecology",
    "title": "Lagoon and estuary habitats",
    "summary": "Investigate adaptations to brackish and changing aquatic environments.",
    "learningIndicator": "Describe characteristics and adaptations of organisms in lagoon and estuary habitats.",
    "subtopics": [
      "Salinity",
      "Tidal influence",
      "Food chains",
      "Ghanaian lagoons and estuaries"
    ]
  },
  {
    "id": "seashore",
    "week": 18,
    "section": "Ecology",
    "title": "Seashore habitat and adaptations",
    "summary": "Explore adaptations to waves, tides, salinity and exposure.",
    "learningIndicator": "Describe characteristic features and adaptations of organisms at the seashore.",
    "subtopics": [
      "Tides",
      "Waves",
      "Desiccation",
      "Attachment and feeding"
    ]
  },
  {
    "id": "freshwater",
    "week": 19,
    "section": "Ecology",
    "title": "River, pond and lake habitats",
    "summary": "Compare freshwater habitats and organism adaptations.",
    "learningIndicator": "Describe characteristic features and adaptations of organisms in rivers, ponds and lakes.",
    "subtopics": [
      "Flowing vs standing water",
      "Oxygen",
      "Aquatic adaptations",
      "Food webs"
    ]
  },
  {
    "id": "immunisation",
    "week": 20,
    "section": "Systems of Life",
    "title": "Immunisation, vaccination and inoculation",
    "summary": "Distinguish immunisation, vaccination and inoculation and explain their importance.",
    "learningIndicator": "Distinguish between immunisation, vaccination and inoculation and explain their importance.",
    "subtopics": [
      "Immune response",
      "Vaccination",
      "Immunisation",
      "Public health"
    ]
  },
  {
    "id": "cardiovascular",
    "week": 21,
    "section": "Systems of Life",
    "title": "Human cardiovascular system",
    "summary": "Relate heart, blood vessels and blood components to transport functions.",
    "learningIndicator": "Discuss the cardiovascular system and relate parts to their functions.",
    "subtopics": [
      "Heart chambers",
      "Blood vessels",
      "Blood components",
      "Circulation"
    ]
  },
  {
    "id": "excretory",
    "week": 22,
    "section": "Systems of Life",
    "title": "Human excretory system and homeostasis",
    "summary": "Explore kidneys and other excretory structures in maintaining internal balance.",
    "learningIndicator": "Discuss the excretory system and relate its parts to homeostasis.",
    "subtopics": [
      "Kidney",
      "Nephron",
      "Urine formation",
      "Osmoregulation"
    ]
  },
  {
    "id": "plant-transport",
    "week": 23,
    "section": "Systems of Life",
    "title": "Transport of substances in flowering plants",
    "summary": "Investigate xylem, phloem and factors affecting transport.",
    "learningIndicator": "Explain transport of substances in flowering plants and factors affecting transport.",
    "subtopics": [
      "Xylem",
      "Phloem",
      "Transpiration",
      "Root pressure",
      "Pressure flow"
    ],
    "referenceNotes": "The supplied learner material distinguishes xylem and phloem, describes upward water/mineral transport in xylem, bidirectional food transport in phloem, and discusses transpiration, root pressure and concentration gradients."
  },
  {
    "id": "photosynthesis",
    "week": 24,
    "section": "Systems of Life",
    "title": "Photosynthesis and factors affecting photosynthesis",
    "summary": "Investigate photosynthesis and how environmental factors affect its rate.",
    "learningIndicator": "Describe photosynthesis and the factors affecting it.",
    "subtopics": [
      "Light",
      "Carbon dioxide",
      "Water",
      "Chlorophyll",
      "Limiting factors"
    ],
    "referenceNotes": "The supplied curriculum treats photosynthesis as a biochemical process in green plants and examines factors such as light, carbon dioxide, water and temperature as limiting conditions.",
    "labId": "photosynthesis"
  }
];

export const SECTIONS: readonly string[] = [...new Set(TOPICS.map((t) => t.section))];

export function findTopic(id: string | undefined): CurriculumTopic | undefined {
  return TOPICS.find((t) => t.id === id);
}

// Ported from the Android prototype (OfflineGlossary.kt). Bundled, works offline.

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export const GLOSSARY: readonly GlossaryTerm[] = [
  {
    "term": "Osmosis",
    "definition": "The movement of water molecules from a region of lower solute concentration to a region of higher solute concentration through a partially permeable membrane."
  },
  {
    "term": "Diffusion",
    "definition": "The net movement of particles from a region of higher concentration to a region of lower concentration, down a concentration gradient."
  },
  {
    "term": "Photosynthesis",
    "definition": "The process by which green plants use sunlight, water, and carbon dioxide to produce glucose and oxygen."
  },
  {
    "term": "Respiration",
    "definition": "The process by which cells break down glucose to release energy, using oxygen (aerobic) or without it (anaerobic)."
  },
  {
    "term": "Cell",
    "definition": "The basic structural and functional unit of all living organisms."
  },
  {
    "term": "Cell membrane",
    "definition": "A thin, partially permeable structure surrounding a cell that controls the movement of substances in and out."
  },
  {
    "term": "Nucleus",
    "definition": "The membrane-bound structure in a cell that contains genetic material (DNA) and controls cell activities."
  },
  {
    "term": "Mitochondria",
    "definition": "Cell organelles where aerobic respiration occurs, often called the 'powerhouse of the cell.'"
  },
  {
    "term": "Chlorophyll",
    "definition": "The green pigment in plant cells that absorbs light energy for photosynthesis."
  },
  {
    "term": "Enzyme",
    "definition": "A biological catalyst, usually a protein, that speeds up chemical reactions in living organisms without being used up."
  },
  {
    "term": "DNA",
    "definition": "Deoxyribonucleic acid; the molecule that carries genetic instructions in living organisms."
  },
  {
    "term": "Gene",
    "definition": "A section of DNA that codes for a particular protein or trait, passed from parent to offspring."
  },
  {
    "term": "Chromosome",
    "definition": "A thread-like structure of DNA found in the nucleus, carrying genetic information."
  },
  {
    "term": "Ecosystem",
    "definition": "A community of living organisms interacting with each other and their physical environment."
  },
  {
    "term": "Habitat",
    "definition": "The natural environment in which an organism normally lives."
  },
  {
    "term": "Food chain",
    "definition": "A sequence showing the flow of energy from one organism to another, starting with a producer."
  },
  {
    "term": "Food web",
    "definition": "A network of interconnected food chains within an ecosystem."
  },
  {
    "term": "Producer",
    "definition": "An organism, usually a green plant, that makes its own food through photosynthesis."
  },
  {
    "term": "Consumer",
    "definition": "An organism that obtains energy by feeding on other organisms."
  },
  {
    "term": "Decomposer",
    "definition": "An organism, such as fungi or bacteria, that breaks down dead organic matter, recycling nutrients."
  },
  {
    "term": "Adaptation",
    "definition": "A feature or behavior that helps an organism survive and reproduce in its environment."
  },
  {
    "term": "Natural selection",
    "definition": "The process by which organisms better adapted to their environment tend to survive and reproduce more successfully."
  },
  {
    "term": "Reproduction",
    "definition": "The biological process by which new individual organisms are produced from their parents."
  },
  {
    "term": "Fertilization",
    "definition": "The fusion of a male and female gamete to form a zygote."
  },
  {
    "term": "Germination",
    "definition": "The process by which a seed develops into a new plant."
  },
  {
    "term": "Transpiration",
    "definition": "The loss of water vapor from plant leaves, mainly through stomata."
  },
  {
    "term": "Stomata",
    "definition": "Small pores, usually on the underside of leaves, that allow gas exchange."
  },
  {
    "term": "Xylem",
    "definition": "Plant tissue that transports water and dissolved minerals from roots to leaves."
  },
  {
    "term": "Phloem",
    "definition": "Plant tissue that transports food (sugars) made in the leaves to other parts of the plant."
  },
  {
    "term": "Homeostasis",
    "definition": "The maintenance of a stable internal environment in an organism despite external changes."
  },
  {
    "term": "Excretion",
    "definition": "The removal of metabolic waste products from an organism's body."
  },
  {
    "term": "Digestion",
    "definition": "The breakdown of food into smaller molecules that the body can absorb and use."
  },
  {
    "term": "Circulatory system",
    "definition": "The system of the heart, blood, and blood vessels that transports substances around the body."
  },
  {
    "term": "Nervous system",
    "definition": "The network of nerves and the brain that coordinates an organism's actions and sensory information."
  },
  {
    "term": "Hormone",
    "definition": "A chemical messenger produced by glands that regulates body processes."
  },
  {
    "term": "Species",
    "definition": "A group of organisms capable of interbreeding and producing fertile offspring."
  },
  {
    "term": "Biodiversity",
    "definition": "The variety of living species and ecosystems found in a particular area or on Earth."
  },
  {
    "term": "Classification",
    "definition": "The scientific grouping of organisms based on shared characteristics."
  },
  {
    "term": "Vertebrate",
    "definition": "An animal with a backbone."
  },
  {
    "term": "Invertebrate",
    "definition": "An animal without a backbone."
  },
  {
    "term": "Tissue",
    "definition": "A group of similar cells working together to perform a specific function."
  },
  {
    "term": "Organ",
    "definition": "A structure made of different tissues working together to perform a specific function."
  },
  {
    "term": "Symbiosis",
    "definition": "A close, long-term biological interaction between two different species."
  },
  {
    "term": "Zygote",
    "definition": "The single cell formed by the fusion of a sperm and an egg cell."
  },
  {
    "term": "Metabolism",
    "definition": "The sum of all chemical reactions occurring within a living organism."
  },
  {
    "term": "Vaccine",
    "definition": "A biological preparation that stimulates the immune system to develop protection against a specific disease."
  }
];

export function searchGlossary(query: string): readonly GlossaryTerm[] {
  const q = query.trim().toLowerCase();
  if (!q) return GLOSSARY;
  return GLOSSARY.filter((t) => t.term.toLowerCase().includes(q) || t.definition.toLowerCase().includes(q));
}

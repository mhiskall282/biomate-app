// Catalogue of procedural 3D teaching models (ADR-0009). Light summary data only (no three.js,
// no parts text) so topic links stay cheap in the main bundle; parts live in modelParts.ts.

export interface ModelInfo {
  id: string;
  title: string;
  emoji: string;
  description: string;
  /** Curriculum topic ids (see curriculum.ts) this model supports. */
  topicIds: string[];
  /** Number of labelled parts (details in modelParts.ts). */
  partCount: number;
}

export const MODELS: readonly ModelInfo[] = [
  {
    id: 'animal-cell',
    title: 'Animal cell',
    emoji: '🧫',
    description: 'A typical animal cell with its nucleus and organelles floating in the cytoplasm, enclosed by a flexible cell membrane.',
    topicIds: ['cell-structure', 'cell-transport'],
    partCount: 8,
  },
  {
    id: 'plant-cell',
    title: 'Plant cell',
    emoji: '🌿',
    description: 'A typical plant cell: a rigid cellulose cell wall, a large central vacuole and chloroplasts for photosynthesis.',
    topicIds: ['cell-structure', 'plant-transport', 'photosynthesis'],
    partCount: 6,
  },
  {
    id: 'dna',
    title: 'DNA double helix',
    emoji: '🧬',
    description: 'The Watson–Crick model: two sugar-phosphate strands twisted into a double helix, joined by complementary base pairs.',
    topicIds: ['dna', 'dna-replication', 'rna-transcription', 'protein-synthesis'],
    partCount: 6,
  },
  {
    id: 'chloroplast',
    title: 'Chloroplast',
    emoji: '🍃',
    description: 'The organelle of photosynthesis: stacks of thylakoids (grana) capture light energy, and the stroma makes glucose.',
    topicIds: ['photosynthesis'],
    partCount: 6,
  },
  {
    id: 'mitochondrion',
    title: 'Mitochondrion',
    emoji: '⚡',
    description: 'The site of aerobic respiration. The folded inner membrane (cristae) gives a large surface for making ATP.',
    topicIds: ['cell-structure'],
    partCount: 5,
  },
  {
    id: 'bacteriophage',
    title: 'Bacteriophage (virus)',
    emoji: '🦠',
    description: 'A virus that infects bacteria. It injects its genetic material through its tail; it cannot reproduce on its own.',
    topicIds: ['immunisation'],
    partCount: 6,
  },
  {
    id: 'neuron',
    title: 'Neuron (nerve cell)',
    emoji: '🧠',
    description: 'A motor neuron that carries electrical impulses from the cell body along the axon to other cells.',
    topicIds: [],
    partCount: 7,
  },
];

export function findModel(id: string | undefined): ModelInfo | undefined {
  return MODELS.find((m) => m.id === id);
}

export function modelsForTopic(topicId: string): ModelInfo[] {
  return MODELS.filter((m) => m.topicIds.includes(topicId));
}

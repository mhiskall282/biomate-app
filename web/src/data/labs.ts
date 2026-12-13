export interface Lab {
  id: string;
  title: string;
  description: string;
  icon: string;
  /** HTML labs live in /public/labs; native labs are React routes. */
  kind: 'html' | 'native';
  topicId?: string;
}

export const LABS: readonly Lab[] = [
  { id: 'photosynthesis', title: 'Photosynthesis', description: 'Change light, CO₂ and water and find the limiting factor.', icon: '☀️', kind: 'html', topicId: 'photosynthesis' },
  { id: 'transport', title: 'Membrane Transport', description: 'Investigate diffusion, osmosis and selective permeability.', icon: '🧫', kind: 'html', topicId: 'cell-transport' },
  { id: 'mitosis', title: 'Mitosis', description: 'Explore the stages of cell division and order them correctly.', icon: '🔬', kind: 'html', topicId: 'cell-structure' },
  { id: 'meiosis', title: 'Meiosis', description: 'Step through meiosis and see how crossing over creates variation.', icon: '🧬', kind: 'html' },
  { id: 'genetics', title: 'Genetics & Inheritance', description: 'Run monohybrid and dihybrid crosses with Punnett squares.', icon: '🌱', kind: 'html', topicId: 'dna' },
  { id: 'enzyme', title: 'Enzyme Kinetics', description: 'See how temperature, pH and substrate change reaction rate.', icon: '⚗️', kind: 'native' },
  { id: 'foodweb', title: 'Food Web', description: 'Change populations and watch effects cascade through trophic levels.', icon: '🦅', kind: 'native', topicId: 'freshwater' },
];

export function findLab(id: string | undefined): Lab | undefined {
  return LABS.find((l) => l.id === id);
}

// Labelled parts of each 3D model (ADR-0009). Kept out of models.ts so the parts text only loads
// with the 3D chunk and the model pages, not in the main bundle.

export interface ModelPart {
  id: string;
  name: string;
  /** One sentence on what the part does. */
  fn: string;
  /** CSS/three colour, also used for the swatch in the accessible parts list. */
  color: string;
}

export const MODEL_PARTS: Readonly<Record<string, readonly ModelPart[]>> = {
  'animal-cell': [
    { id: 'cell-membrane', name: 'Cell membrane', fn: 'A partially permeable barrier that controls what enters and leaves the cell.', color: '#7fb3d5' },
    { id: 'nucleus', name: 'Nucleus', fn: 'Holds the DNA and controls the activities of the cell.', color: '#8e44ad' },
    { id: 'nucleolus', name: 'Nucleolus', fn: 'Makes ribosomes inside the nucleus.', color: '#4a235a' },
    { id: 'mitochondrion', name: 'Mitochondria', fn: 'Release energy from food by aerobic respiration, making ATP.', color: '#e67e22' },
    { id: 'rough-er', name: 'Rough endoplasmic reticulum', fn: 'A folded membrane network studded with ribosomes that makes and transports proteins.', color: '#16a085' },
    { id: 'golgi', name: 'Golgi apparatus', fn: 'Modifies, packages and sends proteins out of the cell in vesicles.', color: '#f1c40f' },
    { id: 'ribosomes', name: 'Ribosomes', fn: 'Tiny structures where proteins are made from amino acids.', color: '#2c3e50' },
    { id: 'lysosome', name: 'Lysosomes', fn: 'Sacs of digestive enzymes that break down worn-out parts and germs.', color: '#c0392b' },
  ],
  'plant-cell': [
    { id: 'cell-wall', name: 'Cell wall', fn: 'A rigid layer of cellulose that supports the cell and stops it bursting.', color: '#58d68d' },
    { id: 'cell-membrane', name: 'Cell membrane', fn: 'Controls which substances enter and leave the cell.', color: '#aed6f1' },
    { id: 'vacuole', name: 'Large central vacuole', fn: 'Stores cell sap and keeps the cell firm (turgid) by osmosis.', color: '#5dade2' },
    { id: 'nucleus', name: 'Nucleus', fn: 'Contains the genetic material and controls the cell.', color: '#8e44ad' },
    { id: 'chloroplast', name: 'Chloroplasts', fn: 'Contain chlorophyll and carry out photosynthesis.', color: '#1e8449' },
    { id: 'mitochondrion', name: 'Mitochondria', fn: 'Carry out respiration to release energy.', color: '#e67e22' },
  ],
  'dna': [
    { id: 'backbone', name: 'Sugar-phosphate backbone', fn: 'Alternating deoxyribose sugar and phosphate groups form the two outer strands.', color: '#bdc3c7' },
    { id: 'adenine', name: 'Adenine (A)', fn: 'A purine base that always pairs with thymine using two hydrogen bonds.', color: '#e74c3c' },
    { id: 'thymine', name: 'Thymine (T)', fn: 'A pyrimidine base that always pairs with adenine.', color: '#f39c12' },
    { id: 'guanine', name: 'Guanine (G)', fn: 'A purine base that always pairs with cytosine using three hydrogen bonds.', color: '#27ae60' },
    { id: 'cytosine', name: 'Cytosine (C)', fn: 'A pyrimidine base that always pairs with guanine.', color: '#3498db' },
    { id: 'hydrogen-bonds', name: 'Hydrogen bonds', fn: 'Weak bonds between paired bases that let the strands separate for replication.', color: '#ecf0f1' },
  ],
  'chloroplast': [
    { id: 'outer-membrane', name: 'Outer membrane', fn: 'A smooth outer boundary that controls movement of substances in and out.', color: '#a9dfbf' },
    { id: 'inner-membrane', name: 'Inner membrane', fn: 'Encloses the stroma and controls transport into it.', color: '#82e0aa' },
    { id: 'stroma', name: 'Stroma', fn: 'Fluid where the light-independent reactions fix carbon dioxide into glucose.', color: '#d4efdf' },
    { id: 'granum', name: 'Grana (thylakoid stacks)', fn: 'Stacks of thylakoids holding chlorophyll, where the light-dependent reactions happen.', color: '#196f3d' },
    { id: 'lamella', name: 'Lamellae', fn: 'Membranes that connect the grana to each other.', color: '#52be80' },
    { id: 'starch', name: 'Starch grain', fn: 'Stores glucose made in photosynthesis as starch.', color: '#f7f9f9' },
  ],
  'mitochondrion': [
    { id: 'outer-membrane', name: 'Outer membrane', fn: 'A smooth boundary separating the mitochondrion from the cytoplasm.', color: '#f5cba7' },
    { id: 'cristae', name: 'Cristae (inner membrane)', fn: 'Folds of the inner membrane that increase the surface area for respiration enzymes.', color: '#d35400' },
    { id: 'matrix', name: 'Matrix', fn: 'Fluid containing enzymes for the Krebs cycle.', color: '#fae5d3' },
    { id: 'mt-dna', name: 'Mitochondrial DNA', fn: 'A small loop of DNA that codes for some mitochondrial proteins.', color: '#8e44ad' },
    { id: 'ribosomes', name: 'Ribosomes', fn: 'Make proteins inside the mitochondrion.', color: '#2c3e50' },
  ],
  'bacteriophage': [
    { id: 'capsid', name: 'Capsid (head)', fn: 'A protein coat that protects the genetic material.', color: '#9b59b6' },
    { id: 'genome', name: 'Genetic material', fn: 'DNA that takes over the host cell to make new viruses.', color: '#f1c40f' },
    { id: 'collar', name: 'Collar', fn: 'Joins the head to the tail.', color: '#7f8c8d' },
    { id: 'sheath', name: 'Tail sheath', fn: 'Contracts to push the core through the bacterial wall.', color: '#3498db' },
    { id: 'base-plate', name: 'Base plate', fn: 'Attaches to the bacterium and starts injection.', color: '#e74c3c' },
    { id: 'tail-fibres', name: 'Tail fibres', fn: 'Recognise and grip receptors on the surface of the host bacterium.', color: '#1abc9c' },
  ],
  'neuron': [
    { id: 'cell-body', name: 'Cell body', fn: 'Contains the nucleus and most organelles of the neuron.', color: '#f1948a' },
    { id: 'nucleus', name: 'Nucleus', fn: 'Controls the activities of the neuron.', color: '#6c3483' },
    { id: 'dendrites', name: 'Dendrites', fn: 'Branches that receive impulses from other neurons.', color: '#e59866' },
    { id: 'axon', name: 'Axon', fn: 'A long fibre that carries impulses away from the cell body.', color: '#f8c471' },
    { id: 'myelin', name: 'Myelin sheath', fn: 'Fatty insulation that speeds up impulses along the axon.', color: '#fdfefe' },
    { id: 'nodes', name: 'Nodes of Ranvier', fn: 'Gaps in the myelin where the impulse jumps, making conduction faster.', color: '#5d6d7e' },
    { id: 'terminals', name: 'Axon terminals', fn: 'Pass the impulse on to the next cell across a synapse.', color: '#c0392b' },
  ],
};

export function partsFor(modelId: string): readonly ModelPart[] {
  return MODEL_PARTS[modelId] ?? [];
}

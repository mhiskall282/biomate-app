package com.biomate.app.data

/**
 * A small, fully offline biology glossary covering common Year 1-2 SHS
 * Biology terms. This is bundled in the app itself (not fetched), so it
 * works with zero connectivity - - intentionally kept short and
 * high-value rather than exhaustive. Extend this list with terms from
 * the actual Year 1-3 manuals once those are available (see README).
 */
data class GlossaryTerm(val term: String, val definition: String)

object OfflineGlossary {
    val terms: List<GlossaryTerm> = listOf(
        GlossaryTerm("Osmosis", "The movement of water molecules from a region of lower solute concentration to a region of higher solute concentration through a partially permeable membrane."),
        GlossaryTerm("Diffusion", "The net movement of particles from a region of higher concentration to a region of lower concentration, down a concentration gradient."),
        GlossaryTerm("Photosynthesis", "The process by which green plants use sunlight, water, and carbon dioxide to produce glucose and oxygen."),
        GlossaryTerm("Respiration", "The process by which cells break down glucose to release energy, using oxygen (aerobic) or without it (anaerobic)."),
        GlossaryTerm("Cell", "The basic structural and functional unit of all living organisms."),
        GlossaryTerm("Cell membrane", "A thin, partially permeable structure surrounding a cell that controls the movement of substances in and out."),
        GlossaryTerm("Nucleus", "The membrane-bound structure in a cell that contains genetic material (DNA) and controls cell activities."),
        GlossaryTerm("Mitochondria", "Cell organelles where aerobic respiration occurs, often called the 'powerhouse of the cell.'"),
        GlossaryTerm("Chlorophyll", "The green pigment in plant cells that absorbs light energy for photosynthesis."),
        GlossaryTerm("Enzyme", "A biological catalyst, usually a protein, that speeds up chemical reactions in living organisms without being used up."),
        GlossaryTerm("DNA", "Deoxyribonucleic acid; the molecule that carries genetic instructions in living organisms."),
        GlossaryTerm("Gene", "A section of DNA that codes for a particular protein or trait, passed from parent to offspring."),
        GlossaryTerm("Chromosome", "A thread-like structure of DNA found in the nucleus, carrying genetic information."),
        GlossaryTerm("Ecosystem", "A community of living organisms interacting with each other and their physical environment."),
        GlossaryTerm("Habitat", "The natural environment in which an organism normally lives."),
        GlossaryTerm("Food chain", "A sequence showing the flow of energy from one organism to another, starting with a producer."),
        GlossaryTerm("Food web", "A network of interconnected food chains within an ecosystem."),
        GlossaryTerm("Producer", "An organism, usually a green plant, that makes its own food through photosynthesis."),
        GlossaryTerm("Consumer", "An organism that obtains energy by feeding on other organisms."),
        GlossaryTerm("Decomposer", "An organism, such as fungi or bacteria, that breaks down dead organic matter, recycling nutrients."),
        GlossaryTerm("Adaptation", "A feature or behavior that helps an organism survive and reproduce in its environment."),
        GlossaryTerm("Natural selection", "The process by which organisms better adapted to their environment tend to survive and reproduce more successfully."),
        GlossaryTerm("Reproduction", "The biological process by which new individual organisms are produced from their parents."),
        GlossaryTerm("Fertilization", "The fusion of a male and female gamete to form a zygote."),
        GlossaryTerm("Germination", "The process by which a seed develops into a new plant."),
        GlossaryTerm("Transpiration", "The loss of water vapor from plant leaves, mainly through stomata."),
        GlossaryTerm("Stomata", "Small pores, usually on the underside of leaves, that allow gas exchange."),
        GlossaryTerm("Xylem", "Plant tissue that transports water and dissolved minerals from roots to leaves."),
        GlossaryTerm("Phloem", "Plant tissue that transports food (sugars) made in the leaves to other parts of the plant."),
        GlossaryTerm("Homeostasis", "The maintenance of a stable internal environment in an organism despite external changes."),
        GlossaryTerm("Excretion", "The removal of metabolic waste products from an organism's body."),
        GlossaryTerm("Digestion", "The breakdown of food into smaller molecules that the body can absorb and use."),
        GlossaryTerm("Circulatory system", "The system of the heart, blood, and blood vessels that transports substances around the body."),
        GlossaryTerm("Nervous system", "The network of nerves and the brain that coordinates an organism's actions and sensory information."),
        GlossaryTerm("Hormone", "A chemical messenger produced by glands that regulates body processes."),
        GlossaryTerm("Species", "A group of organisms capable of interbreeding and producing fertile offspring."),
        GlossaryTerm("Biodiversity", "The variety of living species and ecosystems found in a particular area or on Earth."),
        GlossaryTerm("Classification", "The scientific grouping of organisms based on shared characteristics."),
        GlossaryTerm("Vertebrate", "An animal with a backbone."),
        GlossaryTerm("Invertebrate", "An animal without a backbone."),
        GlossaryTerm("Tissue", "A group of similar cells working together to perform a specific function."),
        GlossaryTerm("Organ", "A structure made of different tissues working together to perform a specific function."),
        GlossaryTerm("Symbiosis", "A close, long-term biological interaction between two different species."),
        GlossaryTerm("Zygote", "The single cell formed by the fusion of a sperm and an egg cell."),
        GlossaryTerm("Metabolism", "The sum of all chemical reactions occurring within a living organism."),
        GlossaryTerm("Vaccine", "A biological preparation that stimulates the immune system to develop protection against a specific disease.")
    )

    fun search(query: String): List<GlossaryTerm> {
        if (query.isBlank()) return terms
        val q = query.trim().lowercase()
        return terms.filter { it.term.lowercase().contains(q) || it.definition.lowercase().contains(q) }
    }
}

package com.biomate.app.data.curriculum

data class CurriculumTopic(
    val id: String,
    val week: Int,
    val section: String,
    val title: String,
    val summary: String,
    val learningIndicator: String,
    val subtopics: List<String>,
    val referenceNotes: String = summary,
    val source: String = "Ghana Ministry of Education Biology Teacher's Manual / Learner Material"
)

/**
 * Curriculum-first catalog extracted from the supplied Ghana SHS Biology
 * materials. The app stores concise summaries rather than reproducing the
 * textbook verbatim; the textbook remains the primary reference for the
 * detailed content/RAG layer added in the backend.
 */
object CurriculumCatalog {
    val topics = listOf(
        CurriculumTopic("rhizopus",1,"Biology as the Science of Life","Rhizopus: characteristics, life processes and economic importance","Study the structure, life processes and economic importance of Rhizopus.","Describe distinctive characteristics, life processes and economic importance of Rhizopus.",listOf("Structure and hyphae","Life processes","Economic importance","Experiential culture activity")),
        CurriculumTopic("mosses",2,"Biology as the Science of Life","Mosses: characteristics and life processes","Explore moss structure, reproduction, life processes and ecological/economic importance.","Describe distinctive characteristics and life processes of mosses.",listOf("Structure","Seven life processes","Alternation of generations","Economic importance")),
        CurriculumTopic("ferns",3,"Biology as the Science of Life","Ferns: characteristics and life processes","Explore fern structure, reproduction, life processes and importance.","Describe distinctive characteristics and life processes of ferns.",listOf("Fronds and rhizomes","Sori and spores","Life cycle","Economic importance")),
        CurriculumTopic("crop-production",4,"Biology as the Science of Life","Biological concepts and crop production","Apply biological concepts and cultural practices to improve crop production.","Explain how biological concepts and cultural practices can improve crop production.",listOf("Cultural practices","Plant nutrition","Pests and disease","Local farming applications")),
        CurriculumTopic("cell-structure",5,"Cytology","Cell theory and cell structures","Connect cell structure to function and classify specialised cells.","Apply knowledge of cell theory and structure to classify cells and relate adaptations to function.",listOf("Cell theory","Plant and animal cells","Organelles","Specialised cells and adaptations")),
        CurriculumTopic("cell-transport",6,"Cytology","Movement of substances across cell membranes","Investigate active transport, endocytosis and exocytosis.","Apply cell structure and function to movement of substances in and out of cells.",listOf("Active transport","Concentration gradients","Endocytosis","Exocytosis","Bulk transport")),
        CurriculumTopic("dna",7,"Cytology","DNA and the Watson-Crick model","Understand DNA structure and its significance in eukaryotic cells.","Describe the Watson-Crick model of DNA and state its significance.",listOf("Nucleotides","Base pairing","Double helix","DNA significance")),
        CurriculumTopic("dna-replication",8,"Cytology","DNA replication","Explore how DNA is copied and why replication matters.","Examine DNA replication and its relevance in living things.",listOf("Helicase","Primase","Polymerase","Leading and lagging strands","Okazaki fragments")),
        CurriculumTopic("rna-transcription",9,"Cytology","RNA transcription","Relate DNA and RNA structure to transcription and gene expression.","Relate DNA/RNA structure to their relevance in living things.",listOf("RNA structure","RNA polymerase","Transcription","mRNA")),
        CurriculumTopic("protein-synthesis",10,"Cytology","Protein synthesis and the genetic code","Trace genetic information from DNA through RNA to protein.","Describe protein formation and explain its relevance in living things.",listOf("Genetic code","Translation","Codons and anticodons","tRNA","Ribosomes")),
        CurriculumTopic("grain-weevil",11,"Diversity of Living Things","Grain weevil: features, life cycle and economic importance","Study the structure, development and economic effects of grain weevils.","Describe distinctive features, life cycle, characteristics and economic importance of grain weevil.",listOf("Structure","Life cycle","Adaptations","Post-harvest losses")),
        CurriculumTopic("butterfly",12,"Diversity of Living Things","Butterfly: features, life cycle and economic importance","Explore complete metamorphosis and the ecological/economic importance of butterflies.","Describe distinctive features, life cycle, characteristics and economic importance of butterfly.",listOf("Body structure","Egg-larva-pupa-adult","Metamorphosis","Pollination")),
        CurriculumTopic("housefly",13,"Diversity of Living Things","Housefly: features, life cycle and economic importance","Investigate housefly biology, disease transmission and control.","Describe distinctive features, life cycle, characteristics and economic importance of housefly.",listOf("Structure","Life cycle","Disease transmission","Control measures")),
        CurriculumTopic("honeybee",14,"Diversity of Living Things","Honeybee: features, life cycle and economic importance","Explore colony organisation, life cycle, pollination and beekeeping value.","Describe distinctive features, life cycle, characteristics and economic importance of honeybee.",listOf("Caste system","Colony organisation","Pollination","Honey and beeswax")),
        CurriculumTopic("tropical-rainforest",15,"Ecology","Tropical rainforest habitat and adaptations","Explore rainforest conditions and organism adaptations.","Describe characteristic features of tropical rainforest and adaptations of organisms.",listOf("Climate","Stratification","Adaptations","Ghanaian rainforest examples")),
        CurriculumTopic("savannah-desert",16,"Ecology","Savannah and desert habitats","Compare environmental conditions and adaptations in savannah and desert habitats.","Describe habitat characteristics and adaptations of organisms in savannah and desert habitats.",listOf("Abiotic factors","Water conservation","Feeding adaptations","Population relationships")),
        CurriculumTopic("lagoon-estuary",17,"Ecology","Lagoon and estuary habitats","Investigate adaptations to brackish and changing aquatic environments.","Describe characteristics and adaptations of organisms in lagoon and estuary habitats.",listOf("Salinity","Tidal influence","Food chains","Ghanaian lagoons and estuaries")),
        CurriculumTopic("seashore",18,"Ecology","Seashore habitat and adaptations","Explore adaptations to waves, tides, salinity and exposure.","Describe characteristic features and adaptations of organisms at the seashore.",listOf("Tides","Waves","Desiccation","Attachment and feeding")),
        CurriculumTopic("freshwater",19,"Ecology","River, pond and lake habitats","Compare freshwater habitats and organism adaptations.","Describe characteristic features and adaptations of organisms in rivers, ponds and lakes.",listOf("Flowing vs standing water","Oxygen","Aquatic adaptations","Food webs")),
        CurriculumTopic("immunisation",20,"Systems of Life","Immunisation, vaccination and inoculation","Distinguish immunisation, vaccination and inoculation and explain their importance.","Distinguish between immunisation, vaccination and inoculation and explain their importance.",listOf("Immune response","Vaccination","Immunisation","Public health")),
        CurriculumTopic("cardiovascular",21,"Systems of Life","Human cardiovascular system","Relate heart, blood vessels and blood components to transport functions.","Discuss the cardiovascular system and relate parts to their functions.",listOf("Heart chambers","Blood vessels","Blood components","Circulation")),
        CurriculumTopic("excretory",22,"Systems of Life","Human excretory system and homeostasis","Explore kidneys and other excretory structures in maintaining internal balance.","Discuss the excretory system and relate its parts to homeostasis.",listOf("Kidney","Nephron","Urine formation","Osmoregulation")),
        CurriculumTopic("plant-transport",23,"Systems of Life","Transport of substances in flowering plants","Investigate xylem, phloem and factors affecting transport.","Explain transport of substances in flowering plants and factors affecting transport.",listOf("Xylem","Phloem","Transpiration","Root pressure","Pressure flow")),
        CurriculumTopic("photosynthesis",24,"Systems of Life","Photosynthesis and factors affecting photosynthesis","Investigate photosynthesis and how environmental factors affect its rate.","Describe photosynthesis and the factors affecting it.",listOf("Light","Carbon dioxide","Water","Chlorophyll","Limiting factors"))
    )

    fun find(id: String): CurriculumTopic? = topics.firstOrNull { it.id == id }

    fun referenceContext(topic: CurriculumTopic): String = when (topic.id) {
        "cell-transport" -> "The supplied Teacher's Manual describes active transport as movement against the concentration gradient, requiring ATP, and covers endocytosis and exocytosis as bulk transport. The learner material contrasts active transport, osmosis and facilitated diffusion in terms of energy and direction."
        "dna" -> "The supplied material describes DNA as a nucleic acid made of nucleotides containing deoxyribose, phosphate and nitrogenous bases. The Watson-Crick model is a double helix with complementary base pairing."
        "dna-replication" -> "The supplied material identifies helicase, primase, DNA polymerase and ligase and explains leading/lagging strand synthesis and Okazaki fragments."
        "rna-transcription" -> "The supplied material explains RNA structure and transcription, including RNA polymerase and the formation of mRNA from a DNA template."
        "protein-synthesis" -> "The supplied material explains the genetic code, codons, anticodons, tRNA, ribosomes and translation of mRNA information into a protein chain."
        "photosynthesis" -> "The supplied curriculum treats photosynthesis as a biochemical process in green plants and examines factors such as light, carbon dioxide, water and temperature as limiting conditions."
        "plant-transport" -> "The supplied learner material distinguishes xylem and phloem, describes upward water/mineral transport in xylem, bidirectional food transport in phloem, and discusses transpiration, root pressure and concentration gradients."
        "cell-structure" -> "The supplied material presents the three core statements of cell theory and relates specialised cell structures such as root hair, palisade mesophyll, xylem, red blood and muscle cells to function."
        else -> topic.summary
    }
}

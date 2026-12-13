package com.biomate.app.simulations

import android.annotation.SuppressLint
import android.webkit.JavascriptInterface
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewmodel.compose.viewModel
import com.biomate.app.ui.components.SimulationAiPanel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import org.json.JSONObject

/**
 * Meiosis State for synchronization with WebView.
 */
data class MeiosisState(
    val stage: String = "Interphase",
    val stageIndex: Int = 0,
    val ploidy: String = "2n = 4",
    val dna: String = "Replicated",
    val separation: String = "None",
    val crossingOver: Boolean = true
)

/**
 * JavaScript Interface bridge for Meiosis simulation.
 */
class MeiosisBridge(
    private val onSimulationStateChanged: (MeiosisState) -> Unit
) {
    @JavascriptInterface
    fun sendSimulationState(json: String) {
        try {
            val data = JSONObject(json)
            val state = MeiosisState(
                stage = data.optString("stage"),
                stageIndex = data.optInt("stageIndex"),
                ploidy = data.optString("ploidy"),
                dna = data.optString("dna"),
                separation = data.optString("separation"),
                crossingOver = data.optBoolean("crossingOver")
            )
            onSimulationStateChanged(state)
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}

class MeiosisViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(MeiosisState())
    val uiState = _uiState.asStateFlow()

    fun updateState(state: MeiosisState) {
        _uiState.value = state
    }
}

/**
 * BioMate Improved Meiosis Screen with AI Integration.
 */
@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MeiosisSimulationScreen(
    viewModel: MeiosisViewModel = viewModel()
) {
    val state by viewModel.uiState.collectAsState()
    val context = LocalContext.current

    Scaffold(
        topBar = {
            TopAppBar(title = { Text("BioMate Lab: Meiosis") })
        }
    ) { padding ->
        Column(modifier = Modifier.padding(padding).fillMaxSize()) {
            Box(modifier = Modifier.weight(1.5f).fillMaxWidth()) {
                AndroidView(
                    factory = {
                        WebView(context).apply {
                            settings.javaScriptEnabled = true
                            settings.domStorageEnabled = true
                            webViewClient = WebViewClient()
                            addJavascriptInterface(
                                MeiosisBridge { newState ->
                                    viewModel.updateState(newState)
                                },
                                "BioMateInterface"
                            )
                            loadDataWithBaseURL(
                                "https://biomate.local/",
                                MEIOSIS_HTML,
                                "text/html",
                                "UTF-8",
                                null
                            )
                        }
                    },
                    modifier = Modifier.fillMaxSize()
                )
            }

            // Unified AI Panel for Meiosis context
            SimulationAiPanel(
                simulation = "Meiosis",
                stateSummary = "Stage: ${state.stage}; " +
                        "Ploidy: ${state.ploidy}; " +
                        "DNA: ${state.dna}; " +
                        "Separation: ${state.separation}; " +
                        "Crossing Over: ${if (state.crossingOver) "Active" else "Disabled"}",
                modifier = Modifier.weight(1f).padding(8.dp)
            )
        }
    }
}

/**
 * Standalone Improved Meiosis Screen without additional BioMate UI.
 */
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun ImprovedMeiosisSimulationScreen(
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val webView = remember {
        WebView(context).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = WebViewClient()
            loadDataWithBaseURL(
                "https://biomate.local/",
                MEIOSIS_HTML,
                "text/html",
                "UTF-8",
                null
            )
        }
    }

    AndroidView(
        factory = { webView },
        modifier = modifier.fillMaxSize()
    )
}

/**
 * Complete SVG + JavaScript simulation HTML with Android Bridge integration.
 */
private val MEIOSIS_HTML = """
<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
:root {
    --bg:#f4faf6;
    --card:#ffffff;
    --green:#4d8b68;
    --green-light:#dff1e5;
    --dark:#20352a;
    --muted:#718077;
    --line:#d9e8de;
    --orange:#c77b35;
}
* { box-sizing:border-box; }
body {
    margin:0;
    background:var(--bg);
    color:var(--dark);
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.app { max-width:440px; margin:auto; padding-bottom:30px; }
.header { padding:20px 17px 14px; background: linear-gradient(145deg, #e8f7ed, #f8fcf9); }
.header-row { display:flex; justify-content:space-between; align-items:center; }
.brand { color:var(--green); font-weight:900; font-size:17px; }
.status { background:var(--green-light); padding:6px 10px; border-radius:10px; font-size:12px; font-weight:800; }
h1 { margin:7px 0 3px; font-size:23px; }
.subtitle { color:var(--muted); font-size:13px; }
main { padding:12px 15px; }
.card { background:var(--card); border:1px solid var(--line); border-radius:19px; padding:13px; margin-bottom:12px; box-shadow: 0 3px 14px rgba(0,0,0,.04); }
.stage { color:var(--green); font-size:15px; font-weight:900; }
.description { color:var(--muted); font-size:13px; line-height:1.45; margin:7px 0 10px; }
svg { width:100%; background:#fbfefc; border:1px solid var(--line); border-radius:17px; }
.controls { display:flex; flex-wrap:wrap; gap:7px; margin-top:9px; }
button { border:none; border-radius:12px; padding:10px 12px; background:var(--green); color:white; font-weight:800; cursor:pointer; }
button.secondary { background:var(--green-light); color:var(--dark); }
.info-row { display:flex; justify-content:space-between; padding:8px 0; border-bottom: 1px solid var(--line); font-size:13px; }
.info-row:last-child { border-bottom:none; }
.small { font-size:11px; color:var(--muted); line-height:1.45; }
.inspect { background:#f1f7f3; border-radius:13px; padding:10px; margin-top:8px; font-size:13px; }
.choice { background:var(--green-light); color:var(--dark); width:100%; text-align:left; margin-top:6px; }
.choice.correct { outline: 3px solid #5b9b72; }
.choice.wrong { outline: 3px solid var(--orange); }
.progress { height:9px; border-radius:10px; overflow:hidden; background:#e4eee7; margin-top:8px; }
.progress-bar { height:100%; width:0%; background:var(--green); transition:.3s; }
</style>
</head>
<body>
<div class="app">
<div class="header">
    <div class="header-row">
        <div class="brand">BioMate</div>
        <div class="status" id="ploidy">2n = 4</div>
    </div>
    <h1>Meiosis Laboratory</h1>
    <div class="subtitle">Explore chromosome behaviour and genetic variation</div>
</div>
<main>
<div class="card">
    <div class="stage" id="stage"></div>
    <div class="description" id="description"></div>
    <svg viewBox="0 0 410 420" id="simulation">
        <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 Z" fill="#4d8b68"/>
            </marker>
        </defs>
        <g id="cells"></g>
        <g id="chromosomes"></g>
        <g id="spindle"></g>
        <g id="events"></g>
        <text x="205" y="405" text-anchor="middle" id="svgLabel" font-size="14" font-weight="800"></text>
    </svg>
    <div class="controls">
        <button onclick="previousStage()">← Back</button>
        <button onclick="nextStage()">Next →</button>
        <button class="secondary" onclick="resetSimulation()">Reset</button>
        <button class="secondary" id="playButton" onclick="togglePlay()">▶ Play</button>
    </div>
</div>
<div class="card">
    <div class="info-row"><span>DNA replicated</span><b id="dna">Yes</b></div>
    <div class="info-row"><span>Chromosome state</span><b id="chromosomeState">2n = 4</b></div>
    <div class="info-row"><span>What separates?</span><b id="separation">None</b></div>
    <div class="info-row"><span>Crossing-over</span><b id="crossingStatus">Not active</b></div>
</div>
<div class="card">
    <b>🔀 Crossing-over experiment</b>
    <p class="small">Toggle crossing-over during Prophase I to observe exchange of genetic material between homologous chromosomes.</p>
    <div class="controls">
        <button class="secondary" onclick="toggleCrossingOver()" id="crossButton">Crossing-over: ON</button>
    </div>
</div>
<div class="card">
    <b>🔬 Chromosome inspection</b>
    <p class="small">Select a chromosome during Prophase I or Metaphase I.</p>
    <div class="inspect" id="inspection">No chromosome selected.</div>
</div>
<div class="card">
    <b>🧠 Predict the next event</b>
    <p class="small" id="question">Advance to a checkpoint.</p>
    <div id="answers"></div>
    <p class="small" id="feedback"></p>
</div>
<div class="card">
    <b>🧬 Genetic variation</b>
    <p class="small">Complete Meiosis II and generate the resulting haploid gametes.</p>
    <button onclick="generateGametes()">Generate gametes</button>
    <div class="inspect" id="gametes">Complete Meiosis II first.</div>
</div>
<div class="card">
    <b>💬 Ask BioMate</b>
    <p class="small">The production version will send the current simulation state together with the learner's question.</p>
    <div class="inspect" id="aiResponse">Ask a question about the current stage.</div>
    <div class="controls">
        <button class="secondary" onclick="askBioMate('Why is this stage important?')">Why?</button>
        <button class="secondary" onclick="askBioMate('What should I observe?')">What should I observe?</button>
    </div>
</div>
<div class="card">
    <b>Meiosis mastery</b>
    <div class="progress"><div class="progress-bar" id="progress"></div></div>
    <p class="small" id="mastery">0% explored</p>
</div>
</main>
</div>
<script>
const stages = [
{ name: "Interphase", description: "DNA is replicated before meiosis begins. The cell remains diploid.", ploidy: "2n = 4", dna: "Replicated", separation: "None", crossing: "Not active" },
{ name: "Prophase I", description: "Homologous chromosomes pair to form tetrads. Crossing-over may occur at chiasmata.", ploidy: "2n = 4", dna: "Replicated", separation: "None", crossing: "Active" },
{ name: "Metaphase I", description: "Homologous chromosome pairs align at the equator. Their orientation contributes to independent assortment.", ploidy: "2n = 4", dna: "Replicated", separation: "None", crossing: "Completed" },
{ name: "Anaphase I", description: "Homologous chromosomes move to opposite poles. Sister chromatids remain joined.", ploidy: "n", dna: "Replicated", separation: "Homologous chromosomes", crossing: "Completed" },
{ name: "Telophase I / Cytokinesis", description: "Two haploid cells form. Chromosomes remain duplicated.", ploidy: "n = 2 / cell", dna: "Replicated", separation: "Completed", crossing: "Completed" },
{ name: "Prophase II", description: "A new spindle forms in each haploid cell. DNA is not replicated again.", ploidy: "n = 2 / cell", dna: "Not replicated", separation: "None", crossing: "Completed" },
{ name: "Metaphase II", description: "Chromosomes align individually at the equator of each haploid cell.", ploidy: "n = 2 / cell", dna: "Not replicated", separation: "None", crossing: "Completed" },
{ name: "Anaphase II", description: "Sister chromatids separate and move towards opposite poles.", ploidy: "n = 2 / cell", dna: "Not replicated", separation: "Sister chromatids", crossing: "Completed" },
{ name: "Telophase II / Cytokinesis", description: "Four genetically distinct haploid cells are produced.", ploidy: "n = 2 / gamete", dna: "Not replicated", separation: "Completed", crossing: "Completed" }
];

let currentStage = 0;
let crossingOver = true;
let playing = false;
let timer = null;
let visitedStages = new Set();

function chromosome(x, y, color, scale = 0.7) {
    return `<g transform="translate(${'$'}{x},${'$'}{y}) scale(${'$'}{scale})">
        <path d="M-18-38 C-10-20 -10-7 0 0 C10 7 10 20 18 38" stroke="${'$'}{color}" stroke-width="8" fill="none" stroke-linecap="round" />
        <path d="M18-38 C10-20 10-7 0 0 C-10 7 -10 20 -18 38" stroke="${'$'}{color}" stroke-width="8" fill="none" stroke-linecap="round" />
        <circle cx="0" cy="0" r="5" fill="#20352a" /></g>`;
}

function cell(x, y, radius = 100) {
    return `<circle cx="${'$'}{x}" cy="${'$'}{y}" r="${'$'}{radius}" fill="#eef8f1" stroke="#8ab59a" stroke-width="3" />`;
}

function sendStateToAndroid() {
    if (window.BioMateInterface && window.BioMateInterface.sendSimulationState) {
        const state = {
            stage: stages[currentStage].name,
            stageIndex: currentStage,
            ploidy: stages[currentStage].ploidy,
            dna: stages[currentStage].dna,
            separation: stages[currentStage].separation,
            crossingOver: crossingOver
        };
        window.BioMateInterface.sendSimulationState(JSON.stringify(state));
    }
}

function renderStage() {
    const stage = stages[currentStage];
    document.getElementById("stage").textContent = stage.name;
    document.getElementById("description").textContent = stage.description;
    document.getElementById("ploidy").textContent = stage.ploidy;
    document.getElementById("dna").textContent = stage.dna;
    document.getElementById("chromosomeState").textContent = stage.ploidy;
    document.getElementById("separation").textContent = stage.separation;
    document.getElementById("crossingStatus").textContent = stage.crossing;
    document.getElementById("svgLabel").textContent = stage.name;

    const cells = document.getElementById("cells");
    const chromosomes = document.getElementById("chromosomes");
    const spindle = document.getElementById("spindle");
    const events = document.getElementById("events");

    cells.innerHTML = ""; chromosomes.innerHTML = ""; spindle.innerHTML = ""; events.innerHTML = "";

    if (currentStage === 0) {
        cells.innerHTML = cell(205,210,150);
        chromosomes.innerHTML = chromosome(180, 210, "#4d8b68") + chromosome(230, 210, "#6e9e82");
    } else if (currentStage === 1) {
        cells.innerHTML = cell(205,210,150);
        chromosomes.innerHTML = chromosome(190, 210, "#4d8b68") + chromosome(220, 210, "#6e9e82");
        if (crossingOver) {
            events.innerHTML = `<path d="M170 175 C195 195 195 225 235 245 M240 175 C215 195 215 225 175 245" stroke="#c77b35" stroke-width="4" stroke-dasharray="7 5" fill="none" />
                <text x="205" y="115" text-anchor="middle" fill="#c77b35" font-size="14" font-weight="900">TETRAD • CHIASMATA</text>`;
        }
    } else if (currentStage === 2) {
        cells.innerHTML = cell(205,210,150);
        chromosomes.innerHTML = chromosome(180, 210, "#4d8b68", .62) + chromosome(230, 210, "#6e9e82", .62);
        spindle.innerHTML = `<path d="M50 210 H145 M360 210 H265" stroke="#4d8b68" stroke-width="4" marker-end="url(#arrow)" />`;
        events.innerHTML = `<text x="205" y="95" text-anchor="middle" font-size="14" font-weight="900">INDEPENDENT ASSORTMENT</text>`;
    } else if (currentStage === 3) {
        cells.innerHTML = cell(205,210,150);
        chromosomes.innerHTML = chromosome(110, 210, "#4d8b68", .62) + chromosome(300, 210, "#6e9e82", .62);
        spindle.innerHTML = `<path d="M205 210 H80 M205 210 H330" stroke="#4d8b68" stroke-width="5" marker-end="url(#arrow)" />`;
        events.innerHTML = `<text x="205" y="95" text-anchor="middle" font-size="15" font-weight="900">HOMOLOGUES SEPARATE</text>`;
    } else if (currentStage >= 4 && currentStage <= 7) {
        cells.innerHTML = cell(115,210,92) + cell(295,210,92);
        if (currentStage === 7) {
            chromosomes.innerHTML = chromosome(115, 155, "#4d8b68", .36) + chromosome(115, 265, "#4d8b68", .36) + chromosome(295, 155, "#6e9e82", .36) + chromosome(295, 265, "#6e9e82", .36);
            events.innerHTML = `<text x="205" y="90" text-anchor="middle" font-size="14" font-weight="900">SISTER CHROMATIDS SEPARATE</text>`;
        } else {
            chromosomes.innerHTML = chromosome(115, 210, "#4d8b68", .5) + chromosome(295, 210, "#6e9e82", .5);
        }
    } else if (currentStage === 8) {
        const positions = [[75,135],[175,135],[235,285],[335,285]];
        positions.forEach((position,index) => {
            cells.innerHTML += cell(position[0], position[1], 55);
            chromosomes.innerHTML += chromosome(position[0], position[1], index % 2 === 0 ? "#4d8b68" : "#6e9e82", .28);
        });
        events.innerHTML = `<text x="205" y="385" text-anchor="middle" fill="#4d8b68" font-size="14" font-weight="900">4 HAPLOID CELLS</text>`;
    }

    visitedStages.add(currentStage);
    updateMastery();
    updateQuestion();
    sendStateToAndroid();
}

function nextStage() { if (currentStage < stages.length - 1) { currentStage++; renderStage(); } }
function previousStage() { if (currentStage > 0) { currentStage--; renderStage(); } }
function resetSimulation() { stopPlaying(); currentStage = 0; visitedStages.clear(); renderStage(); }

function togglePlay() { if (playing) stopPlaying(); else startPlaying(); }
function startPlaying() {
    playing = true;
    document.getElementById("playButton").textContent = "⏸ Pause";
    timer = setInterval(() => { if (currentStage < stages.length - 1) nextStage(); else stopPlaying(); }, 1400);
}
function stopPlaying() { playing = false; clearInterval(timer); document.getElementById("playButton").textContent = "▶ Play"; }

function toggleCrossingOver() { crossingOver = !crossingOver; document.getElementById("crossButton").textContent = crossingOver ? "Crossing-over: ON" : "Crossing-over: OFF"; renderStage(); }

function updateQuestion() {
    const question = document.getElementById("question");
    const answers = document.getElementById("answers");
    const feedback = document.getElementById("feedback");
    answers.innerHTML = ""; feedback.textContent = "";
    let data = null;
    if (currentStage === 2) data = { question: "What separates during the next stage?", correct: "Homologous chromosomes", options: ["Homologous chromosomes", "Sister chromatids", "DNA molecules"] };
    if (currentStage === 3) data = { question: "What is separating now?", correct: "Homologous chromosomes", options: ["Homologous chromosomes", "Sister chromatids", "Centromeres"] };
    if (currentStage === 6) data = { question: "What separates during Anaphase II?", correct: "Sister chromatids", options: ["Sister chromatids", "Homologous chromosomes", "Tetrads"] };

    if (!data) { question.textContent = "Advance to a checkpoint."; return; }
    question.textContent = data.question;
    data.options.forEach(option => {
        const button = document.createElement("button");
        button.className = "choice"; button.textContent = option;
        button.onclick = () => {
            if (option === data.correct) { button.classList.add("correct"); feedback.textContent = "Correct. Observe the chromosome movement."; }
            else { button.classList.add("wrong"); feedback.textContent = "Not quite. Examine what remains joined and what separates."; }
        };
        answers.appendChild(button);
    });
}

function generateGametes() {
    const output = document.getElementById("gametes");
    if (currentStage !== 8) { output.textContent = "Complete Meiosis II first."; return; }
    if (crossingOver) output.innerHTML = `Gamete 1: <b>A-b</b><br>Gamete 2: <b>a-B</b><br>Gamete 3: <b>A-B*</b><br>Gamete 4: <b>a-b*</b><br><br><span class="small">* represents recombinant chromosome combinations.</span>`;
    else output.innerHTML = `Gamete 1: <b>A-B</b><br>Gamete 2: <b>A-B</b><br>Gamete 3: <b>a-b</b><br>Gamete 4: <b>a-b</b>`;
}

function askBioMate(question) {
    const state = {
        simulation: "Meiosis",
        stage: stages[currentStage].name,
        stageIndex: currentStage,
        ploidy: stages[currentStage].ploidy,
        dna: stages[currentStage].dna,
        separation: stages[currentStage].separation,
        crossingOver: crossingOver
    };
    document.getElementById("aiResponse").innerHTML = `<b>Simulation context sent to BioMate AI</b><br><br>${'$'}{question}<br><br><span class="small">Stage: ${'$'}{state.stage}<br>Ploidy: ${'$'}{state.ploidy}<br>Separation: ${'$'}{state.separation}<br>Crossing-over: ${'$'}{state.crossingOver ? "ON" : "OFF"}</span>`;
}

function updateMastery() {
    const percentage = Math.round((visitedStages.size / stages.length) * 100);
    document.getElementById("progress").style.width = percentage + "%";
    document.getElementById("mastery").textContent = percentage + "% explored — " + (percentage === 100 ? "Meiosis sequence complete." : "continue exploring the stages.");
}

renderStage();
</script>
</body>
</html>
""".trimIndent()

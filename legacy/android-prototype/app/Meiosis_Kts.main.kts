#!/usr/bin/env kotlin
<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>BioMate Meiosis Lab</title>
<style>
        body{margin:0;background:#f5faf7;color:#20352a;font-family:Arial,sans-serif}
            .wrap{max-width:430px;margin:auto;padding:16px}.badge{display:inline-block;background:#e2f0e6;border-radius:10px;padding:7px 10px;font-weight:700}
svg{width:100%;background:#fff;border:1px solid #d9e8de;border-radius:18px;margin-top:10px}
button{border:0;border-radius:12px;padding:10px 14px;font-weight:700;background:#4d8b68;color:#fff;margin:4px}
button.alt{background:#e2f0e6;color:#20352a}.note{font-size:13px;color:#718077;line-height:1.45}
</style>
</head>
<body>
<div class="wrap">
<h2>BioMate — Meiosis & Genetic Variation</h2>
<div class="badge" id="stageBadge"></div>
<svg viewBox="0 0 390 430">
<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3Z" fill="#4d8b68"/></marker></defs>
<circle cx="195" cy="215" r="155" fill="#eef8f1" stroke="#8ab59a" stroke-width="4"/>
<circle cx="195" cy="215" r="82" fill="#fff" stroke="#b4cdbc" stroke-width="3"/>
<g id="cells"></g><g id="chromosomes"></g><g id="spindle"></g><g id="crossing"></g>
<text x="195" y="410" text-anchor="middle" id="svgLabel" font-size="16" font-weight="700"></text>
</svg>
<div>
<button onclick="previousStage()">← Back</button>
<button onclick="nextStage()">Next →</button>
<button class="alt" onclick="resetSimulation()">Reset</button>
<button class="alt" onclick="toggleCrossing()">Crossing-over</button>
</div>
<p id="desc" class="note"></p>
<p class="note">Observe the key difference: homologous chromosomes separate in Meiosis I; sister chromatids separate in Meiosis II.</p>
</div>
<script>
        const stages=[
    ["Interphase","DNA is replicated before meiosis begins."],
    ["Prophase I","Homologous chromosomes pair and crossing-over can occur."],
    ["Metaphase I","Homologous pairs align at the equator with independent orientation."],
    ["Anaphase I","Homologous chromosomes separate while sister chromatids remain together."],
    ["Telophase I / Cytokinesis","Two haploid cells form; chromosomes remain duplicated."],
    ["Prophase II","A spindle forms in each haploid cell. There is no second DNA replication."],
    ["Metaphase II","Chromosomes align individually at the equator."],
    ["Anaphase II","Sister chromatids separate toward opposite poles."],
    ["Telophase II / Cytokinesis","Four genetically distinct haploid cells are produced."]
];
let current=0,crossing=true;
function chr(x,y,c,s=.7){return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-16-34C-8-18-8-7 0 0C8 7 8 18 16 34M16-34C8-18 8-7 0 0C-8 7-8 18-16 34" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/></g>`}
function draw(){
    document.getElementById("stageBadge").textContent=stages[current][0];
    document.getElementById("desc").textContent=stages[current][1];
    document.getElementById("svgLabel").textContent=stages[current][0];
    let c=document.getElementById("chromosomes"),s=document.getElementById("spindle"),x=document.getElementById("crossing"),cells=document.getElementById("cells");
    c.innerHTML=s.innerHTML=x.innerHTML=cells.innerHTML="";
    if(current===0)c.innerHTML=chr(175,215,"#4d8b68") + chr(215,215,"#6e9e82");
    if(current===1){c.innerHTML=chr(185,215,"#4d8b68") + chr(205,215,"#6e9e82");if(crossing)x.innerHTML='<text x="195" y="165" text-anchor="middle" fill="#b36e32" font-size="13" font-weight="700">crossing-over</text><path d="M170 180C195 210 195 220 220 250" stroke="#d68a45" stroke-width="5" stroke-dasharray="7 5" fill="none"/>'}
    if(current===2){c.innerHTML=chr(180,215,"#4d8b68") + chr(210,215,"#6e9e82");s.innerHTML='<path d="M65 215H145M325 215H255" stroke="#4d8b68" stroke-width="4" marker-end="url(#arrow)"/>'}
    if(current===3){c.innerHTML=chr(125,215,"#4d8b68") + chr(265,215,"#6e9e82");s.innerHTML='<path d="M195 215H105M195 215H285" stroke="#4d8b68" stroke-width="4" marker-end="url(#arrow)"/>'}
    if(current===4||current===5||current===6||current===7){
        cells.innerHTML='<circle cx="125" cy="215" r="92" fill="#eef8f1" stroke="#8ab59a" stroke-width="3"/><circle cx="265" cy="215" r="92" fill="#eef8f1" stroke="#8ab59a" stroke-width="3"/>';
        if(current===4||current===5||current===6)c.innerHTML=chr(125,215,"#4d8b68",.5)+chr(265,215,"#6e9e82",.5);
        if(current===7)c.innerHTML=chr(125,165,"#4d8b68",.36)+chr(125,265,"#4d8b68",.36)+chr(265,165,"#6e9e82",.36)+chr(265,265,"#6e9e82",.36);
    }
    if(current===8){
        [[80,150],[170,150],[220,285],[310,285]].forEach((p,i)=>{cells.innerHTML+=`<circle cx="${p[0]}" cy="${p[1]}" r="58" fill="#eef8f1" stroke="#8ab59a" stroke-width="3"/>`;c.innerHTML+=chr(p[0],p[1],i%2?"#6e9e82":"#4d8b68",.3)});
        cells.innerHTML+='<text x="195" y="385" text-anchor="middle" fill="#4d8b68" font-size="14" font-weight="700">4 haploid cells</text>';
    }
}
function nextStage(){if(current<8)current++;draw()}function previousStage(){if(current>0)current--;draw()}function resetSimulation(){current=0;crossing=true;draw()}function toggleCrossing(){crossing=!crossing;draw()}draw();
</script>
</body>
</html>

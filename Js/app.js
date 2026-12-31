(() => {
"use strict";
const $ = id => document.getElementById(id);
const NOTES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
let audioCtx = null, samples = [], notes = [], selected = -1, decodedCache = new Map();
const ctx = () => audioCtx || (audioCtx = new (window.AudioContext || window.webkitAudioContext)());
const midiName = midi => `${NOTES[((midi%12)+12)%12]}${Math.floor(midi/12)-1}`;
const midiFrom = (name, octave) => NOTES.indexOf(name) + (Number(octave)+1)*12;
const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
const toast = msg => { const t=$("toast"); t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2300); };
const safeName = s => (s||"instrumento").normalize("NFKD").replace(/[^\w.-]+/g,"_").replace(/^_+|_+$/g,"").slice(0,55)||"instrumento";
function fillOptions(){
  NOTES.forEach(n=>{const o=document.createElement("option");o.value=n;o.textContent=n;$("rootNote").append(o)});
  for(let i=-1;i<=8;i++){const o=document.createElement("option");o.value=i;o.textContent=i;$("rootOctave").append(o)}
  $("rootNote").value="C";$("rootOctave").value="4";
}
function updateCounts(){
  $("sampleCount").textContent=`${samples.length} arquivos`; $("generatedCount").textContent=`${notes.length} notas`; $("editorCount").textContent=notes.length;
  $("clearSamples").disabled=!samples.length;$("shuffleSamples").disabled=samples.length<2;
  $("exportPack").disabled=!notes.length;$("saveProject").disabled=!notes.length;
  $("summaryNotes").textContent=notes.length;$("summarySamples").textContent=samples.length;
  $("summaryLoops").textContent=notes.filter(n=>n.loop).length;
}
async function addFiles(fileList){
  const incoming=[...fileList].filter(f=>f.type.startsWith("audio/")||/\.(wav|mp3|ogg|m4a|flac)$/i.test(f.name));
  for(const file of incoming){
    try{const buffer=await ctx().decodeAudioData(await file.arrayBuffer());samples.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),name:file.name,file,buffer,duration:buffer.duration});}
    catch(e){toast(`Não foi possível abrir ${file.name}`);}
  }
  renderSamples(); updateCounts(); if(incoming.length) toast(`${incoming.length} arquivo(s) processado(s).`);
}
function renderSamples(){
  const list=$("sampleList");list.innerHTML="";
  if(!samples.length){list.className="sample-list empty";list.textContent="Nenhum sample adicionado.";return}
  list.className="sample-list";
  samples.forEach((s,i)=>{const row=document.createElement("div");row.className="sample-row";row.innerHTML=`<span class="sample-num">${String(i+1).padStart(2,"0")}</span><span class="file-name"></span><small>${s.duration.toFixed(2)}s</small>`;row.querySelector(".file-name").textContent=s.name;list.append(row)});
}
function generate(){
  if(!samples.length){toast("Adicione pelo menos um sample primeiro.");return}
  const start=midiFrom($("rootNote").value,$("rootOctave").value), count=clamp(Number($("noteCount").value)||1,1,128);
  $("noteCount").value=count;
  notes=Array.from({length:count},(_,i)=>{const sampleIndex=$("distribution").value==="one"?Math.min(i,samples.length-1):i%samples.length;return {midi:start+i,sampleIndex,pitch:$("transpose").checked?i:0,volume:100,loop:false,loopStart:0,loopEnd:samples[sampleIndex].duration};});
  selected=0;renderKeyboard();renderNoteList();selectNote(0);updateCounts();toast(`${count} notas geradas.`);
}
function renderKeyboard(){
  const el=$("keyboard");el.innerHTML="";el.className="keyboard";
  notes.forEach((n,i)=>{const name=midiName(n.midi),b=document.createElement("button");b.className="key"+(name.includes("#")?" black":"");b.innerHTML=`${name}<small>${n.midi}</small>`;b.title=`Ouvir ${name}`;b.addEventListener("click",()=>playNote(i));el.append(b)});
}
function renderNoteList(){
  const el=$("noteList");el.innerHTML="";el.className="note-list";
  notes.forEach((n,i)=>{const b=document.createElement("button");b.className="note-item"+(i===selected?" selected":"");b.innerHTML=`<b>${midiName(n.midi)}</b><small>${samples[n.sampleIndex]?.name||"Sample"}</small>`;b.addEventListener("click",()=>selectNote(i));el.append(b)});
}
function selectNote(i){
  if(!notes[i])return;selected=i;const n=notes[i],s=samples[n.sampleIndex];
  $("emptyEditor").hidden=true;$("noteDetail").hidden=false;$("detailName").textContent=midiName(n.midi);
  const sel=$("noteSample");sel.innerHTML="";samples.forEach((sample,j)=>{const o=document.createElement("option");o.value=j;o.textContent=sample.name;sel.append(o)});sel.value=n.sampleIndex;
  $("notePitch").value=n.pitch;$("noteVolume").value=n.volume;$("loopEnabled").checked=n.loop;$("loopStart").value=n.loopStart.toFixed(2);$("loopEnd").value=n.loopEnd.toFixed(2);
  $("loopControls").style.opacity=n.loop?"1":".45";$("loopStart").disabled=$("loopEnd").disabled=!n.loop;
  $("durationLabel").textContent=`${s.duration.toFixed(2)} s`;drawWave(s.buffer,n.loopStart,n.loopEnd);renderNoteList();
}
function drawWave(buffer,ls=0,le=0){
  const c=$("waveform"),dpr=window.devicePixelRatio||1,w=c.clientWidth||400,h=100;c.width=w*dpr;c.height=h*dpr;const g=c.getContext("2d");g.scale(dpr,dpr);g.clearRect(0,0,w,h);
  const data=buffer.getChannelData(0),step=Math.max(1,Math.floor(data.length/w)),mid=h/2;
  g.fillStyle="#a78bfa";for(let x=0;x<w;x++){let min=1,max=-1;for(let j=0;j<step;j++){const v=data[x*step+j]||0;if(v<min)min=v;if(v>max)max=v}g.fillRect(x,mid+min*mid,1,Math.max(1,(max-min)*mid))}
  if(le>ls){g.fillStyle="#5ed6a21b";g.fillRect(ls/buffer.duration*w,0,(le-ls)/buffer.duration*w,h);g.strokeStyle="#5ed6a2";g.setLineDash([3,3]);[ls,le].forEach(t=>{g.beginPath();g.moveTo(t/buffer.duration*w,0);g.lineTo(t/buffer.duration*w,h);g.stroke()});g.setLineDash([])}
}
function connectSource(buffer,n,when=0){
  const source=ctx().createBufferSource();source.buffer=buffer;source.playbackRate.value=Math.pow(2,n.pitch/12);
  const gain=ctx().createGain();gain.gain.value=clamp(n.volume,0,200)/100;source.connect(gain).connect(ctx().destination);
  if(n.loop&&n.loopEnd>n.loopStart){source.loop=true;source.loopStart=clamp(n.loopStart,0,buffer.duration);source.loopEnd=clamp(n.loopEnd,source.loopStart+.01,buffer.duration)}
  source.start(when);return source;
}
function playNote(i){
  const n=notes[i],s=samples[n.sampleIndex];if(!n||!s)return;
  if(ctx().state==="suspended")ctx().resume();connectSource(s.buffer,n);selected=i;renderNoteList();$("detailName").textContent=midiName(n.midi);
}
function bindDetail(){
  const update=(key,value)=>{if(selected<0)return;notes[selected][key]=value;updateCounts();renderNoteList()};
  $("noteSample").addEventListener("change",e=>{update("sampleIndex",Number(e.target.value));const n=notes[selected],s=samples[n.sampleIndex];n.loopEnd=s.duration;selectNote(selected)});
  $("notePitch").addEventListener("change",e=>update("pitch",clamp(Number(e.target.value)||0,-48,48)));
  $("noteVolume").addEventListener("change",e=>update("volume",clamp(Number(e.target.value)||0,0,200)));
  $("loopEnabled").addEventListener("change",e=>{update("loop",e.target.checked);selectNote(selected)});
  $("loopStart").addEventListener("change",e=>{const s=samples[notes[selected].sampleIndex];update("loopStart",clamp(Number(e.target.value)||0,0,s.duration-.01));drawWave(s.buffer,notes[selected].loopStart,notes[selected].loopEnd)});
  $("loopEnd").addEventListener("change",e=>{const s=samples[notes[selected].sampleIndex];update("loopEnd",clamp(Number(e.target.value)||s.duration,notes[selected].loopStart+.01,s.duration));drawWave(s.buffer,notes[selected].loopStart,notes[selected].loopEnd)});
  $("previewNote").addEventListener("click",()=>playNote(selected));
}
function writeWav(buffer,bitDepth=16){
  const channels=buffer.numberOfChannels,frames=buffer.length,bytes=bitDepth===32?4:bitDepth===24?3:2;
  const out=new ArrayBuffer(44+frames*channels*bytes),v=new DataView(out),write=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  write(0,"RIFF");v.setUint32(4,36+frames*channels*bytes,true);write(8,"WAVE");write(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,bitDepth===32?3:1,true);v.setUint16(22,channels,true);v.setUint32(24,buffer.sampleRate,true);v.setUint32(28,buffer.sampleRate*channels*bytes,true);v.setUint16(32,channels*bytes,true);v.setUint16(34,bitDepth,true);write(36,"data");v.setUint32(40,frames*channels*bytes,true);
  let p=44;for(let i=0;i<frames;i++)for(let c=0;c<channels;c++){let x=clamp(buffer.getChannelData(c)[i],-1,1);if(bitDepth===32){v.setFloat32(p,x,true)}else if(bitDepth===24){let q=Math.round(x<0?x*8388608:x*8388607);v.setUint8(p,q&255);v.setUint8(p+1,(q>>8)&255);v.setUint8(p+2,(q>>16)&255)}else{v.setInt16(p,Math.round(x<0?x*32768:x*32767),true)}p+=bytes}
  return new Blob([out],{type:"audio/wav"});
}
async function renderNoteWav(n,bitDepth){
  const src=samples[n.sampleIndex].buffer,rate=src.sampleRate,ratio=Math.pow(2,n.pitch/12),length=Math.max(1,Math.ceil(src.length/ratio));
  const off=new OfflineAudioContext(src.numberOfChannels,length,rate),source=off.createBufferSource();source.buffer=src;source.playbackRate.value=ratio;
  const gain=off.createGain();gain.gain.value=clamp(n.volume,0,200)/100;source.connect(gain).connect(off.destination);source.start(0);
  const rendered=await off.startRendering();
  if($("normalize").checked){let peak=0;for(let c=0;c<rendered.numberOfChannels;c++){const a=rendered.getChannelData(c);for(let i=0;i<a.length;i++)peak=Math.max(peak,Math.abs(a[i]))}if(peak>0){for(let c=0;c<rendered.numberOfChannels;c++){const a=rendered.getChannelData(c);for(let i=0;i<a.length;i++)a[i]*=.98/peak}}}
  return writeWav(rendered,bitDepth);
}
async function exportPack(){
  if(!window.JSZip){toast("Biblioteca ZIP não carregou. Verifique a conexão.");return}
  const zip=new JSZip(),name=safeName($("instrumentName").value),bit=Number($("quality").value.slice(3)),mapping=[];
  $("exportPack").disabled=true;$("exportStatus").textContent="Renderizando samples…";
  try{
    for(let i=0;i<notes.length;i++){
      const n=notes[i],filename=`samples/${String(i+1).padStart(3,"0")}_${midiName(n.midi).replace("#","sharp")}.wav`;
      const blob=await renderNoteWav(n,bit);zip.file(filename,blob);
      const loopMode=$("loopExport").value;const keyLow = i===0 ? 0 : n.midi;
      const keyHigh = i===notes.length-1 ? 127 : (i===0 ? notes[i+1].midi-1 : n.midi);
      mapping.push({file:filename,note:midiName(n.midi),midi:n.midi,keyLow,keyHigh,rootKey:n.midi,volume:n.volume/100,pitchSemitones:n.pitch,loop:loopMode==="off"?false:(loopMode==="on"?true:n.loop),loopStart:n.loopStart,loopEnd:n.loopEnd});
      $("exportStatus").textContent=`Renderizando ${i+1}/${notes.length}…`;
    }
    const manifest={format:"Custom Chromatic Studio Sample Map",version:1,instrument:name,createdAt:new Date().toISOString(),notice:"Este pacote ZIP contém samples WAV e mapeamento JSON; não é um preset DWP nativo.",sampleRate:samples[0]?.buffer.sampleRate,bitDepth:bit,notes:mapping};
    zip.file("mapping.json",JSON.stringify(manifest,null,2));zip.file("README.txt",`CUSTOM CHROMATIC STUDIO — ${name}\n\nEste pacote contém WAVs individuais e mapping.json.\nNão renomeie o ZIP para .dwp: ele não é um preset DirectWave nativo.\nUse o mapping.json como referência para mapear cada WAV no seu sampler.\n`);
    const blob=await zip.generateAsync({type:"blob",compression:"DEFLATE"});download(blob,`${name}_samples.zip`);$("exportStatus").textContent="Pacote criado com sucesso.";toast("Pacote ZIP baixado!");
  }catch(e){console.error(e);$("exportStatus").textContent="Falha ao exportar. Tente reduzir a quantidade de notas.";toast("Erro durante a exportação.")}finally{$("exportPack").disabled=false}
}
function download(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
function saveProject(){
  const data={format:"CustomChromaticStudioProject",version:1,instrumentName:$("instrumentName").value,settings:{rootNote:$("rootNote").value,rootOctave:$("rootOctave").value,noteCount:$("noteCount").value,transpose:$("transpose").checked,normalize:$("normalize").checked},notes:notes.map(n=>({...n,sampleName:samples[n.sampleIndex]?.name||""})),sampleNames:samples.map(s=>s.name)};
  download(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),`${safeName(data.instrumentName)}_project.json`);toast("Projeto JSON salvo. Reimporte os áudios ao reabrir.");
}
async function loadProject(file){
  try{const p=JSON.parse(await file.text());if(p.format!=="CustomChromaticStudioProject")throw Error("Formato desconhecido");
    $("instrumentName").value=p.instrumentName||"Projeto";if(p.settings){$("rootNote").value=p.settings.rootNote;$("rootOctave").value=p.settings.rootOctave;$("noteCount").value=p.settings.noteCount;$("transpose").checked=p.settings.transpose;$("normalize").checked=p.settings.normalize}
    if(!samples.length){toast("Projeto carregado. Agora importe os samples originais e gere a escala.");return}
    notes=(p.notes||[]).map(n=>({...n,sampleIndex:Math.max(0,samples.findIndex(s=>s.name===n.sampleName))}));selected=notes.length?0:-1;renderKeyboard();renderNoteList();if(selected>=0)selectNote(0);updateCounts();toast("Projeto carregado.");
  }catch(e){toast("Não foi possível abrir esse projeto JSON.")}
}
function initTabs(){document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".tab,.panel").forEach(x=>x.classList.remove("active"));b.classList.add("active");$(b.dataset.tab).classList.add("active")}))}
$("files").addEventListener("change",e=>addFiles(e.target.files));
$("dropzone").addEventListener("dragover",e=>{e.preventDefault();e.currentTarget.classList.add("drag")});
$("dropzone").addEventListener("dragleave",e=>e.currentTarget.classList.remove("drag"));
$("dropzone").addEventListener("drop",e=>{e.preventDefault();e.currentTarget.classList.remove("drag");addFiles(e.dataTransfer.files)});
$("clearSamples").addEventListener("click",()=>{samples=[];notes=[];selected=-1;renderSamples();renderNoteList();$("keyboard").textContent="Gere uma escala para visualizar as notas.";$("emptyEditor").hidden=false;$("noteDetail").hidden=true;updateCounts()});
$("shuffleSamples").addEventListener("click",()=>{for(let i=samples.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[samples[i],samples[j]]=[samples[j],samples[i]]}renderSamples();toast("Ordem dos samples embaralhada.")});
$("generate").addEventListener("click",generate);$("exportPack").addEventListener("click",exportPack);$("saveProject").addEventListener("click",saveProject);$("loadProject").addEventListener("change",e=>e.target.files[0]&&loadProject(e.target.files[0]));
$("themeBtn").addEventListener("click",()=>document.body.classList.toggle("light"));
initTabs();fillOptions();bindDetail();updateCounts();
})();
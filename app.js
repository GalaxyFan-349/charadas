const app=document.getElementById('app');
let modo,jogadores=[],cfg={tempo:45,qtd:20,infantil:false},fila=[],atual,n=0,token=0,timer,audio,trava,offline='';

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function tela(html){clearInterval(timer);app.onclick=null;app.innerHTML=html}
const $=s=>app.querySelector(s);
const ler=()=>{try{return JSON.parse(localStorage.getItem('usadas'))||[]}catch{return[]}};
const gravar=v=>{try{localStorage.setItem('usadas',JSON.stringify(v))}catch{}};

function falar(texto,fim){
  const t=token;let feito=false;
  const ok=()=>{if(!feito&&t===token){feito=true;fim&&fim()}};
  if(!window.speechSynthesis)return setTimeout(ok,1500);
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(texto);u.lang='pt-BR';u.rate=.95;
  u.voice=speechSynthesis.getVoices().find(v=>v.localService&&/pt[-_]BR/i.test(v.lang))||null;
  u.onend=u.onerror=ok;speechSynthesis.speak(u);
  setTimeout(ok,3000+texto.length*110); // reserva: alguns celulares não avisam o fim
}
function ligarSom(){
  // no iPhone, "playback" faz o som tocar mesmo com o botão de silêncio ligado
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  const AC=window.AudioContext||window.webkitAudioContext;
  audio=audio||new AC();
  if(audio.state!=='running')audio.resume();
}
document.addEventListener('click',()=>{if(audio&&audio.state!=='running')audio.resume()},true);
function tic(forte){
  if(!audio)return;
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  o.type='square';o.frequency.value=forte?1500:1000;g.gain.value=forte?.8:.12;
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+(forte?.09:.04));
}
function alarme(fim){
  let feito=false;const ok=()=>{if(!feito){feito=true;setTimeout(fim,500)}};
  setTimeout(ok,3500); // reserva caso o aparelho não avise o fim do som
  if(!audio)return;
  for(let i=0;i<8;i++){
    const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.25;
    o.type='square';o.frequency.value=i%2?660:990;g.gain.value=.6;
    o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.22);
    if(i===7)o.onended=ok;
  }
}

function inicio(){
  token++;
  tela(`<h1>Charada</h1><p>Escolha o modo de jogo</p>
  <button id="p">Modo Pontuação</button><p><small>Cada charada vale pontos. Vence quem somar mais.</small></p>
  <button id="c" class="alt">Modo Clássico</button><p><small>Vence quem acertar mais charadas.</small></p><small>${offline}</small>`);
  $('#p').onclick=()=>{modo='pontos';nomes()};
  $('#c').onclick=()=>{modo='classico';nomes()};
}
function nomes(){
  const antigos=jogadores.map(j=>j.nome);
  tela(`<h2>Jogadores (até 6)</h2>${[0,1,2,3,4,5].map(i=>`<input maxlength="15" placeholder="Jogador ${i+1}" value="${esc(antigos[i]||'')}">`).join('')}
  <button id="ok">Continuar</button><button class="alt" id="v">Voltar</button>`);
  $('#v').onclick=inicio;
  $('#ok').onclick=()=>{
    const l=[...app.querySelectorAll('input')].map(i=>i.value.trim()).filter(Boolean);
    if(!l.length)return alert('Digite pelo menos um nome.');
    jogadores=l.map(nome=>({nome,pontos:0}));config();
  };
}
function config(){
  const max=CHARADAS.length;
  tela(`<h2>Configurações</h2>
  <label>Tempo para responder (segundos)<input id="t" type="number" min="5" max="600" value="${cfg.tempo}"></label>
  <label>Quantidade de charadas (máximo ${max})<input id="q" type="number" min="1" max="${max}" value="${Math.min(cfg.qtd,max)}"></label>
  <label><input id="i" type="checkbox" ${cfg.infantil?'checked':''}> Modo infantil</label>
  <button class="alt" id="som">Testar som</button><button id="ok">Iniciar</button><button class="alt" id="v">Voltar</button>`);
  $('#v').onclick=nomes;
  $('#som').onclick=()=>{ligarSom();tic(true);falar('Teste de voz')};
  $('#ok').onclick=()=>{
    cfg={tempo:Math.max(5,+$('#t').value||45),qtd:Math.min(max,Math.max(1,+$('#q').value||20)),infantil:$('#i').checked};
    // liberar som e voz precisa de um toque (exigência do iPhone)
    ligarSom();
    navigator.wakeLock?.request('screen').then(l=>trava=l).catch(()=>{});
    sortear();jogadores.forEach(j=>j.pontos=0);n=0;contagem();
  };
}
function sortear(){
  const mistura=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  let usadas=ler();
  let novas=mistura(CHARADAS.filter(c=>!usadas.includes(c.id)));
  fila=novas.slice(0,cfg.qtd);
  if(fila.length<cfg.qtd){ // acabaram as inéditas: recomeça o ciclo
    usadas=[];
    fila=fila.concat(mistura(CHARADAS.filter(c=>!fila.includes(c))).slice(0,cfg.qtd-fila.length));
  }
  gravar(usadas);
}
function contagem(){
  if(n>=fila.length)return ranking();
  token++;const t=token;
  tela(`<h2>Nova charada em</h2><div class="num">3</div>`);
  falar('Nova charada em');
  let k=3;
  setTimeout(()=>{ if(t!==token)return;falar('três');
    timer=setInterval(()=>{
      if(--k){$('.num').textContent=k;falar(k===2?'dois':'um')}
      else{clearInterval(timer);pergunta()}
    },1000);
  },1200);
}
function pergunta(){
  atual=fila[n++];gravar([...new Set([...ler(),atual.id])]);
  mostrar(cfg.tempo,true);
}
function mostrar(resta,lerVoz){
  token++;
  const texto=(cfg.infantil&&atual.infantil)||atual.pergunta;
  tela(`<p>Charada ${n} de ${fila.length}${modo==='pontos'?`, vale ${atual.pontos} pontos`:''}</p>
  <div class="carta">${esc(texto)}</div><div class="num">${resta}</div><p>Toque na tela para responder</p>`);
  const correr=()=>{
    const fim=Date.now()+resta*1000;
    timer=setInterval(()=>{
      const agora=Math.max(0,Math.ceil((fim-Date.now())/1000));
      if(agora===resta)return;
      resta=agora;if(resta)tic(resta<=10);
      $('.num').textContent=resta;
      if(!resta){resposta('Tempo esgotado!',true)}
    },200);
  };
  app.onclick=()=>{token++;window.speechSynthesis?.cancel();escolher(resta)};
  lerVoz?falar(texto,correr):correr();
}
function escolher(resta){
  tela(`<h2>Quem marcou o ponto?</h2>${jogadores.map((j,i)=>`<button data-i="${i}">${esc(j.nome)}</button>`).join('')}
  <button class="alt" id="e">Ninguém acertou, continuar o tempo</button>`);
  app.querySelectorAll('[data-i]').forEach(b=>b.onclick=ev=>{
    ev.stopPropagation();
    const j=jogadores[b.dataset.i];j.pontos+=modo==='pontos'?atual.pontos:1;
    resposta(`Ponto para ${j.nome}!`);
  });
  $('#e').onclick=ev=>{ev.stopPropagation();resta>0?mostrar(resta,false):resposta('Tempo esgotado!',true)};
}
function resposta(titulo,tocar){
  const ultima=n>=fila.length;
  tela(`<h2 class="fim">${esc(titulo)}</h2><div class="carta">${esc(atual.resposta)}${atual.imagem?`<img src="${esc(atual.imagem)}" alt="${esc(atual.resposta)}" onerror="this.remove()">`:''}</div>
  <button id="ok">${ultima?'Ver ranking':'Próxima charada'}</button><p><small id="s"></small></p><button class="alt" id="x">Encerrar jogo</button>`);
  $('#ok').onclick=contagem;$('#x').onclick=ranking;
  let s=12;const t=++token;
  const avancar=()=>{timer=setInterval(()=>{if(--s<=0)contagem();else $('#s').textContent=`Continua sozinho em ${s} s`},1000)};
  const dizer=()=>{if(t===token)falar('A resposta é: '+atual.resposta,avancar)};
  tocar?alarme(dizer):dizer();
}
function ranking(){
  token++;
  const r=[...jogadores].sort((a,b)=>b.pontos-a.pontos);
  const un=modo==='pontos'?'pontos':'charada(s)';
  tela(`<h1>Ranking</h1>${r.map(j=>`<div class="carta">${r.findIndex(x=>x.pontos===j.pontos)+1}º ${esc(j.nome)}<br><small>${j.pontos} ${un}</small></div>`).join('')}
  <button id="ok">Jogar de novo</button>`);
  $('#ok').onclick=inicio;
  trava?.release().catch(()=>{});
}

inicio();
// guarda tudo no aparelho para funcionar sem internet
if('serviceWorker' in navigator&&window.caches){
  navigator.serviceWorker.register('sw.js');
  caches.open('charada').then(c=>Promise.all(
    ['./','index.html','app.js','charadas.js','manifest.json','icon-192.png','icon-512.png',...CHARADAS.map(x=>x.imagem).filter(Boolean)]
    .map(u=>c.add(u).then(()=>1,()=>u.startsWith("img/")))
  )).then(r=>{offline=r.every(Boolean)?'Pronto para jogar sem internet':'Alguns arquivos não foram salvos para uso offline';if(app.querySelector('h1'))inicio()});
}

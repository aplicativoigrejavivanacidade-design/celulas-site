(()=>{const API="https://celulas-organizacoes-teste.onrender.com";let token=localStorage.getItem('sessaoToken');if(!token){location.replace('/login.html');return;}const original=window.fetch.bind(window);window.fetch=async(input,opts={})=>{const u=new URL(input,location.href);if(u.origin===location.origin||u.origin===API){const headers=new Headers(opts.headers);headers.set('Authorization','Bearer '+token);const r=await original(API+u.pathname+u.search,{...opts,headers});if(r.status===401){localStorage.clear();sessionStorage.clear();location.replace('/login.html');}return r;}if(u.hostname.endsWith('onrender.com'))throw Error('Servidor externo bloqueado no ambiente de testes');return original(input,opts);};document.addEventListener('DOMContentLoaded',()=>{const $=id=>document.getElementById(id);const style=document.createElement('style');style.textContent="#avisoSessao{border:0;border-radius:16px;padding:24px;max-width:470px;width:calc(100% - 32px);box-shadow:0 12px 40px #0003;color:#172033;background:#fff;font:15px Arial}#avisoSessao::backdrop{background:#0008}#avisoSessao h2{font-size:22px;margin:0 0 16px}#avisoSessao .actions{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}#avisoSessao button{border:0;border-radius:8px;padding:12px 16px;font-weight:bold;cursor:pointer;color:white;background:#2563eb}#avisoSessao #encerrarAgora{background:#64748b}#avisoSessao button:disabled{opacity:.58;cursor:not-allowed}#avisoSessao .error{color:#b91c1c}#avisoSessao .tempo{font-weight:bold}";document.head.append(style);document.body.insertAdjacentHTML('beforeend',"<dialog aria-labelledby=\"tituloAviso\" aria-modal=\"true\" id=\"avisoSessao\"><div class=\"conteudo\"><h2 id=\"tituloAviso\">Sua sess\u00e3o est\u00e1 prestes a terminar</h2><p>Por seguran\u00e7a, o acesso ser\u00e1 encerrado ap\u00f3s 15 minutos sem atividade.</p><p>Tempo restante: <span class=\"tempo\" id=\"tempoRestante\">05:00</span></p><div class=\"actions\"><button class=\"btn-primary\" id=\"continuarTrabalhando\" type=\"button\">Continuar trabalhando</button><button class=\"btn-secondary\" id=\"encerrarAgora\" type=\"button\">Sair agora</button></div><p class=\"error\" id=\"erroSessao\" role=\"alert\"></p></div></dialog>");const LIMITE_INATIVIDADE=15*60*1000,AVISO_APOS=10*60*1000;
let ultimaAtividade=Date.now(),ultimoPing=Date.now(),pingPendente=false,sessaoEncerrada=false;

function encerrarSessao(){
  if(sessaoEncerrada)return;
  sessaoEncerrada=true;token=null;
  for(const chave of ['sessaoToken','logado','usuario','nomeUsuario','nivelUsuario','usuarioId','celulaUsuario'])localStorage.removeItem(chave);
  $('avisoSessao').close();window.location.replace('/login.html');
}

async function continuarSessao(){
  if(sessaoEncerrada||pingPendente||!token)return false;
  if(Date.now()-ultimaAtividade>=LIMITE_INATIVIDADE){encerrarSessao();return false;}
  pingPendente=true;
  try{
    const r=await fetch(API+'/sessao/continuar',{method:'POST',headers:{Authorization:'Bearer '+token},cache:'no-store'});
    if(r.status===401){encerrarSessao();return false;}
    if(!r.ok)throw Error('Não foi possível confirmar sua sessão.');
    if(sessaoEncerrada)return false;
    ultimoPing=Date.now();ultimaAtividade=Date.now();
    $('erroSessao').textContent='';$('avisoSessao').close();return true;
  }catch(e){$('erroSessao').textContent='Não foi possível renovar o acesso. Verifique a conexão e tente novamente.';return false;}
  finally{pingPendente=false;$('continuarTrabalhando').disabled=false;}
}

function registrarAtividade(){
  if(sessaoEncerrada||!token||document.hidden||$('avisoSessao').open)return;
  const agora=Date.now();
  if(agora-ultimaAtividade>=LIMITE_INATIVIDADE){encerrarSessao();return;}
  if(agora-ultimaAtividade>=AVISO_APOS){mostrarAviso();verificarInatividade();return;}
  ultimaAtividade=agora;
  if(agora-ultimoPing>=45000)continuarSessao();
}

function mostrarAviso(){if(!sessaoEncerrada&&!$('avisoSessao').open)$('avisoSessao').showModal();}
function verificarInatividade(){
  if(sessaoEncerrada||!token)return;
  const restante=LIMITE_INATIVIDADE-(Date.now()-ultimaAtividade);
  if(restante<=0){encerrarSessao();return;}
  if(restante<=LIMITE_INATIVIDADE-AVISO_APOS){
    mostrarAviso();const s=Math.ceil(restante/1000);
    $('tempoRestante').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
  }
}

for(const evento of ['pointerdown','keydown','input','touchstart'])document.addEventListener(evento,registrarAtividade,{passive:true});
$('avisoSessao').addEventListener('cancel',e=>e.preventDefault());
$('continuarTrabalhando').onclick=async()=>{$('continuarTrabalhando').disabled=true;await continuarSessao();};
$('encerrarAgora').onclick=encerrarSessao;
setInterval(verificarInatividade,1000);
window.addEventListener('focus',verificarInatividade);
window.addEventListener('pageshow',verificarInatividade);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verificarInatividade();});

});})();

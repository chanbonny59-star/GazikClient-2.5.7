const $ = id => document.getElementById(id);
let profile = null;
function addLog(line) { const box=$('log'); box.textContent=`[${new Date().toLocaleTimeString('pl-PL')}] ${line}\n`+box.textContent; }
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

function updatePlayerSkin(p){
  const img=$('playerSkin');
  if(!img)return;
  const name=String(p?.name||'Steve').trim();
  // mc-heads zwraca render 3D aktualnego skina przypisanego do nicku/UUID.
  const raw=String(p?.uuid||'');
  const uuid=raw.replace(/[^a-fA-F0-9]/g,'');
  const lookup=(uuid.length===32)?uuid:encodeURIComponent(name);
  img.onerror=()=>{
    if(img.dataset.fallback==='1')return;
    img.dataset.fallback='1';
    img.src='https://mc-heads.net/body/Steve/300';
    addLog(`Nie znaleziono skina dla ${name}; wyświetlam domyślnego Steve'a.`);
  };
  img.dataset.fallback='0';
  img.alt=`Skin gracza ${name}`;
  img.src=`https://mc-heads.net/body/${lookup}/300`;
}
function showProfile(p){profile=p;updatePlayerSkin(p);$('profile').innerHTML=`<div class="avatar">${escapeHtml(p.name.slice(0,1).toUpperCase())}</div><div><b>${escapeHtml(p.name)}</b><small>${p.mode==='microsoft'?'KONTO MICROSOFT':'PROFIL OFFLINE'}</small></div>`;$('accountStatus').textContent=p.mode==='microsoft'?'ZALOGOWANO':'OFFLINE';$('play').disabled=false;$('launchText').textContent='GOTOWY DO GRY';}
function showPage(name){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.page===name));if(name==='mods')refreshFiles('mods','modsList');if(name==='packs')refreshFiles('resourcepacks','packsList');if(name==='packs')refreshFiles('shaderpacks','shadersList');if(name==='versions')refreshVersions();if(name==='modrinth')syncModrinthFilters();}
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.page)));
$('ram').addEventListener('input',()=> $('ramValue').textContent=`${$('ram').value} GB`);
$('loader').addEventListener('change',()=> $('loaderBadge').textContent=$('loader').selectedOptions[0].text.toUpperCase()+' LOADER');
$('gameVersion').addEventListener('input',()=> $('versionBadge').textContent=$('gameVersion').value||'—');
$('msLogin').addEventListener('click',async()=>{const b=$('msLogin');b.disabled=true;addLog('Rozpoczynam logowanie Microsoft...');try{showProfile(await window.gazik.loginMicrosoft());}catch(e){addLog(`Błąd logowania: ${e.message}`);alert(`Logowanie Microsoft nie powiodło się:\n${e.message}\n\nSzczegóły znajdziesz w dzienniku launchera.`);}finally{b.disabled=false;}});
$('offlineLogin').addEventListener('click',async()=>{try{showProfile(await window.gazik.loginOffline($('nickname').value));}catch(e){alert(e.message);}});
$('play').addEventListener('click',async()=>{if(!profile)return;const b=$('play');b.disabled=true;$('launchText').textContent='URUCHAMIANIE...';try{await window.gazik.launchGame({ram:Number($('ram').value),version:$('gameVersion').value,loader:$('loader').value});addLog('Uruchamianie gry przekazane do systemu.');}catch(e){addLog(`Nie udało się uruchomić: ${e.message}`);alert(`Nie udało się uruchomić gry:\n${e.message}`);b.disabled=false;$('launchText').textContent='GOTOWY DO GRY';}});
$('clearLog').addEventListener('click',()=> $('log').textContent='Dziennik wyczyszczony.');
async function refreshFiles(kind,target){const box=$(target);box.innerHTML='<small class="hint">Wczytywanie…</small>';try{const files=await window.gazik.listContent(kind);box.innerHTML=files.length?files.map(f=>`<div class="file-row"><div><b>${escapeHtml(f.name)} ${f.protected?'🔒':''}</b><small>${(f.size/1024/1024).toFixed(2)} MB · ${f.protected?'wymagany mod GazikClient':f.enabled===false?'wyłączony':'aktywny'}</small></div><div class="file-actions">${kind==='mods'?(f.protected?'<span class="hint">Chroniony</span>':`<button class="btn mini" data-toggle="${escapeHtml(f.name)}">${f.enabled===false?'Włącz':'Wyłącz'}</button>`):''}${f.protected?'':`<button class="btn mini danger" data-remove="${escapeHtml(f.name)}">Usuń</button>`}</div></div>`).join(''):'<p class="empty">Brak plików. Kliknij „Dodaj”, aby zainstalować.</p>';
box.querySelectorAll('[data-toggle]').forEach(b=>b.addEventListener('click',async()=>{try{await window.gazik.toggleMod(b.dataset.toggle);refreshFiles(kind,target);}catch(e){alert(e.message);}}));
box.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm(`Usunąć ${b.dataset.remove}?`))return;try{await window.gazik.removeContent(kind,b.dataset.remove);refreshFiles(kind,target);}catch(e){alert(e.message);}}));
}catch(e){box.innerHTML=`<p class="empty">Błąd: ${escapeHtml(e.message)}</p>`;}}
$('addMod').addEventListener('click',async()=>{await window.gazik.addContent('mods');refreshFiles('mods','modsList');});
$('addPack').addEventListener('click',async()=>{await window.gazik.addContent('resourcepacks');refreshFiles('resourcepacks','packsList');});
$('addShader').addEventListener('click',async()=>{await window.gazik.addContent('shaderpacks');refreshFiles('shaderpacks','shadersList');});
async function refreshVersions(){const box=$('versionsList');try{const v=await window.gazik.listVersions();box.innerHTML=v.length?v.map(x=>`<div class="file-row"><div><b>${escapeHtml(x)}</b><small>Zainstalowana wersja</small></div><button class="btn mini" data-use="${escapeHtml(x)}">Użyj na ekranie Graj</button></div>`).join(''):'<p class="empty">Nie ma jeszcze zainstalowanych wersji. Uruchom grę, aby pobrać wybraną instalację.</p>';box.querySelectorAll('[data-use]').forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.use;const match=v.match(/\d+\.\d+(?:\.\d+)?/);if(match)$('gameVersion').value=match[0];$('versionBadge').textContent=$('gameVersion').value;showPage('play');}));}catch(e){box.textContent=e.message;}}
$('refreshVersions').addEventListener('click',refreshVersions);
$('openFolder').addEventListener('click',async()=>{const p=await window.gazik.openGameFolder();$('gamePath').textContent=p;});
window.gazik.onLog(addLog);window.gazik.onProfile(p=>{showProfile(p);syncHomeIdentity();});
window.gazik.onLaunchState(s=>{$('launchText').textContent=s.text.toUpperCase();$('play').disabled=s.busy||!profile;});
window.gazik.onProgress(p=>{if(p&&p.task)addLog(`Postęp: ${p.task}`);});


function syncModrinthFilters(){
  $('mrGameVersion').textContent=$('gameVersion').value||'1.21.4';
  $('mrLoader').textContent=$('loader').selectedOptions[0]?.text||'Fabric';
}
$('gameVersion').addEventListener('change',syncModrinthFilters);
$('loader').addEventListener('change',syncModrinthFilters);
$('mrType').addEventListener('change',()=>{$('mrResults').innerHTML='<p class="empty">Wpisz nazwę dodatku i wyszukaj.</p>';});
async function searchModrinth(){
  const button=$('mrSearch'), box=$('mrResults');
  button.disabled=true;button.textContent='Szukam...';box.innerHTML='<p class="empty">Łączenie z Modrinth...</p>';
  const type=$('mrType').value, query=$('mrQuery').value;
  const gameVersion=$('gameVersion').value||'1.21.4', loader=$('loader').value;
  syncModrinthFilters();
  try{
    const hits=await window.gazik.modrinthSearch({type,query,gameVersion,loader});
    if(!hits.length){box.innerHTML='<p class="empty">Nie znaleziono dodatków zgodnych z wybraną wersją. Spróbuj innej frazy lub wersji Minecrafta.</p>';return;}
    box.innerHTML=hits.map(p=>`<article class="mr-card">
      ${p.icon?`<img class="mr-icon" src="${escapeHtml(p.icon)}" alt="">`:'<div class="mr-icon"></div>'}
      <div class="mr-info"><b>${escapeHtml(p.title)}</b><p>${escapeHtml(p.description||'')}</p><small>Autor: ${escapeHtml(p.author||'Nieznany')} · ${Number(p.downloads||0).toLocaleString('pl-PL')} pobrań</small></div>
      <div class="mr-actions"><button class="btn mini" data-open="${escapeHtml(p.url)}">Strona</button><button class="btn primary" data-install="${escapeHtml(p.id)}">Pobierz</button></div>
    </article>`).join('');
    box.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>window.gazik.openExternal(b.dataset.open)));
    box.querySelectorAll('[data-install]').forEach(b=>b.addEventListener('click',async()=>{
      const install=b, projectId=install.dataset.install;
      install.disabled=true;install.textContent='Pobieram...';
      try{
        const result=await window.gazik.modrinthInstall({type,projectId,gameVersion,loader});
        install.textContent='Pobrano ✓';addLog(`Modrinth: ${result.filename} zainstalowany w ${result.folder}.`);
      }catch(e){install.disabled=false;install.textContent='Pobierz';alert(`Nie udało się pobrać dodatku:\n${e.message}`);}
    }));
  }catch(e){box.innerHTML=`<p class="empty">Błąd połączenia z Modrinth: ${escapeHtml(e.message)}</p>`;}
  finally{button.disabled=false;button.textContent='Szukaj w Modrinth';}
}
$('mrSearch').addEventListener('click',searchModrinth);
$('mrQuery').addEventListener('keydown',e=>{if(e.key==='Enter')searchModrinth();});

// Home dashboard bindings
function syncHomeIdentity(){
  const name=profile?.name||'Gość';
  if(profile)updatePlayerSkin(profile);
  const mode=profile?(profile.mode==='microsoft'?'KONTO MICROSOFT':'PROFIL OFFLINE'):'Zaloguj się, aby grać';
  ['homePlayerName','homeProfileName','rightAccountName'].forEach(id=>{const el=$(id);if(el)el.textContent=name;});
  ['homeProfileMode','rightAccountMode'].forEach(id=>{const el=$(id);if(el)el.textContent=mode;});
  const initial=profile?.name?.slice(0,1).toUpperCase()||'G';
  ['miniAvatar','rightAvatar'].forEach(id=>{const el=$(id);if(el)el.textContent=initial;});
}
const originalShowProfile=showProfile;
showProfile=function(p){originalShowProfile(p);syncHomeIdentity();};
$('ram').addEventListener('input',()=>{const el=$('homeRam');if(el)el.textContent=$('ram').value+' GB';});
document.querySelectorAll('[data-goto]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.goto)));
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.page==='versions')$('launchText').textContent='PROFILE GRY';}));
syncHomeIdentity();
if(!profile)updatePlayerSkin({name:'Steve'});

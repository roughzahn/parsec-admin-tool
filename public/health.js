(()=>{
 const $=id=>document.getElementById(id);
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const header=document.querySelector('header');
 if(!header)return;
 const panel=document.createElement('section');
 panel.id='healthDetailsPanel';panel.className='panel health-details-panel';panel.hidden=true;
 panel.innerHTML='<div class="panel-head"><div><h2>System Health</h2><p>Detaillierter Gateway- und Search-Health-Check einschließlich Komponenten und Diagnoseinformationen.</p></div><div class="health-toolbar"><span id="healthOverall" class="health-pill pending">Wird geprüft …</span><small id="healthCheckedAt">—</small></div></div><div id="healthServices" class="health-services"><p class="empty">Health-Daten werden geladen …</p></div>';
 header.insertAdjacentElement('afterend',panel);
 function serviceStatus(data){
  if(data?.reachable!==true)return 'UNREACHABLE';
  return String(data.details?.status||'UP').toUpperCase();
 }
 function statusClass(status,reachable){if(!reachable)return 'down';const value=String(status||'UNKNOWN').toUpperCase();return value==='UP'?'up':value==='UNKNOWN'?'pending':'down';}
 function renderService(name,data){
  const reachable=data?.reachable===true,details=data?.details??{},status=serviceStatus(data),klass=statusClass(status,reachable);
  const components=details.components&&typeof details.components==='object'?details.components:{};
  const rows=Object.entries(components).map(([component,value])=>{
   const componentStatus=value?.status||'UNKNOWN',componentClass=statusClass(componentStatus,true);
   return '<div class="health-component"><span>'+esc(component)+'</span><span class="health-pill '+componentClass+'">'+esc(componentStatus)+'</span></div>';
  }).join('');
  const detailJson=JSON.stringify(details,null,2)||'Keine Detaildaten vorhanden';
  return '<article class="health-service"><div class="health-service-head"><div><b>'+esc(name)+'</b><small>HTTP '+esc(data?.status??'—')+(data?.error?' · '+esc(data.error):'')+'</small></div><span class="health-pill '+klass+'">'+esc(status)+'</span></div>'+(rows?'<div class="health-components">'+rows+'</div>':'<p class="health-empty">Keine einzelnen Komponenten gemeldet.</p>')+'<details class="health-raw" data-health-service="'+esc(name)+'"><summary>Vollständige Health-Daten anzeigen</summary><pre>'+esc(detailJson)+'</pre></details></article>';
 }
 async function refresh(){
  try{
   const response=await fetch('api/health',{cache:'no-store'});
   const data=await response.json().catch(()=>({}));
   if(response.status===401){panel.hidden=true;return;}
   if(!response.ok)throw Error(data.error||'HTTP '+response.status);
   const services=[['Gateway',data.gateway],['Search',data.search]];
   const openDetails=new Set([...$('healthServices').querySelectorAll('details[open][data-health-service]')].map(node=>node.dataset.healthService));
   $('healthServices').innerHTML=services.map(([name,value])=>renderService(name,value)).join('');
   for(const node of $('healthServices').querySelectorAll('details[data-health-service]'))node.open=openDetails.has(node.dataset.healthService);
   const overall=services.every(([,value])=>serviceStatus(value)==='UP');
   $('healthOverall').className='health-pill '+(overall?'up':'down');
   $('healthOverall').textContent=overall?'Alle Systeme UP':'Mindestens ein Check auffällig';
   $('healthCheckedAt').textContent='Geprüft: '+(data.checkedAt?new Date(data.checkedAt).toLocaleString('de-DE'):'—');
   panel.hidden=overall;
  }catch(error){
   panel.hidden=false;
   $('healthOverall').className='health-pill down';$('healthOverall').textContent='Health-Abfrage fehlgeschlagen';
   $('healthServices').innerHTML='<p class="health-error">'+esc(error.message)+'</p>';
  }
 }
 refresh();setInterval(refresh,4000);
})();
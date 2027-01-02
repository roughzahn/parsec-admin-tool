const $=id=>document.getElementById(id),n=v=>Number(v||0).toLocaleString('de-DE'),date=v=>v?new Date(v).toLocaleString('de-DE'):'—',esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderPerformanceMonitoring(p){
 const panel=$('performancePanel'),status=p?.status||'METRICS_UNAVAILABLE',metrics=p?.metrics||{},evaluated=p?.evaluationMetrics||metrics,thresholds=p?.thresholds||{};
 const labels={WARNING:'Erhöhte Last',CRITICAL:'Kritische Last',METRICS_UNAVAILABLE:'Metriken nicht verfügbar'};
 const visible=['WARNING','CRITICAL','METRICS_UNAVAILABLE'].includes(status);
 panel.hidden=!visible;
 if(!visible)return;
 panel.className='panel load-protection '+(status==='METRICS_UNAVAILABLE'?'unavailable':status==='CRITICAL'?'critical':'warning');
 $('performanceStatus').textContent=labels[status]||status;
 $('performanceMessage').textContent=p?.reason||'Der Gateway-Metrikstatus ist nicht verfügbar.';
 const error=p?.lastError||'';
 $('performanceError').hidden=!error;
 $('performanceError').textContent=error?'Messfehler: '+error:'';
 const mb=v=>v==null?'—':(Number(v)/1024/1024).toLocaleString('de-DE',{maximumFractionDigits:0})+' MiB';
 const pct=v=>v==null?'—':Number(v).toLocaleString('de-DE',{maximumFractionDigits:2})+'%';
 const critical=new Set(p?.criticalMetrics||[]),warning=new Set(p?.warningMetrics||[]);
 const row=(key,label,value,limits,detail='')=>{
  const state=status==='METRICS_UNAVAILABLE'?'Nicht verfügbar':critical.has(key)?'KRITISCH':warning.has(key)?'WARNUNG':'OK';
  const cls=status==='METRICS_UNAVAILABLE'?'unknown':critical.has(key)?'critical':warning.has(key)?'warning':'normal';
  return '<article class="load-metric '+cls+'"><div class="load-metric-main"><b>'+label+'</b><strong>'+value+'</strong><span class="load-state">'+state+'</span></div><small>'+limits+'</small>'+(detail?'<small>'+detail+'</small>':'')+'</article>';
 };
 const ramLimits='Kritisch unter '+mb(thresholds.memoryAvailableBytesCritical)+' frei · Warnung unter '+mb(thresholds.memoryAvailableBytesWarning)+' frei';
 const cpuUsageLimit='Kritisch ab ≥ '+pct(thresholds.cpuUsagePercentMaximum);
 const memoryPsiLimits='Kritisch ab ≥ '+pct(thresholds.memoryPsiSomeAvg10Maximum)+' · Warnung ab ≥ '+pct(thresholds.memoryPsiSomeAvg10Warning);
 const cpuPsiLimits='Kritisch ab ≥ '+pct(thresholds.cpuPsiSomeAvg10Maximum)+' · Warnung ab ≥ '+pct(thresholds.cpuPsiSomeAvg10Warning);
 const ioPsiLimits='Kritisch ab ≥ '+pct(thresholds.ioPsiFullAvg10Maximum)+' · Warnung ab ≥ '+pct(thresholds.ioPsiFullAvg10Warning);
 $('performanceMetrics').innerHTML=
  row('ram','RAM verfügbar',mb(evaluated.memoryAvailableBytes)+' ('+pct(100*Number(evaluated.memoryAvailableBytes||0)/Number(metrics.memoryTotalBytes||1))+')',ramLimits,'Gesamt: '+mb(metrics.memoryTotalBytes))+
  row('cpuUsage','CPU-Auslastung',pct(evaluated.cpuUsagePercent),cpuUsageLimit)+
  row('memoryPsi','RAM-Druck (Memory PSI)',pct(evaluated.memoryPsiSomeAvg10),memoryPsiLimits,'some · 10-Sekunden-PSI-Wert, über 10 Minuten gemittelt')+
  row('cpuPsi','CPU-Druck (CPU PSI)',pct(evaluated.cpuPsiSomeAvg10),cpuPsiLimits,'some · 10-Sekunden-PSI-Wert, über 10 Minuten gemittelt')+
  row('ioPsi','I/O-Druck (I/O PSI)',pct(evaluated.ioPsiFullAvg10),ioPsiLimits,'full · 10-Sekunden-PSI-Wert, über 10 Minuten gemittelt')+
  '<article class="load-metric info"><div class="load-metric-main"><b>Load Average (1 min)</b><strong>'+(metrics.loadAverage1m==null?'—':Number(metrics.loadAverage1m).toLocaleString('de-DE',{maximumFractionDigits:2}))+'</strong><span class="load-state">Info</span></div><small>Zusatzwert · kein eigener kritischer Grenzwert</small></article>';
 $('performanceTiming').textContent='Bewertung: rollierender 10-Minuten-Durchschnitt | Letzte Messung: '+date(p?.lastSampleAt);
}
function render(d){const j=d.jobs||{},active=+j.leased||0,queued=+j.queued||0,dead=+j.dead||0;
$('tracks').textContent=n(d.inventory?.totalTracks);$('leased').textContent=n(active);$('queued').textContent=n(queued);$('dead').textContent=n(dead);
$('workerCount').textContent=n(d.workers?.length)+' Worker';$('workers').innerHTML=(d.workers||[]).map(w=>{const status=w.status||(w.online?'READY':'OFFLINE'),isCpu=w.workerType==='CPU',cooldown=isCpu&&status==='PAUSED',label={STARTING:'Startet',READY:'Bereit',IDLE:'Leerlauf - Modell entladen',OFFLINE:'Offline',PAUSED:'Cooldown'}[status]||status,activity=cooldown?(w.pauseStartedAt&&w.cooldownUntil?'<div class="worker-cooldown"><span>Pausiert seit '+date(w.pauseStartedAt)+'</span><b class="cooldown-countdown" data-started-at="'+esc(w.pauseStartedAt)+'" data-until="'+esc(w.cooldownUntil)+'"></b></div>':'<div class="worker-cooldown">Cooldown aktiv - Zeitangaben nicht verf\u00fcgbar</div>'):isCpu&&status==='READY'?'<div class="worker-activity">'+(Number(w.activeJobs)>0?'Arbeitet gerade':'Wartet auf Auftr\u00e4ge')+'</div>':'';return '<article class="worker"><div class="worker-top"><b>'+esc(w.workerId)+'</b><span class="type '+(w.workerType==='GPU'?'gpu':'')+'">'+esc(w.workerType)+'</span></div><div class="worker-meta"><span class="worker-status '+String(status).toLowerCase()+'">\u25cf '+esc(label)+'</span> - '+n(w.activeJobs)+' / '+n(w.maxConcurrentJobs)+' Jobs<br>Modell: '+esc(w.modelId)+'<br>Heartbeat: '+date(w.lastSeenAt)+'<br>Capabilities: '+esc((w.capabilities||[]).join(', ')||'-')+'</div><div class="worker-throughput"><span>Verarbeitungsgeschwindigkeit</span><strong>'+(w.throughputTracksPerHour==null?'—':Number(w.throughputTracksPerHour).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}))+'</strong><small>'+(w.throughputMeasuredAt?'Tracks/h · rollierender Durchschnitt aus bis zu 6 × 10-Minuten-Intervallen · zuletzt gemessen: '+date(w.throughputMeasuredAt):'Noch keine Messung · 10-Minuten-Intervalle')+'</small></div>'+activity+(w.workerType==='GPU'?'<div class="worker-actions"><button class="reject" data-worker-action="remove" data-worker-id="'+esc(w.workerId)+'">Freigabe widerrufen</button></div>':'')+'</article>';}).join('')||'Noch keine Worker registriert.';updateCooldownCountdowns();
const i=d.ingestionOutbox||{},x=d.deletionOutbox||{};$('ingestionPending').textContent=n(i.pending)+' offen';$('ingestionMeta').textContent=n(i.delivered)+' zugestellt · '+n(i.dead)+' endgültige Fehler';$('deletionPending').textContent=n(x.pending)+' offen';$('deletionMeta').textContent=n(x.delivered)+' zugestellt · '+n(x.dead)+' endgültige Fehler';
const jobs=d.recentJobs||[];$('jobCount').textContent=jobs.length+' zuletzt';$('jobs').innerHTML=jobs.map(x=>'<tr><td title="'+esc(x.path)+'">'+esc(x.path)+'</td><td><span class="state '+String(x.status).toLowerCase()+'">'+esc(x.status)+'</span></td><td>'+esc(x.workerId||'—')+'</td><td>'+n(x.attempt)+' / '+n(x.maxAttempts)+'</td><td>'+date(x.updatedAt)+'</td><td class="error-cell" title="'+esc(x.lastError||'')+'">'+esc(x.lastError||'—')+'</td></tr>').join('')||'<tr><td colspan="6">Noch keine Jobs vorhanden.</td></tr>';
$('updated').textContent='Aktualisiert '+date(d.generatedAt);const s=d.latestScan;$('scanInfo').textContent=s?'Letzter Scan: '+s.status+' · '+n(s.filesSeen)+' Dateien · '+date(s.completedAt||s.startedAt):'Noch kein Bibliotheks-Scan';renderPlaylistScan(d.playlistScan);renderLibraryScan(d.libraryScan);}
function renderPlaylistScan(scan){
 const status=scan?.status||'IDLE',labels={IDLE:'Kein manueller M3U-Scan aktiv',QUEUED:'Wartet auf den Audio-Node',RUNNING:'M3U-Scan läuft',COMPLETED:'M3U-Scan abgeschlossen',FAILED:'M3U-Scan fehlgeschlagen'};
 const panel=$('playlistScanStatus');panel.dataset.status=status;panel.dataset.startedAt=scan?.startedAt||scan?.requestedAt||'';panel.dataset.completedAt=scan?.completedAt||'';
 $('playlistScanLabel').textContent='M3U-Scan: '+(labels[status]||status);
 let details='Der Status wird automatisch aktualisiert.';
 if(status==='QUEUED')details='Angefordert: '+date(scan.requestedAt)+' · Der Auftrag wartet auf Abholung.';
 if(status==='RUNNING')details='Gestartet: '+date(scan.startedAt)+' · Das vollständige M3U-Inventar wird eingelesen und übertragen.';
 if(status==='COMPLETED')details='Gestartet: '+date(scan.startedAt)+' · Beendet: '+date(scan.completedAt)+' · '+n(scan.acceptedPlaylists)+' gültig · '+n(scan.failedPlaylists)+' fehlerhaft.';
 if(status==='FAILED')details='Gestartet: '+date(scan.startedAt)+' · Abgebrochen: '+date(scan.completedAt)+(scan.errorPath?' · '+scan.errorPath:'')+(scan.error?' · '+scan.error:'');
 $('playlistScanDetails').textContent=details;updatePlaylistScanElapsed();
}
function updatePlaylistScanElapsed(){
 const panel=$('playlistScanStatus'),status=panel.dataset.status||'IDLE',start=Date.parse(panel.dataset.startedAt||''),end=Date.parse(panel.dataset.completedAt||'');
 if(!Number.isFinite(start)){$('playlistScanElapsed').textContent='—';return;}
 const finish=Number.isFinite(end)?end:Date.now();$('playlistScanElapsed').textContent=(status==='QUEUED'?'Wartet seit ':status==='RUNNING'?'Läuft seit ':'Dauer: ')+formatDuration((finish-start)/1000);
}
setInterval(updatePlaylistScanElapsed,1000);
function renderLibraryScan(scan){
 const status=scan?.status||'IDLE',labels={IDLE:'Noch kein manueller Bibliotheksscan gestartet',QUEUED:'Wartet auf den Audio-Node',RUNNING:'Bibliotheksscan l\u00e4uft',COMPLETED:'Bibliotheksscan abgeschlossen',FAILED:'Bibliotheksscan fehlgeschlagen'};
 const panel=$('libraryScanStatus');panel.dataset.status=status;panel.dataset.startedAt=scan?.startedAt||scan?.requestedAt||'';panel.dataset.completedAt=scan?.completedAt||'';
 $('libraryScanLabel').textContent='Bibliotheksscan: '+(labels[status]||status);
 let details='Der Status wird automatisch aktualisiert.';
 if(status==='QUEUED')details='Angefordert: '+date(scan.requestedAt)+' - Der Auftrag wartet auf Abholung.';
 if(status==='RUNNING')details='Gestartet: '+date(scan.startedAt)+' - '+n(scan.filesSeen)+' Dateien bisher inventarisiert.';
 if(status==='COMPLETED')details='Gestartet: '+date(scan.startedAt)+' - Beendet: '+date(scan.completedAt)+' - '+n(scan.filesSeen)+' Dateien vollst\u00e4ndig erfasst.';
 if(status==='FAILED')details='Gestartet: '+date(scan.startedAt)+' - Fehlgeschlagen: '+date(scan.completedAt)+(scan.error?' - '+scan.error:'');
 $('libraryScanDetails').textContent=details;
 $('rescanLibrary').disabled=status==='QUEUED'||status==='RUNNING';
 $('rescanLibrary').textContent=status==='QUEUED'||status==='RUNNING'?'Bibliotheksscan l\u00e4uft ...':'Bibliotheksscan starten';
 updateLibraryScanElapsed();
}
function updateLibraryScanElapsed(){
 const panel=$('libraryScanStatus'),status=panel.dataset.status||'IDLE',start=Date.parse(panel.dataset.startedAt||''),end=Date.parse(panel.dataset.completedAt||'');
 if(!Number.isFinite(start)){$('libraryScanElapsed').textContent='-';return;}
 const finish=Number.isFinite(end)?end:Date.now();$('libraryScanElapsed').textContent=(status==='QUEUED'?'Wartet seit ':status==='RUNNING'?'L\u00e4uft seit ':'Dauer: ')+formatDuration((finish-start)/1000);
}
setInterval(updateLibraryScanElapsed,1000);
async function rescanLibrary(){
 const button=$('rescanLibrary');
 if(!confirm('Den vollst\u00e4ndigen Musikdatei-Bestand jetzt neu einlesen? Entfernte Dateien werden aus dem Inventar entfernt. M3U-Playlists und CLAP-Analyse bleiben unber\u00fchrt.'))return;
 button.disabled=true;button.textContent='Bibliotheksscan wird gestartet ...';
 try{
  const response=await fetch('api/library/rescan',{method:'POST'}),result=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(result.error||'HTTP '+response.status);
  await refresh();
 }catch(error){
  alert('Bibliotheksscan konnte nicht gestartet werden: '+error.message);
  button.disabled=false;button.textContent='Bibliotheksscan starten';
 }
}
$('rescanLibrary').addEventListener('click',rescanLibrary);
function selectedFailedJobIds(){
 return [...document.querySelectorAll('.failed-job-checkbox:checked')].map(input=>input.dataset.jobId);
}
function updateRescanButton(){
 const selected=selectedFailedJobIds(),button=$('rescanFailedJobs');
 button.disabled=selected.length===0;
 button.textContent=selected.length?'Re-Scan ('+selected.length+')':'Re-Scan';
 const all=document.querySelectorAll('.failed-job-checkbox'),selectAll=$('selectAllFailedJobs');
 selectAll.checked=all.length>0&&selected.length===all.length;
 selectAll.indeterminate=selected.length>0&&selected.length<all.length;
}
async function loadFailedJobs(){
 const rows=$('failedJobsRows'),count=$('failedJobsCount'),button=$('rescanFailedJobs');
 rows.innerHTML='<tr><td colspan="6">Lade fehlgeschlagene Jobs ...</td></tr>';
 button.disabled=true;
 try{
  const response=await fetch('api/failed-jobs');
  const data=await response.json().catch(()=>[]);
  if(!response.ok)throw Error(data.error||'HTTP '+response.status);
  const jobs=Array.isArray(data)?data:[];
  const audioJobs=jobs.filter(job=>job.sourceType!=='PLAYLIST');
  const playlistJobs=jobs.filter(job=>job.sourceType==='PLAYLIST');
  count.textContent=audioJobs.length+' fehlgeschlagene Audiojobs';
  rows.innerHTML=audioJobs.map(job=>'<tr><td class="failed-select"><input class="failed-job-checkbox" type="checkbox" data-job-id="'+esc(job.jobId)+'" aria-label="Musikdatei zum Re-Scan markieren"></td><td class="failed-path">'+esc(job.path)+'</td><td class="failed-error">'+esc(job.lastError||'Keine Fehlerbeschreibung gespeichert')+'</td><td>'+n(job.attempt)+' / '+n(job.maxAttempts)+'</td><td>'+date(job.createdAt)+'</td><td>'+date(job.updatedAt)+'</td></tr>').join('')||'<tr><td colspan="6" class="empty">Aktuell gibt es keine fehlgeschlagenen Audio-Analysejobs.</td></tr>';
  $('playlistErrorsCount').textContent=playlistJobs.length+' fehlerhafte Playlists';
  $('playlistErrorsRows').innerHTML=playlistJobs.map(job=>'<tr><td class="failed-path">'+esc(job.path)+'</td><td class="failed-error">'+esc(job.lastError||'Keine Fehlerbeschreibung gespeichert')+'</td><td>'+date(job.createdAt)+'</td><td>'+date(job.updatedAt)+'</td></tr>').join('')||'<tr><td colspan="4" class="empty">Aktuell gibt es keine fehlerhaften M3U-Playlists.</td></tr>';
  updateRescanButton();
 }catch(error){
  count.textContent='Fehler beim Laden der Details';
  rows.innerHTML='<tr><td colspan="6" class="failed-error">'+esc(error.message)+'</td></tr>';
  $('playlistErrorsCount').textContent='Fehler beim Laden der M3U-Fehler';
  $('playlistErrorsRows').innerHTML='<tr><td colspan="4" class="failed-error">'+esc(error.message)+'</td></tr>';
 }
}
async function openFailedJobs(){
 $('failedJobsDialog').showModal();
 await loadFailedJobs();
}
async function rescanSelectedFailedJobs(){
 const jobIds=selectedFailedJobIds();
 if(!jobIds.length)return;
 if(!confirm(jobIds.length+' ausgew\u00e4hlte Musikdatei'+(jobIds.length===1?'':'en')+' erneut analysieren lassen?'))return;
 const button=$('rescanFailedJobs');
 button.disabled=true;
 button.textContent='Re-Scan wird gestartet ...';
 try{
  let requeued=0;
  for(let offset=0;offset<jobIds.length;offset+=500){
   const response=await fetch('api/failed-jobs/requeue',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jobIds:jobIds.slice(offset,offset+500)})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(result.error||'HTTP '+response.status);
   requeued+=Number(result.requeued||0);
   button.textContent='Re-Scan '+Math.min(offset+500,jobIds.length)+' / '+jobIds.length;
  }
  await loadFailedJobs();
  await refresh();
  alert(requeued+' Job(s) wurden erneut in die Warteschlange gestellt.');
 }catch(error){
  alert('Re-Scan konnte nicht gestartet werden: '+error.message);
  updateRescanButton();
 }
}
async function rescanPlaylists(){
 const button=$('rescanPlaylists');
 button.disabled=true;
 button.textContent='M3U-Scan wird gestartet ...';
 try{
  const response=await fetch('api/playlists/rescan',{method:'POST'});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(result.error||'HTTP '+response.status);
  await refresh();
  alert('Der M3U-Scan wurde in die Warteschlange gestellt. Den aktuellen Status siehst du im Bereich „M3U-Scan“.');
 }catch(error){
  alert('M3U-Scan konnte nicht gestartet werden: '+error.message);
 }finally{
  button.disabled=false;
  button.textContent='M3U-Scan starten';
 }
}
$('rescanPlaylists').addEventListener('click',rescanPlaylists);
$('openKnownPlaylists').addEventListener('click',()=>$('knownPlaylistsDialog').showModal());
$('closeKnownPlaylists').addEventListener('click',()=>$('knownPlaylistsDialog').close());
$('knownPlaylistsDialog').addEventListener('click',event=>{if(event.target===$('knownPlaylistsDialog'))$('knownPlaylistsDialog').close();});
$('openPlaylistErrors').addEventListener('click',async()=>{ $('playlistErrorsDialog').showModal(); await loadFailedJobs(); });
$('closePlaylistErrors').addEventListener('click',()=>$('playlistErrorsDialog').close());
$('playlistErrorsDialog').addEventListener('click',event=>{if(event.target===$('playlistErrorsDialog'))$('playlistErrorsDialog').close();});
$('failedJobsButton').addEventListener('click',openFailedJobs);
$('closeFailedJobs').addEventListener('click',()=>$('failedJobsDialog').close());
$('rescanFailedJobs').addEventListener('click',rescanSelectedFailedJobs);
$('failedJobsRows').addEventListener('change',event=>{if(event.target.matches('.failed-job-checkbox'))updateRescanButton();});
$('selectAllFailedJobs').addEventListener('change',event=>{
 document.querySelectorAll('.failed-job-checkbox').forEach(input=>input.checked=event.target.checked);
 updateRescanButton();
});
$('failedJobsDialog').addEventListener('click',event=>{if(event.target===$('failedJobsDialog'))$('failedJobsDialog').close();});
$('openStreamHistory').addEventListener('click',()=>$('streamHistoryDialog').showModal());
$('closeStreamHistory').addEventListener('click',()=>$('streamHistoryDialog').close());
$('streamHistoryDialog').addEventListener('click',event=>{if(event.target===$('streamHistoryDialog'))$('streamHistoryDialog').close();});
function formatDuration(seconds){const value=Math.max(0,Math.floor(seconds)),minutes=Math.floor(value/60),rest=value%60;return minutes+'m '+String(rest).padStart(2,'0')+'s';}

function updateCooldownCountdowns(){const now=Date.now();document.querySelectorAll('.cooldown-countdown').forEach(el=>{const started=Date.parse(el.dataset.startedAt),until=Date.parse(el.dataset.until);if(!Number.isFinite(started)||!Number.isFinite(until)){el.textContent='Cooldown-Zeit nicht verf\u00fcgbar';return;}const elapsed=Math.max(0,Math.floor((now-started)/1000)),remaining=Math.max(0,Math.ceil((until-now)/1000));el.textContent=remaining>0?'Pausiert seit '+formatDuration(elapsed)+' \u00b7 N\u00e4chster Batch in '+formatDuration(remaining):'Pausiert seit '+formatDuration(elapsed)+' \u00b7 Cooldown abgelaufen, Statusupdate ausstehend';});}
setInterval(updateCooldownCountdowns,1000);

function renderStreamingLinks(items){
 const rows=Array.isArray(items)?items:[];
 $('streamingLinks').innerHTML=rows.map(link=>'<tr><td><code>'+esc(link.url||('/listen/'+link.code))+'</code><button class="secondary-button" data-stream-link-copy="'+esc(link.url||'')+'" type="button">Kopieren</button></td><td><span class="pill">'+(link.active?'Aktiv':'Widerrufen')+'</span></td><td>'+n(link.activeConnections)+' Player</td><td>'+date(link.lastUsedAt)+'</td><td>'+date(link.createdAt)+'</td><td>'+(link.active?'<button class="secondary-button" data-stream-link-renew="'+esc(link.code)+'" type="button">Erneuern</button> <button class="secondary-button" data-stream-link-revoke="'+esc(link.code)+'" type="button">Widerrufen</button>':'—')+'</td></tr>').join('')||'<tr><td colspan="6" class="empty">Noch keine Streaming-Links vorhanden.</td></tr>';
}
function renderActiveStreams(items){$('activeStreamCount').textContent=items.length+' Streams';$('activeStreams').innerHTML=items.map(s=>'<tr><td>'+esc(s.host||'unbekannt')+'</td><td>'+esc(s.title||'Unbekannter Titel')+'</td><td>'+esc(s.artist||'—')+'</td><td>'+date(s.startedAt)+'</td><td class="stream-duration" data-started-at="'+esc(s.startedAt)+'">—</td></tr>').join('')||'<tr><td colspan="5" class="empty">Aktuell werden keine Audiodaten übertragen.</td></tr>';updateActiveStreamDurations();}
function renderPlaylists(items){
 const rows=Array.isArray(items)?items:[];
 $('playlistCount').textContent=rows.length+' Playlists';
 $('knownPlaylists').innerHTML=rows.map(p=>'<tr><td><b>'+esc(p.name||'Unbenannte Playlist')+'</b></td><td>'+n(p.entryCount)+'</td><td>'+date(p.updatedAt)+'</td></tr>').join('')||'<tr><td colspan="3" class="empty">Keine importierten Playlists bekannt.</td></tr>';
}
function renderStreamHistory(items){
 const rows=items||[];
 $('streamHistoryCount').textContent=rows.length+' Einträge';
 $('streamHistory').innerHTML=rows.map(item=>{
  const started=Date.parse(item.startedAt),ended=item.endedAt?Date.parse(item.endedAt):Date.now();
  const duration=Number.isFinite(started)&&Number.isFinite(ended)?formatDuration((ended-started)/1000):'—';
  const active=!!item.active;
  return '<tr class="stream-history-row '+(active?'active':'ended')+'"><td>'+esc(item.host||'unbekannt')+'</td><td>'+esc(item.title||'Unbekannter Titel')+'</td><td>'+esc(item.artist||'—')+'</td><td>'+date(item.startedAt)+'</td><td>'+duration+'</td><td><span class="stream-history-status '+(active?'active':'ended')+'">'+(active?'Aktiv':'Beendet')+'</span></td></tr>';
 }).join('')||'<tr><td colspan="6" class="empty">In den letzten sieben Tagen wurden keine Wiedergaben erfasst.</td></tr>';
}function updateActiveStreamDurations(){const now=Date.now();document.querySelectorAll('.stream-duration').forEach(el=>{const started=Date.parse(el.dataset.startedAt);el.textContent=Number.isFinite(started)?formatDuration((now-started)/1000):'—';});}
setInterval(updateActiveStreamDurations,1000);

function renderPairing(items){
 const host=$('gpuPairing');
 if(!items.length){host.innerHTML='<div class="empty">Keine offenen GPU-Anfragen.</div>';return;}
 host.innerHTML=items.map(w=>'<article class="pairing-request"><div class="pairing-info"><b>'+esc(w.workerId)+'</b><span class="type gpu">GPU · wartet auf Freigabe</span><small>Hostname (vom Worker gemeldet): '+esc(w.hostname)+'</small><small>Version: '+esc(w.workerVersion||'—')+' · Modell: '+esc(w.modelId)+'</small><small>Capabilities: '+esc((w.capabilities||[]).join(', ')||'—')+'</small><small>Angefragt: '+date(w.createdAt)+' · Ablauf: '+date(w.expiresAt)+'</small></div><div class="pairing-actions"><button data-pairing-action="approve" data-registration="'+esc(w.registrationId)+'">Freigeben</button><button class="reject" data-pairing-action="reject" data-registration="'+esc(w.registrationId)+'">Ablehnen</button></div></article>').join('');
}
function renderVersions(data){
 const projects=data.projects||[];
 $('projectVersions').innerHTML=projects.map(p=>{
  const installed=Array.isArray(p.installed)?p.installed.map(w=>esc(w.workerType||'Worker')+' '+esc(w.version)+' ('+esc(w.status||'unbekannt')+')').join('<br>'):p.installed?esc(p.installed):'Nicht ermittelbar';
  return '<tr><td><b>'+esc(p.name)+'</b></td><td>'+installed+'</td></tr>';
 }).join('')||'<tr><td colspan="2">Keine Projekte konfiguriert.</td></tr>';
}
let alexaCommands=[];
function renderAlexaCommands(data){
 alexaCommands=Array.isArray(data.items)?data.items:[];
 $('alexaCommandCount').textContent=alexaCommands.length+' Befehle';
 const toggle=$('alexaFileLogging');
 if(document.activeElement!==toggle)toggle.checked=!!data.fileLoggingEnabled;
 $('downloadAlexaLog').disabled=!data.logFileAvailable;
 $('alexaCommands').innerHTML=alexaCommands.map((item,index)=>{
  const hits=Number(item.search?.resultCount??item.search?.results?.length??0);
  const recognized=item.recognizedText||item.effectiveQuery||'—';
  const shadow=window.ParsecIntentShadow.summarizeIntentResult(item.intentPlan||item.intentShadow);
  const shadowText=shadow.status==='NOT_RUN'?'—':shadow.intent+' · '+(shadow.confidence===null?'?':Math.round(shadow.confidence*100)+'%');
  const sentToClap=item.semanticQuery||item.search?.semanticQuery||'—';
  const translation=shadow.clapQuery||'NICHT GELIEFERT';
  const translationClass=shadow.clapQuery?'translation-ok':'translation-missing';
  return '<tr class="alexa-command-row" data-command-index="'+index+'" tabindex="0" role="button"><td>'+date(item.timestamp)+'</td><td>'+esc(recognized)+'</td><td>'+esc(item.intentName||item.requestType||'—')+'</td><td class="alexa-query-cell"><span class="query-label">DE · Groq-Eingabe</span>'+esc(item.groqInput?.utterance||recognized||'—')+'</td><td class="alexa-query-cell"><span class="query-label">EN · Groq-Übersetzung</span><span class="'+translationClass+'">'+esc(translation)+'</span></td><td class="alexa-query-cell"><span class="query-label">CLAP-Query</span>'+esc(sentToClap)+'</td><td><span class="state '+(item.outcome==='ERROR'?'dead':item.outcome==='PLAYBACK_STARTED'?'completed':'queued')+'">'+esc(item.outcome||'HANDLED')+'</span></td><td>'+n(hits)+'</td><td><span class="intent-shadow-state '+shadow.status.toLowerCase()+'">'+esc(shadowText)+'</span></td></tr>';
 }).join('')||'<tr><td colspan="9" class="empty">Noch keine Alexa-Befehle erfasst. Sprich einen Befehl zu deinem Echo.</td></tr>';
}
function openAlexaCommand(index){
 const item=alexaCommands[index];if(!item)return;
 const search=item.search||{},results=Array.isArray(search.results)?search.results:[];
 $('alexaCommandTitle').textContent=item.intentName||item.requestType||'Alexa-Befehl';
 $('alexaCommandSummary').textContent=date(item.timestamp)+' · '+(item.outcome||'HANDLED');
 const meta=[
  ['Erkannter Slot-Text',item.recognizedText||'—'],
  ['Tatsächliche Parsec-Suchanfrage',item.effectiveQuery||search.query||'—'],
  ['Antwort von Parsec',item.responseSpeech||'—'],
  ['Antworttyp',Array.isArray(item.responseDirectives)?item.responseDirectives.join(', '):'—'],
  ['Suchdauer',search.seconds!=null?Number(search.seconds).toFixed(3)+' s':'—'],
  ['Groq-Status',window.ParsecIntentShadow.summarizeIntentResult(item.intentPlan||item.intentShadow).label],
  ['Playlist-Auflösung',item.playlistResolution?.status||'—'],
  ['Aufgelöste Playlist',item.playlistResolution?.playlistName||item.playlistName||'—'],
  ['Playlist-Match-Score',item.playlistResolution?.matchScore==null?'—':Number(item.playlistResolution.matchScore).toFixed(3)],
  ['Playlist-Kandidaten',Array.isArray(item.playlistResolution?.candidates)?String(item.playlistResolution.candidates.length):'—'],
  ['Groq-Fehler',item.groqError?((item.groqError.status?'HTTP '+item.groqError.status+': ':'')+(item.groqError.message||'Unbekannter Fehler')+' ('+(item.groqError.context||'')+')'):'-'],
  ['Erkannter Groq-Intent',window.ParsecIntentShadow.summarizeIntentResult(item.intentPlan||item.intentShadow).intent],
  ['Groq-Confidence',window.ParsecIntentShadow.summarizeIntentResult(item.intentPlan||item.intentShadow).confidence===null?'?':Math.round(window.ParsecIntentShadow.summarizeIntentResult(item.intentPlan||item.intentShadow).confidence*100)+' %'],
  ['Englische CLAP-Suchanfrage',window.ParsecIntentShadow.summarizeIntentResult(item.intentPlan||item.intentShadow).clapQuery||'—'],
  ['Tatsächlich an die Suche übergebene semantische Query',item.semanticQuery||search.semanticQuery||'—'],
  ['R?ckfrage erforderlich',window.ParsecIntentShadow.summarizeIntentResult(item.intentPlan||item.intentShadow).requiresClarification?'Ja':'Nein'],
  ['Ergebnis',item.error||item.outcome||'—']
 ];
 $('alexaCommandMeta').innerHTML=meta.map(([label,value])=>'<div><small>'+esc(label)+'</small><b>'+esc(value)+'</b></div>').join('');
 $('alexaCommandGroqInput').textContent=JSON.stringify(item.groqInput||{},null,2);
 $('alexaCommandPlaylistResolution').textContent=JSON.stringify(item.playlistResolution||{},null,2);
 $('alexaCommandSlots').textContent=JSON.stringify(item.slots||{},null,2);
 $('alexaCommandResults').innerHTML=results.map(result=>'<tr><td>'+n(result.rank)+'</td><td><b>'+esc(result.title||result.trackId||'Unbekannter Titel')+'</b><small class="alexa-artist">'+esc(result.artist||'—')+'</small></td><td>'+Number(result.score||0).toFixed(3)+'</td><td>−'+Number(result.penalty||0).toFixed(3)+'</td><td>'+Number(result.effectiveScore??result.score??0).toFixed(3)+'</td><td>'+date(result.lastPlayedAt)+'</td></tr>').join('')||'<tr><td colspan="6" class="empty">Für diesen Befehl wurden keine Suchtreffer erfasst.</td></tr>';
 $('alexaCommandDialog').showModal();
}
$('alexaCommands').addEventListener('click',event=>{
 const row=event.target.closest('tr[data-command-index]');if(row)openAlexaCommand(Number(row.dataset.commandIndex));
});
$('alexaCommands').addEventListener('keydown',event=>{
 if(event.key!=='Enter'&&event.key!==' ')return;
 const row=event.target.closest('tr[data-command-index]');if(row){event.preventDefault();openAlexaCommand(Number(row.dataset.commandIndex));}
});
$('closeAlexaCommand').addEventListener('click',()=>$('alexaCommandDialog').close());
$('alexaCommandDialog').addEventListener('click',event=>{if(event.target===$('alexaCommandDialog'))$('alexaCommandDialog').close();});
$('alexaFileLogging').addEventListener('change',async event=>{
 const checkbox=event.target;checkbox.disabled=true;
 try{
  const response=await fetch('api/alexa-commands/file-logging',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({enabled:checkbox.checked})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(data.error||'HTTP '+response.status);
  checkbox.checked=!!data.fileLoggingEnabled;
 }catch(error){checkbox.checked=!checkbox.checked;alert('Datei-Protokollierung konnte nicht geändert werden: '+error.message);}
 finally{checkbox.disabled=false;}
});
$('downloadAlexaLog').addEventListener('click',()=>{window.location.href='api/alexa-commands/log';});
let refreshInFlight=false;
async function refresh(){
 if(refreshInFlight)return;
 refreshInFlight=true;
 const errors=[];
 const load=async(label,url,renderData)=>{
  const started=Date.now();
  try{
   const response=await fetch(url);
   if(response.status===401){showLogin();throw Error('Anmeldung erforderlich');}
   if(!response.ok)throw Error('HTTP '+response.status);
   const data=await response.json();
   renderData(data);
   const elapsed=Date.now()-started;
   if(elapsed>=1000)console.warn('[dashboard] '+label+' geladen in '+elapsed+'ms');
  }catch(error){
   errors.push(label+': '+error.message);
   console.warn('[dashboard] '+label+' konnte nicht geladen werden:',error);
  }
 };
 const tasks=[
  load('Übersicht','api/overview',data=>{render(data);renderPerformanceMonitoring(data.performanceMonitoring);$('updated').textContent='Aktualisiert '+date(data.generatedAt);}),
  load('Systemstatus','api/health',data=>{
   const ok=data.gateway?.reachable&&data.search?.reachable;
   $('systemDot').style.background=ok?'var(--green)':'var(--red)';
   $('systemStatus').textContent=ok?'Gateway & Search bereit':'Service prüfen';
  }),
  load('GPU-Freigaben','api/gpu-worker-registrations',data=>renderPairing(Array.isArray(data)?data:[])),
  load('Playlists','api/playlists',data=>renderPlaylists(data)),
  load('Audio-Streams','api/active-streams',data=>renderActiveStreams(Array.isArray(data)?data:[])),
  load('Streaming-Links','api/streaming-links',data=>renderStreamingLinks(data)),
  load('Audio-Verlauf','api/stream-history',data=>renderStreamHistory(Array.isArray(data)?data:[])),
  load('Alexa-Sprachbefehle','api/alexa-commands',data=>renderAlexaCommands(data)),
  load('Versionen','api/versions',data=>renderVersions(data))
 ];
 await Promise.allSettled(tasks);
 if(errors.length){
  $('systemStatus').textContent='Teilweise geladen ('+errors.length+')';
  $('systemDot').style.background='var(--red)';
  console.warn('[dashboard] Unvollständige Aktualisierung:',errors.join('; '));
 }
 refreshInFlight=false;
}
$('gpuPairing').addEventListener('click',async e=>{
 const b=e.target.closest('button[data-pairing-action]');if(!b)return;
 b.disabled=true;
 try{
  const r=await fetch('api/gpu-worker-registrations/'+encodeURIComponent(b.dataset.registration)+'/'+b.dataset.pairingAction,{method:'POST'});
  if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error||'HTTP '+r.status);}
  await refresh();
 }catch(err){b.disabled=false;alert('GPU-Freigabe fehlgeschlagen: '+err.message);}
});
$('workers').addEventListener('click',async e=>{
 const b=e.target.closest('button[data-worker-action="remove"]');if(!b)return;
 const workerId=b.dataset.workerId;
 if(!confirm('Vertrauen für GPU-Worker '+workerId+' widerrufen? Seine gespeicherte Geräteidentität wird gesperrt. Beim nächsten Start ist eine neue manuelle Freigabe erforderlich.'))return;
 b.disabled=true;
 try{
  const r=await fetch('api/gpu-workers/'+encodeURIComponent(workerId),{method:'DELETE'});
  if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error||'HTTP '+r.status);}
  await refresh();
 }catch(err){b.disabled=false;alert('GPU-Freigabe konnte nicht widerrufen werden: '+err.message);}
});
$('searchForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;$('results').textContent='Suche läuft …';try{const r=await fetch('api/search',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({query:$('query').value})}),d=await r.json();if(!r.ok)throw Error(d.message||d.error||'HTTP '+r.status);$('results').className='results';$('results').innerHTML=(d.results||[]).map(x=>{const last=x.lastPlayedAt?' · zuletzt '+date(x.lastPlayedAt):' · noch nie abgespielt';const plays=Number(x.playsLast30Days||0);return '<div class="result"><div class="result-info"><b>'+esc(x.title||x.trackId)+'</b><small class="result-artist">'+esc(x.artist||'Künstler unbekannt')+'</small><small>Rang '+n(x.rank)+' · CLAP '+Number(x.score||0).toFixed(3)+' · Penalty −'+Number(x.penalty||0).toFixed(3)+' · Effektiv '+Number(x.effectiveScore??x.score??0).toFixed(3)+'</small><small>'+plays+' Wiedergabe'+(plays===1?'':'n')+' in 30 Tagen'+last+'</small><small class="result-id">'+esc(x.trackId)+'</small></div><button data-track="'+esc(x.trackId)+'">▶ Abspielen</button></div>';}).join('')||'Keine Treffer.';}catch(err){$('results').textContent='Suche fehlgeschlagen: '+err.message;}finally{b.disabled=false;}});
$('results').addEventListener('click',async e=>{const b=e.target.closest('button[data-track]');if(!b)return;b.disabled=true;try{const r=await fetch('api/tracks/'+encodeURIComponent(b.dataset.track)+'/stream-ticket',{method:'POST'}),t=await r.json();if(!r.ok)throw Error('HTTP '+r.status);let p=$('player');if(!p){p=document.createElement('audio');p.id='player';p.controls=true;p.style.width='100%';$('results').prepend(p);}p.src='api/stream/'+encodeURIComponent(t.ticketId);await p.play();}catch(err){b.textContent='Fehler: '+err.message;}finally{b.disabled=false;}});
$('createStreamingLink').addEventListener('click',async()=>{
 const b=$('createStreamingLink');b.disabled=true;
 try{const r=await fetch('api/streaming-links',{method:'POST'}),d=await r.json();if(!r.ok)throw Error(d.error||'HTTP '+r.status);await refresh();}
 catch(e){alert('Streaming-Link konnte nicht erstellt werden: '+e.message);}
 finally{b.disabled=false;}
});
$('streamingLinks').addEventListener('click',async event=>{
 const copy=event.target.closest('button[data-stream-link-copy]');
 if(copy){try{await navigator.clipboard.writeText(copy.dataset.streamLinkCopy);copy.textContent='Kopiert';}catch(e){alert('Kopieren nicht möglich: '+e.message);}return;}
 const renew=event.target.closest('button[data-stream-link-renew]');
 const revoke=event.target.closest('button[data-stream-link-revoke]');
 if(!renew&&!revoke)return;
 const code=(renew||revoke).dataset.streamLinkRenew||(revoke&&revoke.dataset.streamLinkRevoke);
 if(revoke&&!confirm('Streaming-Link '+code+' unwiderruflich sperren?'))return;
 if(renew&&!confirm('Streaming-Link erneuern? Der bisherige Link wird sofort ungültig.'))return;
 const b=renew||revoke;b.disabled=true;
 try{const r=await fetch('api/streaming-links/'+encodeURIComponent(code)+(renew?'/renew':''),{method:renew?'POST':'DELETE'}),d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'HTTP '+r.status);await refresh();}
 catch(e){b.disabled=false;alert('Streaming-Link konnte nicht geändert werden: '+e.message);}
});
let refreshTimer;
function startDashboard(){refresh();loadFailedJobs();if(!refreshTimer)refreshTimer=setInterval(refresh,4000);}
function showLogin(message=''){$('loginOverlay').hidden=false;$('logoutButton').hidden=true;$('loginError').textContent=message;$('adminPassword').focus();}
async function initAuth(){try{const r=await fetch('api/auth/status',{cache:'no-store'}),s=await r.json();if(s.passwordRequired&&!s.authenticated){showLogin();return;}$('loginOverlay').hidden=true;$('logoutButton').hidden=!s.passwordRequired;startDashboard();}catch(e){showLogin('Anmeldung konnte nicht geprueft werden. Bitte erneut versuchen.');}}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;$('loginError').textContent='';try{const r=await fetch('api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:$('adminPassword').value})}),d=await r.json();if(!r.ok)throw Error(d.error||'Anmeldung fehlgeschlagen');$('adminPassword').value='';$('loginOverlay').hidden=true;$('logoutButton').hidden=false;startDashboard();}catch(err){$('loginError').textContent=err.message;$('adminPassword').select();}finally{b.disabled=false;}});
$('logoutButton').addEventListener('click',async()=>{await fetch('api/auth/logout',{method:'POST'});showLogin('Du wurdest abgemeldet.');});
initAuth();


/* Search Lab: text-only Alexa simulation isolated from all Echo devices. */
const searchLabDeviceId='search-lab-'+crypto.randomUUID();
const searchLabConversationId=crypto.randomUUID();
const searchLabHistory=[];
function setSearchLabStatus(message){$('searchLabStatus').textContent=message;}
function startSearchLabAudio(url,autoPlay=false,offsetMs=0){
 const player=$('player');player.hidden=false;player.style.width='100%';
 player.onloadedmetadata=()=>{
  if(Number(offsetMs)>0)player.currentTime=Number(offsetMs)/1000;
  if(autoPlay)player.play().catch(error=>setSearchLabStatus('Player konnte nicht starten: '+error.message));
 };
 player.src=url;
}
function renderSearchLabQueue(queue,currentIndex=0){
 if(!Array.isArray(queue)||!queue.length)return '';
 return '<div class="search-lab-queue"><b>Testsitzungs-Warteschlange</b>'+queue.map((track,index)=>'<div class="search-lab-queue-item '+(index===currentIndex?'current':'')+'"><span>'+n(index+1)+'. '+esc(track.title||'Unbekannter Titel')+'</span><small>'+esc(track.artist||'Künstler unbekannt')+'</small></div>').join('')+'</div>';
}
function renderSearchLabPlayback(data,autoPlay=false){
 const result=data.result||data;
 if(data.intent==='LIST_PLAYLISTS'&&Array.isArray(result)){
  $('results').className='results';
  $('results').innerHTML=result.map(playlist=>'<div class="result"><div class="result-info"><b>'+esc(playlist.name||'Unbenannte Playlist')+'</b><small>'+n(playlist.entries?.length)+' Tracks</small></div></div>').join('')||'Keine importierten Playlists gefunden.';
  return;
 }
 const playback=result.playback||result,audio=playback.audioItem,queue=playback.queue||result.queue||[];
 if(data.intent==='PLAY_PLAYLIST'&&!audio&&Array.isArray(result.candidates)&&result.candidates.length){
  $('results').className='results';
  $('results').innerHTML='<div class="search-lab-response">Playlist-Auflösung: '+esc(result.status||'Unbekannt')+'</div>'+result.candidates.map(candidate=>'<div class="result"><div class="result-info"><b>'+esc(candidate.name||'Unbekannte Playlist')+'</b><small>Match-Score '+Number(candidate.score||0).toFixed(3)+'</small></div></div>').join('');
  return;
 }
 if(audio){
  setSearchLabStatus('Jetzt läuft: '+(audio.title||'Unbekannter Titel')+' — '+(audio.artist||'Künstler unbekannt'));
  if(autoPlay)startSearchLabAudio(audio.url,true,Number(audio.offsetInMilliseconds||0));
  else if(data.intent==='PAUSE')$('player').pause();
  else if(data.intent==='STOP'){$('player').pause();$('player').removeAttribute('src');}
  return;
 }
 if(data.intent==='PAUSE'){$('player').pause();setSearchLabStatus('Wiedergabe pausiert.');return;}
 if(data.intent==='STOP'){$('player').pause();$('player').removeAttribute('src');setSearchLabStatus('Wiedergabe gestoppt.');return;}
 if(queue.length){
  const current=queue[Number(playback.currentIndex||0)]||queue[0];
  setSearchLabStatus('Aktueller Titel: '+(current.title||'Unbekannter Titel')+' — '+(current.artist||'Künstler unbekannt')+' · '+(playback.state||'Wiedergabe'));
 }else if(result.message||result.status)setSearchLabStatus(result.message||result.status);
}
function renderSearchLabSearch(data){
 const search=data.search||{},items=search.results||[];
 $('results').className='results';
 $('results').innerHTML=items.map(x=>{
  const last=x.lastPlayedAt?' · zuletzt '+date(x.lastPlayedAt):' · noch nie abgespielt',plays=Number(x.playsLast30Days||0);
  return '<div class="result"><div class="result-info"><b>'+esc(x.title||x.trackId)+'</b><small class="result-artist">'+esc(x.artist||'Künstler unbekannt')+'</small><small>Rang '+n(x.rank)+' · CLAP '+Number(x.score||0).toFixed(3)+' · Penalty −'+Number(x.penalty||0).toFixed(3)+' · Effektiv '+Number(x.effectiveScore??x.score??0).toFixed(3)+'</small><small>'+plays+' Wiedergabe'+(plays===1?'':'n')+' in 30 Tagen'+last+'</small><small class="result-id">'+esc(x.trackId)+'</small></div><button data-track="'+esc(x.trackId)+'">▶ Abspielen</button></div>';
 }).join('')||'<div class="search-lab-response">'+esc(search.clarificationQuestion||'Keine Treffer.')+'</div>';
}
$('searchForm').addEventListener('submit',async event=>{
 event.preventDefault();event.stopImmediatePropagation();
 const button=$('searchLabSubmit'),utterance=$('query').value.trim();
 button.disabled=true;setSearchLabStatus(utterance?'Groq analysiert den Befehl …':'Starte eine zufällige Testsitzung …');
 $('results').className='results empty';$('results').textContent='Bitte warten …';
 try{
  const response=await fetch('api/search-lab/command',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({utterance,conversationId:searchLabConversationId,deviceId:searchLabDeviceId,history:searchLabHistory.slice(-8),offsetMs:Number.isFinite($('player').currentTime)?Math.floor($('player').currentTime*1000):null})});
  const data=await response.json();if(!response.ok)throw Error(data.message||data.error||'HTTP '+response.status);
  if(utterance)searchLabHistory.push({role:'user',content:utterance});
  const intent=data.intent||'UNKNOWN',message=data.message||data.result?.message||data.search?.clarificationQuestion||'';
  if(utterance)searchLabHistory.push({role:'assistant',content:'Intent: '+intent+(message?' — '+message:'')});
  const parameters=data.parameters||{},detail=parameters.clapQuery?' · CLAP: '+parameters.clapQuery:parameters.playlistName?' · Playlist: '+parameters.playlistName:'';
  setSearchLabStatus('Erkannter Intent: '+intent+' · Confidence '+Number(data.confidence||0).toFixed(2)+(message?' · '+message:'')+detail);
  if(data.search)renderSearchLabSearch(data);
  else renderSearchLabPlayback(data,intent==='RANDOM_PLAYBACK'||intent==='NEXT_TRACK'||intent==='PREVIOUS_TRACK'||intent==='RESUME');
 }catch(error){setSearchLabStatus('Fehler: '+error.message);$('results').textContent='Befehl fehlgeschlagen.';}
 finally{button.disabled=false;}
},true);
$('results').addEventListener('click',async event=>{
 event.stopImmediatePropagation();
 const trackButton=event.target.closest('button[data-track]'),audioButton=event.target.closest('button[data-audio-url]');
 if(audioButton){startSearchLabAudio(audioButton.dataset.audioUrl,true,Number(audioButton.dataset.audioOffset||0));setSearchLabStatus('Wiedergabe in der isolierten Testsitzung.');return;}
 if(!trackButton)return;
 trackButton.disabled=true;
 try{
  const response=await fetch('api/search-lab/play',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({trackId:trackButton.dataset.track,conversationId:searchLabConversationId,deviceId:searchLabDeviceId})});
  const data=await response.json();if(!response.ok)throw Error(data.message||data.error||'HTTP '+response.status);
  renderSearchLabPlayback(data,true);setSearchLabStatus('Wiedergabe in der isolierten Testsitzung gestartet.');
 }catch(error){trackButton.textContent='Fehler: '+error.message;}
 finally{trackButton.disabled=false;}
},true);

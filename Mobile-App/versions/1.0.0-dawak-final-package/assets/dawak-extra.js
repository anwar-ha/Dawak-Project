(() => {
    'use strict';
    const el = id => document.getElementById(id);
    const customKey = 'dawak.custom-medicines.v1';
    let customs = [];
    window.loadCustomMedicines = () => {
        try {
            const stored = JSON.parse(readStoredValue(customKey) || '[]');
            if (!Array.isArray(stored)) throw Error('Invalid custom list');
            customs = [];
            for (const item of stored) {
                try { const name = Student2Parser.addCustomMedicine(item); if (!customs.some(x => x.toLowerCase() === name.toLowerCase())) customs.push(name); }
                catch (_) { /* invalid stored entry cannot become a medicine */ }
            }
        } catch (_) { customs = []; }
    };
    // Initialize independently, since the original asynchronous initialization may already have started.
    Student2Parser.loadCatalog().then(window.loadCustomMedicines).catch(() => {});
    window.offerCustomMedicine = result => {
        const relevant = result.issues.some(issue => ['missing_medicine','uncertain_medicine','unparsed_qualifier'].includes(issue));
        el('customMedicinePanel').hidden = !relevant;
        el('customMedicineConsent').checked = false;
        el('customMedicineName').value = '';
        el('customMedicineStatus').textContent = '';
    };
    el('saveCustomMedicine').addEventListener('click', async () => {
        const button = el('saveCustomMedicine');
        if (!el('customMedicineConsent').checked) { el('customMedicineStatus').textContent = 'Check the medicine package and confirm the exact name first.'; return; }
        button.disabled = true;
        try {
            await Student2Parser.loadCatalog();
            const name = Student2Parser.customLabel(el('customMedicineName').value);
            if (Student2Parser.hasMedicine(name)) throw Error('This name is already recognized. Correct the instruction and confirm it again.');
            const next = [...customs, name];
            if (!writeStoredValue(customKey, JSON.stringify(next))) { writeStoredValue(customKey, JSON.stringify(customs)); throw Error('Persistent storage is unavailable. The custom medicine was not saved permanently.'); }
            Student2Parser.addCustomMedicine(name);
            customs = next;
            el('customMedicinePanel').hidden = true;
            el('customMedicineConsent').checked = false;
            el('medText').focus();
            showParserFeedback('Custom name saved. Review the original instruction, then confirm it again. Nothing has been scheduled.');
            notifyUser('Custom medicine saved on this phone.');
        } catch (error) { el('customMedicineStatus').textContent = error.message; }
        finally { button.disabled = false; }
    });
    function sortDoses(doses) { return [...doses].sort((a,b) => a.time.localeCompare(b.time) || a.compartment-b.compartment); }
    function timeline(node, doses, label) {
        node.replaceChildren();
        if (!doses.length) { const p=document.createElement('p');p.className='empty-state';p.textContent='No daily doses in this schedule.';node.append(p);return; }
        for (const dose of sortDoses(doses)) {
            const row=document.createElement('div');row.className='timeline-row';
            const time=document.createElement('span');time.className='timeline-time';time.textContent=dose.time;
            const info=document.createElement('div');const name=document.createElement('strong');name.textContent=dose.medicine;
            const meta=document.createElement('span');meta.className='timeline-meta';meta.textContent=`Compartment ${dose.compartment} · ${dose.enabled?label:'Disabled'}`;
            info.append(name,meta);row.append(time,info);node.append(row);
        }
    }
    window.renderDailySchedule = () => {
        const now=new Date(), time=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
        el('dailyDate').textContent=now.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
        try {
            const doses=sortDoses(DawakSchedule.fromRows(medicationList));
            timeline(el('dailyTimeline'),doses,'Scheduled daily');
            const enabled=doses.filter(d=>d.enabled), next=enabled.find(d=>d.time>=time)||enabled[0];
            el('dailyNext').textContent=next?`Next planned time: ${next.time} ${next.time<time?'tomorrow':'today'} · ${next.medicine} · Compartment ${next.compartment}`:'No planned doses.';
        } catch(error) { el('dailyTimeline').textContent=error.message;el('dailyNext').textContent='Schedule needs review.'; }
    };
    el('shareConsent').addEventListener('change',()=>{el('copyDaily').disabled=!el('shareConsent').checked;if(!el('shareConsent').checked){el('dailyShareText').hidden=true;el('dailyShareText').value='';}});
    el('copyDaily').addEventListener('click',async()=>{
        if(!el('shareConsent').checked)return;
        try {
            const doses=sortDoses(DawakSchedule.fromRows(medicationList));
            const text=['Dawak — phone schedule snapshot',`Created: ${new Date().toLocaleString()}`,'Daily planned times; not proof of dispensing.',...doses.map(d=>`${d.time} — ${d.medicine} (Compartment ${d.compartment})`)].join('\n');
            const field=el('dailyShareText');field.value=text;field.hidden=false;field.focus();field.select();
            let copied=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(text);copied=true;}}catch(_){}
            if(!copied)try{copied=document.execCommand('copy');}catch(_){}
            el('dailyShareStatus').textContent=copied?'Copied. Share only with your chosen family member.':'Select and copy the text above to share manually.';
        } catch(error){el('dailyShareStatus').textContent=error.message;}
    });
    let familyClient=null, familyOnline=false, familySchedule, familyError='', familyBusy=false;
    function familyRender(){
        el('familyLogin').hidden=!!familyClient;el('familyLogout').hidden=!familyClient;el('familyLoginButton').disabled=familyBusy;el('familyLogout').disabled=familyBusy;
        el('familyTimeline').replaceChildren();
        if(familyError){el('familyStatus').textContent=familyError;return;}
        if(!familyClient){el('familyStatus').textContent=familyBusy?'Signing in…':'Not connected.';return;}
        if(!familyOnline){el('familyStatus').textContent='Disconnected — live schedule hidden until connection returns.';return;}
        if(familySchedule===undefined){el('familyStatus').textContent='Waiting for a live authorized schedule…';return;}
        try{const doses=DawakSchedule.records(familySchedule);el('familyStatus').textContent=familySchedule?`Live published schedule · v${familySchedule.version}`:'No published schedule.';timeline(el('familyTimeline'),doses,'Published daily');}
        catch(e){el('familyStatus').textContent='Invalid published schedule; contact the administrator.';}
    }
    el('familyLogin').addEventListener('submit',async event=>{
        event.preventDefault();if(familyBusy||familyClient)return;
        familyBusy=true;familyError='';familySchedule=undefined;familyOnline=false;familyRender();
        const password=el('familyPassword').value;el('familyPassword').value='';
        try{familyClient=await DawakFirebase.connectFamily(el('familyEmail').value.trim(),password,(key,value)=>{if(key==='connected')familyOnline=value===true;if(key==='schedule'){familySchedule=value;familyError='';}familyRender();},error=>{familySchedule=undefined;familyError='Family read access denied or unavailable. Ask your Firebase administrator to authorize this account.';familyRender();});}
        catch(error){familyError=error.message||'Family sign-in failed.';}
        finally{familyBusy=false;familyRender();}
    });
    el('familyLogout').addEventListener('click',async()=>{
        if(!familyClient||familyBusy)return;familyBusy=true;familyRender();
        try{await familyClient.close();familyClient=null;familyError='';familyOnline=false;familySchedule=undefined;el('familyEmail').value='';}
        catch(error){familyError='Sign-out failed; close the app and try again.';}
        finally{familyBusy=false;familyRender();}
    });
    window.renderDailySchedule();setInterval(()=>{if(!el('dailyPage').hidden)window.renderDailySchedule();},30000);
})();

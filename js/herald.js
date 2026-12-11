let heraldEntries=[];
let heraldUnsubscribe=null;
let heraldLastPublishAt=0;
let heraldStatusText="";
let heraldStatusIsError=false;

function heraldEntryFromCharacter(character){
    return {
        name:String(character.name || "").slice(0,40),
        realm:String(character.realm || "").slice(0,20),
        cls:String(character.cls || "").slice(0,30),
        level:Math.max(1,Math.floor(Number(character.level) || 1)),
        mastery:Math.max(0,Math.floor(Number(character.mastery) || 0)),
        guild:defaultGuildName,
        updatedAt:Date.now()
    };
}

function publishHeraldEntries(force){
    if(!firebaseUser || !firebaseModules || !firebaseDatabase) return;
    const now=Date.now();
    if(!force && now-heraldLastPublishAt<30000) return;
    heraldLastPublishAt=now;
    const accountName=getGuildDisplayName() || "Adventurer";
    characterRoster.forEach(function(character){
        if(!character.name || !character.characterId) return;
        const entry=heraldEntryFromCharacter(character);
        entry.account=accountName.slice(0,40);
        firebaseModules.set(
            firebaseModules.ref(
                firebaseDatabase,
                "herald/"+firebaseUser.uid+"/"+character.characterId
            ),
            entry
        ).catch(function(error){
            heraldStatusText="Shared Herald unavailable: "+error.message;
            heraldStatusIsError=true;
            renderHerald();
        });
    });
}

function startHeraldListener(){
    stopHeraldListener();
    try{
        heraldUnsubscribe=firebaseModules.onValue(
            firebaseModules.ref(firebaseDatabase,"herald"),
            function(snapshot){
                const shared=[];
                const value=snapshot.exists() ? snapshot.val() : {};
                Object.keys(value || {}).forEach(function(uid){
                    const characters=value[uid];
                    if(!characters || typeof characters!=="object") return;
                    Object.keys(characters).forEach(function(characterId){
                        const entry=characters[characterId];
                        if(entry && typeof entry.name==="string"){
                            shared.push(Object.assign({},entry,{key:uid+"/"+characterId}));
                        }
                    });
                });
                heraldEntries=shared;
                heraldStatusText="Shared Herald is live.";
                heraldStatusIsError=false;
                renderHerald();
            },
            function(error){
                heraldEntries=[];
                heraldStatusText="Shared Herald unavailable ("+error.message
                    +"). Showing this account's characters only.";
                heraldStatusIsError=true;
                renderHerald();
            }
        );
        publishHeraldEntries(true);
    }catch(error){
        heraldStatusText="Shared Herald unavailable: "+error.message;
        heraldStatusIsError=true;
    }
}

function stopHeraldListener(){
    if(heraldUnsubscribe){
        heraldUnsubscribe();
        heraldUnsubscribe=null;
    }
    heraldEntries=[];
    heraldStatusText="";
    heraldStatusIsError=false;
}

function renderHerald(){
    const body=document.getElementById("heraldRows");
    if(!body) return;
    const rows=new Map();
    heraldEntries.forEach(function(entry){
        rows.set(entry.key,entry);
    });
    const uid=firebaseUser ? firebaseUser.uid : "local";
    characterRoster.forEach(function(character){
        if(!character.name) return;
        const entry=heraldEntryFromCharacter(character);
        entry.account=getGuildDisplayName() || "This account";
        rows.set(uid+"/"+character.characterId,entry);
    });
    const sorted=Array.from(rows.values()).sort(function(a,b){
        return b.level-a.level || b.mastery-a.mastery || a.name.localeCompare(b.name);
    });
    document.getElementById("heraldStatus").textContent=heraldStatusText
        || (firebaseUser ? "Connecting to the shared Herald..."
            : "Sign in with Google to see characters from other players. Showing this account's characters only.");
    document.getElementById("heraldStatus").classList.toggle("is-error",heraldStatusIsError);
    document.getElementById("heraldCount").textContent=sorted.length+" character"+(sorted.length===1 ? "" : "s");
    body.textContent="";
    sorted.forEach(function(entry,index){
        const row=document.createElement("tr");
        [index+1,entry.name,entry.realm,entry.cls,entry.level,entry.mastery,
            entry.guild || defaultGuildName,entry.account || "Adventurer"].forEach(function(value){
            const cell=document.createElement("td");
            cell.textContent=value;
            row.appendChild(cell);
        });
        body.appendChild(row);
    });
}

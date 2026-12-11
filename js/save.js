function createDefaultAccountProgress(){
    const pointsByRealm={};
    realms.forEach(function(realm){
        pointsByRealm[realm]=0;
    });
    return {
        version:accountProgressVersion,
        bestiary:{records:Object.create(null)},
        exploration:{
            locations:Object.create(null),
            completedZones:Object.create(null),
            zoneQuestCompletions:Object.create(null),
            rank:1,
            xp:0
        },
        zoneProgress:Object.create(null),
        journey:{finalClaimed:false},
        standing:{pointsByRealm:pointsByRealm},
        dailyObjective:{date:"",id:"",progress:0,completed:false},
        collections:{
            uniqueItems:Object.create(null),
            titles:Object.create(null),
            cosmetics:Object.create(null)
        },
        guilds:Object.create(null),
        bonusRemainders:{xp:0,gold:0,mastery:0},
        lastGuildId:""
    };
}

function normalizeLifetimeCount(value,fallback){
    return Number.isFinite(value) && value>=0 ? Math.floor(value) : fallback;
}

function normalizeAccountProgress(saved){
    const normalized=createDefaultAccountProgress();
    if(!saved || typeof saved!=="object" || Array.isArray(saved)){
        return normalized;
    }
    if(saved.journey && typeof saved.journey==="object" && !Array.isArray(saved.journey)){
        normalized.journey.finalClaimed=saved.journey.finalClaimed===true;
    }

    const standing=saved.standing && typeof saved.standing==="object"
        ? saved.standing.pointsByRealm
        : null;
    if(standing && typeof standing==="object" && !Array.isArray(standing)){
        realms.forEach(function(realm){
            normalized.standing.pointsByRealm[realm]=normalizeLifetimeCount(standing[realm],0);
        });
    }

    const bestiary=saved.bestiary && typeof saved.bestiary==="object"
        ? saved.bestiary.records
        : null;
    if(bestiary && typeof bestiary==="object" && !Array.isArray(bestiary)){
        Object.keys(bestiary).slice(0,10000).forEach(function(key){
            const record=bestiary[key];
            if(!record || typeof record!=="object" || Array.isArray(record)
                || typeof record.name!=="string"){
                return;
            }
            const characters=Object.create(null);
            if(record.characters && typeof record.characters==="object"
                && !Array.isArray(record.characters)){
                Object.keys(record.characters).slice(0,200).forEach(function(id){
                    const savedCharacter=record.characters[id];
                    if(savedCharacter && typeof savedCharacter==="object"){
                        characters[id]={
                            kills:normalizeLifetimeCount(savedCharacter.kills,0),
                            firstKillAt:normalizeLifetimeCount(savedCharacter.firstKillAt,0)
                        };
                    }
                });
            }
            normalized.bestiary.records[key]={
                name:record.name.slice(0,100),
                realm:realms.indexOf(record.realm)!==-1 ? record.realm : "Neutral",
                cls:typeof record.cls==="string" ? record.cls.slice(0,80) : "Unknown",
                zoneId:Number.isSafeInteger(record.zoneId) && record.zoneId>=0
                    ? record.zoneId
                    : 0,
                location:typeof record.location==="string" ? record.location.slice(0,120) : "Unknown",
                totalKills:normalizeLifetimeCount(record.totalKills,0),
                firstAccountAt:normalizeLifetimeCount(record.firstAccountAt,0),
                firstCharacterId:typeof record.firstCharacterId==="string"
                    ? record.firstCharacterId.slice(0,100)
                    : "",
                characters:characters,
                rareVariantFound:record.rareVariantFound===true,
                namedVariantFound:record.namedVariantFound===true
                    || enemyNames.indexOf(record.name)!==-1 || record.cls==="Champion",
                drops:Array.isArray(record.drops)
                    ? record.drops.filter(function(drop){ return typeof drop==="string"; })
                        .map(function(drop){ return drop.slice(0,100); })
                    : []
            };
        });
    }

    const exploration=saved.exploration && typeof saved.exploration==="object"
        ? saved.exploration
        : {};
    normalized.exploration.rank=Math.max(
        1,
        Math.min(50,normalizeLifetimeCount(exploration.rank,1))
    );
    normalized.exploration.xp=normalizeLifetimeCount(exploration.xp,0);
    while(normalized.exploration.rank<50
        && normalized.exploration.xp>=explorationXpRequirement(normalized.exploration.rank)){
        normalized.exploration.xp-=explorationXpRequirement(normalized.exploration.rank);
        normalized.exploration.rank++;
    }
    if(normalized.exploration.rank>=50){
        normalized.exploration.xp=Math.min(
            normalized.exploration.xp,
            explorationXpRequirement(50)-1
        );
    }
    const locations=exploration.locations;
    if(locations && typeof locations==="object" && !Array.isArray(locations)){
        Object.keys(locations).forEach(function(key){
            if(locations[key]===true && /^\d+:[a-z0-9-]+$/.test(key)){
                normalized.exploration.locations[key]=true;
            }
        });
    }
    const completedZones=exploration.completedZones;
    if(completedZones && typeof completedZones==="object" && !Array.isArray(completedZones)){
        Object.keys(completedZones).forEach(function(key){
            if(completedZones[key]===true && /^\d+$/.test(key)){
                normalized.exploration.completedZones[key]=true;
            }
        });
    }
    const zoneQuestCompletions=exploration.zoneQuestCompletions;
    if(zoneQuestCompletions && typeof zoneQuestCompletions==="object"
        && !Array.isArray(zoneQuestCompletions)){
        Object.keys(zoneQuestCompletions).forEach(function(key){
            if(zoneQuestCompletions[key]===true && /^\d+$/.test(key)){
                normalized.exploration.zoneQuestCompletions[key]=true;
            }
        });
    }else if(saved.version===1 && completedZones && typeof completedZones==="object"){
        Object.keys(completedZones).forEach(function(key){
            if(completedZones[key]===true && /^\d+$/.test(key)){
                normalized.exploration.zoneQuestCompletions[key]=true;
            }
        });
        normalized.exploration.completedZones=Object.create(null);
    }

    const savedZones=saved.zoneProgress;
    if(savedZones && typeof savedZones==="object" && !Array.isArray(savedZones)){
        zones.forEach(function(zone){
            const progress=savedZones[zone.id];
            if(progress && typeof progress==="object" && !Array.isArray(progress)){
                const rareItems=Array.isArray(progress.rareItems)
                    ? progress.rareItems.filter(function(item){ return typeof item==="string"; })
                        .map(function(item){ return item.slice(0,100); })
                    : [];
                normalized.zoneProgress[zone.id]={
                    kills:normalizeLifetimeCount(progress.kills,0),
                    namedKills:normalizeLifetimeCount(progress.namedKills,0),
                    rareItems:rareItems,
                    rareItem:progress.rareItem===true || rareItems.length>0,
                    completed:progress.completed===true
                };
            }
        });
    }else{
        Object.keys(normalized.bestiary.records).forEach(function(key){
            const record=normalized.bestiary.records[key];
            if(!zones.some(function(zone){ return zone.id===record.zoneId; })) return;
            const progress=normalized.zoneProgress[record.zoneId] || {
                kills:0,namedKills:0,rareItems:[],rareItem:false,completed:false
            };
            progress.kills+=record.totalKills;
            if(enemyNames.indexOf(record.name)!==-1 || record.cls==="Champion"){
                progress.namedKills+=record.totalKills;
            }
            record.drops.filter(function(drop){
                return /^(Rare|Epic|Legendary|Artifact) /.test(drop)
                    || drop==="Spear of Kings";
            }).forEach(function(drop){
                progress.rareItem=true;
                if(progress.rareItems.indexOf(drop)===-1) progress.rareItems.push(drop);
            });
            normalized.zoneProgress[record.zoneId]=progress;
        });
        Object.keys(normalized.exploration.zoneQuestCompletions).forEach(function(zoneId){
            const progress=normalized.zoneProgress[zoneId] || {
                kills:0,namedKills:0,rareItems:[],rareItem:false,completed:false
            };
            progress.kills=Math.max(zoneQuestKillGoal,progress.kills);
            normalized.zoneProgress[zoneId]=progress;
        });
    }

    const collections=saved.collections && typeof saved.collections==="object"
        ? saved.collections
        : {};
    ["uniqueItems","titles","cosmetics"].forEach(function(collectionName){
        const collection=collections[collectionName];
        if(collection && typeof collection==="object" && !Array.isArray(collection)){
            Object.keys(collection).slice(0,1000).forEach(function(key){
                if(collection[key]===true || typeof collection[key]==="string"){
                    normalized.collections[collectionName][key.slice(0,160)]=
                        typeof collection[key]==="string" ? collection[key].slice(0,120) : true;
                }
            });
        }
    });

    const objective=saved.dailyObjective;
    if(objective && typeof objective==="object"){
        const definition=dailyObjectiveDefinitions.find(function(entry){
            return entry.id===objective.id;
        });
        if(definition && typeof objective.date==="string"
            && /^\d{4}-\d{2}-\d{2}$/.test(objective.date)){
            normalized.dailyObjective={
                date:objective.date,
                id:definition.id,
                progress:Math.min(definition.goal,normalizeLifetimeCount(objective.progress,0)),
                completed:objective.completed===true
            };
        }
    }

    const guilds=saved.guilds;
    if(guilds && typeof guilds==="object" && !Array.isArray(guilds)){
        Object.keys(guilds).slice(0,100).forEach(function(id){
            const guild=guilds[id];
            if(!guild || typeof guild!=="object" || Array.isArray(guild)){
                return;
            }
            const contributions=Object.create(null);
            ["ore","herbs","wood","gems","potions"].forEach(function(resource){
                contributions[resource]=normalizeLifetimeCount(
                    guild.contributions && guild.contributions[resource],
                    0
                );
            });
            normalized.guilds[id]={
                name:typeof guild.name==="string" ? guild.name.slice(0,80) : "Guild",
                level:Math.max(1,Math.min(50,normalizeLifetimeCount(guild.level,1))),
                xp:normalizeLifetimeCount(guild.xp,0),
                kills:normalizeLifetimeCount(guild.kills,0),
                contributions:contributions
            };
        });
    }
    normalized.lastGuildId=typeof saved.lastGuildId==="string"
        ? saved.lastGuildId.slice(0,120)
        : "";
    const savedRemainders=saved.bonusRemainders;
    if(savedRemainders && typeof savedRemainders==="object"
        && !Array.isArray(savedRemainders)){
        ["xp","gold","mastery"].forEach(function(type){
            const remainder=savedRemainders[type];
            normalized.bonusRemainders[type]=Number.isFinite(remainder)
                && remainder>=0 && remainder<1 ? remainder : 0;
        });
    }
    bestiaryDataRevision++;
    explorationDataRevision++;
    return normalized;
}

function saveGame(){

    trackPlaytime();
    if(player.name){
        rememberJourneyProgress();
        if(!activeCharacterId){
            activeCharacterId=player.characterId || createCharacterId();
        }
        player.characterId=activeCharacterId;

        const savedPlayer=cloneCharacter(player);
        const existingIndex=characterRoster.findIndex(function(character){
            return character.characterId===activeCharacterId;
        });
        if(existingIndex===-1){
            characterRoster.push(savedPlayer);
        }else{
            characterRoster[existingIndex]=savedPlayer;
        }
    }

    localStorage.setItem(
      "idleEdenSave",
      JSON.stringify({
          characters:characterRoster,
          activeCharacterId:activeCharacterId,
          accountProgress:accountProgress,
          raidTeamIds:raidTeamIds,
          eliteRaidProgress:eliteRaidProgress,
          eliteRaidRun:eliteRaidRun
      })
    );
}

function loadGame(){

    const save=localStorage.getItem("idleEdenSave");
    player=createDefaultPlayer();
    characterRoster=[];
    activeCharacterId="";
    accountProgress=createDefaultAccountProgress();
    raidTeamIds=[];
    eliteRaidProgress={};
    eliteRaidRun=null;

    if(save){

        const savedData=JSON.parse(save);
        accountProgress=normalizeAccountProgress(savedData.accountProgress);
        if(Array.isArray(savedData.characters)){
            characterRoster=savedData.characters.filter(function(character){
                return character && typeof character==="object";
            }).map(function(character){
                return normalizeCharacterProgression(
                    Object.assign(createDefaultPlayer(),character)
                );
            });
            characterRoster.forEach(function(character){
                if(!character.characterId){
                    character.characterId=createCharacterId();
                }
            });

            activeCharacterId=savedData.activeCharacterId || "";
            let activeCharacter=characterRoster.find(function(character){
                return character.characterId===activeCharacterId;
            });
            if(!activeCharacter && characterRoster.length>0){
                activeCharacter=characterRoster[0];
                activeCharacterId=activeCharacter.characterId;
            }
            if(activeCharacter){
                normalizePlayer(cloneCharacter(activeCharacter));
            }
        }else{
            normalizePlayer(savedData);
            if(player.name){
                activeCharacterId=player.characterId;
                characterRoster.push(cloneCharacter(player));
            }
        }

        if(player.name && !player.target){
            player.hp=Math.min(player.hp,playerMaxHp());
            createTarget();
        }

        normalizeEliteRaidAccountState(savedData);
        reconcileAccountMilestones();
        renderCharacterSelect(activeCharacterId);
        updateUI();
        if(player.name){
            addLog("Game loaded.");
            saveGame();
        }
    }else{
        renderCharacterSelect();
        updateUI();
    }
}

function cloudSyncMetadataKey(uid,field){
    return "idleEdenCloudSync:"+uid+":"+field;
}

function cloudSaveVersion(value){
    return {
        revision:value && Number.isSafeInteger(value.revision) && value.revision>=0
            ? value.revision
            : 0,
        savedAt:value && Number.isFinite(value.savedAt)
            ? value.savedAt
            : 0
    };
}

function readCloudSyncCheckpoint(uid){
    if(localStorage.getItem(cloudSyncUidStorageKey)!==uid){
        return null;
    }
    const revisionValue=localStorage.getItem(cloudSyncMetadataKey(uid,"revision"));
    const savedAtValue=localStorage.getItem(cloudSyncMetadataKey(uid,"savedAt"));
    if(revisionValue===null || savedAtValue===null){
        return null;
    }
    const revision=Number(revisionValue);
    const savedAt=Number(savedAtValue);
    const lastSyncedAt=Number(localStorage.getItem(
        cloudSyncMetadataKey(uid,"lastSyncedAt")
    ));
    if(!Number.isSafeInteger(revision) || revision<0
        || !Number.isFinite(savedAt)){
        return null;
    }
    return {
        revision:revision,
        savedAt:savedAt,
        lastSyncedAt:Number.isFinite(lastSyncedAt) ? lastSyncedAt : 0
    };
}

function recordCloudSync(uid,savedData){
    const version=cloudSaveVersion(savedData);
    cloudSaveExists=true;
    cloudSaveRevision=version.revision;
    cloudSavedAt=version.savedAt;
    cloudLastSyncedAt=Date.now();
    localStorage.setItem(cloudSyncUidStorageKey,uid);
    localStorage.setItem(
        cloudSyncMetadataKey(uid,"revision"),
        String(cloudSaveRevision)
    );
    localStorage.setItem(
        cloudSyncMetadataKey(uid,"savedAt"),
        String(cloudSavedAt)
    );
    localStorage.setItem(
        cloudSyncMetadataKey(uid,"lastSyncedAt"),
        String(cloudLastSyncedAt)
    );
    setCloudSyncDetails(
        "☁ Up to date · Last sync: "+formatCloudSyncTime(cloudLastSyncedAt)
    );
}

function cloudSaveReference(uid){
    const userId=uid || (firebaseUser && firebaseUser.uid);
    if(!firebaseModules || !firebaseDatabase || !userId){
        throw new Error("Sign in before accessing cloud saves.");
    }
    return firebaseModules.ref(firebaseDatabase,"users/"+userId+"/save");
}

function cloudSavePayload(revision,savedAt){
    return {
        characters:characterRoster,
        activeCharacterId:activeCharacterId,
        accountProgress:accountProgress,
        raidTeamIds:raidTeamIds,
        eliteRaidProgress:eliteRaidProgress,
        eliteRaidRun:eliteRaidRun,
        revision:revision,
        savedAt:savedAt
    };
}

async function writeCloudSaveIfUnchanged(user,expectedExists,expectedVersion){
    const savedAt=Date.now();
    const nextRevision=expectedVersion.revision+1;
    const result=await firebaseModules.runTransaction(
        cloudSaveReference(user.uid),
        function(currentValue){
            const currentExists=currentValue!==null;
            const currentVersion=cloudSaveVersion(currentValue);
            if(currentExists!==expectedExists
                || currentVersion.revision!==expectedVersion.revision
                || currentVersion.savedAt!==expectedVersion.savedAt){
                return;
            }
            return cloudSavePayload(nextRevision,savedAt);
        },
        {applyLocally:false}
    );
    if(!result.committed){
        throw new Error(
            "The cloud save changed on another device. No data was overwritten; restore or review the latest backup."
        );
    }
    return result.snapshot.val();
}

function finishCloudOperation(){
    cloudBusy=false;
    updateCloudControls();
    const retryPending=cloudSavePending && cloudAutoSyncEnabled;
    cloudSavePending=false;
    if(retryPending){
        window.setTimeout(saveToCloudSilent,0);
    }
}

function pauseCloudAutoSync(message){
    cloudAutoSyncEnabled=false;
    cloudSavePending=false;
    if(cloudSaveTimer!==null){
        window.clearTimeout(cloudSaveTimer);
        cloudSaveTimer=null;
    }
    setCloudStatus(message,true);
    setCloudSyncDetails("Automatic sync is paused. Resolve the cloud-save version before syncing again.",true);
}

function scheduleCloudSave(){
    if(!firebaseUser || !cloudAutoSyncEnabled){
        return;
    }
    if(cloudSaveTimer!==null){
        window.clearTimeout(cloudSaveTimer);
    }
    cloudSaveTimer=window.setTimeout(function(){
        cloudSaveTimer=null;
        saveToCloudSilent();
    },750);
}

function saveImportantProgress(){
    saveGame();
    scheduleCloudSave();
    publishHeraldEntries(false);
}

async function initializeCloudSync(user){
    setCloudSyncDetails("Checking for an existing cloud backup...");
    try{
        const snapshot=await firebaseModules.get(cloudSaveReference(user.uid));
        if(firebaseUser!==user){
            return;
        }

        if(!snapshot.exists()){
            const previouslySynced=localStorage.getItem(cloudSyncUidStorageKey)===user.uid;
            cloudSaveExists=false;
            cloudSaveRevision=0;
            cloudSavedAt=0;
            cloudLastSyncedAt=0;
            if(previouslySynced){
                cloudAutoSyncEnabled=false;
                setCloudStatus("Your previous cloud backup is missing. Automatic sync is paused.");
                setCloudSyncDetails(
                    "Create a new backup with Save to Cloud before automatic sync resumes.",
                    true
                );
                return;
            }

            cloudAutoSyncEnabled=true;
            setCloudStatus("Signed in as "+(user.email || user.displayName || "Google user")+".");
            setCloudSyncDetails("No cloud backup found. Automatic sync will create one.");
            if(characterRoster.length>0){
                scheduleCloudSave();
            }
            return;
        }

        const savedData=snapshot.val();
        const version=cloudSaveVersion(savedData);
        const checkpoint=readCloudSyncCheckpoint(user.uid);
        cloudSaveExists=true;
        cloudSaveRevision=version.revision;
        cloudSavedAt=version.savedAt;
        if(checkpoint
            && checkpoint.revision===version.revision
            && checkpoint.savedAt===version.savedAt){
            cloudAutoSyncEnabled=true;
            cloudLastSyncedAt=checkpoint.lastSyncedAt;
            setCloudStatus(
                "Signed in as "+(user.email || user.displayName || "Google user")
                    +". Automatic cloud sync is active."
            );
            setCloudSyncDetails(
                "☁ Up to date · Last sync: "+formatCloudSyncTime(cloudLastSyncedAt)
            );
            return;
        }

        cloudAutoSyncEnabled=false;
        setCloudStatus(
            "Signed in as "+(user.email || user.displayName || "Google user")
                +". A cloud backup already exists."
        );
        setCloudSyncDetails(
            "Choose Restore Cloud Save or Save to Cloud once before automatic sync begins."
        );
    }catch(error){
        cloudAutoSyncEnabled=false;
        setCloudStatus("Could not check the cloud backup: "+error.message,true);
        setCloudSyncDetails("Automatic sync is paused until the backup can be checked.",true);
        console.error("Firebase cloud-sync initialization failed.",error);
    }
}

async function signInWithGoogle(){

    if(!firebaseAuth || !firebaseModules) return;

    if(window.idleEdenDesktop){
        setCloudStatus("Finish signing in with Google in your web browser, then return here.");
        window.idleEdenDesktop.openSignIn();
        return;
    }

    try{
        setCloudStatus("Opening Google sign-in...");
        await firebaseModules.signInWithPopup(
            firebaseAuth,
            new firebaseModules.GoogleAuthProvider()
        );
    }catch(error){
        setCloudStatus("Google sign-in failed: "+error.message,true);
        console.error("Google sign-in failed.",error);
    }
}

async function signOutFromGoogle(){

    if(!firebaseAuth) return;

    try{
        await firebaseModules.signOut(firebaseAuth);
    }catch(error){
        setCloudStatus("Sign-out failed: "+error.message,true);
        console.error("Firebase sign-out failed.",error);
    }
}

async function saveToCloudSilent(){
    if(!firebaseUser || !firebaseModules || !cloudAutoSyncEnabled
        || characterRoster.length===0){
        return;
    }
    if(cloudBusy){
        cloudSavePending=true;
        return;
    }

    const user=firebaseUser;
    const expectedExists=cloudSaveExists;
    const expectedVersion={
        revision:cloudSaveRevision,
        savedAt:cloudSavedAt
    };
    cloudBusy=true;
    updateCloudControls();
    try{
        saveGame();
        const savedData=await writeCloudSaveIfUnchanged(
            user,
            expectedExists,
            expectedVersion
        );
        if(firebaseUser!==user){
            return;
        }
        recordCloudSync(user.uid,savedData);
        setCloudStatus("Automatically synced "+characterRoster.length+" character(s).");
    }catch(error){
        if(error.message.indexOf("changed on another device")!==-1){
            pauseCloudAutoSync(error.message);
        }else{
            setCloudStatus("Automatic cloud sync failed: "+error.message,true);
            setCloudSyncDetails("Sync will retry automatically when the connection is available.",true);
        }
        console.error("Firebase automatic cloud sync failed.",error);
    }finally{
        finishCloudOperation();
    }
}

async function saveToCloud(){
    if(!firebaseUser || !firebaseModules || cloudBusy){
        return;
    }

    const user=firebaseUser;
    cloudBusy=true;
    updateCloudControls();
    try{
        saveGame();
        const existingSave=await firebaseModules.get(cloudSaveReference(user.uid));
        if(firebaseUser!==user){
            throw new Error("The signed-in account changed during the save.");
        }
        const expectedExists=existingSave.exists();
        const expectedVersion=cloudSaveVersion(
            expectedExists ? existingSave.val() : null
        );
        if(expectedExists && !window.confirm(
            "This replaces the existing cloud backup with this device's character roster. Continue?"
        )){
            setCloudStatus("Cloud save canceled.");
            return;
        }
        const savedData=await writeCloudSaveIfUnchanged(
            user,
            expectedExists,
            expectedVersion
        );
        cloudAutoSyncEnabled=true;
        cloudSavePending=false;
        recordCloudSync(user.uid,savedData);
        setCloudStatus(
            "Saved "+characterRoster.length
                +" character(s). Automatic cloud sync is now enabled."
        );
    }catch(error){
        if(error.message.indexOf("changed on another device")!==-1){
            pauseCloudAutoSync(error.message);
        }else{
            setCloudStatus("Cloud save failed: "+error.message,true);
            console.error("Firebase cloud save failed.",error);
        }
    }finally{
        finishCloudOperation();
    }
}

function cloudCharactersToArray(value){

    if(Array.isArray(value)){
        return value;
    }
    if(value && typeof value==="object"){
        return Object.keys(value).sort(function(a,b){
            return Number(a)-Number(b);
        }).map(function(key){
            return value[key];
        });
    }
    return [];
}

async function restoreFromCloud(){

    if(!firebaseUser || !firebaseModules || cloudBusy) return;

    const user=firebaseUser;
    cloudBusy=true;
    updateCloudControls();
    try{
        const snapshot=await firebaseModules.get(cloudSaveReference(user.uid));
        if(!snapshot.exists()){
            setCloudStatus("No cloud save exists for this account yet.");
            return;
        }
        if(firebaseUser!==user){
            throw new Error("The signed-in account changed during restore.");
        }

        const savedData=snapshot.val();
        const cloudCharacters=cloudCharactersToArray(savedData.characters)
            .filter(function(character){
                return character && typeof character==="object";
            });
        if(cloudCharacters.length===0){
            throw new Error("The cloud save does not contain any characters.");
        }

        if(characterRoster.length>0 && !window.confirm(
            "Restoring replaces the saved characters on this device. Continue?"
        )){
            setCloudStatus("Cloud restore canceled.");
            return;
        }

        accountProgress=normalizeAccountProgress(savedData.accountProgress);
        characterRoster=cloudCharacters.map(function(character){
            const restored=Object.assign(createDefaultPlayer(),character);
            if(!restored.characterId){
                restored.characterId=createCharacterId();
            }
            return normalizeCharacterProgression(restored);
        });
        activeCharacterId=characterRoster.some(function(character){
            return character.characterId===savedData.activeCharacterId;
        }) ? savedData.activeCharacterId : characterRoster[0].characterId;
        const activeCharacter=characterRoster.find(function(character){
            return character.characterId===activeCharacterId;
        });

        normalizePlayer(cloneCharacter(activeCharacter));
        normalizeEliteRaidAccountState(savedData);
        lastDamageText="Create a character to enter combat.";
        document.getElementById("log").textContent="";
        if(player.name && !player.target){
            player.hp=Math.min(player.hp,playerMaxHp());
            createTarget();
        }
        reconcileAccountMilestones();
        renderCharacterSelect(activeCharacterId);
        updateUI();
        addLog("Cloud save restored.");
        saveGame();
        cloudAutoSyncEnabled=true;
        cloudSavePending=false;
        recordCloudSync(user.uid,savedData);
        setCloudStatus("Restored "+characterRoster.length+" character(s) from your cloud account.");
    }catch(error){
        setCloudStatus("Cloud restore failed: "+error.message,true);
        console.error("Firebase cloud restore failed.",error);
    }finally{
        finishCloudOperation();
    }
}

async function initializeFirebase(){

    const firebaseConfig={
        apiKey:"AIzaSyD1in7uy0Rz2_vrpBy_wselBSosoep81IQ",
        authDomain:"idle-eden.firebaseapp.com",
        databaseURL:"https://idle-eden-default-rtdb.firebaseio.com",
        projectId:"idle-eden",
        storageBucket:"idle-eden.firebasestorage.app",
        messagingSenderId:"653263856436",
        appId:"1:653263856436:web:c93f23f57c14a74ba9bb61"
    };

    try{
        const sdkUrl="https://www.gstatic.com/firebasejs/13.4.0/";
        const appSdk=await import(sdkUrl+"firebase-app.js");
        const authSdk=await import(sdkUrl+"firebase-auth.js");
        const databaseSdk=await import(sdkUrl+"firebase-database.js");
        const app=appSdk.initializeApp(firebaseConfig);

        firebaseAuth=authSdk.getAuth(app);
        firebaseDatabase=databaseSdk.getDatabase(app);
        firebaseModules={
            GoogleAuthProvider:authSdk.GoogleAuthProvider,
            signInWithPopup:authSdk.signInWithPopup,
            signInWithCredential:authSdk.signInWithCredential,
            signOut:authSdk.signOut,
            ref:databaseSdk.ref,
            get:databaseSdk.get,
            set:databaseSdk.set,
            runTransaction:databaseSdk.runTransaction,
            push:databaseSdk.push,
            remove:databaseSdk.remove,
            onValue:databaseSdk.onValue,
            query:databaseSdk.query,
            orderByChild:databaseSdk.orderByChild,
            limitToLast:databaseSdk.limitToLast,
            serverTimestamp:databaseSdk.serverTimestamp
        };
        updateCloudControls();

        if(window.idleEdenDesktop){
            window.idleEdenDesktop.onAuthCredential(async function(received){
                try{
                    await firebaseModules.signInWithCredential(
                        firebaseAuth,
                        firebaseModules.GoogleAuthProvider.credential(received.idToken,received.accessToken)
                    );
                }catch(error){
                    setCloudStatus("Google sign-in failed: "+error.message,true);
                    console.error("Desktop sign-in failed.",error);
                }
            });
        }

        authSdk.onAuthStateChanged(firebaseAuth,function(user){
            firebaseUser=user;
            cloudAutoSyncEnabled=false;
            cloudSaveExists=false;
            cloudSaveRevision=0;
            cloudSavedAt=0;
            cloudLastSyncedAt=0;
            cloudSavePending=false;
            if(cloudSaveTimer!==null){
                window.clearTimeout(cloudSaveTimer);
                cloudSaveTimer=null;
            }
            clearGuildListeners();
            stopHeraldListener();
            availableGuilds={};
            document.getElementById("guildDirectory").textContent="";
            updateCloudControls();
            updateGuildControls();
            setCloudStatus(user
                ? "Signed in as "+(user.email || user.displayName || "Google user")+". Checking cloud backup..."
                : "Not signed in. Local saves are active; sign in to use cloud backups.");
            if(user){
                startHeraldListener();
                initializeCloudSync(user);
                if(!getGuildDisplayName()){
                    setGuildStatus("Your Google profile needs a display name to use guilds and chat.",true);
                }else{
                    setGuildStatus("Signed in as "+getGuildDisplayName()+". Loading guilds...");
                    startGuildDirectoryListener();
                }
            }else{
                setCloudSyncDetails("Sign in to enable automatic cloud sync.");
                setGuildStatus("Sign in with Google to use guilds and chat.");
            }
        });
    }catch(error){
        setCloudStatus("Firebase could not initialize: "+error.message+" Local saves are still available.",true);
        setCloudSyncDetails("Automatic cloud sync is unavailable until Firebase connects.",true);
        setGuildStatus("Firebase could not initialize: "+error.message,true);
        updateGuildControls();
        console.error("Firebase initialization failed.",error);
    }
}


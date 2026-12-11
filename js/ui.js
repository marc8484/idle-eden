function streamingModeDescription(mode){
    const descriptions={
        off:"Off: no popup alerts or automatic panel changes. The War Room remains available.",
        notifications:"Notifications Only: alerts never change the active screen.",
        "auto-focus":"Auto-Focus: important events open their related game panel.",
        observer:"Observer Mode: popup alerts are suppressed; follow activity in the separate War Room."
    };
    return descriptions[mode] || descriptions.notifications;
}

function initializeStreamingSettings(){
    document.getElementById("streamingModeSelect").value=streamingMode;
    document.getElementById("streamingModeStatus").textContent=
        streamingModeDescription(streamingMode);
}

function showSmartAlert(event){
    const tray=document.getElementById("smartAlertTray");
    const alert=document.createElement("div");
    alert.className="smart-alert";
    const openButton=document.createElement("button");
    openButton.type="button";
    openButton.textContent=event.message+" · View";
    openButton.addEventListener("click",function(){
        showGamePanel(event.panel);
        alert.remove();
        tray.hidden=tray.children.length===0;
    });
    const dismissButton=document.createElement("button");
    dismissButton.type="button";
    dismissButton.className="smart-alert-dismiss";
    dismissButton.textContent="×";
    dismissButton.setAttribute("aria-label","Dismiss alert");
    dismissButton.addEventListener("click",function(){
        alert.remove();
        tray.hidden=tray.children.length===0;
    });
    alert.append(openButton,dismissButton);
    tray.prepend(alert);
    while(tray.children.length>3){
        tray.lastElementChild.remove();
    }
    tray.hidden=false;
    window.setTimeout(function(){
        alert.remove();
        tray.hidden=tray.children.length===0;
    },10000);
}

function renderObserverDashboard(){
    const keepCountsByRealm=keepCounts();
    const leadingRealm=dominantRealm();
    const realmScores=document.getElementById("observerRealmScores");
    realmScores.textContent="";
    realms.forEach(function(realm){
        const score=document.createElement("div");
        score.className="observer-realm-score rvr-realm-"+realm.toLowerCase();
        score.textContent=realm+": "+keepCountsByRealm[realm]+"/"+keepNames.length+" keeps";
        realmScores.appendChild(score);
    });
    document.getElementById("observerDominantRealm").textContent=leadingRealm
        ? "Leading realm: "+leadingRealm+" · +10% Realm Points"
        : "No realm currently dominates.";

    [
        {name:"Dun Crauchon",id:"observerKeepDunCrauchon"},
        {name:"Dun Bolg",id:"observerKeepDunBolg"},
        {name:"Dun Scathaig",id:"observerKeepDunScathaig"}
    ].forEach(function(keep){
        const node=document.getElementById(keep.id);
        const owner=player.keeps[keep.name];
        node.dataset.owner=owner;
        node.setAttribute("aria-label",keep.name+" controlled by "+owner);
        node.querySelector("small").textContent=owner+" controls";
    });

    const lastKeepEvent=player.battlefield.lastEvent;
    document.getElementById("observerKeepStatus").textContent=player.name
        ? "Battles fought: "+player.battlefield.battles+". Next battle in "
            +(5-((player.kills || 0)%5))+" PvE kills."
        : "Create a character to join the realm war.";
    document.getElementById("observerLastKeepEvent").textContent=lastKeepEvent
        ? lastKeepEvent.winner+" captured "+lastKeepEvent.keep+" from "
            +lastKeepEvent.defenderRealm+". Commander: "+lastKeepEvent.commander+"."
        : "The frontier awaits its first battle.";

    const target=player.target;
    const activeBoss=target && (target.frontierBoss || target.champion);
    const bossStatus=document.getElementById("observerBossStatus");
    const bossBar=document.getElementById("observerBossHp");
    const bossTrack=bossBar.parentElement;
    bossStatus.textContent=activeBoss
        ? (target.frontierBoss ? "Elite raid boss: " : "Realm champion: ")
            +target.name+" · "+target.hp.toLocaleString()+"/"
            +target.maxHp.toLocaleString()+" HP"
        : "No active boss encounter.";
    bossBar.style.width=activeBoss
        ? Math.max(0,Math.min(100,target.hp/target.maxHp*100))+"%"
        : "0%";
    bossTrack.setAttribute("aria-valuenow",activeBoss
        ? String(Math.round(target.hp/target.maxHp*100))
        : "0");

    const arena=player.rvrArena;
    const arenaMatch=arena.match;
    document.getElementById("observerArenaStatus").textContent=arenaMatch
        ? "8v8v8 Arena · "+arenaMatch.playerRealm+" · "
            +realms.map(function(realm){
                return realm+" "+arenaMatch.scores[realm];
            }).join(" · ")
        : arena.lastResult
            ? "Last match: "+arena.lastResult.winner+" won · "
                +arena.lastResult.playerKills+" PvP kills."
            : "No arena match is active.";

    const activeGuild=activeGuildId && availableGuilds[activeGuildId];
    const activeGuildName=activeGuild
        ? activeGuild.name
        : activeGuildId
            ? document.getElementById("guildChatTitle").textContent
            : "";
    const messageCount=document.querySelectorAll("#guildMessages .guild-message").length;
    document.getElementById("observerGuildStatus").textContent=activeGuildId
        ? activeGuildName+" · Guild chat active · "+messageCount
            +" recent messages. Message text is hidden."
        : "Join a guild to show its activity here.";

    const eventFeed=document.getElementById("observerEventFeed");
    eventFeed.textContent="";
    if(streamEvents.length===0){
        const emptyEvent=document.createElement("li");
        emptyEvent.className="stat";
        emptyEvent.textContent="No stream events yet. Bosses, keep battles, achievements, artifacts, and arena results will appear here.";
        eventFeed.appendChild(emptyEvent);
        return;
    }
    streamEvents.slice(0,8).forEach(function(event){
        const entry=document.createElement("li");
        entry.className="observer-event";
        const time=document.createElement("time");
        time.dateTime=new Date(event.createdAt).toISOString();
        time.textContent=new Date(event.createdAt).toLocaleTimeString([],{
            hour:"numeric",
            minute:"2-digit"
        });
        const message=document.createElement("span");
        message.textContent=event.message;
        entry.append(time,message);
        eventFeed.appendChild(entry);
    });
}

function updateNewsBadge(){
    const unread=localStorage.getItem("idleEdenLastReadNews")!==latestNewsId;
    const badge=document.getElementById("newsBadge");
    const button=document.getElementById("tab-news");
    badge.hidden=!unread;
    button.setAttribute("aria-label",unread
        ? "News, 1 unread announcement"
        : "News");
}

function updateClassOptions(){

    const realm=document.getElementById("realm").value;
    const classSelect=document.getElementById("class");
    const selectedClass=classSelect.value;
    const options=characterClasses[realm] || characterClasses.Hibernia;

    classSelect.textContent="";
    options.forEach(function(cls){
        const option=document.createElement("option");
        option.value=cls;
        option.textContent=cls;
        classSelect.appendChild(option);
    });

    classSelect.value=options.indexOf(selectedClass)!==-1
        ? selectedClass
        : options[0];
}

function getTargetPortraitPath(target){
    if(!target) return "";
    if(target.frontierBoss){
        return "assets/gameplay/portraits/monster.png";
    }
    if(target.kind==="monster" || target.isMonster){
        return "assets/gameplay/portraits/monster.png";
    }
    if(isHealingSupportClass(target.realm,target.cls)){
        return "assets/gameplay/portraits/support.png";
    }
    if(["Hunter","Ranger","Scout"].indexOf(target.cls)!==-1){
        return "assets/gameplay/portraits/ranged.png";
    }
    if(["Animist","Bainshee","Bonedancer","Cabalist","Chanter","Eldritch","Enchanter",
        "Mentalist","Runemaster","Sorcerer","Spiritmaster","Theurgist","Warlock","Wizard"]
        .indexOf(target.cls)!==-1){
        return "assets/gameplay/portraits/caster.png";
    }
    return "assets/gameplay/portraits/fighter.png";
}

function showCombatHitEffect(isIncoming){
    const effectLayer=document.getElementById(
        isIncoming ? "combatScenePlayerEffects" : "combatSceneTargetEffects"
    );
    if(!effectLayer) return;

    animateBattleActor(isIncoming ? "combatSceneTarget" : "combatScenePlayer","is-attacking");
    animateBattleActor(isIncoming ? "combatScenePlayer" : "combatSceneTarget","is-hit");
    const effects=["slash","impact","sparks","fire","frost"];
    let effectIndex;
    if(window.crypto && typeof window.crypto.getRandomValues==="function"){
        const randomValue=new Uint32Array(1);
        window.crypto.getRandomValues(randomValue);
        effectIndex=randomValue[0]%effects.length;
    }else{
        effectIndex=Math.floor(Math.random()*effects.length);
    }
    const effect=document.createElement("span");
    effect.className="combat-hit-effect combat-hit-effect-"+effects[effectIndex];
    effect.setAttribute("aria-hidden","true");
    effectLayer.appendChild(effect);
    window.setTimeout(function(){
        effect.remove();
    },700);
}

function animateBattleActor(id,className){
    const actor=document.getElementById(id);
    actor.classList.remove(className);
    void actor.offsetWidth;
    actor.classList.add(className);
    window.setTimeout(function(){ actor.classList.remove(className); },400);
}

function renderBattleInteractions(){
    const companion=activeCompanion();
    const status=document.getElementById("companionStatus");
    const characterId=player.name ? player.characterId : "";
    if(status.dataset.characterId!==characterId){
        status.dataset.characterId=characterId;
        status.textContent="";
    }
    const select=document.getElementById("companionSelect");
    select.disabled=!player.name;
    Array.from(select.options).forEach(function(option){
        const definition=companionDefinitions.find(function(candidate){
            return candidate.id===option.value;
        });
        option.disabled=Boolean(definition && player.level<definition.level);
    });
    select.value=companion ? companion.id : "";
    document.getElementById("companionDescription").textContent=companion
        ? companion.name+": "+companion.description+" PvE only."
        : "Choose one support companion as your character levels up. Bonuses apply only in PvE.";
    const image=document.getElementById("combatCompanionImage");
    image.hidden=!companion;
    if(companion){
        const path="assets/gameplay/portraits/"+companion.portrait+".png";
        if(image.getAttribute("src")!==path) image.src=path;
    }

    const remaining=Math.max(0,player.activeStrikeUntil-Date.now());
    const inArena=Boolean(player.rvrArena && player.rvrArena.match);
    const ready=Boolean(player.name && player.target && !inArena && remaining===0);
    const strikeButton=document.getElementById("activeStrikeButton");
    const targetButton=document.getElementById("combatSceneTarget");
    strikeButton.disabled=!ready;
    targetButton.disabled=!ready;
    targetButton.setAttribute("aria-label",ready
        ? "Strike "+player.target.name
        : "Manual strike unavailable");
    document.getElementById("activeStrikeStatus").textContent=!player.name || !player.target
        ? "Create a character to strike."
        : inArena ? "Manual strikes are unavailable during an arena match."
            : remaining>0 ? "Strike ready in "+Math.ceil(remaining/1000)+"s."
                : "Strike ready.";
    document.getElementById("combatScenePlayer").classList.toggle("is-present",Boolean(player.name));
    targetButton.classList.toggle("is-present",Boolean(player.target));
}

function renderBattleMoments(){
    const container=document.getElementById("battleMoments");
    const moments=battleMoments.filter(function(moment){
        return player.name && moment.characterId===player.characterId;
    }).slice(0,5);
    const key=JSON.stringify([player.characterId,moments]);
    if(container.dataset.renderKey===key) return;
    container.dataset.renderKey=key;
    container.textContent="";
    if(moments.length===0){
        const empty=document.createElement("span");
        empty.className="stat";
        empty.textContent="Rare finds, encounters, and completed objectives appear here during this session.";
        container.appendChild(empty);
        return;
    }
    moments.forEach(function(moment){
        const button=document.createElement("button");
        button.type="button";
        button.textContent=moment.message+" · View";
        button.addEventListener("click",function(){ showGamePanel(moment.panel); });
        container.appendChild(button);
    });
}

const interactiveMapLocations=[
    {id:0,x:76,y:39},{id:1,x:75,y:51},{id:2,x:59,y:27},
    {id:3,x:60,y:10},{id:4,x:31,y:90},{id:6,x:30,y:77},
    {id:7,x:37,y:17},{id:8,x:55,y:61},{id:9,x:43,y:69},{id:10,x:15,y:72}
];

function renderInteractiveWorldMap(){
    const map=document.getElementById("interactiveWorldMap");
    const characterId=player.name ? player.characterId : "";
    if(map.dataset.characterId!==characterId || !map.dataset.selected){
        map.dataset.characterId=characterId;
        const current=getCurrentZoneForPlayer();
        map.dataset.selected=String(interactiveMapLocations.some(function(location){
            return location.id===current.id;
        }) ? current.id : interactiveMapLocations[0].id);
    }
    if(!map.dataset.initialized){
        interactiveMapLocations.forEach(function(location,index){
            const marker=document.createElement("button");
            marker.type="button";
            marker.className="map-pin";
            marker.dataset.zoneId=String(location.id);
            marker.style.left=location.x+"%";
            marker.style.top=location.y+"%";
            marker.textContent=String(index+1);
            marker.addEventListener("click",function(){
                map.dataset.selected=String(location.id);
                renderInteractiveWorldMap();
            });
            map.appendChild(marker);
        });
        map.dataset.initialized="true";
    }
    const selectedId=Number(map.dataset.selected);
    const selected=zones.find(function(zone){ return zone.id===selectedId; });
    const current=getCurrentZoneForPlayer();
    map.querySelectorAll(".map-pin").forEach(function(marker){
        const zone=zones.find(function(candidate){ return candidate.id===Number(marker.dataset.zoneId); });
        const unlocked=isZoneUnlocked(zone);
        const isCurrent=Boolean(player.name && zone.id===current.id);
        marker.classList.toggle("is-selected",zone.id===selectedId);
        marker.classList.toggle("is-current",isCurrent);
        marker.classList.toggle("is-locked",!unlocked);
        marker.setAttribute("aria-pressed",String(zone.id===selectedId));
        marker.setAttribute("aria-label",zone.name+"; "+zoneLevelLabel(zone)
            +(isCurrent ? "; current zone" : unlocked ? "; unlocked" : "; locked"));
        marker.title=marker.getAttribute("aria-label");
    });
    const unlocked=isZoneUnlocked(selected);
    const isCurrent=Boolean(player.name && selected.id===current.id);
    document.getElementById("mapDestination").textContent=selected.name+" · "
        +zoneLevelLabel(selected)+" · "+(!player.name ? "Create a character to travel."
            : isCurrent ? "Current zone" : unlocked ? "Available to travel" : "Locked");
    const travel=document.getElementById("mapTravelButton");
    travel.disabled=!player.name || !unlocked || isCurrent;
    travel.textContent=isCurrent ? "Current zone" : "Travel to "+selected.name;
}

function travelToMapDestination(){
    const selected=Number(document.getElementById("interactiveWorldMap").dataset.selected);
    if(!interactiveMapLocations.some(function(location){ return location.id===selected; })){
        document.getElementById("mapDestination").textContent="Select a valid destination.";
        return;
    }
    travelToZone(selected);
}

function showFloatingDamage(layerId,damage,isIncoming){
    const layer=document.getElementById(layerId);
    const number=document.createElement("span");
    number.className="floating-damage"+(isIncoming ? " floating-damage-incoming" : "");
    number.setAttribute("aria-hidden","true");
    number.textContent="-"+Math.floor(damage);
    number.style.right=(12+(layer.childElementCount%3)*24)+"px";
    layer.appendChild(number);
    showCombatHitEffect(isIncoming);
    window.setTimeout(function(){
        number.remove();
    },1000);
}

function renderZoneJourney(currentZone){
    const requirements=getZoneCompletionRequirements(currentZone);
    const completedRequirements=requirements.filter(function(requirement){
        return requirement.current>=requirement.goal;
    }).length;
    document.getElementById("zoneCompletionDetails").textContent=
        requirements.map(function(requirement){
            return requirement.label+" "+requirement.current+"/"+requirement.goal;
        }).join(" · ")
        +(accountProgress.zoneProgress[currentZone.id]
            && accountProgress.zoneProgress[currentZone.id].completed ? " · Complete" : "");
    const zoneProgress=accountProgress.zoneProgress[currentZone.id];
    document.getElementById("zoneRareItems").textContent=zoneProgress && zoneProgress.rareItems.length
        ? "Rare items collected: "+zoneProgress.rareItems.join(", ")
        : "Rare items collected: none recorded.";
    setMetaProgress("zoneCompletionBar","zoneCompletionProgress",completedRequirements,requirements.length);
    const progress=Math.min(zoneQuestKillGoal,player.zoneKills[currentZone.id] || 0);
    const complete=progress>=zoneQuestKillGoal;
    const questCard=document.getElementById("zoneQuestCard");
    questCard.classList.toggle("zone-quest-complete",complete);
    document.getElementById("zoneQuestTitle").textContent=currentZone.name+" Field Quest";
    document.getElementById("zoneQuestDescription").textContent=complete
        ? "The local threat has been cleared. This zone achievement is complete."
        : "Defeat "+(zoneQuestKillGoal-progress)+" more "
            +(zoneQuestKillGoal-progress===1 ? "enemy" : "enemies")
            +" in "+currentZone.name+".";
    document.getElementById("zoneQuestStatus").textContent=player.name
        ? (complete ? "Quest complete — zone achievement unlocked."
            : "Progress: "+progress+" / "+zoneQuestKillGoal+" enemies.")
        : "Create or load a character to begin.";
    const progressBar=document.getElementById("zoneQuestProgressBar");
    progressBar.setAttribute("aria-valuenow",String(progress));
    document.getElementById("zoneQuestProgress").style.width=
        (progress/zoneQuestKillGoal*100)+"%";

    const zoneKills=player.zoneKills || {};
    const renderKey=JSON.stringify([
        player.level,
        player.mastery,
        player.characterId,
        currentZone.id,
        zones.map(function(zone){ return zoneKills[zone.id] || 0; })
    ]);
    if(renderKey===zoneListRenderKey){
        return;
    }
    const list=document.getElementById("zoneList");
    const openChapters=new Set(Array.from(list.querySelectorAll("details[open]")).map(function(chapter){
        return chapter.dataset.chapter;
    }));
    zoneListRenderKey=renderKey;
    list.textContent="";

    for(let start=0;start<zones.length;start+=zoneChapterSize){
        const chapterZones=zones.slice(start,start+zoneChapterSize);
        const chapterIndex=Math.floor(start/zoneChapterSize);
        const unlockedCount=chapterZones.filter(function(zone){
            return isZoneUnlocked(zone);
        }).length;
        const completedCount=chapterZones.filter(function(zone){
            return zoneKills[zone.id]>=zoneQuestKillGoal;
        }).length;
        const chapter=document.createElement("details");
        chapter.className="zone-journey-chapter";
        chapter.dataset.chapter=String(chapterIndex);
        chapter.open=openChapters.has(String(chapterIndex))
            || chapterZones.indexOf(currentZone)!==-1;
        const summary=document.createElement("summary");
        summary.textContent="Frontier Route "+(chapterIndex+1)+" · Zones "
            +String(chapterZones[0].id).padStart(3,"0")+"–"
            +String(chapterZones[chapterZones.length-1].id).padStart(3,"0")
            +" · "+zoneChapterProgressLabel(chapterZones)
            +" · "+unlockedCount+" unlocked · "+completedCount+" quests complete";
        chapter.appendChild(summary);
        const entries=document.createElement("div");
        entries.className="zone-journey-entries";
        chapterZones.forEach(function(zone){
            const isCurrent=zone.id===currentZone.id;
            const isUnlocked=isZoneUnlocked(zone);
            const questComplete=zoneKills[zone.id]>=zoneQuestKillGoal;
            const entry=document.createElement("div");
            entry.className="zone-entry"+(isCurrent ? " zone-current" : "")
                +(!isUnlocked ? " zone-locked" : "");
            const details=document.createElement("span");
            details.textContent="#"+String(zone.id).padStart(3,"0")+" · "+zone.name
                +" — "+zoneLevelLabel(zone)
                +(isCurrent ? " · Current" : !isUnlocked ? " · Locked" : " · Unlocked")
                +" · Quest "+Math.min(zoneQuestKillGoal,zoneKills[zone.id] || 0)
                +"/"+zoneQuestKillGoal+(questComplete ? " · Complete" : "");
            entry.appendChild(details);
            if(isUnlocked){
                const travelButton=document.createElement("button");
                travelButton.type="button";
                travelButton.textContent=isCurrent ? "Here" : "Hunt Here";
                travelButton.disabled=isCurrent || !player.name;
                travelButton.setAttribute("aria-label","Travel to "+zone.name);
                travelButton.addEventListener("click",function(){
                    travelToZone(zone.id);
                });
                entry.appendChild(travelButton);
            }
            entries.appendChild(entry);
        });
        chapter.appendChild(entries);
        list.appendChild(chapter);
    }
}

function createEquipmentIcon(slot){
    const icon=document.createElement("img");
    icon.className="equipment-item-icon";
    icon.src=equipmentIconPaths[slot];
    icon.alt="";
    icon.setAttribute("aria-hidden","true");
    return icon;
}

function characterOptionLabel(character,index,isActive){
    return (index+1)+". "+(getCharacterDisplayName(character) || character.name)
        +" — "+character.realm+" "+character.cls
        +" (Level "+character.level+")"+(isActive ? " (Active)" : "");
}

function renderCharacterSelect(selectedId){

    const select=document.getElementById("characterSelect");
    select.textContent="";

    if(characterRoster.length===0){
        const emptyOption=document.createElement("option");
        emptyOption.value="";
        emptyOption.textContent="No saved characters";
        select.appendChild(emptyOption);
        return;
    }

    characterRoster.forEach(function(character,index){
        const option=document.createElement("option");
        option.value=character.characterId;
        option.textContent=characterOptionLabel(
            character,
            index,
            character.characterId===activeCharacterId
        );
        select.appendChild(option);
    });

    select.value=selectedId || activeCharacterId;
}

function renderCharacterRoster(){
    const characters=characterRoster.map(function(character){
        return character.characterId===player.characterId ? player : character;
    });
    if(player.characterId && !characters.some(function(character){
        return character.characterId===player.characterId;
    })){
        characters.push(player);
    }

    const savedCharacters=characters.filter(function(character){
        return character && (character.name || character.characterId);
    });
    const list=document.getElementById("characterRosterList");
    const summary=document.getElementById("characterRosterSummary");
    const renderKey=JSON.stringify([
        player.characterId,
        savedCharacters.map(function(character){
            return [
                character.characterId,
                character.name,
                character.realm,
                character.cls,
                character.level,
                getRealmRank(character)
            ];
        })
    ]);

    summary.textContent=savedCharacters.length
        ? savedCharacters.length+" saved character"+(savedCharacters.length===1 ? "" : "s")
            +" in your local roster."
        : "No saved characters yet.";
    if(renderKey===characterRosterRenderKey){
        return;
    }
    characterRosterRenderKey=renderKey;
    list.textContent="";

    savedCharacters.forEach(function(character){
        const isActive=character.characterId===player.characterId;
        const card=document.createElement("article");
        card.className="statistics-character-card character-roster-card"
            +(isActive ? " is-active" : "");
        card.setAttribute("role","listitem");

        const heading=document.createElement("h3");
        heading.textContent=character.name || "Unnamed character";
        if(isActive){
            const activeBadge=document.createElement("span");
            activeBadge.className="statistics-character-active";
            activeBadge.textContent="Active";
            heading.appendChild(activeBadge);
        }
        card.appendChild(heading);

        const details=document.createElement("p");
        details.className="stat";
        details.textContent=(character.realm || "Unknown realm")+" "
            +(character.cls || "Unknown class")
            +" · Level "+(Number.isFinite(character.level) ? character.level : 1)
            +" · RR"+getRealmRank(character);
        card.appendChild(details);

        if(!isActive){
            const loadButton=document.createElement("button");
            loadButton.type="button";
            loadButton.textContent="Load Character";
            loadButton.addEventListener("click",function(){
                document.getElementById("characterSelect").value=character.characterId;
                loadSelectedCharacter();
            });
            card.appendChild(loadButton);
        }
        list.appendChild(card);
    });
}

function updateActiveCharacterOption(){

    if(!activeCharacterId || !player.name) return;

    const select=document.getElementById("characterSelect");
    const activeOption=Array.from(select.options).find(function(option){
        return option.value===activeCharacterId;
    });
    if(!activeOption) return;

    const index=characterRoster.findIndex(function(character){
        return character.characterId===activeCharacterId;
    });
    activeOption.textContent=characterOptionLabel(player,index,true);
}

function renderAbilityControls(prefix){
    const ability=player.name ? classAbilities[player.cls] : null;
    const now=Date.now();
    const match=player.rvrArena && player.rvrArena.match;
    const arenaFighter=getArenaPlayerFighter(match);
    const nameElement=document.getElementById(prefix+"AbilityName");
    const descriptionElement=document.getElementById(prefix+"AbilityDescription");
    const statusElement=document.getElementById(prefix+"AbilityStatus");
    const button=document.getElementById(prefix+"AbilityButton");
    if(!nameElement || !descriptionElement || !statusElement || !button){
        return;
    }

    nameElement.textContent=ability ? ability.name : "Class Ability";
    descriptionElement.textContent=ability
        ? ability.description+" Cooldown: "+Math.ceil(ability.cooldownMs/1000)+"s."
        : "Create a character to unlock an ability.";

    const cooldownRemaining=player.abilityState
        ? Math.max(0,player.abilityState.cooldownUntil-now)
        : 0;
    if(match && (!arenaFighter || arenaFighter.hp<=0)){
        statusElement.textContent="Defeated in the arena";
    }else if(cooldownRemaining>0){
        statusElement.textContent="Cooldown: "+Math.ceil(cooldownRemaining/1000)+"s";
    }else if(player.abilityState && player.abilityState.activeUntil>now){
        statusElement.textContent="Active: "+Math.ceil((player.abilityState.activeUntil-now)/1000)+"s left";
    }else{
        statusElement.textContent=player.name ? "Ready" : "Unavailable";
    }

    const unavailableInArena=Boolean(match && (!arenaFighter || arenaFighter.hp<=0));
    button.disabled=!ability || cooldownRemaining>0 || unavailableInArena;
    button.textContent=ability ? ability.name : "Use Ability";
    if(prefix==="combat"){
        const sceneButton=document.getElementById("combatSceneAbilityButton");
        sceneButton.disabled=button.disabled;
        sceneButton.textContent=button.textContent;
        sceneButton.title=descriptionElement.textContent;
        document.getElementById("combatSceneAbilityStatus").textContent=statusElement.textContent;
    }
}

function addLog(text){

    const log=document.getElementById("log");
    const entry=document.createElement("div");
    entry.textContent="["+new Date().toLocaleTimeString()+"] "+text;
    log.prepend(entry);
}

function setCraftingStatus(message){
    document.getElementById("craftingStatus").textContent=message;
}

function renderCrafting(){
    craftingSkillKeys.forEach(function(skillName){
        const skill=player.craftingSkills[skillName];
        const requiredXp=craftingSkillXpRequirement(skill.level);
        document.getElementById(skillName+"Level").textContent=skill.level;
        document.getElementById(skillName+"Xp").textContent=skill.xp+" / "+requiredXp+" XP";
        document.getElementById(skillName+"Progress").style.width=(skill.xp/requiredXp*100)+"%";
    });

    const inventory=document.getElementById("resourceInventory");
    inventory.textContent="";
    resourceKeys.forEach(function(resourceName){
        const amount=player.resources[resourceName];
        const stack=document.createElement("div");
        stack.className="resource-stack"+(amount>=resourceStackCap ? " resource-stack-full" : "");

        const heading=document.createElement("div");
        heading.className="resource-stack-heading";
        const name=document.createElement("span");
        name.textContent=resourceLabels[resourceName];
        const count=document.createElement("strong");
        count.textContent=amount.toLocaleString();
        heading.appendChild(name);
        heading.appendChild(count);
        stack.appendChild(heading);

        const cap=document.createElement("div");
        cap.className="resource-cap";
        cap.textContent="/ "+resourceStackCap.toLocaleString();
        stack.appendChild(cap);
        inventory.appendChild(stack);
    });
}

function formatItemStats(item){
    const stats=[];
    if(item.power>0) stats.push("+"+item.power+" Power");
    if(item.hp>0) stats.push("+"+item.hp+" HP");
    if(Number.isSafeInteger(item.quality)){
        stats.push(item.quality+"% quality · "+(item.appearance || "Classic"));
    }
    return stats.join(" · ");
}

function renderBestiary(){

    const hasCharacter=Boolean(player.name);
    const enemyRealms=hasCharacter
        ? realms.filter(function(realm){
            return realm!==player.realm;
        })
        : [];
    const championRealm=document.getElementById("championRealm");
    const selectedRealm=championRealm.value;
    const optionsMatch=championRealm.options.length===enemyRealms.length
        && Array.from(championRealm.options).every(function(option,index){
            return option.value===enemyRealms[index];
        });
    if(!optionsMatch){
        championRealm.textContent="";
        enemyRealms.forEach(function(realm){
            const option=document.createElement("option");
            option.value=realm;
            option.textContent=realm;
            championRealm.appendChild(option);
        });
    }
    championRealm.value=enemyRealms.indexOf(selectedRealm)!==-1
        ? selectedRealm
        : (enemyRealms[0] || "");
    championRealm.disabled=!hasCharacter;

    const renderKey=JSON.stringify([
        player.name,
        player.realm,
        player.level,
        player.huntOrder,
        championRealm.value
    ]);
    if(renderKey===bestiaryRenderKey) return;
    bestiaryRenderKey=renderKey;

    const huntStatus=document.getElementById("huntStatus");
    const releaseButton=document.getElementById("releaseHuntButton");
    releaseButton.disabled=!hasCharacter || !player.huntOrder;
    document.getElementById("bestiaryChampions").previousElementSibling.hidden=!hasCharacter;

    if(!hasCharacter){
        huntStatus.className="stat";
        huntStatus.textContent="Create a character to browse the bestiary.";
    }else if(player.huntOrder){
        huntStatus.className="hunt-locked";
        huntStatus.textContent="Hunt locked: "+(player.huntOrder.champion
            ? player.huntOrder.champion+" ("+player.huntOrder.realm+" "+player.huntOrder.cls+")"
            : player.huntOrder.realm+" "+player.huntOrder.cls)
            +" in "+getCurrentZoneForPlayer().name+".";
    }else{
        huntStatus.className="stat";
        huntStatus.textContent="Roaming freely in "+getCurrentZoneForPlayer().name+".";
    }

    const foesElement=document.getElementById("bestiaryRealms");
    foesElement.textContent="";
    const championsElement=document.getElementById("bestiaryChampions");
    championsElement.textContent="";
    if(!hasCharacter){
        const message=document.createElement("div");
        message.className="stat";
        message.textContent="Your character's realm determines which enemies appear here.";
        foesElement.appendChild(message);
        return;
    }

    enemyRealms.forEach(function(realm){
        const realmSection=document.createElement("section");
        realmSection.className="bestiary-realm";

        const heading=document.createElement("h3");
        heading.textContent=realm+" Foes";
        realmSection.appendChild(heading);

        const foes=document.createElement("div");
        foes.className="bestiary-foes";
        enemyClasses.forEach(function(cls){
            const card=document.createElement("div");
            card.className="bestiary-entry";

            const name=document.createElement("strong");
            name.textContent=realm+" "+cls;
            card.appendChild(name);

            const details=document.createElement("div");
            details.className="stat";
            details.textContent=(player.level>=levelCap
                ? "Level "+player.level+" · Mastery "+player.mastery
                : "Level "+player.level)
                +" · "+getCurrentZoneForPlayer().name;
            card.appendChild(details);

            const button=document.createElement("button");
            const isLocked=player.huntOrder
                && player.huntOrder.realm===realm
                && player.huntOrder.cls===cls
                && !player.huntOrder.champion;
            button.type="button";
            button.textContent=isLocked ? "Target Locked" : "Hunt This Foe";
            button.disabled=!hasCharacter;
            button.addEventListener("click",function(){
                setHuntOrder(realm,cls,"");
            });
            card.appendChild(button);
            foes.appendChild(card);
        });

        realmSection.appendChild(foes);
        foesElement.appendChild(realmSection);
    });

    const selectedChampionRealm=championRealm.value;
    enemyNames.forEach(function(championName,index){
        const cls=enemyClasses[index%enemyClasses.length];
        const card=document.createElement("div");
        card.className="bestiary-entry";

        const name=document.createElement("strong");
        name.className="rarity-epic";
        name.textContent=championName;
        card.appendChild(name);

        const details=document.createElement("div");
        details.className="stat";
        details.textContent="Champion · "+selectedChampionRealm+" "+cls+" · Level "+player.level;
        card.appendChild(details);

        const button=document.createElement("button");
        const isLocked=player.huntOrder
            && player.huntOrder.champion===championName
            && player.huntOrder.realm===selectedChampionRealm;
        button.type="button";
        button.textContent=isLocked ? "Target Locked" : "Hunt Champion";
        button.disabled=!hasCharacter || !selectedChampionRealm;
        button.addEventListener("click",function(){
            setHuntOrder(selectedChampionRealm,cls,championName);
        });
        card.appendChild(button);
        championsElement.appendChild(card);
    });
}

function setMetaProgress(barId,fillId,current,total){
    const bar=document.getElementById(barId);
    const fill=document.getElementById(fillId);
    const maximum=Math.max(1,total);
    const value=Math.max(0,Math.min(maximum,current));
    bar.setAttribute("aria-valuemax",String(maximum));
    bar.setAttribute("aria-valuenow",String(value));
    fill.style.width=(value/maximum*100)+"%";
}

function updateJourneyCardProgress(card,status){
    const objective=status.objective;
    const reward=getJourneyReward(objective);
    card.querySelector("[data-journey-progress-text]").textContent=
        (status.claimed ? "Reward claimed" : status.achieved
            ? "Complete — reward ready" : Math.min(status.progress,objective.goal).toLocaleString()
                +" / "+objective.goal.toLocaleString())
        +" · "+reward.standing+" Standing · "+reward.gold+" Gold · "
        +reward.score+" achievement score";
    const track=card.querySelector("[role=progressbar]");
    track.setAttribute("aria-valuenow",String(Math.min(status.progress,objective.goal)));
    track.firstElementChild.style.width=Math.min(100,status.progress/objective.goal*100)+"%";
}

function renderJourney(){
    const metrics=getJourneyMetrics();
    const coverage=getAccountJourneyCoverage();
    const statuses=journeyObjectives.map(function(objective){
        const progress=player.name ? getJourneyProgress(objective,metrics) : 0;
        const achieved=Boolean(player.name && (player.journey.achieved[objective.id]
            || progress>=objective.goal));
        return {objective:objective,progress:progress,achieved:achieved,
            claimed:Boolean(player.name && player.journey.claimed[objective.id])};
    });
    const finalObjective={id:101,title:"The Final Journey: complete all 100 objectives across your account",
        goal:100,panel:"collections",tier:5};
    statuses.push({objective:finalObjective,progress:coverage,achieved:coverage>=100,
        claimed:accountProgress.journey.finalClaimed});
    const completed=statuses.filter(function(status){ return status.achieved; }).length;
    const characterCompleted=statuses.slice(0,100).filter(function(status){
        return status.achieved;
    }).length;
    const ready=statuses.find(function(status){ return status.achieved && !status.claimed; });
    const next=statuses.find(function(status){ return !status.achieved; });
    const tracked=statuses.find(function(status){
        return status.objective.id===player.journey.tracked && !status.claimed;
    });
    const current=tracked || next || ready;
    const recommended=ready || next;
    document.getElementById("journeyPercent").textContent=
        Math.round(completed/101*100)+"% ("+completed+"/101)";
    document.getElementById("journeyCurrent").textContent=" · Current: "
        +(current ? current.objective.title : "Journey complete");
    document.getElementById("journeyRecommended").textContent="Recommended: "
        +(recommended ? recommended.objective.title : "Journey complete")
        +(ready ? " (reward ready)" : "");
    setMetaProgress("journeyProgressBar","journeyProgress",completed,101);
    const score=getJourneyAchievementScore();
    document.getElementById("journeyDetails").textContent=player.name
        ? characterCompleted+" / 100 character objectives complete · "+coverage
            +" / 100 account finale requirements · "+score+" Journey achievement score"
        : "Create or load a character to begin.";
    if(document.getElementById("panel-journey").hidden) return;

    const renderKey=JSON.stringify([player.characterId,player.name,player.journey.tracked,
        player.journey.milestones,statuses.map(function(status){
            return [status.achieved,status.claimed];
        })]);
    if(journeyRenderKey===renderKey){
        statuses.forEach(function(status){
            updateJourneyCardProgress(document.getElementById("journeyObjective-"+status.objective.id),status);
        });
        return;
    }
    journeyRenderKey=renderKey;

    const milestones=document.getElementById("journeyMilestones");
    milestones.textContent="";
    journeyMilestones.forEach(function(goal){
        const button=document.createElement("button");
        button.type="button";
        const claimed=player.name && player.journey.milestones[goal];
        button.textContent=goal+" objectives: "+(claimed ? "Claimed" : "Claim title & cosmetic");
        button.disabled=!player.name || Boolean(claimed) || characterCompleted<goal;
        button.addEventListener("click",function(){ claimJourneyMilestone(goal); });
        milestones.appendChild(button);
    });

    const list=document.getElementById("journeyObjectives");
    const openTiers=new Set(Array.from(list.querySelectorAll("details[open]")).map(function(tier){
        return tier.dataset.tier;
    }));
    list.textContent="";
    journeyTiers.concat([{name:"The Final Journey"}]).forEach(function(tier,index){
        const entries=index===4 ? statuses.slice(100) : statuses.slice(index*25,(index+1)*25);
        const section=document.createElement("details");
        section.dataset.tier=String(index);
        section.open=openTiers.has(String(index)) || (openTiers.size===0 && index===0);
        const heading=document.createElement("summary");
        heading.textContent=tier.name+" · "
            +entries.filter(function(status){ return status.achieved; }).length+" / "
            +entries.length+" complete";
        section.appendChild(heading);
        entries.forEach(function(status){
            const objective=status.objective;
            const card=document.createElement("article");
            card.id="journeyObjective-"+objective.id;
            card.className="achievement-card"+(status.achieved ? " achievement-unlocked" : "");
            const title=document.createElement("strong");
            title.textContent=objective.id+". "+objective.title;
            const progress=document.createElement("p");
            progress.className="stat";
            progress.dataset.journeyProgressText="";
            const track=document.createElement("div");
            track.className="achievement-progress-track";
            track.setAttribute("role","progressbar");
            track.setAttribute("aria-label",objective.title+" progress");
            track.setAttribute("aria-valuemin","0");
            track.setAttribute("aria-valuemax",String(objective.goal));
            track.setAttribute("aria-valuenow",String(Math.min(status.progress,objective.goal)));
            const fill=document.createElement("div");
            fill.className="achievement-progress-fill";
            fill.style.width=Math.min(100,status.progress/objective.goal*100)+"%";
            track.appendChild(fill);
            const trackButton=document.createElement("button");
            trackButton.type="button";
            trackButton.textContent=player.journey.tracked===objective.id ? "Tracking" : "Track";
            trackButton.disabled=!player.name || status.claimed
                || player.journey.tracked===objective.id;
            trackButton.addEventListener("click",function(){ trackJourneyObjective(objective.id); });
            const visitButton=document.createElement("button");
            visitButton.type="button";
            visitButton.textContent="Open "+objective.panel;
            visitButton.addEventListener("click",function(){ showGamePanel(objective.panel); });
            const claimButton=document.createElement("button");
            claimButton.type="button";
            claimButton.textContent=status.claimed ? "Claimed" : "Claim reward";
            claimButton.disabled=!player.name || !status.achieved || status.claimed;
            claimButton.addEventListener("click",function(){ claimJourneyObjective(objective.id); });
            card.append(title,progress,track,trackButton,visitButton,claimButton);
            updateJourneyCardProgress(card,status);
            section.appendChild(card);
        });
        list.appendChild(section);
    });
}

function changeBestiaryPage(offset){
    const pageCount=Math.max(1,Math.ceil(getDiscoveredBestiaryCount()/60));
    bestiaryCollectionPage=Math.max(0,Math.min(pageCount-1,bestiaryCollectionPage+offset));
    renderBestiaryCollection();
}

function renderBestiaryCollection(){
    const records=Object.keys(accountProgress.bestiary.records)
        .map(function(key){
            return accountProgress.bestiary.records[key];
        })
        .sort(function(a,b){
            return b.totalKills-a.totalKills || a.name.localeCompare(b.name);
        });
    const count=getDiscoveredBestiaryCount();
    const pageCount=Math.max(1,Math.ceil(count/60));
    bestiaryCollectionPage=Math.min(bestiaryCollectionPage,pageCount-1);
    const total=getBestiaryCatalogCount();
    document.getElementById("bestiaryCollectionCount").textContent=
        count.toLocaleString()+" / "+total.toLocaleString()+" creatures";
    document.getElementById("bestiaryFirstKillSummary").textContent=
        count+" bestiary entries discovered across the account.";
    setMetaProgress("bestiaryCollectionBar","bestiaryCollectionProgress",count,total);
    document.getElementById("bestiaryPreviousPage").disabled=bestiaryCollectionPage===0;
    document.getElementById("bestiaryNextPage").disabled=bestiaryCollectionPage>=pageCount-1;
    document.getElementById("bestiaryPageStatus").textContent=
        "Page "+(bestiaryCollectionPage+1)+" / "+pageCount;

    const list=document.getElementById("discoveredBestiaryList");
    const renderKey=bestiaryDataRevision+":"+bestiaryCollectionPage;
    if(bestiaryCollectionRenderKey===renderKey){
        return;
    }
    bestiaryCollectionRenderKey=renderKey;
    list.textContent="";
    if(records.length===0){
        const empty=document.createElement("p");
        empty.className="stat";
        empty.textContent="Defeat a creature to unlock your first account-wide entry.";
        list.appendChild(empty);
        return;
    }

    records.slice(bestiaryCollectionPage*60,(bestiaryCollectionPage+1)*60).forEach(function(record){
        const card=document.createElement("article");
        card.className="discovered-bestiary-entry";
        const heading=document.createElement("strong");
        heading.textContent=record.name;
        card.appendChild(heading);
        const details=document.createElement("p");
        details.className="stat";
        const zone=zones.find(function(candidate){
            return candidate.id===record.zoneId;
        });
        details.textContent=(record.realm==="Neutral" ? "" : record.realm+" ")
            +record.cls+" · "+(zone ? zone.name : record.location)
            +" · "+record.totalKills.toLocaleString()+" account kills";
        card.appendChild(details);
        const milestones=document.createElement("p");
        milestones.className="stat";
        milestones.textContent="Milestones: "+[1,10,50,100].map(function(goal){
            return goal+" kills "+(record.totalKills>=goal ? "✓" : "○");
        }).join(" · ")+(record.namedVariantFound
            ? " · Named variant found"
            : " · Rare variant "+(record.rareVariantFound ? "found" : "not found"));
        card.appendChild(milestones);
        const characterKills=Object.keys(record.characters).reduce(function(totalKills,id){
            return totalKills+record.characters[id].kills;
        },0);
        const firstKill=document.createElement("p");
        firstKill.className="stat";
        const firstCharacter=characterRoster.find(function(character){
            return character.characterId===record.firstCharacterId;
        });
        const characterSummaries=Object.keys(record.characters).slice(0,5).map(function(id){
            const character=characterRoster.find(function(candidate){
                return candidate.characterId===id;
            });
            const characterRecord=record.characters[id];
            const firstDate=characterRecord.firstKillAt
                ? new Date(characterRecord.firstKillAt).toLocaleDateString()
                : "unknown";
            return (character ? character.name : "Saved character")+": "
                +characterRecord.kills+" kill(s), first on "+firstDate;
        });
        firstKill.textContent="First account kill: "
            +(record.firstAccountAt ? new Date(record.firstAccountAt).toLocaleDateString() : "Unknown")
            +" by "+(firstCharacter ? firstCharacter.name : "a saved character")
            +" · "+characterKills.toLocaleString()+" character kills: "
            +characterSummaries.join("; ")
            +(Object.keys(record.characters).length>5
                ? "; and "+(Object.keys(record.characters).length-5)+" more"
                : "");
        card.appendChild(firstKill);
        const drops=document.createElement("p");
        drops.className="stat";
        drops.textContent="Observed drops: "+(record.drops.length
            ? record.drops.join(", ")
            : "None recorded yet");
        card.appendChild(drops);
        list.appendChild(card);
    });
}

function renderStanding(){
    const realm=player.realm;
    const rankIndex=realm ? getRealmStandingRankIndex(realm) : 0;
    const rank=realmStandingRanks[rankIndex];
    const points=realm ? accountProgress.standing.pointsByRealm[realm] || 0 : 0;
    const nextRank=realmStandingRanks[rankIndex+1];
    document.getElementById("standingRank").textContent=realm
        ? (realm+" · Rank "+rank.name)
        : "No realm selected";
    document.getElementById("standingPoints").textContent=points.toLocaleString()
        +" Standing";
    if(nextRank){
        const currentProgress=points-rank.points;
        const required=nextRank.points-rank.points;
        document.getElementById("standingProgressText").textContent=
            (nextRank.points-points).toLocaleString()+" points to Rank "+nextRank.name;
        setMetaProgress("standingProgressBar","standingProgress",currentProgress,required);
    }else{
        document.getElementById("standingProgressText").textContent=
            "Maximum Realm Standing reached.";
        setMetaProgress("standingProgressBar","standingProgress",1,1);
    }
    document.getElementById("standingRewardSummary").textContent=
        "Current bonuses: +"+formatProgressionBonus(getProgressionBonusRate("xp"))
            +" XP · +"+formatProgressionBonus(getProgressionBonusRate("gold"))
            +" Gold · +"+formatProgressionBonus(getProgressionBonusRate("drop"))
            +" drop chance · +"+formatProgressionBonus(rankIndex*.001)+" Mastery XP.";

    const ranksElement=document.getElementById("standingRanks");
    const renderKey=JSON.stringify([realm,rankIndex,points]);
    if(ranksElement.dataset.renderKey===renderKey){
        return;
    }
    ranksElement.dataset.renderKey=renderKey;
    ranksElement.textContent="";
    realmStandingRanks.forEach(function(entry,index){
        const card=document.createElement("article");
        card.className="standing-rank-card"+(index<=rankIndex ? " is-earned" : "");
        const heading=document.createElement("strong");
        heading.textContent="Rank "+entry.name;
        const details=document.createElement("span");
        details.textContent=entry.points.toLocaleString()+" points"
            +(index===2 || index===4 || index===7 || index>=9
                ? " · title/cosmetic unlock"
                : index>0 ? " · account bonus" : " · starting rank");
        card.append(heading,details);
        ranksElement.appendChild(card);
    });
}

function renderExploration(){
    const unlockedZones=getUnlockedExplorationZones();
    const select=document.getElementById("explorationZoneSelect");
    const selectedId=Number(select.value);
    const nextSelected=unlockedZones.some(function(zone){
        return zone.id===selectedId
    }) ? selectedId : (unlockedZones.length ? unlockedZones[unlockedZones.length-1].id : "");
    const zonesRenderKey=unlockedZones.map(function(zone){
        return zone.id;
    }).join(",");
    if(select.dataset.zonesRenderKey!==zonesRenderKey){
        select.dataset.zonesRenderKey=zonesRenderKey;
        select.textContent="";
        unlockedZones.forEach(function(zone){
            const option=document.createElement("option");
            option.value=String(zone.id);
            option.textContent=zone.name+" ("+zoneLevelLabel(zone)+")";
            select.appendChild(option);
        });
    }
    select.value=String(nextSelected);
    select.disabled=!player.name || unlockedZones.length===0;

    const maximum=zones.length*explorationLandmarks.length;
    const discovered=getExplorationCount();
    document.getElementById("explorationCount").textContent=
        discovered.toLocaleString()+" / "+maximum.toLocaleString()+" locations";
    document.getElementById("explorationBonusSummary").textContent=
        "Bonuses: +"+formatProgressionBonus(getProgressionBonusRate("xp"))
            +" XP · +"+formatProgressionBonus(getProgressionBonusRate("gold"))
            +" Gold · +"+formatProgressionBonus(getProgressionBonusRate("drop"))
            +" drop chance.";
    setMetaProgress("explorationProgressBar","explorationProgress",discovered,maximum);
    const rank=accountProgress.exploration.rank;
    const xpRequirement=explorationXpRequirement(rank);
    document.getElementById("explorationRankText").textContent=rank>=50
        ? "Exploration Rank 50 · Maximum rank reached."
        : "Exploration Rank "+rank+" · "+accountProgress.exploration.xp.toLocaleString()
            +" / "+xpRequirement.toLocaleString()+" XP";
    setMetaProgress(
        "explorationRankProgressBar",
        "explorationRankProgress",
        rank>=50 ? 1 : accountProgress.exploration.xp,
        rank>=50 ? 1 : xpRequirement
    );

    const list=document.getElementById("explorationLocationList");
    const zone=unlockedZones.find(function(candidate){
        return candidate.id===Number(select.value);
    });
    const renderKey=String(zone ? zone.id : 0)+":"+explorationDataRevision;
    if(list.dataset.renderKey===renderKey){
        return;
    }
    list.dataset.renderKey=renderKey;
    list.textContent="";
    if(!zone){
        const empty=document.createElement("p");
        empty.className="stat";
        empty.textContent=player.name
            ? "Reach a zone to begin exploring."
            : "Create or select a character to reveal unlocked locations.";
        list.appendChild(empty);
        return;
    }
    explorationLandmarks.forEach(function(location){
        const card=document.createElement("article");
        card.className="exploration-location";
        const heading=document.createElement("strong");
        heading.textContent=location.name;
        const description=document.createElement("p");
        description.className="stat";
        description.textContent=location.description;
        const button=document.createElement("button");
        const discoveredHere=Boolean(
            accountProgress.exploration.locations[zone.id+":"+location.id]
        );
        button.type="button";
        button.textContent=discoveredHere ? "Discovered" : "Discover";
        button.disabled=discoveredHere || !player.name;
        button.addEventListener("click",function(){
            markExplorationLocation(zone.id,location.id);
        });
        card.append(heading,description,button);
        list.appendChild(card);
    });
}

function renderCollections(){
    const discovered=getDiscoveredBestiaryCount();
    const bestiaryTotal=getBestiaryCatalogCount();
    const explorationTotal=zones.length*explorationLandmarks.length;
    const explorationCount=getExplorationCount();
    const uniqueCount=getUniqueItemCount();
    const zoneCount=getZoneCompletionCount();
    document.getElementById("collectionBestiaryCount").textContent=
        discovered.toLocaleString()+" / "+bestiaryTotal.toLocaleString();
    document.getElementById("collectionExplorationCount").textContent=
        explorationCount.toLocaleString()+" / "+explorationTotal.toLocaleString();
    document.getElementById("collectionUniqueCount").textContent=
        uniqueCount.toLocaleString()+" unique items";
    document.getElementById("collectionZoneCount").textContent=
        zoneCount.toLocaleString()+" / "+zones.length.toLocaleString()+" zones";
    document.getElementById("zoneAchievementScore").textContent=
        (zoneCount*10).toLocaleString()+" achievement score";
    document.getElementById("collectionSetProgress").textContent=
        "Charted sets: "+Object.keys(accountProgress.exploration.completedZones).length
        +" / "+zones.length+" zones · Completed sets: "+zoneCount+" / "+zones.length
        +" zones. Set rewards at 25, 100, and "+zones.length+" zones.";
    setMetaProgress("collectionBestiaryBar","collectionBestiaryProgress",discovered,bestiaryTotal);
    setMetaProgress("collectionExplorationBar","collectionExplorationProgress",
        explorationCount,explorationTotal);
    setMetaProgress("collectionUniqueBar","collectionUniqueProgress",uniqueCount,100);
    setMetaProgress("collectionZoneBar","collectionZoneProgress",zoneCount,zones.length);

    const unlocks=document.getElementById("collectionUnlockList");
    const allUnlocks=[];
    ["titles","cosmetics"].forEach(function(type){
        Object.keys(accountProgress.collections[type]).forEach(function(key){
            allUnlocks.push({
                type:type==="titles" ? "Title" : "Cosmetic",
                name:accountProgress.collections[type][key]
            });
        });
    });
    allUnlocks.sort(function(a,b){
        return a.type.localeCompare(b.type) || a.name.localeCompare(b.name);
    });
    const renderKey=JSON.stringify(allUnlocks);
    if(unlocks.dataset.renderKey===renderKey){
        return;
    }
    unlocks.dataset.renderKey=renderKey;
    unlocks.textContent="";
    document.getElementById("collectionUnlockSummary").textContent=allUnlocks.length
        ? allUnlocks.length+" account-wide title and cosmetic unlock(s)."
        : "No account unlocks yet.";
    if(allUnlocks.length===0){
        const empty=document.createElement("p");
        empty.className="stat";
        empty.textContent="Earn first-kill, exploration, objective, and standing rewards to build your collection.";
        unlocks.appendChild(empty);
        return;
    }
    allUnlocks.forEach(function(unlock){
        const item=document.createElement("span");
        item.className="collection-unlock";
        item.textContent=unlock.type+": "+unlock.name;
        unlocks.appendChild(item);
    });
}

function formatArenaTime(milliseconds){
    const totalSeconds=Math.max(0,Math.ceil(milliseconds/1000));
    const minutes=Math.floor(totalSeconds/60);
    const seconds=totalSeconds%60;
    return String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0");
}

function renderRvrMap(match){
    const map=document.getElementById("rvrMap");
    const matchKey=String(match.startedAt);
    if(map.dataset.matchStarted!==matchKey){
        map.textContent="";
        realms.forEach(function(realm){
            const realmClass="rvr-realm-"+realm.toLowerCase();
            const team=document.createElement("section");
            team.className="rvr-team "+realmClass;

            const heading=document.createElement("div");
            heading.className="rvr-team-heading";
            const flag=document.createElement("span");
            flag.className="rvr-flag";
            flag.setAttribute("aria-hidden","true");
            flag.textContent=realmVisuals[realm].emblem;
            const name=document.createElement("strong");
            name.textContent=realm;
            const score=document.createElement("span");
            score.className="stat";
            score.id="rvrTeamScore"+realm;
            heading.appendChild(flag);
            heading.appendChild(name);
            heading.appendChild(score);
            team.appendChild(heading);

            const members=document.createElement("div");
            members.className="rvr-team-members";
            match.teams[realm].forEach(function(member,index){
                const memberElement=document.createElement("div");
                memberElement.className="rvr-member"+(member.isPlayer ? " rvr-member-you" : "");

                const identity=document.createElement("div");
                identity.className="rvr-member-identity";
                const memberName=document.createElement("span");
                memberName.textContent=member.name+(member.isPlayer ? " (You)" : "");
                const memberClass=document.createElement("span");
                memberClass.className="stat";
                memberClass.textContent=member.cls;
                identity.appendChild(memberName);
                identity.appendChild(memberClass);
                memberElement.appendChild(identity);

                const health=document.createElement("div");
                health.className="rvr-member-health";
                const healthValue=document.createElement("span");
                healthValue.id="rvrHealth"+realm+index;
                health.appendChild(healthValue);
                const healthTrack=document.createElement("div");
                healthTrack.className="rvr-health-track";
                const healthFill=document.createElement("div");
                healthFill.className="rvr-health-fill";
                healthFill.id="rvrHealthBar"+realm+index;
                healthTrack.appendChild(healthFill);
                health.appendChild(healthTrack);
                memberElement.appendChild(health);
                members.appendChild(memberElement);
            });
            team.appendChild(members);
            map.appendChild(team);
        });
        map.dataset.matchStarted=matchKey;
    }

    realms.forEach(function(realm){
        document.getElementById("rvrTeamScore"+realm).textContent=match.scores[realm]+" kills";
        match.teams[realm].forEach(function(member,index){
            document.getElementById("rvrHealth"+realm+index).textContent=
                Math.floor(member.hp)+"/"+rvrFighterMaxHp+" HP";
            document.getElementById("rvrHealthBar"+realm+index).style.width=
                Math.max(0,Math.min(100,member.hp/rvrFighterMaxHp*100))+"%";
        });
    });
}

function renderRvrArena(){
    const arena=player.rvrArena;
    const now=Date.now();
    const isQueueing=!arena.match && arena.queueEndsAt>now;
    const match=arena.match;
    const remainingQueue=isQueueing ? arena.queueEndsAt-now : 0;
    const remainingCooldown=Math.max(0,arena.nextQueueAt-now);
    const queueButton=document.getElementById("queueRvrButton");
    const queueStatus=document.getElementById("rvrQueueStatus");
    const queueMessage=document.getElementById("rvrQueueMessage");

    if(!player.name){
        queueStatus.textContent="No character selected";
        document.getElementById("rvrCountdown").textContent="--:--";
        queueMessage.textContent="Create or select a character to join the arena.";
        queueButton.disabled=true;
    }else if(match){
        queueStatus.textContent="Arena battle in progress";
        document.getElementById("rvrCountdown").textContent=formatArenaTime(match.endsAt-now);
        queueMessage.textContent="You are fighting for "+match.playerRealm+". The next queue opens 7 minutes after this match began.";
        queueButton.disabled=true;
    }else if(isQueueing){
        queueStatus.textContent="Forming the three realm groups";
        document.getElementById("rvrCountdown").textContent=formatArenaTime(remainingQueue);
        queueMessage.textContent="Matchmaking is filling three teams of eight.";
        queueButton.disabled=true;
    }else if(remainingCooldown>0){
        queueStatus.textContent="Arena queue on cooldown";
        document.getElementById("rvrCountdown").textContent=formatArenaTime(remainingCooldown);
        queueMessage.textContent="You can queue again when the cooldown ends.";
        queueButton.disabled=true;
    }else{
        queueStatus.textContent="Ready to queue";
        document.getElementById("rvrCountdown").textContent="Ready";
        queueMessage.textContent="A 30-second group-up begins matchmaking; battles last 3–5 minutes.";
        queueButton.disabled=false;
    }

    const progressElement=document.getElementById("rvrQueueProgress");
    const queueProgress=match
        ? 100
        : isQueueing
            ? Math.max(0,Math.min(100,(now-arena.queueStartedAt)/rvrQueueDurationMs*100))
            : 0;
    progressElement.style.width=queueProgress+"%";
    const filledPlayers=match ? 24 : isQueueing ? Math.min(24,Math.floor(queueProgress/100*24)) : 0;
    const baseFilled=Math.floor(filledPlayers/3);
    const extraFilled=filledPlayers%3;
    realms.forEach(function(realm,index){
        const realmFilled=Math.min(8,baseFilled+(index<extraFilled ? 1 : 0));
        document.getElementById("rvrFill"+realm).textContent=realmFilled;
        document.getElementById("rvrProgress"+realm).style.width=(realmFilled/8*100)+"%";
    });

    const matchPanel=document.getElementById("rvrMatchPanel");
    matchPanel.hidden=!match;
    document.getElementById("rvrAbilityPanel").hidden=!match;
    renderAbilityControls("rvr");
    if(match){
        document.getElementById("rvrMatchTitle").textContent="Arena Battle — "+match.playerRealm;
        document.getElementById("rvrMatchCountdown").textContent=formatArenaTime(match.endsAt-now);
        document.getElementById("rvrBattleStatus").textContent=
            "Fighters attack every 15 seconds. Use your class ability to strike or support your team.";
        renderRvrMap(match);
        const scoreboard=document.getElementById("rvrScoreboard");
        scoreboard.textContent="";
        realms.forEach(function(realm){
            const score=document.createElement("div");
            score.className="rvr-score "+("rvr-realm-"+realm.toLowerCase());
            score.textContent=realm+": "+match.scores[realm]+" kills";
            scoreboard.appendChild(score);
        });
    }

    const resultElement=document.getElementById("rvrLastResult");
    const result=arena.lastResult;
    resultElement.hidden=!result;
    if(result){
        resultElement.textContent="Last match: "+result.winner+" won. You earned "
            +result.playerKills+" PvP kill"+(result.playerKills===1 ? "" : "s")
            +" and "+result.rpEarned+" Realm Points."
            +(result.relicCapture
                ? " "+result.winner+" captured "+realmRelics.find(function(relic){
                    return relic.id===result.relicCapture.relicId;
                }).name+" from "+result.relicCapture.fromRealm+"."
                : "");
    }
}

function formatPlaytime(milliseconds){
    const totalMinutes=Math.floor(milliseconds/60000);
    const hours=Math.floor(totalMinutes/60);
    const minutes=totalMinutes%60;
    return hours.toLocaleString()+"h "+String(minutes).padStart(2,"0")+"m";
}

function renderStatistics(){
    const statistics=player.statistics;
    document.getElementById("statLifetimeKills").textContent=(player.kills || 0).toLocaleString();
    document.getElementById("statBossKills").textContent=statistics.bossKills.toLocaleString();
    document.getElementById("statPvpKills").textContent=(player.pvpKills || 0).toLocaleString();
    document.getElementById("statHighestDamage").textContent=statistics.highestDamage.toLocaleString();
    document.getElementById("statArtifactsFound").textContent=statistics.artifactsFound.toLocaleString();
    document.getElementById("statGoldEarned").textContent=statistics.goldEarned.toLocaleString();
    document.getElementById("statRpEarned").textContent=statistics.rpEarned.toLocaleString();
    document.getElementById("statHoursPlayed").textContent=formatPlaytime(statistics.playtimeMs);
    document.getElementById("statisticsMessage").textContent=player.name
        ? "Lifetime totals for "+player.name+". Playtime counts while this page is visible."
        : "Create or load a character to begin tracking lifetime statistics.";
    renderStatisticsRoster();
}

function renderStatisticsRoster(){
    const characters=characterRoster.map(function(character){
        return character.characterId===player.characterId ? player : character;
    });
    if(player.characterId && !characters.some(function(character){
        return character.characterId===player.characterId;
    })){
        characters.push(player);
    }

    const savedCharacters=characters.filter(function(character){
        return character && (character.name || character.characterId);
    });
    const list=document.getElementById("statisticsCharacterList");
    const summary=document.getElementById("statisticsCharacterSummary");
    const renderKey=JSON.stringify([
        player.characterId,
        savedCharacters.map(function(character){
            return [
                character.characterId,
                character.name,
                character.realm,
                character.cls,
                character.level,
                character.rp,
                character.kills,
                character.pvpKills
            ];
        })
    ]);

    summary.textContent=savedCharacters.length
        ? savedCharacters.length+" saved character"+(savedCharacters.length===1 ? "" : "s")+" in this account roster."
        : "No saved characters yet.";
    if(renderKey===statisticsRosterRenderKey){
        return;
    }
    statisticsRosterRenderKey=renderKey;
    list.textContent="";

    savedCharacters.forEach(function(character){
        const card=document.createElement("article");
        const isActive=character.characterId===player.characterId;
        card.className="statistics-character-card"+(isActive ? " is-active" : "");
        card.setAttribute("role","listitem");

        const heading=document.createElement("h3");
        heading.textContent=character.name || "Unnamed character";
        if(isActive){
            const activeBadge=document.createElement("span");
            activeBadge.className="statistics-character-active";
            activeBadge.textContent="Active";
            heading.appendChild(activeBadge);
        }
        card.appendChild(heading);

        const details=document.createElement("p");
        details.className="stat";
        details.textContent=(character.realm || "Unknown realm")+" "
            +(character.cls || "Unknown class")
            +" · Level "+(Number.isFinite(character.level) ? character.level : 1)
            +" · RR"+getRealmRank(character);
        card.appendChild(details);

        const totals=document.createElement("p");
        totals.className="stat";
        const kills=Number.isFinite(character.kills) ? Math.max(0,Math.floor(character.kills)) : 0;
        const realmPoints=Number.isFinite(character.rp) ? Math.max(0,Math.floor(character.rp)) : 0;
        totals.textContent="Kills "+kills.toLocaleString()
            +" · PvP "+(Number.isFinite(character.pvpKills)
                ? Math.max(0,Math.floor(character.pvpKills)).toLocaleString()
                : "0")
            +" · RP "+realmPoints.toLocaleString();
        card.appendChild(totals);
        list.appendChild(card);
    });
}

function renderZoneAchievements(){
    const list=document.getElementById("zoneAchievementList");
    const zoneKills=player.zoneKills || {};
    const renderKey=JSON.stringify([
        player.characterId,
        player.level,
        player.mastery,
        zones.map(function(zone){ return zoneKills[zone.id] || 0; })
    ]);
    if(renderKey===zoneAchievementsRenderKey){
        return;
    }
    const openChapters=new Set(Array.from(list.querySelectorAll("details[open]")).map(function(chapter){
        return chapter.dataset.chapter;
    }));
    zoneAchievementsRenderKey=renderKey;
    list.textContent="";

    for(let start=0;start<zones.length;start+=zoneChapterSize){
        const chapterZones=zones.slice(start,start+zoneChapterSize);
        const completed=chapterZones.filter(function(zone){
            return zoneKills[zone.id]>=zoneQuestKillGoal;
        }).length;
        const chapterIndex=Math.floor(start/zoneChapterSize);
        const chapter=document.createElement("details");
        chapter.className="zone-achievement-chapter";
        chapter.dataset.chapter=String(chapterIndex);
        chapter.open=openChapters.has(String(chapterIndex))
            || chapterZones.indexOf(getCurrentZoneForPlayer())!==-1;

        const summary=document.createElement("summary");
        summary.textContent="Frontier Chapter "+(chapterIndex+1)+" · Zones "
            +String(chapterZones[0].id).padStart(3,"0")+"–"
            +String(chapterZones[chapterZones.length-1].id).padStart(3,"0")
            +" · "+zoneChapterProgressLabel(chapterZones)
            +" · "+completed+"/"+chapterZones.length+" quests complete";
        chapter.appendChild(summary);

        const entries=document.createElement("div");
        entries.className="zone-achievement-entries";
        chapterZones.forEach(function(zone){
            const progress=Math.min(zoneQuestKillGoal,zoneKills[zone.id] || 0);
            const complete=progress>=zoneQuestKillGoal;
            const item=document.createElement("article");
            item.className="zone-achievement"+(complete ? " zone-achievement-complete" : "");
            const title=document.createElement("strong");
            title.textContent="#"+String(zone.id).padStart(3,"0")+" · "+zone.name;
            item.appendChild(title);
            const meta=document.createElement("div");
            meta.className="zone-achievement-meta";
            const levelRange=document.createElement("span");
            levelRange.textContent=zoneLevelLabel(zone);
            const questProgress=document.createElement("span");
            questProgress.textContent=complete ? "Complete" : progress+"/"+zoneQuestKillGoal;
            meta.appendChild(levelRange);
            meta.appendChild(questProgress);
            item.appendChild(meta);
            const track=document.createElement("div");
            track.className="achievement-progress-track";
            track.setAttribute("role","progressbar");
            track.setAttribute("aria-label",zone.name+" quest progress");
            track.setAttribute("aria-valuemin","0");
            track.setAttribute("aria-valuemax",String(zoneQuestKillGoal));
            track.setAttribute("aria-valuenow",String(progress));
            const fill=document.createElement("div");
            fill.className="achievement-progress-fill";
            fill.style.width=(progress/zoneQuestKillGoal*100)+"%";
            track.appendChild(fill);
            item.appendChild(track);
            entries.appendChild(item);
        });
        chapter.appendChild(entries);
        list.appendChild(chapter);
    }
}

function renderHeraldArchive(){
    if(heraldArchiveRendered){
        return;
    }
    heraldArchiveRendered=true;
    const summary=document.getElementById("heraldSummary");
    [
        {value:raidArchiveData.bosses.length,label:"Archived raid bosses"},
        {value:Object.keys(raidArchiveData.realmRankings).length,label:"Realm rankings"},
        {value:Object.keys(raidArchiveData.realmRankings).reduce(function(total,realm){
            return total+raidArchiveData.realmRankings[realm].length;
        },0),label:"Featured players"}
    ].forEach(function(stat){
        const card=document.createElement("div");
        card.className="herald-stat";
        const value=document.createElement("strong");
        value.textContent=stat.value.toLocaleString();
        const label=document.createElement("span");
        label.textContent=stat.label;
        card.appendChild(value);
        card.appendChild(label);
        summary.appendChild(card);
    });

    const rankings=document.getElementById("realmHeraldRankings");
    ["Albion","Hibernia","Midgard"].forEach(function(realm){
        const card=document.createElement("article");
        card.className="realm-herald-card";
        card.dataset.realm=realm;
        const title=document.createElement("div");
        title.className="realm-herald-title";
        const emblem=document.createElement("span");
        emblem.setAttribute("aria-hidden","true");
        emblem.textContent=realmVisuals[realm].emblem;
        const realmName=document.createElement("strong");
        realmName.textContent="Top "+realm+" Players";
        title.appendChild(emblem);
        title.appendChild(realmName);
        card.appendChild(title);

        const table=document.createElement("table");
        table.className="realm-herald-table";
        const header=document.createElement("thead");
        const headerRow=document.createElement("tr");
        ["#","Name","Class"].forEach(function(label){
            const cell=document.createElement("th");
            cell.scope="col";
            cell.textContent=label;
            headerRow.appendChild(cell);
        });
        header.appendChild(headerRow);
        table.appendChild(header);
        const body=document.createElement("tbody");
        raidArchiveData.realmRankings[realm].forEach(function(entry,index){
            const row=document.createElement("tr");
            [String(index+1),entry.name,entry.class].forEach(function(value){
                const cell=document.createElement("td");
                cell.textContent=value;
                row.appendChild(cell);
            });
            body.appendChild(row);
        });
        table.appendChild(body);
        card.appendChild(table);
        rankings.appendChild(card);
    });

    const bossList=document.getElementById("raidBossList");
    document.getElementById("raidBossArchiveSummary").textContent=
        "Browse "+raidArchiveData.bosses.length+" archived raid bosses";
    raidArchiveData.bosses.forEach(function(boss){
        const entry=document.createElement("div");
        entry.className="raid-boss-entry";
        const name=document.createElement("strong");
        name.textContent=boss.name;
        const location=document.createElement("span");
        location.textContent=boss.location;
        entry.appendChild(name);
        entry.appendChild(location);
        bossList.appendChild(entry);
    });
}

function renderEliteRaids(){
    const rosterSummary=characterRoster.map(function(entry){
        const character=getRaidCharacterById(entry.characterId) || entry;
        return [
            character.characterId,
            character.level,
            getRaidCharacterEquipmentCount(character),
            character.resources && character.resources.potions || 0
        ];
    });
    const renderKey=JSON.stringify([
        activeCharacterId,
        raidTeamIds,
        eliteRaidProgress,
        eliteRaidRun,
        rosterSummary
    ]);
    if(renderKey===eliteRaidRenderKey){
        return;
    }
    eliteRaidRenderKey=renderKey;

    const completion=eliteRaidBosses.filter(function(boss){
        return eliteRaidProgress[boss.id]===true;
    }).length;
    document.getElementById("eliteRaidCompletion").textContent=
        completion+" / "+eliteRaidBosses.length+" elite bosses defeated";
    document.getElementById("raidUltimateStatus").textContent=completion
        +" / "+eliteRaidBosses.length+" elite bosses defeated";
    document.getElementById("raidUltimateCard").classList.toggle(
        "achievement-unlocked",
        completion===eliteRaidBosses.length
    );
    document.getElementById("raidTeamCount").textContent=
        "("+raidTeamIds.length+" / 8)";

    const teamStatus=getRaidTeamReadiness();
    const status=document.getElementById("raidTeamStatus");
    if(teamStatus.ready){
        status.textContent="Raid team ready: eight level-"+levelCap
            +" characters with six Epic slots each.";
    }else if(teamStatus.reasons.length>0){
        status.textContent=teamStatus.reasons.slice(0,4).join(" ")
            +(teamStatus.reasons.length>4
                ? " And "+(teamStatus.reasons.length-4)+" more requirements remain."
                : "");
    }else{
        status.textContent="Select eight characters from your saved roster.";
    }

    const roster=document.getElementById("raidTeamRoster");
    roster.textContent="";
    if(characterRoster.length===0){
        const empty=document.createElement("p");
        empty.className="stat";
        empty.textContent="No saved characters yet. Create and save eight characters to begin.";
        roster.appendChild(empty);
    }else{
        characterRoster.forEach(function(entry,index){
            const character=getRaidCharacterById(entry.characterId) || entry;
            const epicSlots=getRaidCharacterEquipmentCount(character);
            const ready=character.level>=levelCap && epicSlots===equipmentSlots.length;
            const card=document.createElement("article");
            card.className="raid-character-card"+(ready ? " raid-character-ready" : "");
            const label=document.createElement("label");
            label.htmlFor="raidMember"+index;
            const checkbox=document.createElement("input");
            checkbox.id="raidMember"+index;
            checkbox.type="checkbox";
            checkbox.checked=raidTeamIds.indexOf(character.characterId)!==-1;
            checkbox.disabled=Boolean(eliteRaidRun);
            checkbox.setAttribute("aria-label","Add "+character.name+" to the elite raid team");
            checkbox.addEventListener("change",function(){
                setRaidTeamMember(character.characterId,checkbox.checked);
            });
            const name=document.createElement("span");
            name.textContent=character.name+" — "+character.realm+" "+character.cls;
            label.appendChild(checkbox);
            label.appendChild(name);
            card.appendChild(label);
            const level=document.createElement("p");
            level.className="stat";
            level.textContent="Level "+character.level+" / "+levelCap;
            card.appendChild(level);
            const gear=document.createElement("p");
            gear.className="stat"+(epicSlots===equipmentSlots.length ? " raid-gear-ready" : "");
            gear.textContent="Epic gear: "+epicSlots+" / "+equipmentSlots.length+" slots";
            card.appendChild(gear);
            const potions=document.createElement("p");
            potions.className="stat";
            potions.textContent="Crafted potions: "
                +(character.resources && character.resources.potions || 0);
            card.appendChild(potions);
            roster.appendChild(card);
        });
    }

    const bossList=document.getElementById("eliteBossList");
    bossList.textContent="";
    eliteRaidBosses.forEach(function(boss){
        const defeated=eliteRaidProgress[boss.id]===true;
        const active=eliteRaidRun && eliteRaidRun.bossId===boss.id;
        const card=document.createElement("article");
        card.className="elite-boss-card"+(defeated ? " raid-boss-defeated" : "");
        const title=document.createElement("h3");
        title.textContent=boss.name;
        card.appendChild(title);
        const location=document.createElement("p");
        location.className="stat";
        location.textContent=boss.location+" · Boss level "+(levelCap+5);
        card.appendChild(location);
        if(active){
            const healthText=document.createElement("p");
            healthText.className="stat";
            healthText.textContent="Round "+eliteRaidRun.round
                +(eliteRaidRun.addsHp>0 ? " · Adds are active" : "");
            card.appendChild(healthText);
            const healthTrack=document.createElement("div");
            healthTrack.className="health-track";
            healthTrack.setAttribute("role","progressbar");
            healthTrack.setAttribute("aria-label",boss.name+" health");
            healthTrack.setAttribute("aria-valuemin","0");
            healthTrack.setAttribute("aria-valuemax",String(eliteRaidRun.maxHp));
            healthTrack.setAttribute("aria-valuenow",String(eliteRaidRun.hp));
            const healthFill=document.createElement("div");
            healthFill.className="health-fill elite-boss-health";
            healthFill.style.width=(eliteRaidRun.hp/eliteRaidRun.maxHp*100)+"%";
            healthTrack.appendChild(healthFill);
            card.appendChild(healthTrack);
        }else{
            const difficulty=document.createElement("p");
            difficulty.className="stat";
            difficulty.textContent="Eight-person raid · Difficulty "+boss.difficulty;
            card.appendChild(difficulty);
        }
        const button=document.createElement("button");
        button.type="button";
        button.textContent=defeated
            ? "Defeated"
            : active
                ? "Fight 3 Rounds"
                : eliteRaidRun
                    ? "Raid in Progress"
                    : teamStatus.ready
                        ? "Begin Raid"
                        : "Team Required";
        button.disabled=defeated || !teamStatus.ready
            || Boolean(eliteRaidRun && !active);
        button.addEventListener("click",function(){
            challengeEliteBoss(boss.id);
        });
        card.appendChild(button);
        if(active){
            const abandon=document.createElement("button");
            abandon.type="button";
            abandon.textContent="Abandon Raid";
            abandon.addEventListener("click",abandonEliteRaid);
            card.appendChild(abandon);
        }
        card.appendChild(document.createTextNode(defeated ? " · Victory recorded" : ""));
        bossList.appendChild(card);
    });
}

function renderRelics(){
    const heldByPlayerRealm=realmRelics.filter(function(relic){
        return player.relicOwners[relic.id]===player.realm;
    });
    document.getElementById("relicSummary").textContent=player.name
        ? player.realm+" holds "+heldByPlayerRealm.length+" / "+realmRelics.length
            +" relic"+(heldByPlayerRealm.length===1 ? "" : "s")
            +(heldByPlayerRealm.length
                ? ": "+heldByPlayerRealm.map(function(relic){ return relic.bonusLabel; }).join(", ")
                : ". Win an RvR arena match to claim one.")
        : "Create or load a character to view your realm's relic bonuses.";

    const list=document.getElementById("relicList");
    list.textContent="";
    realmRelics.forEach(function(relic){
        const owner=player.relicOwners[relic.id];
        const card=document.createElement("article");
        card.className="statistics-card";
        const name=document.createElement("strong");
        name.textContent=relic.name;
        card.appendChild(name);
        const bonus=document.createElement("span");
        bonus.textContent=relic.bonusLabel;
        card.appendChild(bonus);
        const ownership=document.createElement("span");
        ownership.textContent="Held by "+owner+(player.name && owner===player.realm
            ? " · Your realm bonus"
            : "");
        card.appendChild(ownership);
        list.appendChild(card);
    });
}

function renderBattlefield(){
    const mapKeeps=[
        {name:"Dun Crauchon",id:"mapKeepDunCrauchon"},
        {name:"Dun Bolg",id:"mapKeepDunBolg"},
        {name:"Dun Scathaig",id:"mapKeepDunScathaig"}
    ];
    mapKeeps.forEach(function(keep){
        const node=document.getElementById(keep.id);
        const owner=player.keeps[keep.name];
        node.dataset.owner=owner;
        node.setAttribute("aria-label",keep.name+" controlled by "+owner);
        node.querySelector("small").textContent=owner+" controls";
    });

    const contribution=player.name ? (player.kills || 0)%5 : 0;
    const progressTrack=document.querySelector(".battlefield-progress-track");
    progressTrack.setAttribute("aria-valuenow",String(contribution));
    document.getElementById("battlefieldProgress").style.width=(contribution/5*100)+"%";
    document.getElementById("battlefieldProgressText").textContent=player.name
        ? "Battlefield contribution: "+contribution+" / 5 kills. Next keep battle in "+(5-contribution)+"."
        : "Create a character to contribute to the next keep battle.";

    const lastEvent=player.battlefield.lastEvent;
    document.getElementById("battlefieldEventTitle").textContent=lastEvent
        ? "Latest Siege: "+lastEvent.keep
        : "The frontier awaits its first battle.";
    document.getElementById("battlefieldEventDescription").textContent=player.name
        ? lastEvent
            ? "Champion "+lastEvent.commander+" led "+lastEvent.attackerRealm
                +" against "+lastEvent.defenderRealm+"."
            : "Defeat enemies to help your realm decide the next keep battle."
        : "Create a character to join the realm war.";
    document.getElementById("battlefieldEventOutcome").textContent=lastEvent
        ? lastEvent.winner+" captured "+lastEvent.keep+" from "+lastEvent.defenderRealm
            +". Battles fought: "+player.battlefield.battles+"."
        : player.name
            ? "Battles fought: "+player.battlefield.battles+"."
            : "";
}

function formatProgressionBonus(rate){
    return (rate*100).toFixed(1)+"%";
}

function setCloudStatus(message,isError){

    const status=document.getElementById("cloudStatus");
    status.textContent=message;
    status.classList.toggle("cloud-status-error",!!isError);
}

function setDiscordStatus(message,isError){
    const status=document.getElementById("discordNotificationStatus");
    status.textContent=message;
    status.classList.toggle("cloud-status-error",!!isError);
}

function setCloudSyncDetails(message,isError){
    const details=document.getElementById("cloudSyncDetails");
    details.textContent=message;
    details.classList.toggle("cloud-status-error",!!isError);
}

function formatCloudSyncTime(timestamp){
    const date=new Date(timestamp);
    return Number.isFinite(date.getTime())
        ? date.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})
        : "Not synced yet";
}

function updateCloudControls(){

    document.getElementById("googleSignInButton").hidden=!!firebaseUser;
    document.getElementById("googleSignInButton").disabled=!firebaseAuth || !!firebaseUser || cloudBusy;
    document.getElementById("googleSignOutButton").hidden=!firebaseUser;
    document.getElementById("googleSignOutButton").disabled=cloudBusy;
    document.getElementById("cloudSaveButton").disabled=!firebaseUser || cloudBusy;
    document.getElementById("cloudRestoreButton").disabled=!firebaseUser || cloudBusy;
}

function setGuildStatus(message,isError){

    const status=document.getElementById("guildStatus");
    status.textContent=message;
    status.classList.toggle("guild-status-error",!!isError);
}

function updateGuildControls(){

    const canUseGuilds=!!(firebaseUser && firebaseModules && firebaseDatabase);
    document.getElementById("guildSignInPrompt").hidden=!!firebaseUser;
    document.getElementById("guildSignInButton").disabled=!firebaseAuth || !firebaseModules || !!firebaseUser;
    document.getElementById("guildOnlineContent").hidden=!firebaseUser;
    document.getElementById("guildCreateButton").disabled=!canUseGuilds || !getGuildDisplayName();
    document.getElementById("guildSendButton").disabled=!canUseGuilds || !getGuildDisplayName();
    document.getElementById("guildLeaveButton").disabled=!canUseGuilds || !activeGuildId;
}

function updateGuildDirectoryButtons(){

    Array.from(document.querySelectorAll("[data-guild-id]")).forEach(function(button){
        button.textContent=button.dataset.guildId===activeGuildId ? "Open Chat" : "Join Guild";
    });
}

function renderGuildMessages(snapshot){

    const list=document.getElementById("guildMessages");
    list.textContent="";
    if(!snapshot.exists()){
        const emptyMessage=document.createElement("p");
        emptyMessage.className="stat";
        emptyMessage.textContent="No messages yet. Say hello!";
        list.appendChild(emptyMessage);
        renderObserverDashboard();
        return;
    }

    const messages=Object.values(snapshot.val() || {}).filter(function(message){
        return message && typeof message.text==="string";
    }).sort(function(a,b){
        return Number(a.sentAt || 0)-Number(b.sentAt || 0);
    });

    messages.forEach(function(message){
        const item=document.createElement("article");
        item.className="guild-message";
        const time=new Date(Number(message.sentAt));
        const stamp=Number.isFinite(time.getTime())
            ? time.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})
            : "";
        const heading=document.createElement("div");
        heading.className="guild-message-time";
        heading.textContent=(typeof message.author==="string" ? message.author : "Player")+(stamp ? " · "+stamp : "");
        const text=document.createElement("p");
        text.textContent=message.text;
        item.append(heading,text);
        list.appendChild(item);
    });
    list.scrollTop=list.scrollHeight;
    renderObserverDashboard();
}


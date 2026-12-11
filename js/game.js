function showGamePanel(panelName){

    ["combat","rvr","observer","crafting","merchant","character","world","bestiary","exploration","standing","guilds","herald","collections","objectives","journey","statistics","achievements","raids","news","settings"].forEach(function(name){
        const isActive=name===panelName;
        const button=document.getElementById("tab-"+name);
        const panel=document.getElementById("panel-"+name);

        panel.hidden=!isActive;
        if(isActive){
            button.setAttribute("aria-current","page");
        }else{
            button.removeAttribute("aria-current");
        }
    });
    if(panelName==="news"){
        markNewsAsRead();
    }
    if(panelName==="journey") renderJourney();
    if(panelName==="herald") renderHerald();
}

let battleMoments=[];

function announceBattleMoment(message,panel){
    battleMoments.unshift({characterId:player.characterId,message:message,panel:panel});
    battleMoments=battleMoments.slice(0,12);
    renderBattleMoments();
}

function updateUI(){

    const maxHp=playerMaxHp();
    const displayName=getCharacterDisplayName();
    if(player.hp>maxHp) player.hp=maxHp;
    document.body.dataset.realm=player.realm ? player.realm.toLowerCase() : "";

    document.getElementById("charInfo").innerText=player.name
        ? displayName+" — "+player.realm+" "+player.cls
        : "No character";
    const realmBanner=document.getElementById("realmBanner");
    const realmVisual=realmVisuals[player.realm];
    realmBanner.hidden=!player.name || !realmVisual;
    realmBanner.className="realm-banner"+(realmVisual
        ? " realm-banner-"+player.realm.toLowerCase()
        : "");
    realmBanner.textContent=player.name && realmVisual
        ? realmVisual.emblem+" "+player.realm
        : "";

    document.getElementById("level").innerText =
    player.level;

    document.getElementById("xpLabel").innerText=player.level>=levelCap
        ? "Mastery XP"
        : "XP";
    document.getElementById("xp").innerText =
    (player.level>=levelCap ? player.masteryXp : player.xp)
        +"/"+levelRequirement();
    document.getElementById("mastery").innerText=
        player.mastery.toLocaleString();

    document.getElementById("gold").innerText =
    player.gold;

    document.getElementById("rp").innerText =
    player.rp;

    document.getElementById("loot").innerText =
    player.loot;

    document.getElementById("power").innerText=playerPower();
    document.getElementById("paperdollName").innerText=displayName || "No character";
    document.getElementById("paperdollMeta").innerText=player.name
        ? player.realm+" "+player.cls
        : "Create a character to begin.";
    document.getElementById("paperdollLevel").innerText=player.level;
    document.getElementById("paperdollPower").innerText=playerPower();
    document.getElementById("paperdollHp").innerText=player.name ? player.hp+"/"+maxHp : "--";
    updateActiveCharacterOption();
    renderCharacterRoster();
    document.getElementById("rr").innerText =
    getRealmRank();

    document.getElementById("kills").innerText=player.kills || 0;
    document.getElementById("pvpKills").innerText=player.pvpKills || 0;
    document.getElementById("combatPlayerName").innerText=displayName || "No character";
    document.getElementById("playerHp").innerText=player.name ? player.hp+"/"+maxHp : "--";
    document.getElementById("playerHpBar").style.width=player.name
        ? Math.max(0,Math.min(100,(player.hp/maxHp)*100))+"%"
        : "0%";
    document.getElementById("targetName").innerText=player.target
        ? (player.target.frontierBoss ? "Elite Raid Boss: " : "")+player.target.name
        : "Waiting for a character";
    document.getElementById("targetDetails").innerText=player.target
        ? (player.target.frontierBoss ? "Champion · " : player.target.rare ? "Rare · " : "")
            +targetProgressionLabel(player.target)+" "+player.target.realm+" "
            +player.target.cls+" — "+player.target.zone
            +(player.target.raidLocation ? " · Raid site: "+player.target.raidLocation : "")
        : "Create a character to enter combat.";
    const targetPortrait=document.getElementById("targetPortrait");
    const portraitImage=document.getElementById("targetPortraitImage");
    const portraitPath=getTargetPortraitPath(player.target);
    portraitImage.hidden=!portraitPath;
    if(portraitPath && portraitImage.getAttribute("src")!==portraitPath){
        portraitImage.src=portraitPath;
    }
    targetPortrait.classList.toggle("enemy-portrait-has-image",Boolean(portraitPath));
    targetPortrait.dataset.realm=player.target && realms.indexOf(player.target.realm)!==-1
        ? player.target.realm.toLowerCase()
        : "neutral";
    targetPortrait.classList.toggle("enemy-portrait-boss",Boolean(
        player.target && player.target.frontierBoss
    ));
    document.getElementById("targetPortraitMark").textContent=player.target
        ? player.target.frontierBoss
            ? player.target.name.slice(0,2).toUpperCase()
            : player.target.cls.slice(0,2).toUpperCase()
        : "?";
    const combatScene=document.getElementById("combatScene");
    const scenePlayerImage=document.getElementById("combatScenePlayerImage");
    const sceneTargetImage=document.getElementById("combatSceneTargetImage");
    const scenePlayerPortraitPath=player.name ? getTargetPortraitPath(player) : "";
    scenePlayerImage.hidden=!scenePlayerPortraitPath;
    if(scenePlayerPortraitPath
        && scenePlayerImage.getAttribute("src")!==scenePlayerPortraitPath){
        scenePlayerImage.src=scenePlayerPortraitPath;
    }
    sceneTargetImage.hidden=!portraitPath;
    if(portraitPath && sceneTargetImage.getAttribute("src")!==portraitPath){
        sceneTargetImage.src=portraitPath;
    }
    document.getElementById("combatScenePlayerName").textContent=displayName || "No character";
    document.getElementById("combatSceneTargetName").textContent=player.target
        ? (player.target.frontierBoss ? "Elite Raid Boss: " : "")+player.target.name
        : "Waiting for target";
    const scenePlayer=document.getElementById("combatScenePlayer");
    const sceneTarget=document.getElementById("combatSceneTarget");
    scenePlayer.dataset.realm=player.name && realms.indexOf(player.realm)!==-1
        ? player.realm.toLowerCase()
        : "neutral";
    sceneTarget.dataset.realm=player.target && realms.indexOf(player.target.realm)!==-1
        ? player.target.realm.toLowerCase()
        : "neutral";
    sceneTarget.classList.toggle("combat-scene-target-boss",Boolean(
        player.target && player.target.frontierBoss
    ));
    const sceneTargetKey=JSON.stringify([
        player.characterId || "",
        player.target && [
            player.target.name,
            player.target.realm,
            player.target.cls,
            player.target.zone,
            Boolean(player.target.frontierBoss)
        ]
    ]);
    if(combatScene.dataset.targetKey!==sceneTargetKey){
        document.getElementById("combatScenePlayerEffects").textContent="";
        document.getElementById("combatSceneTargetEffects").textContent="";
        combatScene.dataset.targetKey=sceneTargetKey;
    }
    document.getElementById("targetHp").innerText=player.target
        ? player.target.hp+"/"+player.target.maxHp
        : "--";
    document.getElementById("targetHpBar").style.width=player.target
        ? Math.max(0,Math.min(100,(player.target.hp/player.target.maxHp)*100))+"%"
        : "0%";
    document.getElementById("damageReadout").innerText=lastDamageText;
    renderAbilityControls("combat");
    renderBattleInteractions();
    renderBattleMoments();
    renderInteractiveWorldMap();
    renderStatistics();
    renderAchievements();
    renderHeraldArchive();
    renderEliteRaids();
    renderRelics();
    renderBattlefield();
    renderBestiary();
    renderBestiaryCollection();
    renderDailyObjective();
    renderJourney();
    renderStanding();
    renderExploration();
    renderCollections();
    renderGuildProgression();
    renderCrafting();
    renderGemMerchant();
    renderRvrArena();
    renderObserverDashboard();

    const currentZone=getCurrentZoneForPlayer();
    document.getElementById("currentZone").innerText=currentZone.name+" ("
        +zoneLevelLabel(currentZone)+")";
    document.getElementById("zoneCount").textContent=zones.length.toLocaleString();
    document.getElementById("levelCapDisplay").textContent=levelCap.toLocaleString();
    document.getElementById("eliteRaidLevelCap").textContent=levelCap.toLocaleString();
    renderZoneJourney(currentZone);

    const counts=keepCounts();
    const leadingRealm=dominantRealm();
    const realmCountsElement=document.getElementById("realmCounts");
    realmCountsElement.textContent="";
    realms.forEach(function(realm){
        const count=document.createElement("div");
        count.className="realm-count"+(realm===leadingRealm ? " realm-dominant" : "");
        count.textContent=realm+" controls "+counts[realm]+"/"+keepNames.length;
        realmCountsElement.appendChild(count);
    });

    const keepListElement=document.getElementById("keepList");
    keepListElement.textContent="";
    keepNames.forEach(function(keep){
        const entry=document.createElement("div");
        entry.className="keep-entry";
        entry.textContent=keep+" — "+player.keeps[keep];
        keepListElement.appendChild(entry);
    });
    document.getElementById("realmBonus").innerText=leadingRealm
        ? "Dominant realm: "+leadingRealm+" — +10% Realm Points"
        : "No realm currently dominates.";

    const equipmentElement=document.getElementById("equipment");
    equipmentElement.textContent="";
    equipmentSlots.forEach(function(slot){
        const item=player.equipment && player.equipment[slot];
        const slotElement=document.createElement("div");
        slotElement.className="gear-slot slot-"+slot.toLowerCase();

        const slotName=document.createElement("div");
        slotName.className="gear-slot-name";
        slotName.appendChild(createEquipmentIcon(slot));
        slotName.appendChild(document.createTextNode(slot));
        slotElement.appendChild(slotName);

        const itemName=document.createElement("div");
        if(item){
            itemName.className="rarity-"+item.rarity.toLowerCase()+" equipment-item-label";
            itemName.appendChild(createEquipmentIcon(item.slot));
            itemName.appendChild(document.createTextNode(item.name));
        }else{
            itemName.className="stat";
            itemName.textContent="Empty";
        }
        slotElement.appendChild(itemName);

        if(item){
            const itemStats=document.createElement("div");
            itemStats.className="stat";
            itemStats.textContent=formatItemStats(item);
            slotElement.appendChild(itemStats);
        }
        equipmentElement.appendChild(slotElement);
    });

    const inventoryElement=document.getElementById("inventory");
    const autoSalvageSelector=document.getElementById("autoSalvageRarity");
    if(document.activeElement!==autoSalvageSelector){
        autoSalvageSelector.value=player.autoSalvageRarity;
    }
    inventoryElement.textContent="";
    if(!player.inventory || player.inventory.length===0){
        const emptyMessage=document.createElement("div");
        emptyMessage.className="stat";
        emptyMessage.textContent="Defeat enemies to find equipment.";
        inventoryElement.appendChild(emptyMessage);
    }else{
        player.inventory.forEach(function(item,index){
            const itemElement=document.createElement("div");
            itemElement.className="inventory-item";

            const itemName=document.createElement("div");
            itemName.className="rarity-"+item.rarity.toLowerCase()+" equipment-item-label inventory-item-name";
            itemName.appendChild(createEquipmentIcon(item.slot));
            itemName.appendChild(document.createTextNode(item.name+" — "+item.slot));
            itemElement.appendChild(itemName);

            const itemStats=document.createElement("div");
            itemStats.className="stat";
            itemStats.textContent=formatItemStats(item);
            itemElement.appendChild(itemStats);

            const equipButton=document.createElement("button");
            equipButton.textContent="Equip";
            equipButton.addEventListener("click",function(){
                equipItem(index);
            });
            itemElement.appendChild(equipButton);
            inventoryElement.appendChild(itemElement);
        });
    }
}

function renderDailyObjective(){
    const definition=currentDailyObjective();
    const objective=accountProgress.dailyObjective;
    document.getElementById("dailyObjectiveName").textContent=definition.name;
    document.getElementById("dailyObjectiveCycle").textContent="Resets "+objective.date+" UTC";
    document.getElementById("dailyObjectiveDescription").textContent=definition.description;
    document.getElementById("dailyObjectiveStatus").textContent=player.name
        ? (objective.completed
            ? "Complete — return after the next daily reset for a new objective."
            : objective.progress+" / "+definition.goal+" progress")
        : "Create or select a character to make progress.";
    document.getElementById("dailyObjectiveRewards").textContent=
        "Rewards: "+definition.rewards;
    setMetaProgress(
        "dailyObjectiveProgressBar",
        "dailyObjectiveProgress",
        objective.progress,
        definition.goal
    );
}

function setStreamingMode(mode){
    if(validStreamingModes.indexOf(mode)===-1){
        throw new Error("Unknown streaming mode: "+mode);
    }
    streamingMode=mode;
    localStorage.setItem(streamingModeStorageKey,mode);
    document.getElementById("streamingModeSelect").value=mode;
    document.getElementById("streamingModeStatus").textContent=
        streamingModeDescription(mode);
    renderObserverDashboard();
}

function publishStreamEvent(type,message,panel){
    const event={
        id:Date.now()+Math.random(),
        type:type,
        message:message,
        panel:panel,
        createdAt:Date.now()
    };
    streamEvents.unshift(event);
    streamEvents=streamEvents.slice(0,40);
    renderObserverDashboard();

    if(streamingMode==="off" || streamingMode==="observer"){
        return;
    }
    showSmartAlert(event);
    if(streamingMode==="auto-focus"){
        showGamePanel(panel);
    }
}

function markNewsAsRead(){
    localStorage.setItem("idleEdenLastReadNews",latestNewsId);
    updateNewsBadge();
}

function currentDailyObjective(){
    const date=new Date().toISOString().slice(0,10);
    const dayNumber=Math.floor(Date.parse(date+"T00:00:00Z")/86400000);
    const definition=dailyObjectiveDefinitions[dayNumber%dailyObjectiveDefinitions.length];
    if(accountProgress.dailyObjective.date!==date
        || accountProgress.dailyObjective.id!==definition.id){
        accountProgress.dailyObjective={
            date:date,
            id:definition.id,
            progress:0,
            completed:false
        };
        saveGame();
    }
    return definition;
}

function recordDailyObjectiveProgress(type,amount){
    const definition=currentDailyObjective();
    const objective=accountProgress.dailyObjective;
    if(definition.type!==type || objective.completed
        || !Number.isSafeInteger(amount) || amount<=0){
        return false;
    }
    objective.progress=Math.min(definition.goal,objective.progress+amount);
    if(objective.progress<definition.goal){
        return false;
    }

    objective.completed=true;
    recordJourneyEvent("worldObjectives",1);
    const standingReward=definition.id==="champion-hunt" ? 20 : 15;
    const goldReward=definition.id==="champion-hunt" ? 60 : 40;
    const xpReward=definition.id==="champion-hunt" ? 75 : 50;
    awardRealmStanding(player.realm,standingReward);
    awardGold(goldReward);
    awardProgressExperience(xpReward);
    accountProgress.collections.cosmetics["daily-"+definition.id]=
        definition.name+" Keepsake";
    addLog("World objective complete: "+definition.name
        +"! +"+xpReward+" XP, +"+goldReward+" Gold, +"+standingReward+" Standing.");
    announceBattleMoment("World objective complete: "+definition.name+". Rewards awarded.","objectives");
    saveImportantProgress();
    return true;
}

const latestNewsId="2026-11-26-welcome-guide";
const streamingModeStorageKey="idleEdenStreamingMode";
const validStreamingModes=["off","notifications","auto-focus","observer"];
const savedStreamingMode=localStorage.getItem(streamingModeStorageKey);
let streamingMode=validStreamingModes.indexOf(savedStreamingMode)!==-1
    ? savedStreamingMode
    : "notifications";
let streamEvents=[];
const knownAchievementCompletions=Object.create(null);

let player=createDefaultPlayer();
let characterRoster=[];
let activeCharacterId="";
let characterIdSequence=1;
let characterRosterRenderKey="";
let firebaseAuth=null;
let firebaseDatabase=null;
let firebaseModules=null;
let firebaseUser=null;
let cloudBusy=false;
let cloudAutoSyncEnabled=false;
let cloudSaveExists=false;
let cloudSaveRevision=0;
let cloudSavedAt=0;
let cloudLastSyncedAt=0;
let cloudSaveTimer=null;
let cloudSavePending=false;
const cloudSyncUidStorageKey="idleEdenAutoCloudSyncUid";
let guildDirectoryUnsubscribe=null;
let guildMessagesUnsubscribe=null;
let activeGuildId="";
let availableGuilds={};
let playtimeLastUpdatedAt=performance.now();
let playtimeWasVisible=document.visibilityState==="visible";

document.addEventListener("visibilitychange",function(){
    const now=performance.now();
    if(playtimeWasVisible && player.name){
        player.statistics.playtimeMs+=Math.max(0,now-playtimeLastUpdatedAt);
        if(document.visibilityState!=="visible"){
            saveGame();
        }
    }
    playtimeLastUpdatedAt=now;
    playtimeWasVisible=document.visibilityState==="visible";
});

const enemyNames=["Pilzpower","Boogie","Yates","Prack","Sylence"];
const enemyClasses=["Berserker","Hero","Mercenary","Healer","Chanter"];
const realms=["Hibernia","Midgard","Albion"];
const realmStandingRanks=[
    {name:"I",points:0},
    {name:"II",points:50},
    {name:"III",points:125},
    {name:"IV",points:225},
    {name:"V",points:350},
    {name:"VI",points:500},
    {name:"VII",points:700},
    {name:"VIII",points:950},
    {name:"IX",points:1250},
    {name:"X",points:1600},
    {name:"XI",points:8000},
    {name:"XII",points:22000},
    {name:"XIII",points:50000}
];
const explorationLandmarks=[
    {id:"waystone",name:"Frontier Waystone",description:"A weathered marker on an old realm road."},
    {id:"shrine",name:"Forgotten Shrine",description:"A quiet shrine kept safe from the frontier wars."},
    {id:"lookout",name:"Overlook",description:"A high vantage point above the surrounding lands."}
];
const dailyObjectiveDefinitions=[
    {id:"frontier-hunt",type:"kills",goal:5,name:"Frontier Patrol",description:"Defeat five enemies anywhere in the frontier.",rewards:"50 XP · 40 Gold · 15 Standing"},
    {id:"charted-ground",type:"exploration",goal:2,name:"Chart New Ground",description:"Discover two landmarks in unlocked zones.",rewards:"50 XP · 40 Gold · 15 Standing"},
    {id:"crafting-order",type:"craft",goal:1,name:"Supply the Realm",description:"Complete one crafting recipe.",rewards:"50 XP · 40 Gold · 15 Standing"},
    {id:"champion-hunt",type:"boss",goal:1,name:"Champion's Bounty",description:"Defeat a champion or frontier boss.",rewards:"75 XP · 60 Gold · 20 Standing"}
];
const accountProgressVersion=5;

let accountProgress=createDefaultAccountProgress();
let bestiaryCollectionRenderKey="";
let bestiaryCollectionPage=0;
let bestiaryDataRevision=0;
let explorationDataRevision=0;
const realmVisuals={
    Hibernia:{emblem:"🍀"},
    Midgard:{emblem:"🐺"},
    Albion:{emblem:"🦁"}
};
const realmRelics=[
    {id:"hibernia",name:"Hibernia Relic",homeRealm:"Hibernia",bonusType:"xp",bonusLabel:"+5% XP"},
    {id:"midgard",name:"Midgard Relic",homeRealm:"Midgard",bonusType:"rp",bonusLabel:"+5% RP"},
    {id:"albion",name:"Albion Relic",homeRealm:"Albion",bonusType:"gold",bonusLabel:"+5% Gold"}
];
const zoneQuestKillGoal=10;
const zoneChapterSize=50;
const healingPotionGoldCost=20;
const healingPotionHealRate=.4;
const raidArchiveData=window.EDEN_RAID_ARCHIVE;
if(!raidArchiveData || !Array.isArray(raidArchiveData.bosses)
    || !raidArchiveData.realmRankings){
    throw new Error("The raid archive data failed to load.");
}
const raidBossNames=[
    ["golestandt", "Golestandt", 10],
    ["gjalpinulva", "Gjalpinulva", 14],
    ["cuuldurach", "Cuuldurach the Glimmer King", 18],
    ["legion", "Legion", 22],
    ["apocalypse", "Apocalypse", 26]
];
const eliteRaidBosses=raidBossNames.map(function(entry){
    const record=raidArchiveData.bosses.find(function(boss){
        return boss.name===entry[1];
    });
    if(!record){
        throw new Error("Elite raid boss is missing from the archive: "+entry[1]);
    }
    return {
        id:entry[0],
        name:record.name,
        location:record.location,
        difficulty:entry[2]
    };
});
const characterClasses={
    Hibernia:["Druid","Chanter","Animist","Bard","Warden","Hero","Blademaster","Vampiir","Mentalist","Eldritch"],
    Midgard:["Berserker","Bonedancer","Healer","Hunter","Runemaster","Savage","Shaman","Skald","Shadowblade","Spiritmaster","Thane","Valkyrie","Warlock"],
    Albion:["Armsman","Cabalist","Cleric","Friar","Heretic","Infiltrator","Mercenary","Minstrel","Paladin","Reaver","Scout","Sorcerer","Theurgist","Wizard"]
};
const healingSupportClassesByRealm={
    Hibernia:["Druid","Warden","Bard"],
    Midgard:["Healer","Valkyrie","Shaman"],
    Albion:["Cleric","Heretic","Friar"]
};
const classAbilities={
    Druid:{name:"Nature Heal",effect:"heal",amount:30,cooldownMs:30000,description:"Restore 30 HP."},
    Chanter:{name:"Battle Hymn",effect:"buff",multiplier:1.2,durationMs:15000,cooldownMs:30000,description:"+20% Power for 15 seconds."},
    Animist:{name:"Thorn Burst",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Bard:{name:"Soothing Ballad",effect:"heal",amount:20,cooldownMs:25000,description:"Restore 20 HP."},
    Warden:{name:"Guardian's Focus",effect:"guard",multiplier:0.65,durationMs:12000,cooldownMs:25000,description:"Take 35% less damage for 12 seconds."},
    Hero:{name:"Shield Slam",effect:"strike",multiplier:2,cooldownMs:20000,description:"Deal 200% Power as damage."},
    Blademaster:{name:"Twin Moons",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Vampiir:{name:"Blood Frenzy",effect:"buff",multiplier:1.5,durationMs:10000,cooldownMs:30000,description:"+50% damage for 10 seconds."},
    Mentalist:{name:"Mind Lance",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Eldritch:{name:"Void Bolt",effect:"strike",multiplier:2.2,cooldownMs:25000,description:"Deal 220% Power as damage."},
    Berserker:{name:"Rage",effect:"buff",multiplier:1.5,durationMs:10000,cooldownMs:30000,description:"+50% damage for 10 seconds."},
    Bonedancer:{name:"Bone Volley",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Healer:{name:"Greater Mend",effect:"heal",amount:30,cooldownMs:30000,description:"Restore 30 HP."},
    Hunter:{name:"Piercing Shot",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Runemaster:{name:"Rune Burst",effect:"strike",multiplier:2.1,cooldownMs:25000,description:"Deal 210% Power as damage."},
    Savage:{name:"Unbridled Assault",effect:"buff",multiplier:1.4,durationMs:10000,cooldownMs:25000,description:"+40% damage for 10 seconds."},
    Shaman:{name:"Spirit Mending",effect:"heal",amount:25,cooldownMs:28000,description:"Restore 25 HP."},
    Skald:{name:"War Chant",effect:"buff",multiplier:1.2,durationMs:15000,cooldownMs:30000,description:"+20% damage for 15 seconds."},
    Shadowblade:{name:"Backstab",effect:"strike",multiplier:2.5,cooldownMs:25000,description:"Deal 250% Power as damage."},
    Spiritmaster:{name:"Spirit Lash",effect:"strike",multiplier:2,cooldownMs:22000,description:"Deal 200% Power as damage."},
    Thane:{name:"Stormcall",effect:"strike",multiplier:2,cooldownMs:22000,description:"Deal 200% Power as damage."},
    Valkyrie:{name:"Valkyrie's Grace",effect:"heal",amount:25,cooldownMs:28000,description:"Restore 25 HP."},
    Warlock:{name:"Hex Bolt",effect:"strike",multiplier:2.3,cooldownMs:25000,description:"Deal 230% Power as damage."},
    Armsman:{name:"Crushing Blow",effect:"strike",multiplier:2,cooldownMs:20000,description:"Deal 200% Power as damage."},
    Cabalist:{name:"Arcane Ward",effect:"guard",multiplier:0.7,durationMs:15000,cooldownMs:30000,description:"Take 30% less damage for 15 seconds."},
    Cleric:{name:"Divine Mending",effect:"heal",amount:30,cooldownMs:30000,description:"Restore 30 HP."},
    Friar:{name:"Staff Flurry",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Heretic:{name:"Searing Reversal",effect:"buff",multiplier:1.35,durationMs:12000,cooldownMs:28000,description:"+35% damage for 12 seconds."},
    Infiltrator:{name:"Assassinate",effect:"strike",multiplier:2.5,cooldownMs:25000,description:"Deal 250% Power as damage."},
    Mercenary:{name:"Dual Strike",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Minstrel:{name:"Pulse of Valor",effect:"buff",multiplier:1.2,durationMs:15000,cooldownMs:30000,description:"+20% damage for 15 seconds."},
    Paladin:{name:"Rallying Cry",effect:"heal",amount:25,cooldownMs:28000,description:"Restore 25 HP."},
    Reaver:{name:"Soul Rend",effect:"strike",multiplier:2.1,cooldownMs:23000,description:"Deal 210% Power as damage."},
    Scout:{name:"Crippling Shot",effect:"strike",multiplier:1.8,cooldownMs:20000,description:"Deal 180% Power as damage."},
    Sorcerer:{name:"Mind Shatter",effect:"strike",multiplier:2.1,cooldownMs:25000,description:"Deal 210% Power as damage."},
    Theurgist:{name:"Elemental Burst",effect:"strike",multiplier:1.9,cooldownMs:22000,description:"Deal 190% Power as damage."},
    Wizard:{name:"Fireball",effect:"strike",multiplier:2.2,cooldownMs:25000,description:"Deal 220% Power as damage."}
};
const rvrFighterMaxHp=100;
const rvrRealmByClass={
    Animist:"Hibernia",Bard:"Hibernia",Bainshee:"Hibernia",Blademaster:"Hibernia",Chanter:"Hibernia",
    Champion:"Hibernia",Druid:"Hibernia",Eldritch:"Hibernia",Enchanter:"Hibernia",
    Hero:"Hibernia",Mentalist:"Hibernia",Nightshade:"Hibernia",Ranger:"Hibernia",
    Vampiir:"Hibernia",Warden:"Hibernia",
    Bonedancer:"Midgard",Berserker:"Midgard",Healer:"Midgard",Hunter:"Midgard",
    Runemaster:"Midgard",Shaman:"Midgard",Skald:"Midgard",Shadowblade:"Midgard",
    Spiritmaster:"Midgard",Thane:"Midgard",Valkyrie:"Midgard",Warlock:"Midgard",Savage:"Midgard",
    Armsman:"Albion",Cabalist:"Albion",Cleric:"Albion",Friar:"Albion",Heretic:"Albion",
    Infiltrator:"Albion",Mercenary:"Albion",Minstrel:"Albion",Paladin:"Albion",Reaver:"Albion",
    Scout:"Albion",Sorcerer:"Albion",Theurgist:"Albion",Wizard:"Albion"
};
const rvrRosterData=[
    ["Pilzpower","Animist"],["Prack","Paladin"],["Sylence","Druid"],["Boogie","Warden"],
    ["Yates","Eldritch"],["Jefhet","Healer"],["Airmid","Bard"],["Mattx","Mentalist"],
    ["Rebekahann","Cleric"],["Cornelio","Mercenary"],["Keoo","Bard"],["Malkkie","Wizard"],
    ["Almor","Druid"],["Elessara","Druid"],["Speedlost","Skald"],["Tullehrs","Warden"],
    ["Fiftyfifty","Healer"],["Marcopolo","Bonedancer"],["Klarinogampros","Thane"],["Elyhymn","Eldritch"],
    ["Concorde","Skald"],["Mathurin","Friar"],["Geoluxel","Eldritch"],["Zondy","Warden"],
    ["Sigarny","Druid"],["Chronogrind","Mentalist"],["Devvor","Druid"],["Salva","Hero"],
    ["Kerrigan","Eldritch"],["Sicuro","Runemaster"],["Georges","Minstrel"],["Falka","Bard"],
    ["Moahr","Cleric"],["Zaradia","Cleric"],["Xenless","Minstrel"],["Teufelsbrut","Heretic"],
    ["Ninki","Eldritch"],["Theshar","Hunter"],["Zhirq","Bard"],["Eolol","Cleric"],
    ["Lamusica","Bard"],["Mogarr","Mentalist"],["Suzzet","Eldritch"],["Jimmbo","Enchanter"],
    ["Niceone","Champion"],["Winoe","Nightshade"],["Drallo","Eldritch"],["Ulrigmerc","Mercenary"],
    ["Largefarva","Mentalist"],["Ark","Bainshee"],["Tila","Shadowblade"],["Buddhist","Druid"],
    ["Heavenly","Bard"],["Glowon","Wizard"],["Decept","Hero"],["Goron","Healer"],
    ["Weedbomber","Spiritmaster"],["Modoc","Druid"],["Nikxen","Healer"],["Cerou","Animist"],
    ["Elbronkas","Hero"],["Eelon","Ranger"],["Miezuleika","Skald"],["Vasanah","Druid"],
    ["Maluca","Mentalist"],["Cinnia","Bard"],["Crazyeyyeed","Enchanter"],["Agroaash","Bainshee"],
    ["Amethyst","Skald"],["Schleiereule","Bonedancer"],["Brezyy","Hero"],["Methalic","Cleric"],
    ["Nodeteeks","Blademaster"],["Ylien","Warden"],["Joppler","Shaman"],["Emoral","Cabalist"],
    ["Fonzy","Warlock"],["Runesmith","Runemaster"],["Bobwin","Warden"],["Kinza","Druid"],
    ["Meuuccii","Runemaster"],["Someil","Sorcerer"],["Kookiez","Mentalist"],["Problemo","Thane"],
    ["Izie","Enchanter"],["Exterminate","Healer"],["Amerc","Scout"],["Nyderiee","Warden"],
    ["Stj","Skald"],["Drufoh","Thane"],["Halftroll","Shaman"],["Inelukay","Warden"],
    ["Umbrellaz","Healer"],["Missmarti","Healer"],["Spitball","Hunter"],["Phaeneia","Healer"],
    ["Lottiline","Druid"],["Rakija","Bard"],["Ozeydid","Healer"],["Bugshee","Bainshee"]
];
const rvrNpcRoster=rvrRosterData.map(function(entry){
    return {name:entry[0],cls:entry[1],realm:rvrRealmByClass[entry[1]]};
});
const rvrQueueDurationMs=30000;
const rvrCooldownMs=420000;
const rvrMatchMinDurationMs=180000;
const rvrMatchMaxDurationMs=300000;
const rvrMatchTickMs=15000;
const rvrRpPerPvpKill=25;
const rvrWinBonusRp=100;
const frontierBossBaseHp=5000;
const frontierBossGoldReward=250;
const frontierBossRpReward=250;
const keepNames=["Dun Crauchon","Dun Bolg","Dun Scathaig"];
if(!Array.isArray(window.EDEN_ZONE_DATA) || window.EDEN_ZONE_DATA.length!==446){
    throw new Error("The 446-zone progression data failed to load.");
}
const levelZoneCount=Math.min(100,window.EDEN_ZONE_DATA.length);
const levelCap=levelZoneCount*10;
const zones=window.EDEN_ZONE_DATA.map(function(zone,index){
    return Object.assign({},zone,{
        minLevel:index<levelZoneCount ? index*10+1 : null,
        maxLevel:index<levelZoneCount ? (index+1)*10 : null,
        masteryLevel:index<levelZoneCount ? 0 : index-levelZoneCount+1
    });
});
const masteryXpPerRank=10000;
const maxRealmRank=100;
const equipmentSlots=["Weapon","Helm","Chest","Ring","Cloak","Boots"];
const equipmentIconPaths={
    Weapon:"assets/gameplay/icons/weapon.png",
    Helm:"assets/gameplay/icons/helm.png",
    Chest:"assets/gameplay/icons/chest.png",
    Ring:"assets/gameplay/icons/ring.png",
    Cloak:"assets/gameplay/icons/cloak.png",
    Boots:"assets/gameplay/icons/boots.png"
};
const resourceKeys=["ore","herbs","wood","gems","potions"];
const resourceLabels={
    ore:"Ore",
    herbs:"Herbs",
    wood:"Wood",
    gems:"Gems",
    potions:"Healing Potions"
};
const resourceSingularLabels={
    ore:"Ore",
    herbs:"Herb",
    wood:"Wood",
    gems:"Gem",
    potions:"Healing Potion"
};
const craftingSkillKeys=["mining","foraging","herbalism","gemcrafting"];
const craftingSkillLabels={
    mining:"Mining",
    foraging:"Foraging",
    herbalism:"Herbalism",
    gemcrafting:"Gemcrafting"
};
const resourceGatheringSkills={
    mining:"ore",
    foraging:"wood",
    herbalism:"herbs"
};
const resourceStackCap=1000;
const itemBases={
    Weapon:["Celtic Spear","Frontier Blade","Oak Staff"],
    Helm:["Warden's Helm","Reinforced Coif"],
    Chest:["Hibernian Cuirass","Frontier Hauberk"],
    Ring:["Celtic Ring","Emerald Band"],
    Cloak:["Cloak of the Frontier","Woven Mantle"],
    Boots:["Warden's Boots","Reinforced Greaves"]
};
const rarityMultipliers={
    Common:1,
    Uncommon:1.25,
    Rare:1.6,
    Epic:2.1,
    Legendary:2.8,
    Artifact:4
};
const itemBaseStats={
    Weapon:{power:[5,9],hp:[0,5]},
    Helm:{power:[0,2],hp:[8,18]},
    Chest:{power:[0,3],hp:[12,24]},
    Ring:{power:[2,5],hp:[5,12]},
    Cloak:{power:[1,3],hp:[8,16]},
    Boots:{power:[1,2],hp:[5,12]}
};
let lastDamageText="Create a character to enter combat.";
let bestiaryRenderKey="";
let achievementsRenderKey="";
let statisticsRosterRenderKey="";
let zoneAchievementsRenderKey="";
let zoneListRenderKey="";
let heraldArchiveRendered=false;
let eliteRaidRenderKey="";
let raidTeamIds=[];
let eliteRaidProgress={};
let eliteRaidRun=null;

const salvageGemYield={
    Common:1,
    Uncommon:2,
    Rare:4
};
const salvageRarityOrder=["Common","Uncommon","Rare","Epic","Legendary","Artifact"];
const gemShopRefreshIntervalMs=24*60*60*1000;

document.getElementById("googleSignInButton").addEventListener("click",signInWithGoogle);
document.getElementById("googleSignOutButton").addEventListener("click",signOutFromGoogle);
document.getElementById("cloudSaveButton").addEventListener("click",saveToCloud);
document.getElementById("cloudRestoreButton").addEventListener("click",restoreFromCloud);
document.getElementById("guildCreateForm").addEventListener("submit",createGuild);
document.getElementById("guildChatForm").addEventListener("submit",sendGuildMessage);
document.getElementById("guildLeaveButton").addEventListener("click",leaveGuild);
document.getElementById("championRealm").addEventListener("change",renderBestiary);
document.getElementById("realm").addEventListener("change",updateClassOptions);

setInterval(xpTick,1000);
setInterval(rvrBattle,1000);
setInterval(processRvrArena,1000);
setInterval(processPlayerClassHealing,1000);
setInterval(saveGame,5000);
setInterval(saveToCloudSilent,30000);

initializeStreamingSettings();
updateClassOptions();
loadGame();
initializeFirebase();
updateNewsBadge();


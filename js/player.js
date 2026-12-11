function createDefaultPlayer(){
    return {
        characterId:"",
        name:"",
        realm:"",
        cls:"",
        level:1,
        mastery:0,
        masteryXp:0,
        activeZoneId:null,
        xp:0,
        gold:0,
        rp:0,
        loot:0,
        hp:100,
        kills:0,
        pvpKills:0,
        zoneKills:{},
        journey:createDefaultJourney(),
        statistics:{
            bossKills:0,
            highestDamage:0,
            artifactsFound:0,
            goldEarned:0,
            rpEarned:0,
            playtimeMs:0
        },
        titleId:"",
        relicOwners:{
            hibernia:"Hibernia",
            midgard:"Midgard",
            albion:"Albion"
        },
        relicBonusRemainders:{
            xp:0,
            rp:0,
            gold:0
        },
        lastClassHealAt:0,
        companionId:"",
        companionHealAt:0,
        activeStrikeUntil:0,
        abilityState:{
            cooldownUntil:0,
            activeUntil:0
        },
        target:null,
        huntOrder:null,
        rvrArena:{
            nextQueueAt:0,
            queueStartedAt:0,
            queueEndsAt:0,
            match:null,
            lastResult:null
        },
        resources:{
            ore:0,
            herbs:0,
            wood:0,
            gems:0,
            potions:0
        },
        autoSalvageRarity:"rare",
        gemShop:{
            offers:[],
            refreshAt:0
        },
        craftingSkills:{
            mining:{level:1,xp:0},
            foraging:{level:1,xp:0},
            herbalism:{level:1,xp:0},
            gemcrafting:{level:1,xp:0}
        },
        keeps:{
            "Dun Crauchon":"Hibernia",
            "Dun Bolg":"Midgard",
            "Dun Scathaig":"Albion"
        },
        battlefield:{
            battles:0,
            lastEvent:null
        },
        inventory:[],
        equipment:{
            Weapon:null,
            Helm:null,
            Chest:null,
            Ring:null,
            Cloak:null,
            Boots:null
        }
    };
}

function normalizeCharacterProgression(character){
    character.journey=normalizeJourney(character.journey);
    const savedLevel=Number.isSafeInteger(character.level) ? character.level : 1;
    const savedMastery=Number.isSafeInteger(character.mastery)
        ? Math.max(0,character.mastery)
        : 0;
    const hasMasteryProgress=savedMastery>0
        || (Number.isFinite(character.masteryXp) && character.masteryXp>0);
    const legacyMastery=savedLevel>levelCap
        ? Math.ceil((savedLevel-levelCap)/10)
        : 0;
    character.level=Math.max(1,Math.min(levelCap,savedLevel));
    character.mastery=Math.max(legacyMastery,Math.min(Number.MAX_SAFE_INTEGER-1,savedMastery));
    const legacyXp=Number.isFinite(character.xp)
        ? Math.max(0,Math.min(savedLevel*100-1,Math.floor(character.xp)))
        : 0;
    const hasStoredMasteryXp=Number.isFinite(character.masteryXp)
        && character.masteryXp>0;
    const masteryXp=hasStoredMasteryXp
        ? Math.floor(character.masteryXp)
        : savedLevel>levelCap && !hasMasteryProgress && savedLevel>0
            ? Math.floor(legacyXp/(savedLevel*100)*masteryRequirement(character))
            : 0;
    character.masteryXp=Math.max(0,Math.min(masteryRequirement(character)-1,masteryXp));
    character.xp=character.level<levelCap && Number.isFinite(character.xp)
        ? Math.max(0,Math.min(character.level*100-1,Math.floor(character.xp)))
        : 0;
    const activeZone=zones.find(function(zone){
        return zone.id===character.activeZoneId;
    });
    if(!activeZone || !isZoneUnlocked(activeZone,character)){
        character.activeZoneId=null;
    }
    return character;
}

function masteryRequirement(character){
    const data=character || player;
    const nextRank=(Number.isSafeInteger(data.mastery) ? data.mastery : 0)+1;
    return Math.min(Number.MAX_SAFE_INTEGER,nextRank*masteryXpPerRank);
}

function getRealmRank(character){
    const data=character || player;
    const points=Number.isFinite(data.rp) ? Math.max(0,data.rp) : 0;
    return Math.min(maxRealmRank,Math.floor(points/1000)+1);
}

function getCharacterDisplayName(character){
    const data=character || player;
    if(!data.name) return "";
    const title=getUnlockedTitles(data).find(function(candidate){
        return candidate.id===data.titleId;
    });
    return data.name+(title ? " "+title.label : "");
}

function emptyEquipment(){
    return {
        Weapon:null,
        Helm:null,
        Chest:null,
        Ring:null,
        Cloak:null,
        Boots:null
    };
}

function createCharacterId(){
    return "character-"+Date.now().toString(36)+"-"+characterIdSequence++;
}

function cloneCharacter(character){
    return JSON.parse(JSON.stringify(character));
}

function normalizePlayer(savedPlayer){

    const hasSavedStatistics=Boolean(savedPlayer && typeof savedPlayer==="object"
        && Object.prototype.hasOwnProperty.call(savedPlayer,"statistics"));
    player=normalizeCharacterProgression(
        Object.assign(createDefaultPlayer(),savedPlayer || {})
    );
    const savedZoneKills=player.zoneKills && typeof player.zoneKills==="object"
        && !Array.isArray(player.zoneKills) ? player.zoneKills : {};
    player.zoneKills={};
    zones.forEach(function(zone){
        player.zoneKills[zone.id]=Math.max(0,Math.min(
            zoneQuestKillGoal,
            Number.isSafeInteger(savedZoneKills[zone.id]) ? savedZoneKills[zone.id] : 0
        ));
    });
    const savedResources=player.resources && typeof player.resources==="object" && !Array.isArray(player.resources)
        ? player.resources
        : {};
    player.resources={};
    resourceKeys.forEach(function(resource){
        const amount=savedResources[resource];
        player.resources[resource]=Number.isFinite(amount)
            ? Math.max(0,Math.min(resourceStackCap,Math.floor(amount)))
            : 0;
    });
    const savedSkills=player.craftingSkills && typeof player.craftingSkills==="object" && !Array.isArray(player.craftingSkills)
        ? player.craftingSkills
        : {};
    player.craftingSkills={};
    craftingSkillKeys.forEach(function(skillName){
        const savedSkill=savedSkills[skillName] && typeof savedSkills[skillName]==="object"
            ? savedSkills[skillName]
            : {};
        const level=Number.isSafeInteger(savedSkill.level) && savedSkill.level>=1
            ? savedSkill.level
            : 1;
        const requiredXp=level*50;
        const xp=Number.isFinite(savedSkill.xp)
            ? Math.max(0,Math.min(requiredXp-1,Math.floor(savedSkill.xp)))
            : 0;
        player.craftingSkills[skillName]={level:level,xp:xp};
    });
    player.keeps=Object.assign({
        "Dun Crauchon":"Hibernia",
        "Dun Bolg":"Midgard",
        "Dun Scathaig":"Albion"
    },player.keeps && typeof player.keeps==="object" ? player.keeps : {});
    keepNames.forEach(function(keep){
        if(realms.indexOf(player.keeps[keep])===-1){
            player.keeps[keep]={
                "Dun Crauchon":"Hibernia",
                "Dun Bolg":"Midgard",
                "Dun Scathaig":"Albion"
            }[keep];
        }
    });
    const savedBattlefield=player.battlefield && typeof player.battlefield==="object"
        && !Array.isArray(player.battlefield) ? player.battlefield : {};
    const savedBattleEvent=savedBattlefield.lastEvent;
    const validBattleEvent=savedBattleEvent && typeof savedBattleEvent==="object"
        && keepNames.indexOf(savedBattleEvent.keep)!==-1
        && realms.indexOf(savedBattleEvent.attackerRealm)!==-1
        && realms.indexOf(savedBattleEvent.defenderRealm)!==-1
        && savedBattleEvent.attackerRealm!==savedBattleEvent.defenderRealm
        && enemyNames.indexOf(savedBattleEvent.commander)!==-1
        && Number.isSafeInteger(savedBattleEvent.finishedAt)
        ? {
            keep:savedBattleEvent.keep,
            attackerRealm:savedBattleEvent.attackerRealm,
            defenderRealm:savedBattleEvent.defenderRealm,
            commander:savedBattleEvent.commander,
            winner:realms.indexOf(savedBattleEvent.winner)!==-1
                ? savedBattleEvent.winner
                : savedBattleEvent.attackerRealm,
            finishedAt:savedBattleEvent.finishedAt
        }
        : null;
    player.battlefield={
        battles:Number.isSafeInteger(savedBattlefield.battles) && savedBattlefield.battles>=0
            ? savedBattlefield.battles
            : 0,
        lastEvent:validBattleEvent
    };
    const savedRelicOwners=player.relicOwners && typeof player.relicOwners==="object"
        && !Array.isArray(player.relicOwners) ? player.relicOwners : {};
    player.relicOwners={};
    realmRelics.forEach(function(relic){
        player.relicOwners[relic.id]=realms.indexOf(savedRelicOwners[relic.id])!==-1
            ? savedRelicOwners[relic.id]
            : relic.homeRealm;
    });
    const savedRemainders=player.relicBonusRemainders
        && typeof player.relicBonusRemainders==="object"
        && !Array.isArray(player.relicBonusRemainders)
        ? player.relicBonusRemainders
        : {};
    player.relicBonusRemainders={};
    ["xp","rp","gold"].forEach(function(rewardType){
        const remainder=savedRemainders[rewardType];
        player.relicBonusRemainders[rewardType]=Number.isFinite(remainder)
            && remainder>=0 && remainder<1 ? remainder : 0;
    });
    if(player.target && typeof player.target==="object"){
        player.target.level=Number.isSafeInteger(player.target.level)
            ? Math.max(1,Math.min(levelCap+5,player.target.level))
            : player.level;
        const targetZone=zones.find(function(zone){
            return zone.id===Number(player.target.zoneId) || zone.name===player.target.zone;
        }) || getCurrentZoneForPlayer();
        player.target.zoneId=targetZone.id;
        player.target.zone=targetZone.name;
        player.target.frontierBoss=player.target.frontierBoss===true;
        if(player.target.frontierBoss){
            const previousMaxHp=Number.isFinite(player.target.maxHp) && player.target.maxHp>0
                ? player.target.maxHp
                : 2500;
            const previousHp=Number.isFinite(player.target.hp)
                ? Math.max(0,Math.min(previousMaxHp,player.target.hp))
                : previousMaxHp;
            player.target.maxHp=frontierBossMaxHpForLevel(player.target.level);
            player.target.hp=Math.floor(previousHp/previousMaxHp*player.target.maxHp);
            player.target.champion=true;
        }
    }
    if(player.huntOrder && typeof player.huntOrder==="object"){
        const order=player.huntOrder;
        player.huntOrder=realms.indexOf(order.realm)!==-1
            && order.realm!==player.realm
            && enemyClasses.indexOf(order.cls)!==-1
            && (!order.champion || enemyNames.indexOf(order.champion)!==-1)
            ? {
                realm:order.realm,
                cls:order.cls,
                champion:enemyNames.indexOf(order.champion)!==-1 ? order.champion : ""
            }
            : null;
    }else{
        player.huntOrder=null;
    }
    player.equipment=Object.assign(emptyEquipment(),player.equipment || {});
    equipmentSlots.forEach(function(slot){
        if(!player.equipment[slot] || typeof player.equipment[slot]!=="object"){
            player.equipment[slot]=null;
        }
    });
    player.inventory=Array.isArray(player.inventory) ? player.inventory : [];
    player.autoSalvageRarity=["off","common","uncommon","rare"].indexOf(player.autoSalvageRarity)!==-1
        ? player.autoSalvageRarity
        : "rare";
    const savedGemShop=player.gemShop && typeof player.gemShop==="object"
        && !Array.isArray(player.gemShop) ? player.gemShop : {};
    const normalizedGemOffers=Array.isArray(savedGemShop.offers)
        ? savedGemShop.offers.slice(0,3).filter(function(offer){
            const item=offer && offer.item;
            return offer && typeof offer==="object"
                && item && typeof item==="object"
                && typeof item.name==="string" && item.name.length>0
                && equipmentSlots.indexOf(item.slot)!==-1
                && ["Rare","Epic"].indexOf(item.rarity)!==-1
                && Number.isFinite(item.power) && Number.isFinite(item.hp)
                && Number.isSafeInteger(offer.cost) && offer.cost>0 && offer.cost<=10000;
        }).map(function(offer){
            return {
                item:{
                    name:offer.item.name.slice(0,100),
                    slot:offer.item.slot,
                    rarity:offer.item.rarity,
                    power:Math.max(0,Math.floor(offer.item.power)),
                    hp:Math.max(0,Math.floor(offer.item.hp)),
                    quality:Number.isSafeInteger(offer.item.quality)
                        ? Math.max(50,Math.min(150,offer.item.quality))
                        : 100,
                    appearance:typeof offer.item.appearance==="string"
                        ? offer.item.appearance.slice(0,40)
                        : "Classic",
                    unique:offer.item.unique===true
                },
                cost:offer.cost,
                sold:offer.sold===true
            };
        })
        : [];
    player.gemShop={
        offers:normalizedGemOffers.length===3 ? normalizedGemOffers : [],
        refreshAt:normalizedGemOffers.length===3
            ? validArenaTimestamp(savedGemShop.refreshAt)
            : 0
    };
    player.kills=Number.isFinite(player.kills) ? Math.max(0,Math.floor(player.kills)) : 0;
    player.pvpKills=validArenaCount(player.pvpKills);
    const savedStatistics=hasSavedStatistics && player.statistics && typeof player.statistics==="object"
        && !Array.isArray(player.statistics) ? player.statistics : {};
    const ownedArtifacts=player.inventory.filter(function(item){
        return item && item.rarity==="Artifact";
    }).length+equipmentSlots.filter(function(slot){
        return player.equipment[slot] && player.equipment[slot].rarity==="Artifact";
    }).length;
    player.statistics={
        bossKills:normalizeLifetimeCount(savedStatistics.bossKills,0),
        highestDamage:normalizeLifetimeCount(savedStatistics.highestDamage,0),
        artifactsFound:normalizeLifetimeCount(savedStatistics.artifactsFound,ownedArtifacts),
        goldEarned:normalizeLifetimeCount(savedStatistics.goldEarned,
            Number.isFinite(player.gold) ? Math.max(0,Math.floor(player.gold)) : 0),
        rpEarned:normalizeLifetimeCount(savedStatistics.rpEarned,
            Number.isFinite(player.rp) ? Math.max(0,Math.floor(player.rp)) : 0),
        playtimeMs:normalizeLifetimeCount(savedStatistics.playtimeMs,0)
    };
    player.titleId=typeof player.titleId==="string" ? player.titleId : "";
    if(player.titleId && !getUnlockedTitles(player).some(function(title){
        return title.id===player.titleId;
    })){
        player.titleId="";
    }
    player.lastClassHealAt=validArenaTimestamp(player.lastClassHealAt);
    player.companionId=typeof player.companionId==="string"
        && companionDefinitions.some(function(companion){
            return companion.id===player.companionId && player.level>=companion.level;
        }) ? player.companionId : "";
    player.companionHealAt=validArenaTimestamp(player.companionHealAt);
    player.activeStrikeUntil=validArenaTimestamp(player.activeStrikeUntil);
    const savedAbilityState=player.abilityState && typeof player.abilityState==="object"
        && !Array.isArray(player.abilityState) ? player.abilityState : {};
    player.abilityState={
        cooldownUntil:validArenaTimestamp(savedAbilityState.cooldownUntil),
        activeUntil:validArenaTimestamp(savedAbilityState.activeUntil)
    };
    if(isHealingSupportClass(player.realm,player.cls) && player.lastClassHealAt===0){
        player.lastClassHealAt=Date.now();
    }
    const savedArena=player.rvrArena && typeof player.rvrArena==="object" && !Array.isArray(player.rvrArena)
        ? player.rvrArena
        : {};
    const queueStartedAt=validArenaTimestamp(savedArena.queueStartedAt);
    const queueEndsAt=validArenaTimestamp(savedArena.queueEndsAt);
    player.rvrArena={
        nextQueueAt:validArenaTimestamp(savedArena.nextQueueAt),
        queueStartedAt:queueEndsAt>queueStartedAt
            && queueEndsAt-queueStartedAt<=rvrQueueDurationMs+1000
            ? queueStartedAt
            : 0,
        queueEndsAt:queueEndsAt>queueStartedAt
            && queueEndsAt-queueStartedAt<=rvrQueueDurationMs+1000
            ? queueEndsAt
            : 0,
        match:normalizeArenaMatch(savedArena.match),
        lastResult:normalizeArenaResult(savedArena.lastResult)
    };
    player.hp=Number.isFinite(player.hp) ? player.hp : playerMaxHp();
    if(player.target && typeof player.target==="object"
        && !Number.isSafeInteger(player.target.lastHealAt)){
        player.target.lastHealAt=Date.now();
    }
    if(player.name && !player.characterId){
        player.characterId=createCharacterId();
    }
}

function equipmentBonuses(){

    return equipmentSlots.reduce(function(bonuses,slot){
        const item=player.equipment && player.equipment[slot];
        if(item){
            bonuses.power+=Number.isFinite(item.power) ? item.power : 0;
            bonuses.hp+=Number.isFinite(item.hp) ? item.hp : 0;
        }
        return bonuses;
    },{power:0,hp:0});
}

function playerPower(){
    return 8+player.level*2+player.mastery*2+equipmentBonuses().power;
}

function awardGold(amount){
    if(!Number.isSafeInteger(amount) || amount<=0){
        return 0;
    }
    amount=applyRelicBonus(amount,"gold");
    amount=applyProgressionBonus(amount,"gold");
    player.gold+=amount;
    player.statistics.goldEarned+=amount;
    return amount;
}

function awardRealmPoints(amount){
    if(!Number.isSafeInteger(amount) || amount<=0){
        return 0;
    }
    amount=applyRelicBonus(amount,"rp");
    player.rp+=amount;
    player.statistics.rpEarned+=amount;
    return amount;
}

function playerMaxHp(){
    return 100+(player.level-1)*10+equipmentBonuses().hp;
}

function equipItem(index){

    if(!player.name || !Array.isArray(player.inventory)) return;
    if(!Number.isInteger(index) || index<0 || index>=player.inventory.length) return;

    const item=player.inventory[index];
    if(!item || equipmentSlots.indexOf(item.slot)===-1) return;

    const oldMaxHp=playerMaxHp();
    const replaced=player.equipment[item.slot];
    if(replaced) player.inventory.push(replaced);
    player.equipment[item.slot]=item;
    player.inventory.splice(index,1);

    const newMaxHp=playerMaxHp();
    player.hp=Math.max(0,Math.min(newMaxHp,player.hp+newMaxHp-oldMaxHp));
    addLog("Equipped "+item.name+" in the "+item.slot+" slot.");
    updateUI();
    saveImportantProgress();
}

function createCharacter(){

    const name=document.getElementById("name").value.trim();
    const realm=document.getElementById("realm").value;
    const cls=document.getElementById("class").value;

    if(!name){
        document.getElementById("name").value="Warhymn";
    }

    saveGame();
    player=createDefaultPlayer();
    player.characterId=createCharacterId();
    player.name=name || "Warhymn";
    player.realm=realm;
    player.cls=cls;
    player.lastClassHealAt=Date.now();
    activeCharacterId=player.characterId;
    player.hp=playerMaxHp();
    lastDamageText="Battle is underway.";
    document.getElementById("log").textContent="";
    createTarget();

    addLog(player.name+" entered "+player.realm+" as a "+player.cls);
    ensureGuildProgress(defaultGuildId,defaultGuildName);
    addLog(player.name+" joined the "+defaultGuildName+" guild.");

    saveImportantProgress();
    renderCharacterSelect(activeCharacterId);
    updateUI();
}

function loadSelectedCharacter(){

    const selectedId=document.getElementById("characterSelect").value;
    const character=characterRoster.find(function(entry){
        return entry.characterId===selectedId;
    });

    if(!character){
        addLog("Select a saved character to load.");
        return;
    }

    saveGame();
    const savedCharacter=characterRoster.find(function(entry){
        return entry.characterId===selectedId;
    });
    activeCharacterId=character.characterId;
    normalizePlayer(cloneCharacter(savedCharacter));
    lastDamageText="Battle is underway.";
    document.getElementById("log").textContent="";

    if(player.name && !player.target){
        player.hp=Math.min(player.hp,playerMaxHp());
        createTarget();
    }

    renderCharacterSelect(activeCharacterId);
    updateUI();
    addLog("Loaded "+player.name+".");
    saveImportantProgress();
}

function levelRequirement(){
    return player.level>=levelCap
        ? masteryRequirement()
        : player.level*100;
}

function trackPlaytime(){
    const now=performance.now();
    if(playtimeWasVisible && player.name){
        player.statistics.playtimeMs+=Math.max(0,now-playtimeLastUpdatedAt);
    }
    playtimeLastUpdatedAt=now;
}

function xpTick(){

    trackPlaytime();
    if(!player.name) return;

    const earnedXp=applyProgressionBonus(applyRelicBonus(5,"xp"),"xp");
    awardGold(2);
    let majorProgress=false;

    if(player.level<levelCap){
        player.xp+=earnedXp;
        if(player.xp>=levelRequirement()){
            const previousLevelZone=getZoneForLevel(player.level);
            player.xp=0;
            player.level++;
            majorProgress=true;
            if(player.activeZoneId===previousLevelZone.id){
                player.activeZoneId=null;
            }
            addLog(player.name+" reached level "+player.level);
        }

        if(player.level>=levelCap){
            player.level=levelCap;
            player.xp=0;
        }
    }else{
        player.xp=0;
        const masteryBonus=earnedXp*getRealmStandingRankIndex(player.realm)*.001;
        const masteryAccrued=(accountProgress.bonusRemainders.mastery || 0)+masteryBonus;
        const extraMastery=Math.floor(masteryAccrued+1e-9);
        accountProgress.bonusRemainders.mastery=Math.max(0,masteryAccrued-extraMastery);
        player.masteryXp+=earnedXp+extraMastery;
        const requiredXp=masteryRequirement();
        if(player.mastery<Number.MAX_SAFE_INTEGER-1
            && player.masteryXp>=requiredXp){
            player.masteryXp-=requiredXp;
            player.mastery++;
            majorProgress=true;
            const unlockedZone=zones.find(function(zone){
                return zone.masteryLevel===player.mastery;
            });
            addLog("Mastery reached "+player.mastery+"."
                +(unlockedZone ? " New Frontier zone unlocked: "+unlockedZone.name+"." : ""));
        }
    }

    if(majorProgress){
        saveImportantProgress();
    }
    updateUI();
}

function awardProgressExperience(amount){
    if(!player.name || !Number.isSafeInteger(amount) || amount<=0
        || player.level>=levelCap){
        return 0;
    }

    amount=applyProgressionBonus(amount,"xp");
    let remaining=amount;
    let awarded=0;
    while(remaining>0 && player.level<levelCap){
        const required=levelRequirement();
        const needed=required-player.xp;
        const gained=Math.min(remaining,needed);
        player.xp+=gained;
        remaining-=gained;
        awarded+=gained;
        if(player.xp>=required){
            const previousZone=getZoneForLevel(player.level);
            player.xp=0;
            player.level++;
            if(player.activeZoneId===previousZone.id){
                player.activeZoneId=null;
            }
            addLog(player.name+" reached level "+player.level+".");
        }
    }
    return awarded;
}

function awardMilestoneExperience(fraction){
    if(!player.name || !Number.isFinite(fraction) || fraction<=0) return 0;
    const amount=Math.max(1,Math.floor(levelRequirement()*fraction));
    if(player.level<levelCap) return awardProgressExperience(amount);
    player.masteryXp+=amount;
    while(player.mastery<Number.MAX_SAFE_INTEGER-1
        && player.masteryXp>=masteryRequirement()){
        player.masteryXp-=masteryRequirement();
        player.mastery++;
        const zone=zones.find(function(candidate){
            return candidate.masteryLevel===player.mastery;
        });
        addLog("Mastery reached "+player.mastery+"."
            +(zone ? " New Frontier zone unlocked: "+zone.name+"." : ""));
    }
    return amount;
}


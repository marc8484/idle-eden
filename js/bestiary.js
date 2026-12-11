function setHuntOrder(realm,cls,championName){

    if(!player.name){
        addLog("Create or load a character before choosing a hunt target.");
        return;
    }

    if(realms.indexOf(realm)===-1 || realm===player.realm
        || enemyClasses.indexOf(cls)===-1
        || (championName && enemyNames.indexOf(championName)===-1)){
        addLog("That hunt target is not available for this character.");
        return;
    }

    player.huntOrder={
        realm:realm,
        cls:cls,
        champion:championName || ""
    };
    addLog("Hunt order set: "+(championName || realm+" "+cls)+".");
    createTarget();
    updateUI();
    saveGame();
}

function releaseHuntOrder(){

    if(!player.name) return;

    player.huntOrder=null;
    addLog("Hunt order cleared. Roaming for an enemy target.");
    createTarget();
    updateUI();
    saveGame();
}

function getBestiaryCatalogCount(){
    return zones.length*(enemyClasses.length*(realms.length-1)+enemyNames.length);
}

function getBestiaryKey(target){
    return encodeURIComponent(JSON.stringify([
        target.name,
        target.realm,
        target.cls,
        target.zoneId,
        Boolean(target.frontierBoss)
    ]));
}

function getDiscoveredBestiaryCount(){
    return Object.keys(accountProgress.bestiary.records).length;
}

function recordBestiaryKill(target){
    const key=getBestiaryKey(target);
    let record=accountProgress.bestiary.records[key];
    if(!record){
        record={
            name:target.name,
            realm:target.realm,
            cls:target.cls,
            zoneId:target.zoneId,
            location:target.zone,
            totalKills:0,
            firstAccountAt:0,
            firstCharacterId:"",
            characters:Object.create(null),
            drops:[],
            rareVariantFound:false,
            namedVariantFound:false
        };
        accountProgress.bestiary.records[key]=record;
    }

    const characterId=player.characterId || activeCharacterId;
    let characterKills=record.characters[characterId];
    if(!characterKills){
        characterKills={kills:0,firstKillAt:0};
        record.characters[characterId]=characterKills;
    }
    const firstAccountKill=record.totalKills===0;
    const firstCharacterKill=characterKills.kills===0;
    const now=Date.now();
    if(firstAccountKill){
        record.firstAccountAt=now;
        record.firstCharacterId=characterId;
        accountProgress.collections.titles["first-hunter"]=
            "First Hunter";
        awardProgressExperience(50);
        addLog("FIRST ACCOUNT KILL: "+target.name+" in "+target.zone
            +"! Bestiary entry unlocked; +50 XP.");
    }else if(firstCharacterKill){
        awardProgressExperience(25);
        addLog("First kill for "+player.name+": "+target.name
            +" in "+target.zone+". +25 XP.");
    }
    if(firstCharacterKill){
        characterKills.firstKillAt=now;
    }
    characterKills.kills++;
    record.totalKills++;
    if(target.rare && !record.rareVariantFound){
        record.rareVariantFound=true;
        awardRealmStanding(player.realm,5);
        awardMilestoneExperience(.01);
        addLog("Bestiary: rare variant of "+target.name+" discovered. +5 Standing.");
    }
    if((target.champion || target.frontierBoss) && !record.namedVariantFound){
        record.namedVariantFound=true;
        awardRealmStanding(player.realm,5);
        awardMilestoneExperience(.01);
        addLog("Bestiary: named variant "+target.name+" discovered. +5 Standing.");
    }
    [{kills:10,standing:5,xp:.01},{kills:50,standing:15,xp:.02},
        {kills:100,standing:30,xp:.03}].forEach(function(tier){
        if(record.totalKills===tier.kills){
            awardRealmStanding(player.realm,tier.standing);
            awardMilestoneExperience(tier.xp);
            addLog("Bestiary: "+tier.kills+" "+target.name+" kills. +"
                +tier.standing+" Standing and milestone XP.");
        }
    });
    bestiaryDataRevision++;
    return {firstAccountKill:firstAccountKill,firstCharacterKill:firstCharacterKill,key:key};
}

function recordBestiaryDrop(target,item){
    if(!target || !item || typeof item.name!=="string"){
        return;
    }
    const record=accountProgress.bestiary.records[getBestiaryKey(target)];
    if(record && record.drops.indexOf(item.name)===-1){
        record.drops.push(item.name);
        bestiaryDataRevision++;
    }
}


function getZoneForLevel(level){
    return zones.slice(0,levelZoneCount).find(function(zone){
        return level>=zone.minLevel && level<=zone.maxLevel;
    }) || zones[levelZoneCount-1];
}

function isZoneUnlocked(zone,character){
    const data=character || player;
    if(!zone || !data) return false;
    return zone.masteryLevel>0
        ? data.level>=levelCap && data.mastery>=zone.masteryLevel
        : data.level>=zone.minLevel;
}

function getProgressionZoneForPlayer(character){
    const data=character || player;
    if(data.level<levelCap){
        return getZoneForLevel(data.level);
    }
    return zones[Math.min(levelZoneCount-1+data.mastery,zones.length-1)];
}

function getCurrentZoneForPlayer(){
    const activeZone=Number.isSafeInteger(player.activeZoneId)
        ? zones.find(function(zone){ return zone.id===player.activeZoneId; })
        : null;
    return activeZone && isZoneUnlocked(activeZone)
        ? activeZone
        : getProgressionZoneForPlayer();
}

function zoneLevelLabel(zone){
    return zone.masteryLevel>0
        ? "Mastery "+zone.masteryLevel
        : zone.minLevel+"–"+zone.maxLevel;
}

function targetProgressionLabel(target){
    const zone=target && zones.find(function(candidate){
        return candidate.id===target.zoneId;
    });
    if(zone && zone.masteryLevel>0){
        return "Mastery "+zone.masteryLevel
            +(target.level>levelCap ? " · Boss Level "+target.level : "");
    }
    return target ? "Level "+target.level : "";
}

function zoneChapterProgressLabel(chapterZones){
    const levelZones=chapterZones.filter(function(zone){
        return zone.masteryLevel===0;
    });
    const masteryZones=chapterZones.filter(function(zone){
        return zone.masteryLevel>0;
    });
    const labels=[];
    if(levelZones.length>0){
        labels.push("Levels "+levelZones[0].minLevel+"–"
            +levelZones[levelZones.length-1].maxLevel);
    }
    if(masteryZones.length>0){
        labels.push("Mastery "+masteryZones[0].masteryLevel+"–"
            +masteryZones[masteryZones.length-1].masteryLevel);
    }
    return labels.join(" · ");
}

function travelToZone(zoneId){
    if(!player.name){
        addLog("Create or load a character before traveling.");
        return;
    }
    const zone=zones.find(function(candidate){
        return candidate.id===zoneId;
    });
    if(!isZoneUnlocked(zone)){
        addLog("That frontier zone is still locked.");
        return;
    }
    if(zone.id===getCurrentZoneForPlayer().id){
        return;
    }
    player.activeZoneId=zone.id===getProgressionZoneForPlayer().id ? null : zone.id;
    createTarget();
    addLog("Traveled to "+zone.name+". Enemies scale to your character level.");
    updateUI();
    saveGame();
}

function keepCounts(){

    const counts=realms.reduce(function(counts,realm){
        counts[realm]=0;
        return counts;
    },{});

    keepNames.forEach(function(keep){
        const owner=player.keeps && player.keeps[keep];
        if(counts[owner]!==undefined) counts[owner]++;
    });

    return counts;
}

function dominantRealm(){

    const counts=keepCounts();
    const highest=Math.max(counts.Hibernia,counts.Midgard,counts.Albion);
    const leaders=realms.filter(function(realm){
        return counts[realm]===highest;
    });
    return leaders.length===1 ? leaders[0] : null;
}

function relicBonusRate(rewardType,realm){
    if(!player.relicOwners || !realm) return 0;
    return realmRelics.filter(function(relic){
        return relic.bonusType===rewardType && player.relicOwners[relic.id]===realm;
    }).length*.05;
}

function applyRelicBonus(amount,rewardType){
    const rate=relicBonusRate(rewardType,player.realm);
    if(rate<=0){
        player.relicBonusRemainders[rewardType]=0;
        return amount;
    }

    const accrued=player.relicBonusRemainders[rewardType]+amount*rate;
    const bonus=Math.floor(accrued+1e-9);
    player.relicBonusRemainders[rewardType]=Math.max(0,accrued-bonus);
    return amount+bonus;
}

function captureRelicForRealm(winner){
    const available=realmRelics.filter(function(relic){
        return player.relicOwners[relic.id]!==winner;
    });
    if(available.length===0) return null;

    const relic=available[Math.floor(Math.random()*available.length)];
    const previousOwner=player.relicOwners[relic.id];
    player.relicOwners[relic.id]=winner;
    player.relicBonusRemainders={xp:0,rp:0,gold:0};
    return {relicId:relic.id,fromRealm:previousOwner,toRealm:winner};
}

function advanceRealmWar(){

    const keep=keepNames[Math.floor(Math.random()*keepNames.length)];
    const previousOwner=player.keeps[keep];
    let newOwner;

    if(previousOwner!==player.realm && Math.random()<0.7){
        newOwner=player.realm;
    }else{
        const possibleOwners=realms.filter(function(realm){
            return realm!==previousOwner;
        });
        newOwner=possibleOwners[Math.floor(Math.random()*possibleOwners.length)];
    }

    player.keeps[keep]=newOwner;
    const commander=enemyNames[Math.floor(Math.random()*enemyNames.length)];
    player.battlefield.battles++;
    player.battlefield.lastEvent={
        keep:keep,
        attackerRealm:newOwner,
        defenderRealm:previousOwner,
        commander:commander,
        winner:newOwner,
        finishedAt:Date.now()
    };

    if(newOwner===player.realm){
        const rpReward=awardRealmPoints(75);
        const goldReward=awardGold(25);
        addLog("Realm War: "+commander+" led "+newOwner+" to capture "+keep
            +" from "+previousOwner+". +"+rpReward+" RP and +"+goldReward+" Gold.");
    }else{
        addLog("Realm War: "+commander+" led "+newOwner+" to capture "+keep
            +" from "+previousOwner+".");
    }
    publishStreamEvent(
        "keep",
        "Keep battle: "+newOwner+" captured "+keep+" from "+previousOwner+".",
        "world"
    );
}

function recordZoneKill(target){
    const zone=zones.find(function(candidate){
        return candidate.id===target.zoneId;
    }) || getZoneForLevel(player.level);
    const previous=Number.isSafeInteger(player.zoneKills[zone.id])
        ? player.zoneKills[zone.id]
        : 0;
    const progress=Math.min(zoneQuestKillGoal,previous+1);
    player.zoneKills[zone.id]=progress;
    const accountZone=ensureZoneProgress(zone.id);
    accountZone.kills++;
    if(target.champion || target.frontierBoss){
        accountZone.namedKills++;
    }
    if(previous<zoneQuestKillGoal && progress===zoneQuestKillGoal){
        addLog("Frontier quest complete: "+zone.name+" is secured. Zone achievement unlocked!");
        return zone;
    }
    return null;
}

function ensureZoneProgress(zoneId){
    if(!accountProgress.zoneProgress[zoneId]){
        accountProgress.zoneProgress[zoneId]={
            kills:0,namedKills:0,rareItems:[],rareItem:false,completed:false
        };
    }
    return accountProgress.zoneProgress[zoneId];
}

function getZoneCompletionRequirements(zone){
    const progress=accountProgress.zoneProgress[zone.id] || {};
    return [
        {label:"Enemies",current:progress.kills || 0,goal:zoneQuestKillGoal},
        {label:"Named enemies",current:progress.namedKills || 0,goal:1},
        {label:"Discoveries",current:explorationLandmarks.filter(function(location){
            return accountProgress.exploration.locations[zone.id+":"+location.id];
        }).length,goal:explorationLandmarks.length},
        {label:"Field quest",current:accountProgress.exploration.zoneQuestCompletions[zone.id] ? 1 : 0,goal:1},
        {label:"Rare item",current:progress.rareItem ? 1 : 0,goal:1}
    ];
}

function reconcileAccountMilestones(){
    if(!player.name) return;
    const zoneIds=new Set(zones.map(function(zone){ return String(zone.id); }));
    characterRoster.concat([player]).forEach(function(character){
        const kills=character && character.zoneKills;
        if(!kills || typeof kills!=="object" || Array.isArray(kills)) return;
        Object.keys(kills).forEach(function(zoneId){
            if(!zoneIds.has(zoneId) || !Number.isSafeInteger(kills[zoneId])
                || kills[zoneId]<1) return;
            const progress=ensureZoneProgress(zoneId);
            progress.kills=Math.max(progress.kills,kills[zoneId]);
            if(kills[zoneId]>=zoneQuestKillGoal){
                accountProgress.exploration.zoneQuestCompletions[zoneId]=true;
            }
        });
    });
    realms.forEach(function(realm){
        const rank=getRealmStandingRankIndex(realm);
        for(let index=1;index<=rank;index++) unlockRealmStandingReward(realm,index);
    });
    zones.forEach(function(zone){
        if(accountProgress.zoneProgress[zone.id]) checkZoneCompletion(zone.id);
    });
    updateCollectionMilestones();
}

function checkZoneCompletion(zoneId){
    const zone=zones.find(function(candidate){ return candidate.id===zoneId; });
    if(!zone || !player.name) return;
    const progress=ensureZoneProgress(zoneId);
    if(progress.completed || !getZoneCompletionRequirements(zone).every(function(requirement){
        return requirement.current>=requirement.goal;
    })) return;
    progress.completed=true;
    awardRealmStanding(player.realm,25);
    awardMilestoneExperience(.05);
    updateCollectionMilestones();
    if(getZoneCompletionCount()===zones.length){
        accountProgress.collections.titles["all-zones"]="Master of Every Frontier";
        accountProgress.collections.cosmetics["all-zones"]="Frontier Cartographer's Standard";
    }
    addLog("Zone completed: "+zone.name+". +25 Standing, +10 achievement score, and a permanent account bonus.");
}


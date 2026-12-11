function explorationXpRequirement(rank){
    return 50+rank*50;
}

function getUnlockedExplorationZones(){
    if(!player.name){
        return [];
    }
    let accountLevel=player.level;
    let accountMastery=player.mastery;
    characterRoster.forEach(function(character){
        if(character && Number.isSafeInteger(character.level)){
            accountLevel=Math.max(accountLevel,character.level);
        }
        if(character && Number.isSafeInteger(character.mastery)){
            accountMastery=Math.max(accountMastery,character.mastery);
        }
    });
    return zones.filter(function(zone){
        return zone.minLevel!==null
            ? accountLevel>=zone.minLevel
            : accountLevel>=levelCap && accountMastery>=zone.masteryLevel;
    });
}

function markExplorationLocation(zoneId,locationId){
    const zone=zones.find(function(candidate){
        return candidate.id===zoneId;
    });
    if(!player.name || !zone || !getUnlockedExplorationZones().some(function(candidate){
        return candidate.id===zoneId;
    }) || !explorationLandmarks.some(function(location){
        return location.id===locationId;
    })){
        return;
    }
    const key=zoneId+":"+locationId;
    if(accountProgress.exploration.locations[key]){
        return;
    }
    accountProgress.exploration.locations[key]=true;
    explorationDataRevision++;
    awardExplorationExperience(10);
    awardProgressExperience(10);
    awardRealmStanding(player.realm,1);
    recordDailyObjectiveProgress("exploration",1);
    recordGuildActivity("exploration",1);
    const zoneComplete=explorationLandmarks.every(function(location){
        return accountProgress.exploration.locations[zoneId+":"+location.id];
    });
    if(zoneComplete && !accountProgress.exploration.completedZones[zoneId]){
        accountProgress.exploration.completedZones[zoneId]=true;
        awardExplorationExperience(25);
        awardProgressExperience(25);
        awardRealmStanding(player.realm,5);
        accountProgress.collections.titles["explorer-"+zoneId]="Pathfinder of "+zone.name;
        awardMilestoneExperience(.02);
        updateCollectionMilestones();
        addLog("Exploration complete: "+zone.name
            +" fully charted. +25 XP and +5 Realm Standing.");
    }else{
        addLog("Discovered "+explorationLandmarks.find(function(location){
            return location.id===locationId;
        }).name+" in "+zone.name+". +10 XP and +1 Realm Standing.");
    }
    checkZoneCompletion(zoneId);
    document.getElementById("explorationStatus").textContent=
        "Landmark discovered in "+zone.name+".";
    updateUI();
    saveImportantProgress();
}

function updateCollectionMilestones(){
    const categories=[
        {id:"charted",count:Object.keys(accountProgress.exploration.completedZones).length,
            label:"Charted Frontier"},
        {id:"completed",count:getZoneCompletionCount(),label:"Frontier Completion"}
    ];
    categories.forEach(function(category){
        [25,100,446].forEach(function(goal){
            const key="set-"+category.id+"-"+goal;
            if(category.count<goal || accountProgress.collections.titles[key]) return;
            accountProgress.collections.titles[key]=category.label+" "+goal;
            accountProgress.collections.cosmetics[key]=category.label+" Standard "+goal;
            awardRealmStanding(player.realm,goal===446 ? 100 : goal===100 ? 50 : 25);
            awardMilestoneExperience(.03);
            addLog("Collection complete: "+category.label+" "+goal
                +". A title, cosmetic, Standing, and milestone XP were awarded.");
        });
    });
}

function getExplorationCount(){
    return Object.keys(accountProgress.exploration.locations).length;
}

function getZoneCompletionCount(){
    return Object.keys(accountProgress.zoneProgress).filter(function(zoneId){
        return accountProgress.zoneProgress[zoneId].completed;
    }).length;
}

function awardExplorationExperience(amount){
    if(!Number.isSafeInteger(amount) || amount<=0
        || accountProgress.exploration.rank>=50){
        return;
    }
    accountProgress.exploration.xp+=amount;
    while(accountProgress.exploration.rank<50
        && accountProgress.exploration.xp
            >=explorationXpRequirement(accountProgress.exploration.rank)){
        accountProgress.exploration.xp-=
            explorationXpRequirement(accountProgress.exploration.rank);
        accountProgress.exploration.rank++;
        addLog("Exploration Rank "+accountProgress.exploration.rank+" reached.");
    }
}


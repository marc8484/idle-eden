const journeyTiers=[
    {name:"Beginner Journey",objectives:[
        ["Create a character","character",1,"character"],
        ["Reach level 5","level",5,"character"],
        ["Equip an item","equipped",1,"character"],
        ["Win 25 battles","kills",25,"combat"],
        ["Enter your second zone","visited",2,"combat"],
        ["Earn your first Realm Point","realmPoints",1,"rvr"],
        ["Complete a zone quest","zoneQuests",1,"combat"],
        ["Find your first item","loot",1,"character"],
        ["Earn 100 Gold","goldEarned",100,"character"],
        ["Win your first battle","kills",1,"combat"],
        ["Use a class ability","abilities",1,"combat"],
        ["Win 5 battles","kills",5,"combat"],
        ["Gather a resource","gathered",1,"crafting"],
        ["Craft an item","crafted",1,"crafting"],
        ["Discover a landmark","landmarks",1,"exploration"],
        ["Record a creature in the Bestiary","bestiary",1,"bestiary"],
        ["Defeat a named enemy","named",1,"bestiary"],
        ["Defeat a rare enemy","rare",1,"bestiary"],
        ["Earn 500 Gold","goldEarned",500,"character"],
        ["Find 5 items","loot",5,"character"],
        ["Equip 3 items","equipped",3,"character"],
        ["Reach level 10","level",10,"character"],
        ["Reach crafting skill rank 2","craftRank",2,"crafting"],
        ["Earn 20 Realm Standing","standingPoints",20,"standing"],
        ["Complete 2 zone quests","zoneQuests",2,"combat"]
    ]},
    {name:"Explorer Journey",objectives:[
        ["Enter 3 zones","visited",3,"combat"],
        ["Enter 5 zones","visited",5,"combat"],
        ["Enter 10 zones","visited",10,"combat"],
        ["Complete 3 zone quests","zoneQuests",3,"combat"],
        ["Complete 5 zone quests","zoneQuests",5,"combat"],
        ["Complete a zone across the account","completedZones",1,"collections"],
        ["Complete 5 zones across the account","completedZones",5,"collections"],
        ["Discover 3 landmarks across the account","landmarks",3,"exploration"],
        ["Discover 10 landmarks across the account","landmarks",10,"exploration"],
        ["Discover 25 landmarks across the account","landmarks",25,"exploration"],
        ["Fully chart a zone across the account","charted",1,"exploration"],
        ["Fully chart 5 zones across the account","charted",5,"exploration"],
        ["Record 5 creatures for this character","bestiary",5,"bestiary"],
        ["Record 10 creatures for this character","bestiary",10,"bestiary"],
        ["Record 25 creatures for this character","bestiary",25,"bestiary"],
        ["Reach 10 kills in a Bestiary entry","bestiary10",1,"bestiary"],
        ["Reach 10 kills in 5 Bestiary entries","bestiary10",5,"bestiary"],
        ["Defeat 3 named enemies","named",3,"bestiary"],
        ["Defeat 3 rare enemies","rare",3,"bestiary"],
        ["Collect a rare zone item across the account","rareZones",1,"collections"],
        ["Collect a unique item across the account","unique",1,"collections"],
        ["Fully chart 10 zones across the account","charted",10,"exploration"],
        ["Earn 200 Realm Standing","standingPoints",200,"standing"],
        ["Win 100 battles","kills",100,"combat"],
        ["Enter 15 zones","visited",15,"combat"]
    ]},
    {name:"Realm Journey",objectives:[
        ["Choose a realm and reach Standing Rank I","standing",1,"standing"],
        ["Reach Standing Rank II","standing",2,"standing"],
        ["Reach Standing Rank III","standing",3,"standing"],
        ["Reach Standing Rank IV","standing",4,"standing"],
        ["Reach Standing Rank V","standing",5,"standing"],
        ["Reach Realm Rank 2","realmRank",2,"rvr"],
        ["Reach Realm Rank 5","realmRank",5,"rvr"],
        ["Earn 1,000 Realm Points","realmPoints",1000,"rvr"],
        ["Join or create a guild","guildJoined",1,"guilds"],
        ["Contribute to a guild","guildContributions",1,"guilds"],
        ["Contribute 100 guild resources","guildContributions",100,"guilds"],
        ["Reach Guild Level 3 across the account","guildLevel",3,"guilds"],
        ["Reach Guild Level 5 across the account","guildLevel",5,"guilds"],
        ["Participate in an RvR match","rvrMatches",1,"rvr"],
        ["Participate in 3 RvR matches","rvrMatches",3,"rvr"],
        ["Earn a PvP kill","pvpKills",1,"rvr"],
        ["Earn 10 PvP kills","pvpKills",10,"rvr"],
        ["Win an RvR match","rvrWins",1,"rvr"],
        ["Complete a world objective","worldObjectives",1,"objectives"],
        ["Complete 3 world objectives","worldObjectives",3,"objectives"],
        ["Complete 7 world objectives","worldObjectives",7,"objectives"],
        ["Find 25 items","loot",25,"character"],
        ["Defeat 10 named enemies","named",10,"bestiary"],
        ["Complete 10 zone quests","zoneQuests",10,"combat"],
        ["Reach level 50","level",50,"character"]
    ]},
    {name:"Heroic Journey",objectives:[
        ["Enter 25 zones","visited",25,"combat"],
        ["Enter 50 zones","visited",50,"combat"],
        ["Enter 100 zones","visited",100,"combat"],
        ["Complete 10 zones across the account","completedZones",10,"collections"],
        ["Complete 25 zones across the account","completedZones",25,"collections"],
        ["Complete 50 zones across the account","completedZones",50,"collections"],
        ["Discover 100 landmarks across the account","landmarks",100,"exploration"],
        ["Fully chart 25 zones across the account","charted",25,"exploration"],
        ["Record 50 creatures for this character","bestiary",50,"bestiary"],
        ["Record 100 creatures for this character","bestiary",100,"bestiary"],
        ["Reach 10 kills in 20 Bestiary entries","bestiary10",20,"bestiary"],
        ["Reach 50 kills in a Bestiary entry","bestiary50",1,"bestiary"],
        ["Reach 100 kills in a Bestiary entry","bestiary100",1,"bestiary"],
        ["Collect 10 unique items across the account","unique",10,"collections"],
        ["Complete a collection set across the account","sets",1,"collections"],
        ["Complete 2 collection sets across the account","sets",2,"collections"],
        ["Defeat an elite raid boss across the account","raids",1,"raids"],
        ["Defeat 3 elite raid bosses across the account","raids",3,"raids"],
        ["Defeat all 5 elite raid bosses across the account","raids",5,"raids"],
        ["Reach Mastery 1","mastery",1,"character"],
        ["Reach Mastery 10","mastery",10,"character"],
        ["Reach Mastery 50","mastery",50,"character"],
        ["Earn 5 major achievements","achievements",5,"achievements"],
        ["Reach Standing Rank X","standing",10,"standing"],
        ["Win 1,000 battles","kills",1000,"combat"]
    ]}
];

const journeyObjectives=journeyTiers.reduce(function(all,tier,tierIndex){
    if(tier.objectives.length!==25) throw new Error("Journey tiers must contain 25 objectives.");
    tier.objectives.forEach(function(entry){
        all.push({id:all.length+1,title:entry[0],metric:entry[1],goal:entry[2],
            panel:entry[3],tier:tierIndex+1});
    });
    return all;
},[]);
const journeyMilestones=[10,25,50,75,100];
const journeyCounterNames=["abilities","gathered","crafted","rare","guildJoined",
    "guildContributions","rvrMatches","rvrWins","worldObjectives"];
let journeyBestiaryCache={characterId:"",revision:-1,metrics:null};
let journeyRenderKey="";

function createDefaultJourney(){
    return {tracked:0,metrics:Object.create(null),counters:Object.create(null),
        visited:Object.create(null),achieved:Object.create(null),
        claimed:Object.create(null),milestones:Object.create(null)};
}

function normalizeJourney(saved){
    const result=createDefaultJourney();
    if(!saved || typeof saved!=="object" || Array.isArray(saved)) return result;
    result.tracked=Number.isSafeInteger(saved.tracked) && saved.tracked>=1
        && saved.tracked<=101 ? saved.tracked : 0;
    const metricNames=new Set(journeyObjectives.map(function(objective){ return objective.metric; }));
    ["metrics","counters"].forEach(function(group){
        const values=saved[group];
        if(!values || typeof values!=="object" || Array.isArray(values)) return;
        Object.keys(values).forEach(function(key){
            const allowed=group==="metrics" ? metricNames.has(key) : journeyCounterNames.indexOf(key)!==-1;
            if(allowed && Number.isSafeInteger(values[key]) && values[key]>=0){
                result[group][key]=values[key];
            }
        });
    });
    if(saved.visited && typeof saved.visited==="object"){
        zones.forEach(function(zone){
            if(saved.visited[zone.id]===true) result.visited[zone.id]=true;
        });
    }
    ["achieved","claimed"].forEach(function(group){
        if(!saved[group] || typeof saved[group]!=="object") return;
        journeyObjectives.forEach(function(objective){
            if(saved[group][objective.id]===true) result[group][objective.id]=true;
        });
    });
    journeyObjectives.forEach(function(objective){
        if(result.claimed[objective.id]) result.achieved[objective.id]=true;
    });
    if(saved.milestones && typeof saved.milestones==="object"){
        journeyMilestones.forEach(function(goal){
            if(saved.milestones[goal]===true) result.milestones[goal]=true;
        });
    }
    return result;
}

function recordJourneyEvent(name,amount){
    if(!player.name || journeyCounterNames.indexOf(name)===-1
        || !Number.isSafeInteger(amount) || amount<=0) return;
    const previous=name==="rare"
        ? Math.max(player.journey.counters[name] || 0,getJourneyBestiaryMetrics().rareInferred)
        : player.journey.counters[name] || 0;
    player.journey.counters[name]=previous+amount;
}

function getJourneyBestiaryMetrics(){
    const id=player.characterId;
    if(journeyBestiaryCache.characterId===id && journeyBestiaryCache.revision===bestiaryDataRevision){
        return journeyBestiaryCache.metrics;
    }
    const metrics={bestiary:0,bestiary10:0,bestiary50:0,bestiary100:0,named:0,rareInferred:0};
    Object.keys(accountProgress.bestiary.records).forEach(function(key){
        const record=accountProgress.bestiary.records[key];
        const character=record.characters[id];
        if(!character || !character.kills) return;
        metrics.bestiary++;
        if(character.kills>=10) metrics.bestiary10++;
        if(character.kills>=50) metrics.bestiary50++;
        if(character.kills>=100) metrics.bestiary100++;
        if(record.namedVariantFound) metrics.named+=character.kills;
        if(record.rareVariantFound && Object.keys(record.characters).filter(function(characterId){
            return record.characters[characterId].kills>0;
        }).length===1) metrics.rareInferred++;
    });
    journeyBestiaryCache={characterId:id,revision:bestiaryDataRevision,metrics:metrics};
    return metrics;
}

function getJourneyMetrics(){
    if(!player.name) return {};
    const counters=player.journey.counters;
    const bestiary=getJourneyBestiaryMetrics();
    const questKills=player.zoneKills || {};
    const visited=new Set(Object.keys(player.journey.visited));
    Object.keys(questKills).forEach(function(id){
        if(questKills[id]>0) visited.add(id);
    });
    visited.add(String(getCurrentZoneForPlayer().id));
    const guildLevels=Object.keys(accountProgress.guilds).map(function(id){
        return accountProgress.guilds[id].level;
    });
    const achievementCount=getAchievementProgress(player).filter(function(achievement){
        return !achievement.zone && achievement.progress>=achievement.goal;
    }).length;
    return {
        character:1,level:player.level,equipped:equipmentSlots.filter(function(slot){
            return Boolean(player.equipment[slot]);
        }).length,kills:player.kills,visited:visited.size,realmPoints:player.statistics.rpEarned,
        zoneQuests:Object.keys(questKills).filter(function(id){ return questKills[id]>=zoneQuestKillGoal; }).length,
        loot:player.loot,goldEarned:player.statistics.goldEarned,
        abilities:counters.abilities || 0,gathered:counters.gathered || 0,
        crafted:counters.crafted || 0,landmarks:getExplorationCount(),
        bestiary:bestiary.bestiary,named:bestiary.named,
        rare:Math.max(counters.rare || 0,bestiary.rareInferred),
        craftRank:Math.max.apply(null,craftingSkillKeys.map(function(skill){
            return player.craftingSkills[skill].level;
        })),
        standing:getRealmStandingRankIndex(player.realm)+1,
        standingPoints:accountProgress.standing.pointsByRealm[player.realm] || 0,
        completedZones:getZoneCompletionCount(),
        charted:Object.keys(accountProgress.exploration.completedZones).length,
        bestiary10:bestiary.bestiary10,bestiary50:bestiary.bestiary50,
        bestiary100:bestiary.bestiary100,
        rareZones:Object.keys(accountProgress.zoneProgress).filter(function(id){
            return accountProgress.zoneProgress[id].rareItem;
        }).length,
        unique:getUniqueItemCount(),realmRank:getRealmRank(),
        guildJoined:counters.guildJoined || 0,guildContributions:counters.guildContributions || 0,
        guildLevel:guildLevels.length ? Math.max.apply(null,guildLevels) : 0,
        rvrMatches:Math.max(counters.rvrMatches || 0,
            player.rvrArena.match || player.rvrArena.lastResult ? 1 : 0),
        pvpKills:player.pvpKills,rvrWins:counters.rvrWins || 0,
        worldObjectives:counters.worldObjectives || 0,
        sets:Object.keys(accountProgress.collections.titles).filter(function(key){
            return /^set-(charted|completed)-(25|100|446)$/.test(key);
        }).length,
        raids:eliteRaidBosses.filter(function(boss){ return eliteRaidProgress[boss.id]===true; }).length,
        mastery:player.mastery,achievements:achievementCount
    };
}

function rememberJourneyProgress(){
    if(!player.name) return;
    player.journey.visited[getCurrentZoneForPlayer().id]=true;
    Object.keys(player.zoneKills).forEach(function(id){
        if(player.zoneKills[id]>0) player.journey.visited[id]=true;
    });
    const metrics=getJourneyMetrics();
    Object.keys(metrics).forEach(function(key){
        player.journey.metrics[key]=Math.max(player.journey.metrics[key] || 0,metrics[key]);
    });
    journeyObjectives.forEach(function(objective){
        if(player.journey.metrics[objective.metric]>=objective.goal){
            player.journey.achieved[objective.id]=true;
        }
    });
}

function getJourneyProgress(objective,metrics){
    return Math.max(player.journey.metrics[objective.metric] || 0,metrics[objective.metric] || 0);
}

function getAccountJourneyCoverage(){
    const achieved=new Set();
    characterRoster.forEach(function(character){
        if(character.characterId===player.characterId) return;
        const journey=normalizeJourney(character.journey);
        Object.keys(journey.achieved).forEach(function(id){ achieved.add(Number(id)); });
    });
    if(player.name){
        const metrics=getJourneyMetrics();
        journeyObjectives.forEach(function(objective){
            if(player.journey.achieved[objective.id]
                || getJourneyProgress(objective,metrics)>=objective.goal) achieved.add(objective.id);
        });
    }
    return achieved.size;
}

function getJourneyReward(objective){
    return objective.id===101
        ? {standing:50,gold:250,score:25}
        : {standing:objective.tier*5,gold:objective.tier*25,score:5};
}

function getJourneyAchievementScore(){
    return Object.keys(player.journey.claimed).length*5
        +(accountProgress.journey.finalClaimed ? 25 : 0);
}

function trackJourneyObjective(id){
    if(!player.name || !Number.isSafeInteger(id) || id<1 || id>101) return;
    player.journey.tracked=id;
    saveGame();
    renderJourney();
}

function claimJourneyObjective(id){
    if(!player.name || !Number.isSafeInteger(id) || id<1 || id>101) return;
    rememberJourneyProgress();
    const objective=id===101 ? {id:101,title:"The Final Journey"} : journeyObjectives[id-1];
    if(id===101){
        if(accountProgress.journey.finalClaimed || getAccountJourneyCoverage()<100) return;
        accountProgress.journey.finalClaimed=true;
    }else{
        if(player.journey.claimed[id] || !player.journey.achieved[id]) return;
        player.journey.claimed[id]=true;
    }
    const reward=getJourneyReward(objective);
    awardRealmStanding(player.realm,reward.standing);
    const gold=awardGold(reward.gold);
    addLog("Journey reward: "+objective.title+". +"+reward.standing+" Standing, +"
        +gold+" Gold, +"+reward.score+" achievement score.");
    saveImportantProgress();
    updateUI();
}

function claimJourneyMilestone(goal){
    if(!player.name || journeyMilestones.indexOf(goal)===-1) return;
    rememberJourneyProgress();
    if(player.journey.milestones[goal]
        || Object.keys(player.journey.achieved).length<goal) return;
    player.journey.milestones[goal]=true;
    const key="journey-"+goal;
    accountProgress.collections.titles[key]="Journey "+goal+" Adventurer";
    accountProgress.collections.cosmetics[key]="Journey "+goal+" Standard";
    addLog("Journey milestone "+goal+" claimed: account title and cosmetic unlocked.");
    saveImportantProgress();
    updateUI();
}

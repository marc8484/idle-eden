function frontierBossMaxHpForLevel(level){
    return frontierBossBaseHp+Math.max(0,level-1)*15;
}

function consumeHealingPotion(resources,currentHp,maxHp){
    if(!resources || resources.potions<1 || currentHp<=0
        || currentHp>maxHp*healingPotionHealRate){
        return null;
    }
    resources.potions--;
    const healed=Math.min(maxHp-currentHp,Math.ceil(maxHp*healingPotionHealRate));
    return {
        hp:currentHp+healed,
        healed:healed,
        remaining:resources.potions
    };
}

function tryUsePlayerHealingPotion(){
    const result=consumeHealingPotion(player.resources,player.hp,playerMaxHp());
    if(!result) return false;
    player.hp=result.hp;
    addLog("Auto-used a crafted Healing Potion: restored "+result.healed
        +" HP ("+result.remaining+" remaining).");
    return true;
}

function isHealingSupportClass(realm,cls){
    return Boolean(healingSupportClassesByRealm[realm]
        && healingSupportClassesByRealm[realm].indexOf(cls)!==-1);
}

function classDamageMultiplier(realm,cls){
    return isHealingSupportClass(realm,cls) ? .65 : 1;
}

function recordDamageDealt(damage){
    if(Number.isFinite(damage) && damage>0){
        player.statistics.highestDamage=Math.max(
            player.statistics.highestDamage,
            Math.floor(damage)
        );
    }
}

function isClassAbilityActive(at){
    const ability=classAbilities[player.cls];
    return Boolean(ability && (ability.effect==="buff" || ability.effect==="guard")
        && player.abilityState && player.abilityState.activeUntil>at);
}

function classAbilityDamageMultiplier(at){
    const ability=classAbilities[player.cls];
    return isClassAbilityActive(at) && ability.effect==="buff" ? ability.multiplier : 1;
}

function classAbilityDefenseMultiplier(at){
    const ability=classAbilities[player.cls];
    return isClassAbilityActive(at) && ability.effect==="guard" ? ability.multiplier : 1;
}

const companionDefinitions=[
    {id:"scout",name:"Frontier Scout",level:3,portrait:"ranged",
        description:"+5% PvE attack damage."},
    {id:"warden",name:"Realm Warden",level:7,portrait:"fighter",
        description:"5% less PvE damage taken."},
    {id:"healer",name:"Traveling Healer",level:12,portrait:"support",
        description:"Restores 2% maximum HP every 10 seconds in PvE."}
];
const activeStrikeCooldownMs=5000;

function activeCompanion(){
    return companionDefinitions.find(function(companion){
        return companion.id===player.companionId && player.name
            && player.level>=companion.level;
    }) || null;
}

function selectCompanion(id){
    const companion=companionDefinitions.find(function(candidate){
        return candidate.id===id;
    });
    const status=document.getElementById("companionStatus");
    if(!player.name){
        status.textContent="Create a character before choosing a companion.";
        return;
    }
    if(id!=="" && (!companion || player.level<companion.level)){
        status.textContent="That companion is not unlocked yet.";
        return;
    }
    player.companionId=id;
    player.companionHealAt=Date.now();
    status.textContent=companion ? companion.name+" joined your party." : "Your companion has left the party.";
    addLog(status.textContent);
    updateUI();
    saveGame();
}

function createTarget(){

    const enemyRealms=realms.filter(function(realm){
        return realm!==player.realm;
    });
    const zone=getCurrentZoneForPlayer();
    const huntOrder=player.huntOrder;
    const champion=huntOrder
        ? Boolean(huntOrder.champion)
        : Math.random()<0.12;
    const level=champion
        ? Math.min(levelCap+5,player.level+5)
        : zone.id===getZoneForLevel(player.level).id
            ? Math.max(zone.minLevel,Math.min(
                zone.maxLevel,
                player.level+Math.floor(Math.random()*3)-1
            ))
            : player.level;
    const maxHp=60+level*15+zones.indexOf(zone)*15;
    const realm=huntOrder && enemyRealms.indexOf(huntOrder.realm)!==-1
        ? huntOrder.realm
        : enemyRealms[Math.floor(Math.random()*enemyRealms.length)];
    const cls=huntOrder
        ? huntOrder.cls
        : enemyClasses[Math.floor(Math.random()*enemyClasses.length)];

    player.target={
        name:huntOrder
            ? (huntOrder.champion || realm+" "+cls)
            : champion
                ? enemyNames[Math.floor(Math.random()*enemyNames.length)]
                : realm+" "+cls,
        realm:realm,
        cls:cls,
        level:level,
        zone:zone.name,
        zoneId:zone.id,
        hp:maxHp,
        maxHp:maxHp,
        lastHealAt:Date.now(),
        champion:champion,
        rare:!champion && Math.random()<0.08
    };

    if(champion){
        addLog("Realm Champion Encounter! "+player.target.name+" appears!");
        announceBattleMoment("Named enemy: "+player.target.name+" has appeared.","combat");
        publishStreamEvent(
            "champion",
            "Realm Champion Encounter: "+player.target.name+" appears!",
            "combat"
        );
    }else if(player.target.rare){
        addLog("Rare encounter! "+player.target.name+" appears in "+zone.name+".");
        announceBattleMoment("Rare enemy: "+player.target.name+" has appeared.","bestiary");
    }else{
        addLog("Target acquired: "+player.target.name+", "+player.target.realm+" "+player.target.cls+" in "+player.target.zone+".");
    }
}

function createFrontierBoss(){
    const enemyRealms=realms.filter(function(realm){
        return realm!==player.realm;
    });
    const realm=enemyRealms[Math.floor(Math.random()*enemyRealms.length)];
    const zone=getCurrentZoneForPlayer();
    const raidBoss=raidArchiveData.bosses[Math.floor(Math.random()*raidArchiveData.bosses.length)];
    const level=Math.min(levelCap+5,player.level+5);
    const maxHp=frontierBossMaxHpForLevel(level);
    player.target={
        name:raidBoss.name,
        realm:realm,
        cls:"Champion",
        level:level,
        zone:zone.name,
        zoneId:zone.id,
        raidLocation:raidBoss.location,
        hp:maxHp,
        maxHp:maxHp,
        lastHealAt:Date.now(),
        champion:true,
        frontierBoss:true
    };
    addLog("Elite raid boss "+raidBoss.name+" appears from "+raidBoss.location
        +"! It challenges you with "+maxHp.toLocaleString()+" HP.");
    announceBattleMoment("Elite boss: "+raidBoss.name+" has appeared.","combat");
    publishStreamEvent(
        "boss",
        "Elite raid boss appears: "+raidBoss.name+" at "+raidBoss.location+".",
        "combat"
    );
}

function rvrBattle(){

    if(!player.name || !player.target) return;

    const target=player.target;
    const now=Date.now();
    const companion=activeCompanion();
    if(companion && companion.id==="healer" && now-player.companionHealAt>=10000){
        player.companionHealAt=now;
        const healing=Math.min(playerMaxHp()-player.hp,Math.max(1,Math.floor(playerMaxHp()*.02)));
        if(healing>0){
            player.hp+=healing;
            addLog(companion.name+" restored "+healing+" HP.");
        }
    }
    if(isHealingSupportClass(target.realm,target.cls)
        && now-target.lastHealAt>=rvrMatchTickMs){
        target.lastHealAt=now;
        const targetHeal=Math.min(5,target.maxHp-target.hp);
        if(targetHeal>0){
            target.hp+=targetHeal;
            addLog(target.name+" healed for "+targetHeal+" HP.");
        }
    }

    const damage=Math.max(1,Math.floor(
        (playerPower()+Math.random()*6)*classDamageMultiplier(player.realm,player.cls)
            *classAbilityDamageMultiplier(now)
            *(companion && companion.id==="scout" ? 1.05 : 1)
    ));
    recordDamageDealt(damage);
    target.hp=Math.max(0,target.hp-damage);
    showFloatingDamage("targetDamageLayer",damage,false);
    lastDamageText="You hit "+target.name+" for "+damage+" damage!";

    if(target.hp<=0){
        resolvePveKill(target);

    }else{

        const enemyDamage=Math.max(1,Math.floor(
            (4+target.level*1.5+Math.random()*4)*classDamageMultiplier(target.realm,target.cls)
                *classAbilityDefenseMultiplier(now)
                *(companion && companion.id==="warden" ? .95 : 1)
        ));
        player.hp=Math.max(0,player.hp-enemyDamage);
        showFloatingDamage("playerDamageLayer",enemyDamage,true);
        tryUsePlayerHealingPotion();
        lastDamageText+=" "+target.name+" hits you for "+enemyDamage+".";

        if(player.hp<=0){
            player.hp=playerMaxHp();
            addLog(player.name+" was defeated and recovers at full health.");
        }
    }

    updateUI();
}

function activeStrike(){
    const now=Date.now();
    if(!player.name || !player.target || (player.rvrArena && player.rvrArena.match)
        || now<player.activeStrikeUntil){
        return;
    }
    player.activeStrikeUntil=now+activeStrikeCooldownMs;
    const target=player.target;
    const companion=activeCompanion();
    const damage=Math.max(1,Math.floor(playerPower()*.4
        *classDamageMultiplier(player.realm,player.cls)
        *classAbilityDamageMultiplier(now)
        *(companion && companion.id==="scout" ? 1.05 : 1)));
    recordDamageDealt(damage);
    target.hp=Math.max(0,target.hp-damage);
    showFloatingDamage("targetDamageLayer",damage,false);
    lastDamageText="Your strike hit "+target.name+" for "+damage+" damage!";
    if(target.hp===0){
        resolvePveKill(target);
    }
    updateUI();
    saveGame();
}

function processPlayerClassHealing(){
    if(!player.name || player.rvrArena.match
        || !isHealingSupportClass(player.realm,player.cls)){
        return;
    }
    const now=Date.now();
    if(now-player.lastClassHealAt<rvrMatchTickMs){
        return;
    }
    player.lastClassHealAt=now;
    const healAmount=Math.min(5,playerMaxHp()-player.hp);
    if(healAmount<=0){
        return;
    }
    player.hp+=healAmount;
    addLog(player.name+" restored "+healAmount+" HP with "+player.cls+".");
    updateUI();
    saveGame();
}

function resolvePveKill(target){
    player.kills=(player.kills || 0)+1;
    if(target.rare) recordJourneyEvent("rare",1);
    const firstKills=recordBestiaryKill(target);
    const completedZone=recordZoneKill(target);
    if(completedZone
        && !accountProgress.exploration.zoneQuestCompletions[completedZone.id]){
        accountProgress.exploration.zoneQuestCompletions[completedZone.id]=true;
        awardRealmStanding(player.realm,20);
        awardProgressExperience(100);
        accountProgress.collections.titles["zone-journey"]=
            "Frontier Wayfinder";
        addLog("First account completion: "+completedZone.name
            +" secured. +100 XP and +20 Realm Standing.");
    }
    awardRealmStanding(player.realm,firstKills.firstAccountKill ? 3 : 1);
    recordDailyObjectiveProgress("kills",1);
    recordGuildActivity("kills",target.frontierBoss ? 3 : 1);
    if(player.kills%5===0){
        advanceRealmWar();
    }

    const isFrontierBoss=target.frontierBoss===true;
    if(target.champion || isFrontierBoss){
        awardRealmStanding(player.realm,5);
    }
    const baseRpGain=isFrontierBoss
        ? frontierBossRpReward
        : Math.floor(Math.random()*50)+25;
    const hasRealmBonus=dominantRealm()===player.realm;
    const rpGain=Math.floor(baseRpGain*(hasRealmBonus ? 1.1 : 1));
    const rpAwarded=awardRealmPoints(rpGain);

    if(isFrontierBoss){
        recordDailyObjectiveProgress("boss",1);
        player.statistics.bossKills++;
        const goldAwarded=awardGold(frontierBossGoldReward);
        addLog("Defeated Elite Raid Boss "+target.name+"! +"+goldAwarded
            +" Gold and +"+rpAwarded+" Realm Points"+(hasRealmBonus ? " (including the 10% realm bonus)." : "."));
        grantItem(generateItem("Epic",target),target);
    }else{
        addLog("Defeated "+target.name+"! +"+rpAwarded+" Realm Points"
            +(hasRealmBonus ? " (including the 10% realm bonus)." : "."));
        if(target.champion){
            recordDailyObjectiveProgress("boss",1);
        }
        if(target.champion || Math.random()<Math.min(.65,.3+getProgressionBonusRate("drop"))){
            grantItem(generateItem(target.champion ? "Rare" : undefined,target),target);
        }
    }
    checkZoneCompletion(target.zoneId);

    if(player.kills%10===0){
        createFrontierBoss();
    }else{
        createTarget();
    }
    if(target.champion || target.frontierBoss || player.kills%5===0){
        saveImportantProgress();
    }else{
        saveGame();
    }
}

function useClassAbility(){
    const ability=player.name ? classAbilities[player.cls] : null;
    if(!ability){
        return;
    }

    const now=Date.now();
    if(player.abilityState.cooldownUntil>now){
        return;
    }

    const match=player.rvrArena && player.rvrArena.match;
    const arenaFighter=getArenaPlayerFighter(match);
    if(match && (!arenaFighter || arenaFighter.hp<=0)){
        addLog("You cannot use an ability after being defeated in the arena.");
        updateUI();
        return;
    }
    if(!match && !player.target){
        addLog("There is no target for your ability.");
        updateUI();
        return;
    }

    if(ability.effect==="heal"){
        const currentHp=match ? arenaFighter.hp : player.hp;
        const maxHp=match ? rvrFighterMaxHp : playerMaxHp();
        const healAmount=Math.min(ability.amount,maxHp-currentHp);
        if(healAmount<=0){
            addLog("You are already at full health.");
            updateUI();
            return;
        }
        if(match){
            arenaFighter.hp+=healAmount;
        }else{
            player.hp+=healAmount;
        }
        addLog(ability.name+" restored "+healAmount+" HP.");
    }else if(ability.effect==="strike"){
        const companion=match ? null : activeCompanion();
        const damage=Math.max(1,Math.floor(playerPower()*ability.multiplier
            *classDamageMultiplier(player.realm,player.cls)
            *classAbilityDamageMultiplier(now)
            *(companion && companion.id==="scout" ? 1.05 : 1)));
        recordDamageDealt(damage);
        if(match){
            const target=findArenaAbilityTarget(match);
            if(!target){
                addLog("There are no living opponents to strike.");
                updateUI();
                return;
            }
            target.hp=Math.max(0,target.hp-damage);
            addLog(ability.name+" struck "+target.name+" for "+damage+" damage.");
            if(target.hp===0){
                const targetRealm=realms.find(function(realm){
                    return realm!==match.playerRealm && match.teams[realm].indexOf(target)!==-1;
                });
                if(targetRealm){
                    awardArenaPlayerKill(match,targetRealm);
                }
            }
        }else{
            const target=player.target;
            target.hp=Math.max(0,target.hp-damage);
            showFloatingDamage("targetDamageLayer",damage,false);
            lastDamageText=ability.name+" hit "+target.name+" for "+damage+" damage!";
            addLog(lastDamageText);
            if(target.hp===0){
                resolvePveKill(target);
            }
        }
    }else{
        const arenaNextStrike=match ? match.nextTickAt+1000 : 0;
        player.abilityState.activeUntil=Math.max(
            now+ability.durationMs,
            arenaNextStrike
        );
        addLog(ability.name+" is active for "+Math.ceil(ability.durationMs/1000)+" seconds.");
    }

    if(!match && ability.effect!=="strike"){
        animateBattleActor("combatScenePlayer","is-casting");
    }
    recordJourneyEvent("abilities",1);
    player.abilityState.cooldownUntil=now+ability.cooldownMs;
    updateUI();
    saveGame();
}


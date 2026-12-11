function validArenaCount(value){
    return Number.isSafeInteger(value) && value>=0 ? value : 0;
}

function validArenaTimestamp(value){
    return Number.isSafeInteger(value) && value>=0 ? value : 0;
}

function normalizeArenaScores(scores){
    if(!scores || typeof scores!=="object" || Array.isArray(scores)){
        return null;
    }
    const normalized={};
    for(let i=0;i<realms.length;i++){
        const realm=realms[i];
        if(!Number.isSafeInteger(scores[realm]) || scores[realm]<0){
            return null;
        }
        normalized[realm]=scores[realm];
    }
    return normalized;
}

function normalizeArenaMatch(savedMatch){
    if(!savedMatch || typeof savedMatch!=="object" || Array.isArray(savedMatch)
        || realms.indexOf(savedMatch.playerRealm)===-1){
        return null;
    }
    const startedAt=validArenaTimestamp(savedMatch.startedAt);
    const endsAt=validArenaTimestamp(savedMatch.endsAt);
    const durationMs=validArenaCount(savedMatch.durationMs);
    const nextTickAt=validArenaTimestamp(savedMatch.nextTickAt);
    const scores=normalizeArenaScores(savedMatch.scores);
    const sourceTeams=savedMatch.teams;
    if(!startedAt || endsAt<=startedAt
        || durationMs<rvrMatchMinDurationMs
        || durationMs>rvrMatchMaxDurationMs
        || Math.abs((endsAt-startedAt)-durationMs)>1000
        || !nextTickAt || !scores
        || !sourceTeams || typeof sourceTeams!=="object" || Array.isArray(sourceTeams)){
        return null;
    }

    const teams={};
    let playerCount=0;
    for(let i=0;i<realms.length;i++){
        const realm=realms[i];
        const sourceMembers=sourceTeams[realm];
        if(!Array.isArray(sourceMembers) || sourceMembers.length!==8){
            return null;
        }
        teams[realm]=[];
        for(let j=0;j<sourceMembers.length;j++){
            const member=sourceMembers[j];
            if(!member || typeof member!=="object"
                || typeof member.name!=="string" || !member.name
                || typeof member.cls!=="string" || !member.cls){
                return null;
            }
            const isPlayer=member.isPlayer===true;
            if(isPlayer){
                playerCount++;
                if(realm!==savedMatch.playerRealm){
                    return null;
                }
            }
            teams[realm].push({
                name:member.name.slice(0,60),
                cls:member.cls.slice(0,40),
                isPlayer:isPlayer,
                hp:Number.isFinite(member.hp)
                    ? Math.max(0,Math.min(rvrFighterMaxHp,Math.floor(member.hp)))
                    : rvrFighterMaxHp
            });
        }
    }
    if(playerCount!==1){
        return null;
    }

    return {
        startedAt:startedAt,
        endsAt:endsAt,
        durationMs:durationMs,
        nextTickAt:nextTickAt,
        playerRealm:savedMatch.playerRealm,
        teams:teams,
        scores:scores,
        playerKills:validArenaCount(savedMatch.playerKills),
        rpEarned:validArenaCount(savedMatch.rpEarned)
    };
}

function normalizeArenaResult(savedResult){
    if(!savedResult || typeof savedResult!=="object" || Array.isArray(savedResult)
        || realms.indexOf(savedResult.winner)===-1){
        return null;
    }
    const scores=normalizeArenaScores(savedResult.scores);
    const durationMs=validArenaCount(savedResult.durationMs);
    const finishedAt=validArenaTimestamp(savedResult.finishedAt);
    if(!scores || durationMs<rvrMatchMinDurationMs
        || durationMs>rvrMatchMaxDurationMs || !finishedAt){
        return null;
    }
    return {
        winner:savedResult.winner,
        scores:scores,
        playerKills:validArenaCount(savedResult.playerKills),
        rpEarned:validArenaCount(savedResult.rpEarned),
        durationMs:durationMs,
        finishedAt:finishedAt,
        relicCapture:savedResult.relicCapture
            && typeof savedResult.relicCapture==="object"
            && realmRelics.some(function(relic){
                return relic.id===savedResult.relicCapture.relicId;
            })
            && realms.indexOf(savedResult.relicCapture.fromRealm)!==-1
            && savedResult.relicCapture.toRealm===savedResult.winner
            ? {
                relicId:savedResult.relicCapture.relicId,
                fromRealm:savedResult.relicCapture.fromRealm,
                toRealm:savedResult.relicCapture.toRealm
            }
            : null
    };
}

function getArenaPlayerFighter(match){
    if(!match || !match.teams || !Array.isArray(match.teams[match.playerRealm])){
        return null;
    }
    return match.teams[match.playerRealm].find(function(member){
        return member.isPlayer;
    }) || null;
}

function shuffledArenaRoster(realm){
    const roster=rvrNpcRoster.filter(function(member){
        return member.realm===realm;
    }).map(function(member){
        return {name:member.name,cls:member.cls,isPlayer:false,hp:rvrFighterMaxHp};
    });
    for(let i=roster.length-1;i>0;i--){
        const index=Math.floor(Math.random()*(i+1));
        const member=roster[i];
        roster[i]=roster[index];
        roster[index]=member;
    }
    return roster;
}

function createRvrTeams(){
    const playerRealm=realms[Math.floor(Math.random()*realms.length)];
    const teams={};
    realms.forEach(function(realm){
        teams[realm]=shuffledArenaRoster(realm).slice(0,8);
        if(realm===playerRealm){
            const playerPosition=Math.floor(Math.random()*teams[realm].length);
            teams[realm][playerPosition]={
                name:getCharacterDisplayName(),
                cls:player.cls,
                isPlayer:true,
                hp:rvrFighterMaxHp
            };
        }
    });
    return {playerRealm:playerRealm,teams:teams};
}

function startRvrMatch(now){
    const arena=player.rvrArena;
    const formation=createRvrTeams();
    const durationMs=randomBetween(rvrMatchMinDurationMs,rvrMatchMaxDurationMs);
    arena.queueStartedAt=0;
    arena.queueEndsAt=0;
    arena.nextQueueAt=now+rvrCooldownMs;
    arena.lastResult=null;
    arena.match={
        startedAt:now,
        endsAt:now+durationMs,
        durationMs:durationMs,
        nextTickAt:now+rvrMatchTickMs,
        playerRealm:formation.playerRealm,
        teams:formation.teams,
        scores:{Hibernia:0,Midgard:0,Albion:0},
        playerKills:0,
        rpEarned:0
    };
    recordJourneyEvent("rvrMatches",1);
    addLog("RvR arena match started. You were placed with "+formation.playerRealm+".");
    publishStreamEvent(
        "arena",
        "8v8v8 Arena match started for "+formation.playerRealm+".",
        "rvr"
    );
}

function queueForRvr(){
    if(!player.name){
        return;
    }
    const arena=player.rvrArena;
    const now=Date.now();
    if(arena.match || arena.queueEndsAt>now || arena.nextQueueAt>now){
        return;
    }
    arena.queueStartedAt=now;
    arena.queueEndsAt=now+rvrQueueDurationMs;
    updateUI();
    saveGame();
}

function simulateRvrRound(match,roundAt){
    realms.forEach(function(attackingRealm){
        match.teams[attackingRealm].forEach(function(attacker){
            if(attacker.hp<=0){
                return;
            }
            const availableRealms=realms.filter(function(realm){
                return realm!==attackingRealm
                    && match.teams[realm].some(function(member){ return member.hp>0; });
            });
            if(availableRealms.length===0){
                return;
            }
            const targetRealm=availableRealms[Math.floor(Math.random()*availableRealms.length)];
            const availableTargets=match.teams[targetRealm].filter(function(member){
                return member.hp>0;
            });
            const target=availableTargets[Math.floor(Math.random()*availableTargets.length)];
            const attackerRealm=attacker.isPlayer ? player.realm : attackingRealm;
            const baseDamage=attacker.isPlayer
                ? playerPower()+randomBetween(0,5)
                : randomBetween(20,28);
            const damageReduction=target.isPlayer
                ? classAbilityDefenseMultiplier(roundAt)
                : 1;
            const arenaAbilityBoost=attacker.isPlayer
                ? classAbilityDamageMultiplier(roundAt)
                : 1;
            const damage=Math.max(1,Math.floor(
                baseDamage*classDamageMultiplier(attackerRealm,attacker.cls)
                    *arenaAbilityBoost*damageReduction
            ));
            if(attacker.isPlayer){
                recordDamageDealt(damage);
            }
            target.hp=Math.max(0,target.hp-damage);
            if(target.hp===0){
                if(attacker.isPlayer){
                    awardArenaPlayerKill(match,attackingRealm);
                }else{
                    match.scores[attackingRealm]++;
                }
            }
        });
    });

    realms.forEach(function(realm){
        const team=match.teams[realm];
        const healerCount=team.filter(function(member){
            const memberRealm=member.isPlayer ? player.realm : realm;
            return member.hp>0 && isHealingSupportClass(memberRealm,member.cls);
        }).length;
        if(healerCount===0){
            return;
        }
        team.forEach(function(member){
            if(member.hp>0){
                member.hp=Math.min(rvrFighterMaxHp,member.hp+healerCount*5);
            }
        });
    });

    const playerFighter=getArenaPlayerFighter(match);
    if(playerFighter){
        const potion=consumeHealingPotion(
            player.resources,
            playerFighter.hp,
            rvrFighterMaxHp
        );
        if(potion){
            playerFighter.hp=potion.hp;
            addLog("Auto-used a crafted Healing Potion in the arena: restored "
                +potion.healed+" HP ("+potion.remaining+" remaining).");
        }
    }
}

function finishRvrMatch(now){
    const arena=player.rvrArena;
    const match=arena.match;
    const highestScore=Math.max.apply(null,realms.map(function(realm){
        return match.scores[realm];
    }));
    let winners=realms.filter(function(realm){
        return match.scores[realm]===highestScore;
    });
    const mostSurvivors=Math.max.apply(null,winners.map(function(realm){
        return match.teams[realm].filter(function(member){ return member.hp>0; }).length;
    }));
    winners=winners.filter(function(realm){
        return match.teams[realm].filter(function(member){ return member.hp>0; }).length===mostSurvivors;
    });
    const winner=winners[Math.floor(Math.random()*winners.length)];
    if(winner===match.playerRealm){
        match.rpEarned+=awardRealmPoints(rvrWinBonusRp);
        recordJourneyEvent("rvrWins",1);
    }
    awardRealmStanding(player.realm,10);
    const relicCapture=captureRelicForRealm(winner);
    arena.lastResult={
        winner:winner,
        scores:match.scores,
        playerKills:match.playerKills,
        rpEarned:match.rpEarned,
        durationMs:match.durationMs,
        finishedAt:now,
        relicCapture:relicCapture
    };
    addLog("RvR arena ended: "+winner+" won. You earned "+match.playerKills
        +" PvP kill(s) and "+match.rpEarned+" Realm Points.");
    if(relicCapture){
        const relic=realmRelics.find(function(entry){
            return entry.id===relicCapture.relicId;
        });
        addLog(winner+" captured "+relic.name+" from "+relicCapture.fromRealm+".");
    }
    arena.match=null;
    publishStreamEvent("arena","8v8v8 Arena match ended: "+winner+" won.","rvr");
    saveImportantProgress();
}

function processRvrArena(){
    if(!player.name){
        renderRvrArena();
        return;
    }
    const arena=player.rvrArena;
    const now=Date.now();
    let changed=false;
    if(!arena.match && arena.queueEndsAt>0 && now>=arena.queueEndsAt){
        startRvrMatch(now);
        changed=true;
    }

    const match=arena.match;
    if(match){
        while(match.nextTickAt<=now && match.nextTickAt<=match.endsAt){
            simulateRvrRound(match,match.nextTickAt);
            match.nextTickAt+=rvrMatchTickMs;
            changed=true;
        }
        if(now>=match.endsAt){
            finishRvrMatch(now);
            changed=true;
        }
    }

    if(changed){
        updateUI();
        saveGame();
    }else{
        renderRvrArena();
    }
}

function findArenaAbilityTarget(match){
    const candidates=[];
    realms.forEach(function(realm){
        if(realm!==match.playerRealm){
            match.teams[realm].forEach(function(member){
                if(member.hp>0){
                    candidates.push(member);
                }
            });
        }
    });
    if(candidates.length===0){
        return null;
    }
    const lowestHp=Math.min.apply(null,candidates.map(function(member){ return member.hp; }));
    const weakest=candidates.filter(function(member){ return member.hp===lowestHp; });
    return weakest[Math.floor(Math.random()*weakest.length)];
}

function awardArenaPlayerKill(match,realm){
    match.scores[realm]++;
    player.pvpKills++;
    awardRealmStanding(player.realm,3);
    const rpEarned=awardRealmPoints(rvrRpPerPvpKill);
    match.playerKills++;
    match.rpEarned+=rpEarned;
    addLog("You scored an arena PvP kill! +"+rpEarned+" Realm Points.");
}


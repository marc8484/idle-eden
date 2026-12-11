function getRealmStandingRankIndex(realm){
    const points=accountProgress.standing.pointsByRealm[realm] || 0;
    let rankIndex=0;
    realmStandingRanks.forEach(function(rank,index){
        if(points>=rank.points){
            rankIndex=index;
        }
    });
    return rankIndex;
}

function unlockRealmStandingReward(realm,rank){
    if(rank>=2){
        const titleKey="standing-"+realm.toLowerCase()+"-"+realmStandingRanks[rank].name;
        accountProgress.collections.titles[titleKey]=
            realmStandingRanks[rank].name+" "+realm+" Vanguard";
    }
    if(rank===4 || rank===7 || rank===9 || rank>=10){
        const cosmeticKey="realm-standard-"+realm.toLowerCase()+"-"+rank;
        accountProgress.collections.cosmetics[cosmeticKey]=
            realm+" Standard · Standing "+realmStandingRanks[rank].name;
    }
}

function awardRealmStanding(realm,amount){
    if(realms.indexOf(realm)===-1 || !Number.isSafeInteger(amount) || amount<=0){
        return 0;
    }
    const previousRank=getRealmStandingRankIndex(realm);
    accountProgress.standing.pointsByRealm[realm]=
        (accountProgress.standing.pointsByRealm[realm] || 0)+amount;
    const newRank=getRealmStandingRankIndex(realm);
    if(newRank>previousRank){
        for(let rank=previousRank+1;rank<=newRank;rank++){
            unlockRealmStandingReward(realm,rank);
        }
        if(player.name){
            addLog(realm+" Standing reached Rank "
                +realmStandingRanks[newRank].name+".");
        }
    }
    return amount;
}

function getProgressionBonusRate(type){
    const rank=player.realm ? getRealmStandingRankIndex(player.realm) : 0;
    const explorationRank=accountProgress.exploration.rank-1;
    const explored=getExplorationCount();
    const creatures=getDiscoveredBestiaryCount();
    const guild=activeGuildProgress();
    const guildLevels=guild ? guild.level-1 : 0;
    const zoneBonus=Math.min(.02,getZoneCompletionCount()*.00005);
    const collectionBonus=["charted","completed"].reduce(function(total,category){
        return total+[25,100,446].filter(function(goal){
            return accountProgress.collections.titles["set-"+category+"-"+goal];
        }).length*.001;
    },0);
    if(type==="xp"){
        return Math.min(.08,rank*.002+explorationRank*.001
            +Math.floor(explored/30)*.001+guildLevels*.001+zoneBonus+collectionBonus);
    }
    if(type==="gold"){
        return Math.min(.08,rank*.001+explorationRank*.001
            +Math.floor(explored/20)*.001+guildLevels*.002+zoneBonus+collectionBonus);
    }
    if(type==="drop"){
        return Math.min(.12,Math.floor(creatures/25)*.005
            +Math.floor(explored/40)*.003+explorationRank*.001+guildLevels*.003+zoneBonus+collectionBonus);
    }
    return 0;
}

function applyProgressionBonus(amount,type){
    const rate=getProgressionBonusRate(type);
    if(rate<=0 || !Number.isSafeInteger(amount) || amount<=0){
        return amount;
    }
    const accrued=(accountProgress.bonusRemainders[type] || 0)+amount*rate;
    const bonus=Math.floor(accrued+1e-9);
    accountProgress.bonusRemainders[type]=Math.max(0,accrued-bonus);
    return amount+bonus;
}


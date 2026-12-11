function getRaidCharacterById(characterId){
    if(player.name && characterId===activeCharacterId){
        return player;
    }
    return characterRoster.find(function(character){
        return character.characterId===characterId;
    }) || null;
}

function getRaidCharacterEquipmentCount(character){
    const equipment=character && character.equipment || {};
    return equipmentSlots.filter(function(slot){
        return equipment[slot] && equipment[slot].rarity==="Epic";
    }).length;
}

function getRaidCharacterPower(character){
    const equipment=character && character.equipment || {};
    const bonus=equipmentSlots.reduce(function(total,slot){
        const item=equipment[slot];
        return total+(item && Number.isFinite(item.power) ? item.power : 0);
    },0);
    return 8+Math.max(1,Number(character.level) || 1)*2
        +Math.max(0,Number(character.mastery) || 0)*2+bonus;
}

function getRaidCharacterMaxHp(character){
    const equipment=character && character.equipment || {};
    const bonus=equipmentSlots.reduce(function(total,slot){
        const item=equipment[slot];
        return total+(item && Number.isFinite(item.hp) ? item.hp : 0);
    },0);
    return 100+(Math.max(1,Number(character.level) || 1)-1)*10+bonus;
}

function getRaidTeamReadiness(){
    const characters=raidTeamIds.map(getRaidCharacterById).filter(Boolean);
    const reasons=[];
    if(raidTeamIds.length!==8){
        reasons.push("Select exactly eight saved characters.");
    }
    characters.forEach(function(character){
        if(character.level<levelCap){
            reasons.push(character.name+" needs level "+levelCap+".");
        }
        const epicSlots=getRaidCharacterEquipmentCount(character);
        if(epicSlots!==equipmentSlots.length){
            reasons.push(character.name+" needs Epic gear in all six slots ("+epicSlots+"/6).");
        }
    });
    return {
        ready:raidTeamIds.length===8 && characters.length===8 && reasons.length===0,
        characters:characters,
        reasons:reasons
    };
}

function normalizeEliteRaidAccountState(savedData){
    const data=savedData && typeof savedData==="object" ? savedData : {};
    const availableIds=new Set(characterRoster.map(function(character){
        return character.characterId;
    }));
    raidTeamIds=[];
    if(Array.isArray(data.raidTeamIds)){
        data.raidTeamIds.forEach(function(characterId){
            if(typeof characterId==="string" && availableIds.has(characterId)
                && raidTeamIds.indexOf(characterId)===-1 && raidTeamIds.length<8){
                raidTeamIds.push(characterId);
            }
        });
    }
    eliteRaidProgress={};
    eliteRaidBosses.forEach(function(boss){
        eliteRaidProgress[boss.id]=Boolean(data.eliteRaidProgress
            && data.eliteRaidProgress[boss.id]===true);
    });
    eliteRaidRun=null;
    const savedRun=data.eliteRaidRun;
    const boss=savedRun && eliteRaidBosses.find(function(candidate){
        return candidate.id===savedRun.bossId;
    });
    if(!boss || eliteRaidProgress[boss.id] || !getRaidTeamReadiness().ready
        || !Number.isSafeInteger(savedRun.maxHp) || savedRun.maxHp<1
        || !Number.isSafeInteger(savedRun.hp) || savedRun.hp<0
        || savedRun.hp>savedRun.maxHp){
        return;
    }
    const memberHp={};
    for(let i=0;i<raidTeamIds.length;i++){
        const characterId=raidTeamIds[i];
        const character=getRaidCharacterById(characterId);
        const hp=savedRun.memberHp && savedRun.memberHp[characterId];
        if(!character || !Number.isFinite(hp) || hp<0
            || hp>getRaidCharacterMaxHp(character)){
            return;
        }
        memberHp[characterId]=Math.floor(hp);
    }
    eliteRaidRun={
        bossId:boss.id,
        hp:savedRun.hp,
        maxHp:savedRun.maxHp,
        round:validArenaCount(savedRun.round),
        memberHp:memberHp,
        totalPower:raidTeamIds.reduce(function(total,characterId){
            return total+getRaidCharacterPower(getRaidCharacterById(characterId));
        },0),
        addsSpawned:savedRun.addsSpawned===true,
        addsHp:Number.isSafeInteger(savedRun.addsHp) ? Math.max(0,savedRun.addsHp) : 0,
        addsMaxHp:Number.isSafeInteger(savedRun.addsMaxHp) ? Math.max(0,savedRun.addsMaxHp) : 0
    };
}

function setRaidTeamMember(characterId,isSelected){
    if(eliteRaidRun){
        eliteRaidRenderKey="";
        renderEliteRaids();
        document.getElementById("raidTeamStatus").textContent=
            "Finish or abandon the active raid before changing your team.";
        return;
    }
    const selectedIndex=raidTeamIds.indexOf(characterId);
    if(isSelected && selectedIndex===-1){
        if(raidTeamIds.length>=8){
            eliteRaidRenderKey="";
            renderEliteRaids();
            document.getElementById("raidTeamStatus").textContent=
                "Your raid team already has eight members. Remove one before adding another.";
            return;
        }
        raidTeamIds.push(characterId);
    }else if(!isSelected && selectedIndex!==-1){
        raidTeamIds.splice(selectedIndex,1);
    }
    eliteRaidRenderKey="";
    saveImportantProgress();
    updateUI();
}

function abandonEliteRaid(){
    if(!eliteRaidRun) return;
    eliteRaidRun=null;
    document.getElementById("eliteRaidLog").textContent=
        "Raid abandoned. Your boss progress is saved only after a victory.";
    eliteRaidRenderKey="";
    updateUI();
    saveImportantProgress();
}

function challengeEliteBoss(bossId){
    const boss=eliteRaidBosses.find(function(candidate){
        return candidate.id===bossId;
    });
    if(!boss || eliteRaidProgress[bossId]) return;
    const team=getRaidTeamReadiness();
    if(!team.ready){
        document.getElementById("eliteRaidLog").textContent=
            team.reasons.join(" ") || "Your raid team is not ready.";
        return;
    }
    if(eliteRaidRun && eliteRaidRun.bossId!==bossId){
        document.getElementById("eliteRaidLog").textContent=
            "Finish or abandon the active raid before challenging another boss.";
        return;
    }
    if(!eliteRaidRun){
        const totalPower=team.characters.reduce(function(total,character){
            return total+getRaidCharacterPower(character);
        },0);
        eliteRaidRun={
            bossId:boss.id,
            hp:Math.ceil(totalPower*boss.difficulty),
            maxHp:Math.ceil(totalPower*boss.difficulty),
            round:0,
            totalPower:totalPower,
            memberHp:{},
            addsSpawned:false,
            addsHp:0,
            addsMaxHp:0
        };
        team.characters.forEach(function(character){
            eliteRaidRun.memberHp[character.characterId]=getRaidCharacterMaxHp(character);
        });
    }

    const report=[];
    for(let batchRound=0;batchRound<3 && eliteRaidRun;batchRound++){
        const alive=raidTeamIds.map(function(characterId){
            return {
                id:characterId,
                character:getRaidCharacterById(characterId),
                hp:eliteRaidRun.memberHp[characterId]
            };
        }).filter(function(member){
            return member.character && member.hp>0;
        });
        if(alive.length===0){
            eliteRaidRun=null;
            report.push("Your raid team was defeated.");
            break;
        }

        alive.forEach(function(member){
            if(!eliteRaidRun) return;
            const damage=Math.max(1,Math.floor(
                getRaidCharacterPower(member.character)
                    *classDamageMultiplier(member.character.realm,member.character.cls)
                    *(.9+Math.random()*.2)
            ));
            if(eliteRaidRun.addsHp>0){
                eliteRaidRun.addsHp=Math.max(0,eliteRaidRun.addsHp-damage);
            }else{
                eliteRaidRun.hp=Math.max(0,eliteRaidRun.hp-damage);
            }
        });
        if(!eliteRaidRun) break;
        if(!eliteRaidRun.addsSpawned && eliteRaidRun.hp>0
            && eliteRaidRun.hp<=eliteRaidRun.maxHp*.5){
            eliteRaidRun.addsSpawned=true;
            eliteRaidRun.addsMaxHp=Math.ceil(eliteRaidRun.totalPower*3);
            eliteRaidRun.addsHp=eliteRaidRun.addsMaxHp;
            report.push(boss.name+" calls for help: elite adds enter the battle.");
        }
        if(eliteRaidRun.hp===0){
            eliteRaidProgress[boss.id]=true;
            awardRealmStanding(player.realm,50);
            eliteRaidRun=null;
            report.push("Victory! "+boss.name+" has been defeated.");
            break;
        }

        const attackCount=boss.difficulty>=20 ? 4 : 3;
        for(let attack=0;attack<attackCount;attack++){
            const targets=raidTeamIds.map(function(characterId){
                return {
                    id:characterId,
                    character:getRaidCharacterById(characterId),
                    hp:eliteRaidRun.memberHp[characterId]
                };
            }).filter(function(member){
                return member.character && member.hp>0;
            });
            if(targets.length===0) break;
            const target=targets[Math.floor(Math.random()*targets.length)];
            const maxHp=getRaidCharacterMaxHp(target.character);
            const damage=Math.max(1,Math.floor(maxHp*(.06+boss.difficulty*.0015)));
            let currentHp=Math.max(0,eliteRaidRun.memberHp[target.id]-damage);
            const potion=consumeHealingPotion(
                target.character.resources,
                currentHp,
                maxHp
            );
            if(potion){
                currentHp=potion.hp;
                report.push(target.character.name+" auto-used a crafted potion.");
            }
            eliteRaidRun.memberHp[target.id]=currentHp;
        }
        if(eliteRaidRun.addsHp>0){
            const targets=raidTeamIds.map(function(characterId){
                return {
                    id:characterId,
                    character:getRaidCharacterById(characterId),
                    hp:eliteRaidRun.memberHp[characterId]
                };
            }).filter(function(member){
                return member.character && member.hp>0;
            });
            if(targets.length>0){
                const target=targets[Math.floor(Math.random()*targets.length)];
                const maxHp=getRaidCharacterMaxHp(target.character);
                const damage=Math.max(1,Math.floor(maxHp*.035));
                let currentHp=Math.max(0,eliteRaidRun.memberHp[target.id]-damage);
                const potion=consumeHealingPotion(
                    target.character.resources,
                    currentHp,
                    maxHp
                );
                if(potion){
                    currentHp=potion.hp;
                    report.push(target.character.name+" auto-used a crafted potion.");
                }
                eliteRaidRun.memberHp[target.id]=currentHp;
            }
        }
        eliteRaidRun.round++;
        if(!raidTeamIds.some(function(characterId){
            return eliteRaidRun.memberHp[characterId]>0;
        })){
            eliteRaidRun=null;
            report.push("Your raid team was defeated. Craft more potions and try again.");
            break;
        }
    }

    if(eliteRaidProgress[boss.id]){
        const completed=eliteRaidBosses.filter(function(entry){
            return eliteRaidProgress[entry.id];
        }).length;
        report.push(completed===eliteRaidBosses.length
            ? "All five elite bosses are defeated. Realm's Greatest is unlocked!"
            : completed+" of "+eliteRaidBosses.length+" elite bosses defeated.");
    }else if(eliteRaidRun){
        report.push(boss.name+" · Round "+eliteRaidRun.round+" · Boss HP "
            +eliteRaidRun.hp.toLocaleString()+"/"+eliteRaidRun.maxHp.toLocaleString()
            +(eliteRaidRun.addsHp>0
                ? " · Adds "+eliteRaidRun.addsHp.toLocaleString()+"/"
                    +eliteRaidRun.addsMaxHp.toLocaleString()
                : ""));
    }
    document.getElementById("eliteRaidLog").textContent=report.join(" ");
    eliteRaidRenderKey="";
    updateUI();
    saveImportantProgress();
}


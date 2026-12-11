function craftingSkillXpRequirement(level){
    return level*50;
}

function awardCraftingXp(skillName,amount){
    const skill=player.craftingSkills[skillName];
    skill.xp+=amount;
    while(skill.xp>=craftingSkillXpRequirement(skill.level)){
        skill.xp-=craftingSkillXpRequirement(skill.level);
        skill.level++;
        addLog(craftingSkillLabels[skillName]+" reached rank "+skill.level+".");
    }
}

function gatherResource(skillName,resourceName){
    if(!player.name){
        setCraftingStatus("Create or select a character before gathering.");
        return;
    }
    if(resourceGatheringSkills[skillName]!==resourceName){
        setCraftingStatus("That gathering skill cannot collect this resource.");
        return;
    }
    if(player.resources[resourceName]>=resourceStackCap){
        setCraftingStatus(resourceLabels[resourceName]+" stack is full (1,000/1,000).");
        return;
    }

    player.resources[resourceName]++;
    recordJourneyEvent("gathered",1);
    awardCraftingXp(skillName,10);
    setCraftingStatus("Gathered 1 "+resourceSingularLabels[resourceName]+".");
    updateUI();
    saveGame();
}

function craftResource(recipeName,skillName,ingredients,outputName,goldCost){
    if(!player.name){
        setCraftingStatus("Create or select a character before crafting.");
        return;
    }
    goldCost=Number.isSafeInteger(goldCost) && goldCost>0 ? goldCost : 0;
    if(player.resources[outputName]>=resourceStackCap){
        setCraftingStatus(resourceLabels[outputName]+" stack is full (1,000/1,000); ingredients were not used.");
        return;
    }

    const missing=Object.keys(ingredients).filter(function(resourceName){
        return player.resources[resourceName]<ingredients[resourceName];
    });
    if(missing.length>0){
        const missingText=missing.map(function(resourceName){
            return (ingredients[resourceName]-player.resources[resourceName])+" more "+resourceLabels[resourceName];
        });
        setCraftingStatus("Not enough ingredients: "+missingText.join(", ")+".");
        return;
    }
    if(player.gold<goldCost){
        setCraftingStatus("Not enough Gold: "+(goldCost-player.gold)+" more Gold required.");
        return;
    }

    Object.keys(ingredients).forEach(function(resourceName){
        player.resources[resourceName]-=ingredients[resourceName];
    });
    player.gold-=goldCost;
    player.resources[outputName]++;
    recordJourneyEvent("crafted",1);
    awardCraftingXp(skillName,15);
    recordDailyObjectiveProgress("craft",1);
    recordGuildActivity("craft",1);
    setCraftingStatus("Crafted 1 "+resourceSingularLabels[outputName]+" ("+recipeName+")"
        +(goldCost ? " for "+goldCost+" Gold." : "."));
    updateUI();
    saveGame();
}

function craftPotion(){
    craftResource("Healing Potion","herbalism",{herbs:3,wood:1},"potions",healingPotionGoldCost);
}

function craftGem(){
    craftResource("Cut Gem","gemcrafting",{ore:5,wood:1},"gems");
}


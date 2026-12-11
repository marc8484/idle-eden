function renderGemMerchant(){
    ensureGemShopOffers();
    document.getElementById("gemMerchantBalance").textContent=
        player.resources.gems.toLocaleString();
    const status=document.getElementById("gemMerchantStatus");
    if(!player.name){
        status.textContent="Create a character to trade with the merchant.";
    }else if(status.textContent==="Create a character to trade with the merchant."){
        status.textContent="Browse the current stock and spend Gems to buy equipment.";
    }
    const remainingMs=Math.max(0,player.gemShop.refreshAt-Date.now());
    const remainingHours=Math.floor(remainingMs/3600000);
    const remainingMinutes=Math.floor((remainingMs%3600000)/60000);
    document.getElementById("gemMerchantRefresh").textContent=
        "New stock in "+remainingHours+"h "+remainingMinutes+"m.";

    const offersElement=document.getElementById("gemMerchantOffers");
    const renderKey=JSON.stringify([
        Boolean(player.name),
        player.resources.gems,
        player.gemShop.offers
    ]);
    if(offersElement.dataset.renderKey===renderKey){
        return;
    }
    offersElement.dataset.renderKey=renderKey;
    offersElement.textContent="";
    player.gemShop.offers.forEach(function(offer,index){
        const card=document.createElement("article");
        card.className="gem-shop-offer";
        const name=document.createElement("strong");
        name.className="rarity-"+offer.item.rarity.toLowerCase();
        name.textContent=offer.item.name+" — "+offer.item.slot;
        card.appendChild(name);
        const stats=document.createElement("div");
        stats.className="stat";
        stats.textContent=formatItemStats(offer.item);
        card.appendChild(stats);
        const price=document.createElement("div");
        price.className="stat";
        price.textContent=offer.cost+" Gems";
        card.appendChild(price);
        const purchaseButton=document.createElement("button");
        purchaseButton.type="button";
        purchaseButton.textContent=offer.sold ? "Sold" : "Purchase";
        purchaseButton.disabled=!player.name || offer.sold
            || player.resources.gems<offer.cost;
        purchaseButton.addEventListener("click",function(){
            purchaseGemShopOffer(index);
        });
        card.appendChild(purchaseButton);
        offersElement.appendChild(card);
    });
}

function rollRarity(){

    const roll=Math.random()*100;
    if(roll<0.2) return "Artifact";
    if(roll<2) return "Legendary";
    if(roll<8) return "Epic";
    if(roll<20) return "Rare";
    if(roll<45) return "Uncommon";
    return "Common";
}

function randomBetween(min,max){
    return Math.floor(Math.random()*(max-min+1))+min;
}

function generateItem(forcedRarity,sourceTarget){

    const rarity=forcedRarity || rollRarity();
    const slot=rarity==="Artifact"
        ? "Weapon"
        : equipmentSlots[Math.floor(Math.random()*equipmentSlots.length)];
    const baseName=rarity==="Artifact"
        ? "Spear of Kings"
        : itemBases[slot][Math.floor(Math.random()*itemBases[slot].length)];
    const multiplier=rarityMultipliers[rarity];
    const baseStats=itemBaseStats[slot];
    const levelBonus=Math.floor((player.level-1)/10);
    const quality=randomBetween(92,108);
    const appearance=["Ashen","Verdant","Stormglass","Sunlit","Moonlit"]
        [Math.floor(Math.random()*5)];
    const unique=Boolean(sourceTarget && (
        sourceTarget.frontierBoss || sourceTarget.champion
        || Math.random()<(sourceTarget.champion ? .18 : .02)
    ));
    const name=unique
        ? ["Oathkeeper's","Starforged","The Wayfarer's","Realm-Touched"]
            [Math.floor(Math.random()*4)]+" "+baseName+" of "+sourceTarget.name
                +(sourceTarget.champion || sourceTarget.frontierBoss
                    ? " · Zone "+sourceTarget.zoneId : "")
        : rarity==="Artifact" ? baseName
            : rarity+" "+["Keen","Stalwart","Woven","Etched"]
                [Math.floor(Math.random()*4)]+" "+baseName;

    return {
        name:name,
        slot:slot,
        rarity:rarity,
        power:Math.floor(randomBetween(baseStats.power[0],baseStats.power[1])
            *multiplier*quality/100)+levelBonus,
        hp:Math.floor(randomBetween(baseStats.hp[0],baseStats.hp[1])
            *multiplier*quality/100)+levelBonus*2,
        quality:quality,
        appearance:appearance,
        unique:unique
    };
}

function getSalvageGemYield(item){
    return item && Number.isSafeInteger(salvageGemYield[item.rarity])
        ? salvageGemYield[item.rarity]
        : 0;
}

function isAutoSalvageEligible(item,threshold){
    if(item && item.unique) return false;
    const thresholdRarity=threshold || player.autoSalvageRarity;
    const thresholdIndex=salvageRarityOrder.indexOf(
        thresholdRarity.charAt(0).toUpperCase()+thresholdRarity.slice(1)
    );
    const itemIndex=item ? salvageRarityOrder.indexOf(item.rarity) : -1;
    return thresholdIndex!==-1 && itemIndex!==-1 && itemIndex<=thresholdIndex
        && getSalvageGemYield(item)>0;
}

function previewInventorySalvage(threshold){
    let remainingGemCapacity=Math.max(0,resourceStackCap-player.resources.gems);
    let itemCount=0;
    let gemCount=0;
    player.inventory.forEach(function(item){
        const yieldAmount=getSalvageGemYield(item);
        if(isAutoSalvageEligible(item,threshold) && yieldAmount<=remainingGemCapacity){
            itemCount++;
            gemCount+=yieldAmount;
            remainingGemCapacity-=yieldAmount;
        }
    });
    return {itemCount:itemCount,gemCount:gemCount};
}

function salvageEligibleInventory(){
    const remaining=[];
    let itemCount=0;
    let gemCount=0;
    player.inventory.forEach(function(item){
        const yieldAmount=getSalvageGemYield(item);
        if(isAutoSalvageEligible(item) && player.resources.gems+yieldAmount<=resourceStackCap){
            player.resources.gems+=yieldAmount;
            itemCount++;
            gemCount+=yieldAmount;
        }else{
            remaining.push(item);
        }
    });
    player.inventory=remaining;
    return {itemCount:itemCount,gemCount:gemCount};
}

function applyAutoSalvageSetting(){
    if(!player.name){
        document.getElementById("autoSalvageStatus").textContent=
            "Create or select a character before changing auto-salvage.";
        return;
    }
    const threshold=document.getElementById("autoSalvageRarity").value;
    if(["off","common","uncommon","rare"].indexOf(threshold)===-1){
        document.getElementById("autoSalvageStatus").textContent="Choose a valid salvage tier.";
        return;
    }
    const preview=previewInventorySalvage(threshold);
    if(preview.itemCount>0 && !window.confirm(
        "Salvage "+preview.itemCount+" eligible item(s) already in your inventory for "
            +preview.gemCount+" Gems? This cannot be undone."
    )){
        updateUI();
        return;
    }

    player.autoSalvageRarity=threshold;
    const result=threshold==="off"
        ? {itemCount:0,gemCount:0}
        : salvageEligibleInventory();
    const unsalvagedEligibleCount=threshold==="off"
        ? 0
        : player.inventory.filter(function(item){
            return isAutoSalvageEligible(item);
        }).length;
    document.getElementById("autoSalvageStatus").textContent=threshold==="off"
        ? "Auto-salvage is off. Existing gear was left untouched."
        : "Auto-salvage is set through "+threshold+". Salvaged "+result.itemCount
            +" existing item(s) for "+result.gemCount+" Gems."
            +(unsalvagedEligibleCount>0
                ? " Kept "+unsalvagedEligibleCount+" eligible item(s) because the Gem pouch is full."
                : "");
    if(result.itemCount>0){
        addLog("Salvaged "+result.itemCount+" existing gear item(s) for "+result.gemCount+" Gems.");
    }
    updateUI();
    saveImportantProgress();
}

function ensureGemShopOffers(){
    if(player.gemShop && player.gemShop.offers.length===3
        && player.gemShop.refreshAt>Date.now()){
        return;
    }
    player.gemShop={
        offers:Array.from({length:3},function(){
            const rarity=Math.random()<.7 ? "Rare" : "Epic";
            return {
                item:generateItem(rarity),
                cost:rarity==="Rare" ? 12 : 30,
                sold:false
            };
        }),
        refreshAt:Date.now()+gemShopRefreshIntervalMs
    };
}

function purchaseGemShopOffer(index){
    ensureGemShopOffers();
    const offer=player.gemShop.offers[index];
    const status=document.getElementById("gemMerchantStatus");
    if(!player.name){
        status.textContent="Create or select a character before buying equipment.";
        return;
    }
    if(!offer || offer.sold){
        status.textContent="That offer is no longer available.";
        return;
    }
    if(player.resources.gems<offer.cost){
        status.textContent="You need "+(offer.cost-player.resources.gems)+" more Gems.";
        return;
    }
    player.resources.gems-=offer.cost;
    player.inventory.push(offer.item);
    offer.sold=true;
    status.textContent="Purchased "+offer.item.name+". It is waiting in your inventory.";
    addLog("Bought "+offer.item.name+" from the Frontier Gem Merchant for "+offer.cost+" Gems.");
    updateUI();
    saveImportantProgress();
}

function grantItem(item,sourceTarget){

    player.loot=(player.loot || 0)+1;
    recordBestiaryDrop(sourceTarget,item);
    if(sourceTarget && ["Rare","Epic","Legendary","Artifact"].indexOf(item.rarity)!==-1
        && zones.some(function(zone){ return zone.id===sourceTarget.zoneId; })){
        const zoneProgress=ensureZoneProgress(sourceTarget.zoneId);
        zoneProgress.rareItem=true;
        if(zoneProgress.rareItems.indexOf(item.name)===-1){
            zoneProgress.rareItems.push(item.name);
        }
    }
    if(item.unique){
        accountProgress.collections.uniqueItems[item.name]=true;
        addLog("UNIQUE FIND: "+item.name+" ("+item.quality+"% quality, "
            +item.appearance+" appearance) added to your account collection.");
    }
    const salvageYield=getSalvageGemYield(item);
    if(player.equipment[item.slot] && isAutoSalvageEligible(item)
        && player.resources.gems+salvageYield<=resourceStackCap){
        player.resources.gems+=salvageYield;
        addLog("Auto-salvaged "+item.name+" for "+salvageYield+" Gem"
            +(salvageYield===1 ? "" : "s")+".");
        if(["Rare","Epic","Legendary","Artifact"].indexOf(item.rarity)!==-1){
            announceBattleMoment(item.rarity+" find: "+item.name+" was auto-salvaged for "
                +salvageYield+" Gems.","character");
        }
        updateUI();
        saveImportantProgress();
        return;
    }
    player.inventory.push(item);
    if(item.unique || ["Rare","Epic","Legendary","Artifact"].indexOf(item.rarity)!==-1){
        announceBattleMoment((item.unique ? "Unique find: " : item.rarity+" find: ")
            +item.name+" was added to your gear.","character");
    }
    if(item.rarity==="Artifact"){
        player.statistics.artifactsFound++;
    }

    if(item.rarity==="Artifact"){
        addLog("ARTIFACT FOUND: "+item.name+"!");
        publishStreamEvent("artifact","Artifact found: "+item.name,"character");
    }else{
        if(player.equipment[item.slot] && isAutoSalvageEligible(item)){
            addLog("Gem pouch full; "+item.name+" was kept in your inventory.");
        }
        addLog(item.rarity+" loot found: "+item.name+".");
    }

    if(!player.equipment[item.slot]){
        equipItem(player.inventory.length-1);
    }else{
        updateUI();
    }
    saveImportantProgress();
}

function getUniqueItemCount(){
    return Object.keys(accountProgress.collections.uniqueItems).length;
}


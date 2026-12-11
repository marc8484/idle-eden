function renderAchievements(){
    document.getElementById("achievementScore").textContent=
        "Achievement score: "+(getZoneCompletionCount()*10+getJourneyAchievementScore()).toLocaleString()
        +" (account zone rewards and this character's Journey)";
    const achievements=getAchievementProgress(player);
    const unlocked=achievements.filter(function(achievement){
        return achievement.progress>=achievement.goal;
    });
    if(player.characterId){
        const completedIds=unlocked.map(function(achievement){
            return achievement.id;
        });
        const previouslyCompleted=knownAchievementCompletions[player.characterId];
        if(previouslyCompleted){
            unlocked.forEach(function(achievement){
                if(previouslyCompleted.indexOf(achievement.id)===-1){
                    publishStreamEvent(
                        "achievement",
                        "Achievement unlocked: "+achievement.name,
                        "achievements"
                    );
                    sendDiscordAchievement(player.name,achievement);
                }
            });
        }
        knownAchievementCompletions[player.characterId]=completedIds;
    }
    renderZoneAchievements();
    const renderKey=JSON.stringify([
        player.characterId,
        player.name,
        player.titleId,
        accountProgress.collections.titles,
        achievements.map(function(achievement){ return achievement.progress; })
    ]);
    if(renderKey===achievementsRenderKey){
        return;
    }
    achievementsRenderKey=renderKey;
    const titleSelect=document.getElementById("equippedTitleSelect");
    const titles=getUnlockedTitles(player);
    titleSelect.textContent="";

    const noTitle=document.createElement("option");
    noTitle.value="";
    noTitle.textContent="No title";
    titleSelect.appendChild(noTitle);
    titles.forEach(function(title){
        const option=document.createElement("option");
        option.value=title.id;
        option.textContent=title.label;
        titleSelect.appendChild(option);
    });
    titleSelect.value=player.titleId || "";
    titleSelect.disabled=!player.name || titles.length===0;

    document.getElementById("achievementsSummary").textContent=player.name
        ? unlocked.length+" / "+achievements.length+" achievements unlocked for "+player.name+"."
        : "Create or load a character to begin earning achievements.";

    const list=document.getElementById("achievementList");
    list.textContent="";
    achievements.forEach(function(achievement){
        const complete=achievement.progress>=achievement.goal;
        const card=document.createElement("article");
        card.className="achievement-card"+(complete ? " achievement-unlocked" : "")
            +(achievement.ultimate ? " achievement-ultimate" : "");

        const heading=document.createElement("h3");
        heading.textContent=achievement.name;
        card.appendChild(heading);

        const description=document.createElement("p");
        description.className="stat";
        description.textContent=achievement.description;
        card.appendChild(description);

        const progressText=document.createElement("p");
        progressText.className="stat";
        const unlockedTitle=achievement.titleId && titles.find(function(title){
            return title.id===achievement.titleId;
        });
        progressText.textContent=complete
            ? unlockedTitle
                ? "Complete — Title unlocked: "+unlockedTitle.label
                : "Complete — Frontier achievement earned."
            : Math.min(achievement.progress,achievement.goal).toLocaleString()
                +" / "+achievement.goal.toLocaleString();
        card.appendChild(progressText);

        const track=document.createElement("div");
        track.className="achievement-progress-track";
        track.setAttribute("role","progressbar");
        track.setAttribute("aria-label",achievement.name+" progress");
        track.setAttribute("aria-valuemin","0");
        track.setAttribute("aria-valuemax",String(achievement.goal));
        track.setAttribute("aria-valuenow",String(Math.min(achievement.progress,achievement.goal)));
        const fill=document.createElement("div");
        fill.className="achievement-progress-fill";
        fill.style.width=Math.min(100,achievement.progress/achievement.goal*100)+"%";
        track.appendChild(fill);
        card.appendChild(track);
        list.appendChild(card);
    });
}

function getAchievementProgress(character){
    const data=character || player;
    const statistics=data.statistics || {};
    const lifetimeKills=Number.isFinite(data.kills) ? Math.max(0,Math.floor(data.kills)) : 0;
    const realmPoints=Number.isFinite(data.rp) ? Math.max(0,Math.floor(data.rp)) : 0;
    const realmRank=getRealmRank(data);
    const completedEliteRaids=eliteRaidBosses.filter(function(boss){
        return eliteRaidProgress[boss.id]===true;
    }).length;
    const achievements=[
        {id:"first-blood",name:"First Blood",description:"Defeat your first enemy.",progress:lifetimeKills,goal:1,titleId:"slayer"},
        {id:"veteran",name:"Veteran",description:"Defeat 1,000 enemies.",progress:lifetimeKills,goal:1000,titleId:"veteran"},
        {id:"champion-hunter",name:"Champion Hunter",description:"Defeat 25 Frontier raid bosses.",progress:Number.isFinite(statistics.bossKills) ? statistics.bossKills : 0,goal:25,titleId:"champion"},
        {id:"relic-master",name:"Relic Master",description:"Find 50 Artifacts.",progress:Number.isFinite(statistics.artifactsFound) ? statistics.artifactsFound : 0,goal:50,titleId:"relic-hunter"},
        {id:"realm-hero",name:"Realm Hero",description:"Earn 100,000 Realm Points.",progress:realmPoints,goal:100000,titleId:"realm-hero"},
        {id:"rr10",name:"RR10 Hero",description:"Reach Realm Rank 10.",progress:realmPoints,goal:9000,titleId:"rr10"},
        {id:"rr100",name:"RR100 Hero",description:"Reach the maximum Realm Rank.",progress:realmRank,goal:maxRealmRank,titleId:"rr100"},
        {id:"master-of-frontiers",name:"Master of the Frontiers",description:"Reach Mastery 346 and unlock every Frontier zone.",progress:Number.isSafeInteger(data.mastery) ? data.mastery : 0,goal:zones.length-levelZoneCount,titleId:"master-of-frontiers"},
        {id:"all-zones-complete",name:"Master of Every Frontier",description:"Complete all 446 zones across your account.",progress:getZoneCompletionCount(),goal:zones.length,ultimate:true},
        {id:"elite-raids",name:"Realm's Greatest",description:"Defeat all five endgame elite bosses with your eight-character Epic-geared team.",progress:completedEliteRaids,goal:eliteRaidBosses.length,titleId:"elite-raider",ultimate:true}
    ];
    const zoneKills=data.zoneKills && typeof data.zoneKills==="object" ? data.zoneKills : {};
    const zoneAchievements=zones.map(function(zone){
        return {
            id:"zone-"+zone.id,
            name:zone.name+" Pathfinder",
            description:"Defeat "+zoneQuestKillGoal+" enemies in "+zone.name+".",
            progress:Number.isSafeInteger(zoneKills[zone.id]) ? zoneKills[zone.id] : 0,
            goal:zoneQuestKillGoal,
            titleId:null,
            zone:zone
        };
    });

    return achievements.concat(zoneAchievements);
}

function getUnlockedTitles(character){
    const data=character || player;
    const achievements=getAchievementProgress(data);
    const completed=new Set(achievements.filter(function(achievement){
        return achievement.progress>=achievement.goal;
    }).map(function(achievement){
        return achievement.id;
    }));
    const titles=[
        {id:"slayer",label:"the Slayer",achievementId:"first-blood"},
        {id:"veteran",label:"the Veteran",achievementId:"veteran"},
        {id:"champion",label:"the Champion",achievementId:"champion-hunter"},
        {id:"relic-hunter",label:"the Relic Hunter",achievementId:"relic-master"},
        {id:"realm-hero",label:"the Realm Hero",achievementId:"realm-hero"},
        {id:"rr10",label:"RR10 Hero of "+(data.realm || "your realm"),achievementId:"rr10"},
        {id:"rr100",label:"RR100 Hero of "+(data.realm || "your realm"),achievementId:"rr100"},
        {id:"master-of-frontiers",label:"the Master of the Frontiers",achievementId:"master-of-frontiers"},
        {id:"elite-raider",label:"the Realm's Greatest",achievementId:"elite-raids"}
    ];

    const characterTitles=titles.filter(function(title){
        return completed.has(title.achievementId);
    });
    const accountTitles=Object.keys(accountProgress.collections.titles).map(function(key){
        return {id:"account-"+key,label:accountProgress.collections.titles[key]};
    }).filter(function(title){
        return typeof title.label==="string";
    });
    return characterTitles.concat(accountTitles);
}

function setEquippedTitle(titleId){
    if(!player.name){
        document.getElementById("titleStatus").textContent="Create or load a character first.";
        return;
    }
    if(titleId && !getUnlockedTitles(player).some(function(title){
        return title.id===titleId;
    })){
        document.getElementById("titleStatus").textContent="That title has not been unlocked.";
        renderAchievements();
        return;
    }

    player.titleId=titleId;
    document.getElementById("titleStatus").textContent=titleId
        ? "Title equipped."
        : "Title removed.";
    saveImportantProgress();
    updateUI();
}

function getDiscordWebhookUrl(){
    const value=document.getElementById("discordWebhookInput").value.trim();
    if(!value){
        throw new Error("Enter a Discord webhook URL first.");
    }

    let webhook;
    try{
        webhook=new URL(value);
    }catch(error){
        throw new Error("Enter a valid Discord webhook URL.");
    }

    const allowedHosts=["discord.com","canary.discord.com","ptb.discord.com"];
    if(webhook.protocol!=="https:"
        || allowedHosts.indexOf(webhook.hostname)===-1
        || !/^\/api\/webhooks\/\d+\/[^/]+\/?$/.test(webhook.pathname)){
        throw new Error("Enter a valid HTTPS Discord webhook URL.");
    }
    return webhook.toString();
}

async function postDiscordWebhookMessage(webhookUrl,content){
    const response=await fetch(webhookUrl,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
            content:content,
            allowed_mentions:{parse:[]}
        })
    });
    if(!response.ok){
        throw new Error("Discord returned HTTP "+response.status+".");
    }
}

function testDiscordWebhook(){
    let webhookUrl;
    try{
        webhookUrl=getDiscordWebhookUrl();
    }catch(error){
        setDiscordStatus(error.message,true);
        return;
    }

    const button=document.getElementById("discordTestButton");
    button.disabled=true;
    setDiscordStatus("Sending a Discord connection test...");
    postDiscordWebhookMessage(
        webhookUrl,
        "Idle Eden test: achievement announcements are connected."
    ).then(function(){
        setDiscordStatus("Discord connection verified. Newly unlocked achievements will be announced.");
    }).catch(function(error){
        setDiscordStatus("Discord connection test failed: "+error.message,true);
        console.error("Discord webhook test failed.",error);
    }).finally(function(){
        button.disabled=false;
    });
}

function sendDiscordAchievement(playerName,achievement){
    let webhookUrl;
    try{
        webhookUrl=getDiscordWebhookUrl();
    }catch(error){
        setDiscordStatus(error.message,true);
        return;
    }

    const safePlayerName=String(playerName || "A player")
        .replace(/[\u0000-\u001f\u007f]/g,"")
        .replace(/@/g,"@\u200b")
        .replace(/\s+/g," ")
        .trim()
        .slice(0,60);
    const safeAchievementName=String(achievement.name)
        .replace(/[\u0000-\u001f\u007f]/g,"")
        .replace(/@/g,"@\u200b")
        .replace(/\s+/g," ")
        .trim()
        .slice(0,100);

    setDiscordStatus("Sending "+safeAchievementName+" to Discord...");
    postDiscordWebhookMessage(
        webhookUrl,
        "🏆 "+safePlayerName+" unlocked achievement: "+safeAchievementName
    ).then(function(){
        setDiscordStatus(safeAchievementName+" was announced to Discord.");
    }).catch(function(error){
        setDiscordStatus(
            "Discord achievement notification failed: "+error.message,
            true
        );
        console.error("Discord achievement notification failed.",error);
    });
}


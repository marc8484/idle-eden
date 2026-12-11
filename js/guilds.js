const defaultGuildId="currently-online";
const defaultGuildName="Currently Online";

// Online guild when joined, otherwise the local default guild for any character.
function currentGuildId(){
    return activeGuildId || (player.name ? defaultGuildId : "");
}

function currentGuildName(){
    const guildId=currentGuildId();
    if(guildId===defaultGuildId) return defaultGuildName;
    return availableGuilds[guildId] ? availableGuilds[guildId].name : "Guild";
}

function renderGuildProgression(){
    const guildId=currentGuildId() || accountProgress.lastGuildId;
    let progress=accountProgress.guilds[guildId];
    if(currentGuildId()){
        progress=ensureGuildProgress(currentGuildId(),currentGuildName());
    }
    const joined=Boolean(currentGuildId());
    const summary=document.getElementById("guildProgressSummary");
    const contributionButton=document.getElementById("guildContributeButton");
    contributionButton.disabled=!joined || !player.name;
    if(!progress){
        summary.textContent="Guild progression is account-local and is not shared with other guild members. Join a guild and contribute resources to begin.";
        document.getElementById("guildProgressText").textContent="";
        document.getElementById("guildAchievementList").textContent="";
        setMetaProgress("guildProgressBar","guildProgress",0,1);
        return;
    }
    summary.textContent=progress.name+" · Guild Level "+progress.level
        +(currentGuildId()===defaultGuildId
            ? " · Default guild for every character on this account."
        : joined
            ? " · Local to this account; not shared with other guild members."
            : " · Saved guild record for this account; rejoin to contribute.");
    const required=guildLevelRequirement(progress.level);
    document.getElementById("guildProgressText").textContent=progress.level>=50
        ? "Maximum Guild Level reached. "+progress.xp.toLocaleString()+" XP banked."
        : progress.xp.toLocaleString()+" / "+required.toLocaleString()+" Guild XP";
    setMetaProgress(
        "guildProgressBar",
        "guildProgress",
        progress.level>=50 ? 1 : progress.xp,
        progress.level>=50 ? 1 : required
    );
    const contributionTotal=Object.keys(progress.contributions).reduce(function(total,resource){
        return total+progress.contributions[resource];
    },0);
    const achievements=[
        {name:"Frontier Muster",earned:progress.kills>=100,progress:progress.kills+" / 100 kills"},
        {name:"Well Supplied",earned:contributionTotal>=100,progress:contributionTotal+" / 100 resources"},
        {name:"Guild Standard",earned:progress.level>=5,progress:"Level "+progress.level+" / 5"},
        {name:"Realm Veterans",earned:progress.kills>=1000,progress:progress.kills+" / 1,000 kills"}
    ];
    const list=document.getElementById("guildAchievementList");
    const renderKey=JSON.stringify([progress.level,progress.xp,progress.kills,
        progress.contributions,joined]);
    if(list.dataset.renderKey===renderKey){
        return;
    }
    list.dataset.renderKey=renderKey;
    list.textContent="";
    achievements.forEach(function(achievement){
        const item=document.createElement("div");
        item.className="guild-achievement"+(achievement.earned ? " is-earned" : "");
        const name=document.createElement("strong");
        name.textContent=(achievement.earned ? "✓ " : "")+achievement.name;
        const details=document.createElement("span");
        details.textContent=achievement.progress;
        item.append(name,details);
        list.appendChild(item);
    });
}

function renderGuildDirectory(snapshot){

    const list=document.getElementById("guildDirectory");
    const entries=snapshot.exists() && snapshot.val() && typeof snapshot.val()==="object"
        ? Object.entries(snapshot.val()).filter(function(entry){
            return entry[1] && typeof entry[1]==="object" && typeof entry[1].name==="string";
        })
        : [];
    availableGuilds={};
    list.textContent="";

    entries.sort(function(a,b){
        return Number(b[1].createdAt || 0)-Number(a[1].createdAt || 0);
    });

    if(entries.length===0){
        const emptyMessage=document.createElement("p");
        emptyMessage.className="stat";
        emptyMessage.textContent="No guilds yet. Create one to get started.";
        list.appendChild(emptyMessage);
        setGuildStatus("Guild list is live. Create the first guild or join one when it appears.");
        return;
    }

    entries.forEach(function(entry){
        const guildId=entry[0];
        const guild=entry[1];
        availableGuilds[guildId]=guild;

        const item=document.createElement("article");
        item.className="guild-entry";
        item.setAttribute("role","listitem");

        const details=document.createElement("div");
        details.className="guild-entry-name";
        const name=document.createElement("strong");
        name.textContent=guild.name;
        const owner=document.createElement("div");
        owner.className="guild-entry-owner";
        owner.textContent="Created by "+(typeof guild.ownerName==="string" ? guild.ownerName : "a player");
        details.append(name,owner);

        const joinButton=document.createElement("button");
        joinButton.type="button";
        joinButton.dataset.guildId=guildId;
        joinButton.textContent=guildId===activeGuildId ? "Open Chat" : "Join Guild";
        joinButton.addEventListener("click",function(){
            openGuild(guildId);
        });

        item.append(details,joinButton);
        list.appendChild(item);
    });
    if(!activeGuildId){
        setGuildStatus("Guild list is live. Join a guild to open its chat.");
    }
    renderObserverDashboard();
}

function contributeGuildResources(){
    const resource=document.getElementById("guildContributionResource").value;
    const amount=Number(document.getElementById("guildContributionAmount").value);
    const status=document.getElementById("guildContributionStatus");
    if(!player.name || !currentGuildId()){
        status.textContent="Join a guild and select a character before contributing.";
        return;
    }
    if(resourceKeys.indexOf(resource)===-1 || !Number.isSafeInteger(amount)
        || amount<1 || amount>1000){
        status.textContent="Choose a resource and an amount from 1 to 1,000.";
        return;
    }
    if(player.resources[resource]<amount){
        status.textContent="You only have "+player.resources[resource].toLocaleString()
            +" "+resourceLabels[resource]+".";
        return;
    }
    const progress=ensureGuildProgress(currentGuildId(),currentGuildName());
    player.resources[resource]-=amount;
    recordJourneyEvent("guildContributions",amount);
    progress.contributions[resource]=(progress.contributions[resource] || 0)+amount;
    addGuildExperience(amount*2);
    const standing=Math.max(1,Math.floor(Math.sqrt(amount)));
    awardRealmStanding(player.realm,standing);
    status.textContent="Contributed "+amount.toLocaleString()+" "
        +resourceLabels[resource]+" to "+progress.name
        +". +"+standing+" Standing. Guild progression is only saved to this account.";
    updateUI();
    saveImportantProgress();
}

function guildLevelRequirement(level){
    return 100+Math.max(0,level-1)*75;
}

function ensureGuildProgress(guildId,guildName){
    if(!guildId){
        return null;
    }
    let progress=accountProgress.guilds[guildId];
    if(!progress){
        progress={
            name:guildName || "Guild",
            level:1,
            xp:0,
            kills:0,
            contributions:{ore:0,herbs:0,wood:0,gems:0,potions:0}
        };
        accountProgress.guilds[guildId]=progress;
    }else if(guildName && guildName!=="Guild"){
        progress.name=guildName.slice(0,80);
    }
    accountProgress.lastGuildId=guildId;
    return progress;
}

function activeGuildProgress(){
    return accountProgress.guilds[activeGuildId] || null;
}

function addGuildExperience(amount){
    const guildId=currentGuildId();
    if(!guildId || !Number.isSafeInteger(amount) || amount<=0){
        return;
    }
    const progress=ensureGuildProgress(guildId,currentGuildName());
    progress.xp+=amount;
    while(progress.level<50 && progress.xp>=guildLevelRequirement(progress.level)){
        progress.xp-=guildLevelRequirement(progress.level);
        progress.level++;
        const cosmeticKey="guild-banner-"+guildId+"-"+progress.level;
        if(progress.level===3 || progress.level===5 || progress.level===10){
            accountProgress.collections.cosmetics[cosmeticKey]=
                progress.name+" Banner · Guild Level "+progress.level;
        }
        addLog(progress.name+" reached Guild Level "+progress.level+".");
    }
}

function recordGuildActivity(type,amount){
    if(!currentGuildId()){
        return;
    }
    const progress=ensureGuildProgress(currentGuildId(),currentGuildName());
    if(type==="kills"){
        progress.kills+=amount;
    }
    addGuildExperience(type==="kills" ? Math.max(1,amount) : 1);
}

function getGuildDisplayName(){

    return firebaseUser && typeof firebaseUser.displayName==="string"
        ? firebaseUser.displayName.trim()
        : "";
}

function stopGuildMessagesListener(){

    if(guildMessagesUnsubscribe){
        guildMessagesUnsubscribe();
        guildMessagesUnsubscribe=null;
    }
}

function resetActiveGuild(){

    stopGuildMessagesListener();
    activeGuildId="";
    document.getElementById("guildChatPanel").hidden=true;
    document.getElementById("guildMessages").textContent="";
    updateGuildDirectoryButtons();
    updateGuildControls();
    renderGuildProgression();
}

function clearGuildListeners(){

    if(guildDirectoryUnsubscribe){
        guildDirectoryUnsubscribe();
        guildDirectoryUnsubscribe=null;
    }
    resetActiveGuild();
}

async function openGuild(guildId,guildData){

    const guild=guildData || availableGuilds[guildId];
    const displayName=getGuildDisplayName();
    if(!firebaseUser || !firebaseModules || !guild){
        setGuildStatus("This guild is no longer available. Refresh the list and try again.",true);
        return false;
    }
    if(!displayName){
        setGuildStatus("Your Google profile needs a display name before you can join a guild.",true);
        return false;
    }

    try{
        if(activeGuildId!==guildId){
            const memberReference=firebaseModules.ref(
                firebaseDatabase,
                "guilds/"+guildId+"/members/"+firebaseUser.uid
            );
            await firebaseModules.set(memberReference,{
                displayName:displayName,
                joinedAt:firebaseModules.serverTimestamp()
            });
        }

        stopGuildMessagesListener();
        activeGuildId=guildId;
        ensureGuildProgress(guildId,guild.name);
        document.getElementById("guildChatTitle").textContent=guild.name+" Chat";
        document.getElementById("guildChatPanel").hidden=false;
        document.getElementById("guildMessages").textContent="Loading messages...";
        updateGuildDirectoryButtons();
        updateGuildControls();
        renderGuildProgression();

        const messagesQuery=firebaseModules.query(
            firebaseModules.ref(firebaseDatabase,"guilds/"+guildId+"/messages"),
            firebaseModules.orderByChild("sentAt"),
            firebaseModules.limitToLast(50)
        );
        guildMessagesUnsubscribe=firebaseModules.onValue(
            messagesQuery,
            renderGuildMessages,
            function(error){
                setGuildStatus("Guild chat failed: "+error.message,true);
                console.error("Firebase guild chat listener failed.",error);
            }
        );
        setGuildStatus("Joined "+guild.name+". Chat updates live.");
        recordJourneyEvent("guildJoined",1);
        saveGame();
        publishStreamEvent("guild","Guild activity: joined "+guild.name+".","guilds");
        return true;
    }catch(error){
        setGuildStatus("Could not join guild: "+error.message,true);
        console.error("Firebase guild join failed.",error);
        return false;
    }
}

async function createGuild(event){

    event.preventDefault();
    const input=document.getElementById("guildNameInput");
    const name=input.value.trim();
    const ownerName=getGuildDisplayName();
    if(name.length<3 || name.length>32){
        setGuildStatus("Guild names must be between 3 and 32 characters.",true);
        return;
    }
    if(!firebaseUser || !firebaseModules || !ownerName){
        setGuildStatus("Sign in with a Google profile that has a display name to create a guild.",true);
        return;
    }

    const createButton=document.getElementById("guildCreateButton");
    createButton.disabled=true;
    setGuildStatus("Creating "+name+"...");
    try{
        const guildReference=firebaseModules.push(
            firebaseModules.ref(firebaseDatabase,"guildDirectory")
        );
        const guild={
            name:name,
            ownerUid:firebaseUser.uid,
            ownerName:ownerName,
            createdAt:firebaseModules.serverTimestamp()
        };
        await firebaseModules.set(guildReference,guild);
        const joined=await openGuild(guildReference.key,guild);
        if(joined){
            input.value="";
            setGuildStatus("Created "+name+". Guild chat is live.");
        }else{
            setGuildStatus("Guild created, but joining failed. Select it from the list to retry.",true);
        }
    }catch(error){
        setGuildStatus("Guild creation failed: "+error.message,true);
        console.error("Firebase guild creation failed.",error);
    }finally{
        updateGuildControls();
    }
}

async function sendGuildMessage(event){

    event.preventDefault();
    const input=document.getElementById("guildMessageInput");
    const text=input.value.trim();
    const displayName=getGuildDisplayName();
    if(!firebaseUser || !firebaseModules || !activeGuildId || !displayName){
        setGuildStatus("Join a guild and sign in before sending messages.",true);
        return;
    }
    if(!text || text.length>280){
        setGuildStatus("Messages must be between 1 and 280 characters.",true);
        return;
    }

    const sendButton=document.getElementById("guildSendButton");
    sendButton.disabled=true;
    try{
        const messageReference=firebaseModules.push(
            firebaseModules.ref(firebaseDatabase,"guilds/"+activeGuildId+"/messages")
        );
        await firebaseModules.set(messageReference,{
            uid:firebaseUser.uid,
            author:displayName,
            text:text,
            sentAt:firebaseModules.serverTimestamp()
        });
        input.value="";
        setGuildStatus("Message sent.");
    }catch(error){
        setGuildStatus("Message could not be sent: "+error.message,true);
        console.error("Firebase guild message failed.",error);
    }finally{
        updateGuildControls();
    }
}

async function leaveGuild(){

    if(!firebaseUser || !firebaseModules || !activeGuildId) return;
    const guildId=activeGuildId;
    const guildName=availableGuilds[guildId] ? availableGuilds[guildId].name : "the guild";
    document.getElementById("guildLeaveButton").disabled=true;
    try{
        await firebaseModules.remove(firebaseModules.ref(
            firebaseDatabase,
            "guilds/"+guildId+"/members/"+firebaseUser.uid
        ));
        resetActiveGuild();
        setGuildStatus("You left "+guildName+".");
    }catch(error){
        setGuildStatus("Could not leave guild: "+error.message,true);
        console.error("Firebase guild leave failed.",error);
    }finally{
        updateGuildControls();
    }
}

function startGuildDirectoryListener(){

    try{
        const directoryQuery=firebaseModules.query(
            firebaseModules.ref(firebaseDatabase,"guildDirectory"),
            firebaseModules.orderByChild("createdAt"),
            firebaseModules.limitToLast(50)
        );
        guildDirectoryUnsubscribe=firebaseModules.onValue(
            directoryQuery,
            renderGuildDirectory,
            function(error){
                setGuildStatus("Guild list failed: "+error.message,true);
                console.error("Firebase guild directory listener failed.",error);
            }
        );
    }catch(error){
        setGuildStatus("Guild list failed: "+error.message,true);
        console.error("Firebase guild directory listener failed.",error);
    }
}


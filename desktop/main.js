const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const path = require("path");

const GAME_URL = "https://marc8484.github.io/idle-eden/";
const LOGIN_URL = GAME_URL + "desktop-login.html";
const PROTOCOL = "idleeden";

let mainWindow = null;
let pendingAuth = null;
let rendererReady = false;

if (process.defaultApp && process.argv.length >= 2) {
    app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]);
} else {
    app.setAsDefaultProtocolClient(PROTOCOL);
}

function deliverAuth() {
    if (!pendingAuth || !mainWindow || !rendererReady) return;
    mainWindow.webContents.send("auth-credential", pendingAuth);
    pendingAuth = null;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
}

function handleProtocolUrl(url) {
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== PROTOCOL + ":" || parsed.hostname !== "auth") return;
        const idToken = parsed.searchParams.get("idToken");
        const accessToken = parsed.searchParams.get("accessToken");
        if (!idToken && !accessToken) return;
        pendingAuth = { idToken, accessToken };
        deliverAuth();
    } catch (error) {
        console.error("Ignored invalid sign-in link.", error);
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 360,
        minHeight: 520,
        backgroundColor: "#1c1f1d",
        title: "Idle Eden",
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });
    Menu.setApplicationMenu(null);

    const contents = mainWindow.webContents;
    contents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith("https://")) shell.openExternal(url);
        return { action: "deny" };
    });
    contents.on("will-navigate", (event, url) => {
        if (!url.startsWith(GAME_URL) && !url.startsWith("file:")) {
            event.preventDefault();
            if (url.startsWith("https://")) shell.openExternal(url);
        }
    });
    contents.on("did-start-loading", () => {
        rendererReady = false;
    });
    contents.on("did-fail-load", (event, errorCode, description, validatedUrl, isMainFrame) => {
        if (isMainFrame && errorCode !== -3 && validatedUrl.startsWith("https:")) {
            mainWindow.loadFile(path.join(__dirname, "offline.html"));
        }
    });
    mainWindow.on("closed", () => {
        mainWindow = null;
    });
    mainWindow.loadURL(GAME_URL);
}

ipcMain.handle("open-sign-in", () => shell.openExternal(LOGIN_URL));
ipcMain.on("auth-listener-ready", () => {
    rendererReady = true;
    deliverAuth();
});

if (!app.requestSingleInstanceLock()) {
    app.quit();
} else {
    app.on("second-instance", (event, commandLine) => {
        const link = commandLine.find((arg) => arg.startsWith(PROTOCOL + "://"));
        if (link) handleProtocolUrl(link);
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.focus();
        }
    });
    app.on("open-url", (event, url) => {
        event.preventDefault();
        handleProtocolUrl(url);
    });
    app.whenReady().then(() => {
        createWindow();
        const link = process.argv.find((arg) => arg.startsWith(PROTOCOL + "://"));
        if (link) handleProtocolUrl(link);
    });
    app.on("window-all-closed", () => app.quit());
}

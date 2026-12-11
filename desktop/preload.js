const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("idleEdenDesktop", {
    isDesktop: true,
    openSignIn: () => ipcRenderer.invoke("open-sign-in"),
    onAuthCredential: (callback) => {
        ipcRenderer.on("auth-credential", (event, credential) => callback(credential));
        ipcRenderer.send("auth-listener-ready");
    }
});

const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('trackerAPI', {
  load: () => ipcRenderer.invoke('tracker:load'),
  saveEntry: (itemId, patch) => ipcRenderer.invoke('tracker:saveEntry', { itemId, patch }),
  savePreferences: (patch) => ipcRenderer.invoke('tracker:savePreferences', patch),
  switchProfile: (profileId, askProfileOnStartup) =>
    ipcRenderer.invoke('tracker:switchProfile', { profileId, askProfileOnStartup }),
  createProfile: (name, lifepath) =>
    ipcRenderer.invoke('tracker:createProfile', { name, lifepath }),
  deleteProfile: (profileId) => ipcRenderer.invoke('tracker:deleteProfile', { profileId }),
  updateProfileMeta: (profileId, patch) =>
    ipcRenderer.invoke('tracker:updateProfileMeta', { profileId, patch }),
  pickPicture: (itemId) => ipcRenderer.invoke('tracker:pickPicture', { itemId }),
  savePictureFromPath: (itemId, filePath) =>
    ipcRenderer.invoke('tracker:savePictureFromPath', { itemId, filePath }),
  savePictureFromBuffer: (itemId, bytes, mimeType) =>
    ipcRenderer.invoke('tracker:savePictureFromBuffer', { itemId, bytes, mimeType }),
  removePicture: (itemId) => ipcRenderer.invoke('tracker:removePicture', { itemId }),
  exportBackup: () => ipcRenderer.invoke('tracker:exportBackup'),
  importBackup: () => ipcRenderer.invoke('tracker:importBackup'),
  openDataFolder: () => ipcRenderer.invoke('tracker:openDataFolder'),
  updatePin: (pinId, patch) => ipcRenderer.invoke('tracker:updatePin', { pinId, patch }),
  updateNcpdScan: (scanId, patch) => ipcRenderer.invoke('tracker:updateNcpdScan', { scanId, patch }),
  getPathForFile: (file) => webUtils.getPathForFile(file)
});

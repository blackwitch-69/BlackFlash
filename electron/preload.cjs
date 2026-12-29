const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('__BLACKFLASH_OFFLINE__', true);

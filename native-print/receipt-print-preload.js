'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('medilabReceiptPrint',Object.freeze({
 printers:()=>ipcRenderer.invoke('mlx:receiptPrinters'),
 print:options=>ipcRenderer.invoke('mlx:receiptDirectPrint',options)
}));

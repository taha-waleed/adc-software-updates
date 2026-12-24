'use strict';
// Start an isolated Electron session with the packaged preload, real UI and
// synthetic identity. There is no network access, real restart or live patient data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {fixture,root,pack}=require('./qa.cjs'),{modify,parse,read}=require('./patch.cjs');
const {_electron}=require('playwright');
const patched=parse(modify(pack(fixture('repair'))));
fs.writeFileSync(path.join(root,'bridge.js'),read(patched,'preload.js'));
const main=read(patched,'main.js').toString();
const install=main.slice(main.indexOf('// MLX_IN_APP_UPDATE'),main.indexOf('async function rollbackUi'));
fs.writeFileSync(path.join(root,'shell.cjs'),`const {app:host,ipcMain,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=__dirname;host.setPath('userData',path.join(root,'profile'));
let win,isAuthenticated=false,finished=false,downloads=0;
const version='10.4.34',bytes=Buffer.from('<html>medilabx10_html_v1 adcWelcome</html>');
function digest(x){return crypto.createHash('sha256').update(x).digest('hex')}
const safeHtmlUrl=u=>u==='local-test',checkOnline=async()=>({ok:true,available:true,version,htmlUrl:'local-test',sha256:digest(bytes),notes:['Test release']});
async function remote(){downloads++; await new Promise(r=>setTimeout(r,1350));return bytes}
async function saveMigrationSnapshot(){let file=path.join(root,'mock-backup.json');fs.writeFileSync(file,'{}');return file}
function config(){return {uiVersion:'10.4.32',uiSha256:'test'}}
const app={relaunch(){},exit(){finished=true}},save=()=>{};
${install}
global.testState=()=>({downloads,finished,isAuthenticated});
ipcMain.handle('mlx:installOnline',installOnline);ipcMain.handle('mlx:checkOnline',checkOnline);
ipcMain.handle('mlx:windowAuthenticated',()=>{isAuthenticated=true;return {ok:true}});
for(const name of ['windowReadyForLogin','updateSuccessNotice','updateSource','geminiStatus','windowLoggedOut','windowMinimize','windowToggleMaximize','windowClose'])ipcMain.handle('mlx:'+name,()=>({ok:true}));
host.on('window-all-closed',()=>{});
host.whenReady().then(()=>{
 win=new BrowserWindow({width:1366,height:800,show:true,webPreferences:{preload:path.join(root,'bridge.js'),sandbox:true,nodeIntegration:false,contextIsolation:true,webSecurity:true}});
 win.webContents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_,done)=>done({cancel:true}));
 win.loadFile(path.join(root,'screen.html'),{query:{medilabDesktop:'1'}});
});
`);
async function exercise(file,old){
 fs.writeFileSync(path.join(root,'screen.html'),fs.readFileSync(file));
 const app=await _electron.launch({args:[path.join(root,'shell.cjs')],timeout:32000});
 try{
  const p=await app.firstWindow();p.setDefaultTimeout(10000);
  await p.waitForLoadState('domcontentloaded');await p.waitForTimeout(3560);
  await p.evaluate(()=>{
    db.users=[{name:'QA',username:'QA_TEST_ADMIN',password:'QA_TEST_ONLY',role:'admin'}];
    localStorage.setItem(KEY,JSON.stringify(db));window.ADCLoginTiles.refresh();
  });
  await p.locator('#adcUserTiles button').first().click();await p.fill('#loginPass','QA_TEST_ONLY');await p.press('#loginPass','Enter');
  await p.waitForSelector('#app.authenticated');await p.waitForTimeout(600);
  await p.click('#nav button[data-page=settings]');await p.click('#settings [data-px-key=updates]');
  await p.waitForSelector('#adc85UpdateNow');await p.waitForTimeout(300);
  const state=()=>app.evaluate(()=>global.testState());
  assert(!(await p.evaluate(()=>window.adcDesktop.installOnline())).ok);
  assert.deepEqual(await state(),{downloads:0,finished:false,isAuthenticated:true});
  await p.click('#adc85UpdateNow');await p.waitForTimeout(240);
  console.log('Clicked',file,await state(),await p.locator('#adc85UpdateMessage').textContent());
  assert(await p.locator(old?'dialog[open]':'#mx33-install[open]').isVisible());
  if(!old)assert.equal(await p.locator('#mx33-install').getAttribute('data-stage'),'download');
  await p.waitForTimeout(2010);assert.deepEqual(await state(),{downloads:1,finished:true,isAuthenticated:true});
  console.log('PASS single authenticated click, one download and progress with real Electron context isolation',file);
  }finally{
  // The live updater uses app.exit, not the interactive close handler for unsaved work.
  await app.evaluate(({BrowserWindow})=>{for(const w of BrowserWindow.getAllWindows())w.destroy()});
  await app.close()
 }
}
(async()=>{
 await exercise('medilabx-ui-10.4.32/MediLabX.html',true);
 await exercise('/tmp/MediLabX-10.4.33-QA.html',false);
})().finally(()=>fs.rmSync(root,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1});


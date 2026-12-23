'use strict';
// GitHub runner only. Any real print calls target a disposable local file port.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const exe=path.resolve(process.argv[2]),capture=process.argv[3];
const run=(device,type,input)=>cp.spawnSync(exe,[device,type],{input,timeout:15000,maxBuffer:2*1024*1024,windowsHide:true});
const read=async ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 assert.equal(process.env.GITHUB_ACTIONS,'true');
 assert.equal(run('--encode','test',Buffer.alloc(128*64)).status,1);
 assert.equal(run('--encode','patient',Buffer.alloc(256*64,255)).status,1);
 assert.equal(run('--encode','patient',Buffer.alloc(120*64-1,16)).status,1);
 assert.equal(run('Not a thermal device','patient',Buffer.alloc(120*64,16)).status,1);
 for(const [i,type] of ['test','patient','centre'].entries()){
  const fixture=path.resolve('proof','medilab28-'+type+'.bits');
  const input=fs.existsSync(fixture)?fs.readFileSync(fixture):Buffer.alloc([229,992,951][i]*64,16+i);
  const result=run('--encode',type,input);
  assert.equal(result.status,0,String(result.stderr));
  const job=result.stdout;
  assert.deepEqual([...job.subarray(0,5)],[27,64,27,97,1]);
  let pos=5;
  if(type==='test'){
   assert.equal(job.subarray(pos,pos+19).toString(),'POS-80 DIRECT TEST\n');pos+=19;
  }
  let y=0;
  while(y<input.length){
   const rows=Math.min(128,(input.length-y)/64);
   assert.deepEqual([...job.subarray(pos,pos+8)],[29,118,48,0,64,0,rows,0]);
   pos+=8;
   assert(job.subarray(pos,pos+rows*64).equals(input.subarray(y,y+rows*64)));
   y+=rows*64;pos+=rows*64;
  }
  assert.deepEqual([...job.subarray(pos)],[27,100,4,29,86,0]);
  console.log('PASS '+type+' bitmap encoded without changes, single feed and cut, '+input.length+' pixel bytes');
  if(capture) {
   assert.equal(path.basename(capture),'receipt-spool.prn');
   assert.equal(process.env.MLX_CI_CAPTURE,'POS-80');
   if(fs.existsSync(capture))fs.unlinkSync(capture);
   const sent=run('POS-80',type,input);
   assert.equal(sent.status,0,String(sent.stderr));
   assert.match(String(sent.stdout),/^QUEUED [0-9]+/);
   for(let j=0;j<80;j++){
    if(fs.existsSync(capture)&&fs.statSync(capture).size>=job.length)break;
    await read(200);
   }
   const spool=fs.readFileSync(capture);
   assert.equal(spool.length,job.length);
   assert(spool.equals(job));
   console.log('PASS Windows spooler captured identical bytes '+type+' '+String(sent.stdout).trim());
  }
 }
})().catch(e=>{console.error(e);process.exitCode=1});

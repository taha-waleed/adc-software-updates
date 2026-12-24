  await p.setViewportSize({width:1916,height:1088});
  await nav('reception');
  await p.evaluate(()=>document.fonts.ready);
  await snapshot('desk');
  await p.locator('#pName').fill('Ali Ilyas');
  await p.locator('#pAge').fill('35');
  await p.locator('#pGender').selectOption({label:'Male'});
  await p.locator('#testResults [data-add]').first().click();
  await p.locator('#selectedTests [data-price]').first().fill('6000');
  await p.locator('#selectedTests [data-price]').first().press('Tab');
  await p.locator('#discount').fill('500');await p.locator('#receivedAmount').fill('5000');
  await snapshot('sample');
  assert.match(await p.locator('#billBalance').innerText(),/500$/);
  assert.match(await p.locator('#billNet').innerText(),/5,?500$/);
  assert.equal(await p.locator('#mlx1011ReceptionRates').count(),1);
  await click('#mlx1011ReceptionRates');
  await click('#mlx108Rates [data-r108=close]');
  await click('#mlx32Profile');await snapshot('profile');await click('#adcCancelMyProfile');
  assert.equal(await p.locator('#pName').inputValue(),'Ali Ilyas');
  for(const [width,height] of [[990,700],[1280,720],[1366,768],[1536,824],[1600,900],[1916,1088]]){
    await p.setViewportSize({width,height});await p.waitForTimeout(150);
    const data=await p.evaluate(()=>{
      const one=s=>document.querySelector(s),r=s=>one(s).getBoundingClientRect(),cs=s=>getComputedStyle(one(s));
      const nav=[...one('#nav').querySelectorAll('button[data-page]:not(.active)')].filter(e=>e.offsetHeight);
      return {w:innerWidth,body:cs('.main').backgroundColor,panel:cs('#reception .panel').backgroundColor,active:cs('#nav button.active').backgroundColor,
        flat:nav.every(e=>{const s=getComputedStyle(e);return s.borderLeftWidth==='0px'&&s.backgroundColor==='rgba(0, 0, 0, 0)'}),
        save:r('#savePatient').bottom,fit:r('#savePatient').right<=innerWidth&&r('#savePatient').bottom<=innerHeight+1,
        form:r('#pName').width,amount:r('#receivedAmount').y===r('#discount').y,
        nav:one('.sidebar').scrollHeight-one('.sidebar').clientHeight,overflow:one('.main').scrollWidth-one('.main').clientWidth,
        test:r('#testResults').height,faces:document.fonts.check('14px "DM Sans"'),text:one('#mlx32Username').textContent};
    });
    console.log('DESK',JSON.stringify(data)); if([990,1280,1600].includes(width)) await snapshot('desk-'+width);
    assert(data.form>80&&data.test>20&&data.amount&&data.faces&&data.fit&&data.flat&&data.nav<3&&data.overflow<4,JSON.stringify(data));
    assert.equal(data.active,'rgb(44, 76, 113)');assert.equal(data.body,'rgb(243, 246, 250)');assert.equal(data.panel,'rgb(255, 255, 255)');
  }
  await p.setViewportSize({width:1366,height:800});
  const splash=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'no-preference'});
  await splash.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',body:source}):r.abort());
  await splash.goto(url,{waitUntil:'domcontentloaded'});await splash.waitForTimeout(1740);
  assert.equal(await splash.locator('#mlxSelectedStartup .mx33-ecg path').count(),2);
  const pulse=await splash.locator('#mlxSelectedStartup').evaluate(el=>({front:el.contains(document.elementFromPoint(innerWidth/2,innerHeight/2)),signals:el.getAnimations({subtree:true}).filter(x=>x.animationName==='mx33-signal').length}));
  await splash.screenshot({path:out+'pulse.png'});console.log('PULSE',pulse);
  assert(pulse.front&&pulse.signals===1);
  await splash.locator('#mlxSelectedStartup').waitFor({state:'detached',timeout:5000});
  assert(await splash.locator('#adcLoginPanel').isVisible());
  assert(await splash.locator('#adcWelcomeEmblem img').evaluate(el=>el.naturalWidth>0&&el.offsetWidth>0&&getComputedStyle(el).opacity==='1'));
  assert((await splash.locator('#adcLoginPanel h1').evaluate(el=>getComputedStyle(el).fontFamily)).startsWith('"DM Sans"'));
  await splash.screenshot({path:out+'login.png'});await splash.close();

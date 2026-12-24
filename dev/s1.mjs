import{srv,url,open}from'./shot.mjs';const[b,p]=await open(1200,700);await p.goto(url);await p.waitForFunction('window.ready',null,{timeout:60000});await p.evaluate('go(0,3)');await p.screenshot({path:'h.jpg',type:'jpeg',quality:85,timeout:60000});
for(const n of ['sky','land','sea']){await p.evaluate(`__E.home=false;__E.active=__E.worlds.${n};__E.active.diorama.visible=false;__E.snap=true;go(0,.1)`);await p.screenshot({path:n+'.jpg',type:'jpeg',quality:85,timeout:60000});}
await b.close();srv.close();

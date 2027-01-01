import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4199,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})

// What the fake Uno answers to each command. Anything else gets no reply.
const replies={
 '?':'GAZE6 READY\n',
 'R':'R 0 1222 1500 1778\nR 1 1410 0 2000\nR 2 2000 0 1000\nR 3 2000 0 1159\nR 4 1000 0 1814\nR 5 1222 1500 1778\n',
 'K':'123 ms Live 307 289 410 410 205 307\n',
 'N 1 0':'P 1 1410\n',
 'N 1 5':'P 1 1415\n',
 'MARK 1 0 1415':'MARKED 1 0 1415\n'
}

async function open(url,setup){
 const p=await browser.newPage({viewport:{width:1180,height:810}})
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>console.error(e.message))
 p.on('dialog',d=>d.accept())
 if(setup)await p.addInitScript(setup,{replies})
 await p.goto(url)
 return p
}

// Connects, calibrates lid 1 by one nudge, saves it, then disconnects.
async function session(p){
 await p.getByText('Connect',{exact:true}).click()
 await p.getByText('Disconnect').waitFor()
 assert((await p.evaluate(()=>window.sent)).every(x=>['?','K','R'].includes(x)))
 await p.locator('nav button').nth(1).click()
 await p.getByText('Start calibration').click()
 await p.getByText('+5',{exact:true}).click()
 await p.locator('h3').filter({hasText:'1415'}).waitFor()
 await p.locator('.mark').first().click()
 await p.getByText('Saved to Uno').waitFor()
 await p.getByText('Disconnect').click()
 await p.getByText('Disconnected. Auto can continue on the Uno.').waitFor()
 await p.getByText('Connect',{exact:true}).waitFor()
}

try{
 // Offline simulator
 const p=await open('http://127.0.0.1:4199')
 await p.waitForSelector('canvas')
 await p.waitForTimeout(1000)
 await p.screenshot({path:'dist/test-preview.png'})
 await p.getByText('+ Explode').click()
 for(let i=0;i<6;i++){
  await p.locator('nav button').nth(i).click()
  await p.getByText('Start calibration').click()
  await p.getByText('+5',{exact:true}).click()
  assert(await p.locator('.mark').first().isDisabled())
 }
 await p.locator('.back').click()
 await p.getByText('Auto',{exact:true}).click()
 await p.getByText('Manual',{exact:true}).click()
 await p.getByText('Hold to blink').click()
 await p.close()

 // Desktop shell: Rust commands behind window.__TAURI_INTERNALS__, port chosen from the header list
 const shell=await open('http://127.0.0.1:4199',({replies})=>{
  window.sent=[]
  window.__TAURI_INTERNALS__={invoke:async(cmd,arg)=>{
   if(cmd==='ports')return ['COM99']
   if(cmd!=='exchange')return
   let data=''
   for(const line of arg.lines){
    window.sent.push(line)
    data+=replies[line]??''
   }
   return data
  }}
 })
 await shell.locator('select').selectOption('COM99')
 await session(shell)
 await shell.close()

 // Browser: a fake Web Serial port that answers like the Uno
 const web=await open('http://127.0.0.1:4199',({replies})=>{
  window.sent=[]
  let push
  const port={
   open:async()=>{},
   close:async()=>{},
   setSignals:async()=>{},
   readable:new ReadableStream({start(c){push=s=>c.enqueue(new TextEncoder().encode(s))}}),
   writable:new WritableStream({write(chunk){
    for(const line of new TextDecoder().decode(chunk).split('\n').filter(Boolean)){
     window.sent.push(line)
     push(replies[line]??'')
    }
   }})
  }
  Object.defineProperty(navigator,'serial',{value:{requestPort:async()=>port}})
 })
 assert.equal(await web.locator('select').count(),0)
 await session(web)
 await web.close()

 // Browser without Web Serial, such as Firefox or Safari
 const plain=await open('http://127.0.0.1:4199',()=>{delete Navigator.prototype.serial})
 await plain.getByText('USB needs Chrome or Edge').waitFor()
 assert.equal(await plain.getByText('Connect',{exact:true}).count(),0)
 await plain.close()

 console.log('Simulator, desktop shell, Web Serial and unsupported-browser checks passed')
}finally{await browser.close();await server.close()}

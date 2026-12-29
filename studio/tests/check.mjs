import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4199,strictPort:true}})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1180,height:810}})
p.setDefaultTimeout(4500)
p.on('pageerror',e=>console.error(e.message))
await p.goto('http://127.0.0.1:4199')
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
await p.addInitScript(()=>{
 window.sent=[]
 window.__TAURI_INTERNALS__={invoke:async(cmd,arg)=>{
 if(cmd==='ports')return ['COM99']
 if(cmd!=='exchange')return
 let data=''
 for(const line of arg.lines){
 window.sent.push(line)
 if(line==='?')data+='GAZE6 READY\n'
 if(line==='R')data+='R 0 1222 1500 1778\nR 1 1410 0 2000\nR 2 2000 0 1000\nR 3 2000 0 1159\nR 4 1000 0 1814\nR 5 1222 1500 1778\n'
 if(line==='K')data+='123 ms Live 307 289 410 410 205 307\n'
 if(line==='N 1 0')data+='P 1 1410\n'
 if(line==='N 1 5')data+='P 1 1415\n'
 if(line==='MARK 1 0 1415')data+='MARKED 1 0 1415\n'
 }
 return data
 }}
})
await p.reload()
p.on('dialog',d=>d.accept())
await p.locator('select').selectOption('COM99')
await p.getByText('Connect',{exact:true}).click()
await p.getByText('Disconnect').waitFor()
assert((await p.evaluate(()=>window.sent)).every(x=>['?','K','R'].includes(x)))
await p.locator('nav button').nth(1).click()
await p.getByText('Start calibration').click()
await p.getByText('+5',{exact:true}).click()
await p.locator('h3').filter({hasText:'1415'}).waitFor()
await p.locator('.mark').first().click()
await p.getByText('Saved to Uno').waitFor()
console.log('Simulator and mock serial checks passed')
}finally{await browser.close();await server.close()}
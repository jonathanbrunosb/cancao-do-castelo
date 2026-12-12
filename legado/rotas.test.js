const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const code=fs.readFileSync('jogo/vale.js','utf8')
const graph=vm.runInNewContext(code+'\n;({route,paths,pathNodes,destinations})',{matchMedia:()=>({matches:false}),Image:class{}})
const {paths,pathNodes,destinations,route}=graph
assert.equal(new Set(destinations).size,7)
for(const x of destinations)assert.ok(pathNodes[x])
for(const a of pathNodes.keys())for(const b of pathNodes.keys()){
 const path=route(a,b)
 assert.equal(path[0],a)
 assert.equal(path.at(-1),b)
 assert.equal(new Set(path).size,path.length)
 for(let i=1;i<path.length;i++)assert.ok(paths.some(e=>e.includes(path[i])&&e.includes(path[i-1])))
}
console.log('100 trajetos válidos')

/* MDL RXN splitter. Order defined by the RXN header, not screen coordinates. */
(function(root){
function split(rxn){
if(typeof rxn!=="string"||rxn.length>1000000)throw Error("Reaction exceeds 1 MB");
const l=rxn.replace(/\r/g,"").split("\n");
if(!/^\$RXN(?: V3000)?\s*$/.test(l[0]))throw Error("Draw a reaction arrow with reactants and products");
let entries=[];
if(l[0].includes("V3000")){
let counts=l.find(x=>/^M  V30 COUNTS /.test(x));if(!counts)throw Error("Missing RXN counts");
let [nr,np,na=0]=counts.trim().split(/\s+/).slice(3).map(Number);
let role="",block=null;
for(const x of l){
let m=x.match(/^M  V30 BEGIN (REACTANT|PRODUCT|AGENT)$/);if(m){role=m[1].toLowerCase();continue}
if(/^M  V30 END (REACTANT|PRODUCT|AGENT)$/.test(x)){role="";continue}
if(x==="M  V30 BEGIN CTAB"){if(!role||block)throw Error("Invalid RXN CTAB");block=[x];continue}
if(block){block.push(x);if(x==="M  V30 END CTAB"){entries.push({role,mol:["ChemNotebook","  RXN","","  0  0  0  0  0  0  0  0  0  0999 V3000",...block,"M  END"].join("\n")+"\n"});block=null}}
}
if(block||entries.filter(x=>x.role==="reactant").length!==nr||entries.filter(x=>x.role==="product").length!==np||entries.filter(x=>x.role==="agent").length!==na)throw Error("RXN counts do not match");
}else{
let c=l[4]||"",nr=Number(c.slice(0,3)),np=Number(c.slice(3,6)),na=Number(c.slice(6,9))||0;
if(![nr,np,na].every(x=>Number.isInteger(x)&&x>=0))throw Error("Invalid RXN counts");
let parts=rxn.replace(/\r/g,"").split(/^\$MOL[ \t]*\n/m).slice(1);
if(parts.length!==nr+np+na)throw Error("RXN component count mismatch");
entries=parts.map((mol,i)=>({role:i<nr?"reactant":i<nr+np?"product":"agent",mol:mol.trimEnd()+"\n"}));
}
if(!entries.some(x=>x.role==="reactant")||!entries.some(x=>x.role==="product"))throw Error("Draw at least one reactant and one product on opposite sides of an arrow");
if(entries.length>30)throw Error("Maximum 30 reaction components");
return entries;
}
function reconcile(old, incoming, role){
let used=new Set();
return incoming.map((x,i)=>{let idx=old.findIndex((o,j)=>!used.has(j)&&o.key===x.key);let prior=idx>=0?old[idx]:null;if(idx>=0)used.add(idx);return {...x,name:prior?.name||x.formula||role+" "+(i+1),formula:prior?.formulaOverride??x.formula,mw:prior?.mwOverride??x.mw,formulaOverride:prior?.formulaOverride,mwOverride:prior?.mwOverride,mass:prior?.mass??"",coef:prior?.coef??1,purity:prior?.purity??100}});
}
root.ReactionTools={split,reconcile};
})(typeof window==="undefined"?globalThis:window);
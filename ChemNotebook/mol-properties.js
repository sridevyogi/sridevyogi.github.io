/* Local MOL parsing for conservative neutral conventional-valence estimates.
No network calls. Unsupported chemistry is retained as text but requires a verified formula. */
(function(root){
function parse(mol){
if(typeof mol!=="string"||mol.length>250000)throw Error("MOL file exceeds 250 KB");
const lines=mol.replace(/\r/g,"").split("\n"), atoms=[], bonds=[];
function atom(id,label){if(!/^[A-Z][a-z]?$/.test(label))throw Error("Alias/query atom: enter formula manually");if(atoms.some(a=>a.id===id))throw Error("Duplicate atom");atoms.push({id,label});}
function bond(a,b,order){if(![1,2,3].includes(order)||a===b)throw Error("Aromatic/coordination/query bond: verify formula manually");if(bonds.some(x=>(x.a===a&&x.b===b)||(x.a===b&&x.b===a)))throw Error("Duplicate bond");bonds.push({a,b,order:String(order)});}
if(lines[3]?.includes("V2000")){
const na=Number(lines[3].slice(0,3)), nb=Number(lines[3].slice(3,6));
if(!Number.isInteger(na)||!Number.isInteger(nb)||na<1||na>999||nb<0||lines.length<4+na+nb)throw Error("Invalid MOL counts");
for(let i=0;i<na;i++){let l=lines[4+i];if(l.length<42)throw Error("Truncated atom line");let iso=Number(l.slice(34,36)),charge=Number(l.slice(36,39)),h=Number(l.slice(42,45)),val=Number(l.slice(48,51));if(iso||charge||h||val)throw Error("Explicit isotope, charge, H count or valence: use manual formula");atom(i+1,l.slice(31,34).trim());}
for(let i=0;i<nb;i++){let l=lines[4+na+i];bond(Number(l.slice(0,3)),Number(l.slice(3,6)),Number(l.slice(6,9)));}
if(lines.slice(4+na+nb).some(l=>/^M  (CHG|ISO|RAD|ALS|RGP|APO|STY|SAL|SBL|SDT|SCD|SED)/.test(l)))throw Error("Special MOL properties: verify formula manually");
if(!lines.some(l=>l.trim()==="M  END"))throw Error("Missing M END");
}else if(lines[3]?.includes("V3000")){
let section="",na=null,nb=null;
for(const l of lines){if(!l.startsWith("M  V30 "))continue;let t=l.slice(7).trim().split(/\s+/);if(l.trim().endsWith("-"))throw Error("Continued V3000 line: use manual formula");
if(t[0]==="COUNTS"){na=Number(t[1]);nb=Number(t[2]);}
else if(t[0]==="BEGIN"){section=t[1];if(!["CTAB","ATOM","BOND","COLLECTION"].includes(section))throw Error("Special V3000 section");}
else if(t[0]==="END"){section="";}
else if(section==="ATOM"){if(t.length<6||t.slice(6).some(x=>!/^CFG=\d+$/.test(x)))throw Error("Special atom attributes: verify formula manually");atom(Number(t[0]),t[1]);}
else if(section==="BOND"){if(t.length<4||t.slice(4).some(x=>!/^CFG=\d+$/.test(x)))throw Error("Special bond attributes: verify formula manually");bond(Number(t[2]),Number(t[3]),Number(t[1]));}
}
if(na!==atoms.length||nb!==bonds.length||!na||!lines.some(l=>l.trim()==="M  END"))throw Error("Invalid V3000 counts");
}else throw Error("Paste a MOL V2000 or V3000 block");
if(atoms.some(a=>!Number.isInteger(a.id)||a.id<1)||bonds.some(b=>!atoms.some(a=>a.id===b.a)||!atoms.some(a=>a.id===b.b)))throw Error("Invalid atom references");
const cs=root.ChemProps.components({atoms,bonds});if(cs.length!==1)throw Error("Multiple fragments: verify full composition manually");
return root.ChemProps.component(cs[0]);
}
root.MolProps={parse};
})(typeof window==="undefined"?globalThis:window);
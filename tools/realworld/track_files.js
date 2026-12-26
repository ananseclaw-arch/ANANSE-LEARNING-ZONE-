// prints the pictures a stand-alone city needs for the race track (the cars are there already). Read from rw_track.js and race3d.js, so there is one list.
const fs=require("fs"),R=__dirname+"/../../",s=fs.readFileSync(R+"assets/realworld/rw_track.js","utf8"),g=fs.readFileSync(R+"race3d.js","utf8");
const F=JSON.parse(s.match(/const FILES=(\[\[.*?\]\]);/)[1]).map(f=>f[0]).filter(f=>f.startsWith("world/")).map(f=>"assets/"+f),not=JSON.parse(s.match(/const NOT=(\[.*?\])/)[1]);
const c=g.slice(g.indexOf("const GP_CIRCUITS=["));const ids=[...c.slice(0,c.indexOf("\n];")).matchAll(/^\s*\{id:"(\w+)"/gm)].map(m=>m[1]).filter(i=>!not.includes(i));
for(const f of F.concat(ids.map(i=>"assets/tracks/posters/"+i+".webp"))){if(!fs.existsSync(R+f))throw new Error("missing "+f);console.log(f);}

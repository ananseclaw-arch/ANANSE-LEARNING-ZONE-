// ktx.mjs - build/tiles/*.png -> assets/realworld/city/*.ktx2 (Basis ETC1S + mips). Run: node ktx.mjs [name...]
// *_n.png holds normal x,y in R,G: stored as RGB=x, A=y (ETC1S keeps those two slices apart), roughness comes from the shader.
import {encodeToKTX2} from "/Users/ananseclaw/staging/gfgp-cityreal-1223/npm/node_modules/ktx2-encoder/dist/node/index.js";
import fs from "fs";import {execFileSync} from "child_process";
const R="/Users/ananseclaw/staging/gfgp-cityreal-1223/",OUT=R+"gp-src/assets/realworld/city/",PY=R+"build/venv/bin/python";
const Q={};let names=process.argv.slice(2);if(!names.length)names=fs.readdirSync(R+"build/ktxin").filter(f=>f.endsWith(".png")).map(f=>f.slice(0,-4));
for(const n of names){const src=R+"build/ktxin/"+n+".png",raw=execFileSync(PY,["-c","import sys;from PIL import Image;im=Image.open(sys.argv[1]).convert('RGBA');sys.stdout.buffer.write(bytes([im.width&255,im.width>>8,im.height&255,im.height>>8])+im.tobytes())",src],{maxBuffer:1<<27});
 const w=raw[0]|raw[1]<<8,h=raw[2]|raw[3]<<8,data=new Uint8Array(raw.buffer,raw.byteOffset+4,w*h*4).slice(),nm=n.endsWith("_n");const t=Date.now();
 const o=await encodeToKTX2(new Uint8Array([1]),{isUASTC:false,generateMipmap:true,qualityLevel:nm?170:210,compressionLevel:2,isKTX2File:true,isPerceptual:!nm,isSetKTX2SRGBTransferFunc:!nm,imageDecoder:async()=>({data,width:w,height:h})});
 fs.writeFileSync(OUT+n+".ktx2",o);console.log(n,w+"x"+h,(o.length/1024|0)+" KB",Date.now()-t+"ms");}

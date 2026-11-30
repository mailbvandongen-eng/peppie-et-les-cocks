// node strip.cjs <uit.jpg> <in1> <in2> ... : zet kleurtexturen naast elkaar (128px) om ze te bekijken
const sharp=require('sharp');(async()=>{const [uit,...ins]=process.argv.slice(2);const t=await Promise.all(ins.map(f=>sharp(f).resize(200,200).toBuffer()));
await sharp({create:{width:200*t.length,height:200,channels:3,background:'#fff'}}).composite(t.map((b,i)=>({input:b,left:i*200,top:0}))).jpeg().toFile(uit)})();

// finished walking figures as the game paints them: 32 people x front / back / side x 4 steps
const fs=require('fs');module.exports=async p=>{await p.waitForTimeout(6000);const r=await p.evaluate(async()=>{
const T=window.__lt,of=['','f:','office:','foffice:','chef:','hoodie:','fhoodie:','student:','fstudent:','merchant:','police:','scout:','farmer:','fchef:','coat:','thai:','fthai:','rider:'],sh=['#d94f4f','#3f7fd0','#3fa66a','#e0b040','#8a5fc0','#f0f0f0'],pa=['#3a3f55','#5a4632','#2c5a7a','#6a6f7a'],ha=['black','brown','blonde','red','pink','blue'],sk=['warm','fair','light','brown','dark'];
const fr=['down0','down1','down2','up0','up1','left0','left1','left2'],out=[];
for(let n=0;n<32;n++){const o=of[n%of.length],lk={shirt:['red','blue','green','yellow','purple','white'][n%6],pants:['navy','brown','black','gray'][n%4],hair:ha[(n*5+1)%6],skin:sk[(n*3)%5],face:n%6};const row=[];if(n<of.length){for(const f of fr)T.charFrameT(o+f,lk);}out.push({o,lk,row})}await new Promise(r=>setTimeout(r,9000));for(const{o,lk,row}of out){
for(const f of fr){const c=T.charFrameT(o+f,lk);row.push(c?c.toDataURL('image/png'):null)}}return out});
fs.writeFileSync(process.env.GLT+'/people.json',JSON.stringify(r));console.log('TS people',r.length,r.filter(x=>x.row.some(y=>!y)).map(x=>x.o).join())};

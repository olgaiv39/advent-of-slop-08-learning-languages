import { archiveCopy as labels } from './content/archive-copy.ts';
import type { Language } from './content/copy.ts';
import type { reportSummary } from './archive.ts';

type Report=ReturnType<typeof reportSummary>;
async function image(url:string){
  const photo=new Image();
  photo.src=new URL(url,document.baseURI).href;
  await photo.decode();
  return photo;
}

export async function makeReport(data:Report,lang:Language):Promise<Blob>{
  const canvas=document.createElement('canvas');
  canvas.width=1440;canvas.height=1080;
  const context=canvas.getContext('2d');
  if(!context)throw new Error('Canvas unavailable');
  const c:CanvasRenderingContext2D=context;
  const label=(key:keyof typeof labels)=>labels[key][lang];
  function line(text:string,x:number,y:number,font:string,colour:string,max=1240){
    c.fillStyle=colour;c.font=font;c.fillText(text,x,y,max);
  }
  function words(text:string,x:number,y:number,width:number,lineHeight:number,colour:string,font:string){
    c.fillStyle=colour;c.font=font;
    let current='';
    for(const word of text.split(/\s+/)){
      const test=current?current+' '+word:word;
      if(current&&c.measureText(test).width>width){
        c.fillText(current,x,y);y+=lineHeight;current=word;
      }else current=test;
    }
    if(current)c.fillText(current,x,y,width);
  }
  const ivory='#f3e7d2', sand='#c99770', muted='#d4c4ae';
  c.fillStyle='#1b1715';c.fillRect(0,0,1440,1080);
  const photo=await image('./art/folio.webp').catch(()=>undefined);
  if(photo){
    const scale=1440/photo.width;
    const height=photo.height*scale, top=-height*.23;
    c.drawImage(photo,0,top,1440,height);
    const bottom=top+height;
    const fade=c.createLinearGradient(0,0,0,bottom);
    fade.addColorStop(0,'#1b17154d');fade.addColorStop(.38,'#1b17159c');
    fade.addColorStop(.84,'#1b1715');fade.addColorStop(1,'#1b1715');
    c.fillStyle=fade;c.fillRect(0,0,1440,Math.ceil(bottom));
  }
  c.strokeStyle='#ab8a635e';c.lineWidth=2;c.strokeRect(35,35,1370,1010);
  line(label('archive').toLocaleUpperCase(lang),84,116,'600 23px system-ui',ivory);
  line(label('fieldReport'),84,199,'62px Georgia, serif',ivory);
  line(label('challenge'),84,244,'italic 32px Georgia, serif',muted);
  c.beginPath();c.moveTo(84,309);c.lineTo(1356,309);c.stroke();
  const values=[
    ['familiar',data.familiar,data.terms],
    ['comprehension',data.comprehension.correct,data.comprehension.total],
    ['cultureScore',data.interpretation.correct,data.interpretation.total],
  ] as const;
  values.forEach(([key,actual,total],i)=>{
    const y=380+i*109;
    line(`${actual} / ${total}`,84,y,'46px Georgia, serif',sand,230);
    line(label(key),350,y,'28px system-ui',ivory,1006);
    c.beginPath();c.moveTo(84,y+43);c.lineTo(1356,y+43);c.stroke();
  });
  line(label('revisit'),84,728,'36px Georgia, serif',ivory);
  words(data.topics.length?data.topics.map(item=>item.spelling).join('  ·  '):label('noRevisit'),
    84,775,1260,41,muted,'28px system-ui');
  words(label('reportScope'),84,938,1240,34,muted,'24px system-ui');
  const canonical=document.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content;
  const page=new URL(canonical||document.baseURI,document.baseURI);page.hash='';page.search='';
  line(page.host+page.pathname,84,1003,'20px system-ui',sand);
  return new Promise((ok,fail)=>canvas.toBlob(blob=>blob?ok(blob):fail(new Error('PNG unavailable')),'image/png'));
}

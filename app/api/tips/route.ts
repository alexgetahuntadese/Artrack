import {NextResponse} from 'next/server';
import {persistTip} from '@/lib/db';
export const runtime='nodejs';
export async function POST(request:Request){
  try{
    const body=await request.json() as {tagId?:string;artisan?:string;amount?:number;method?:string;at?:string};
    if(typeof body.tagId!=='string'||!/^TZT-\d{4,}$/.test(body.tagId)||typeof body.artisan!=='string'||!Number.isSafeInteger(body.amount)||!body.amount||body.amount<1||!['Telebirr','CBE','Card'].includes(body.method||''))return NextResponse.json({error:'Invalid tip record.'},{status:400});
    persistTip({tagId:body.tagId,artisan:body.artisan,amount:body.amount!,method:body.method!,at:body.at});
    return NextResponse.json({saved:true});
  }catch{return NextResponse.json({error:'Could not save tip to the local registry.'},{status:500})}
}

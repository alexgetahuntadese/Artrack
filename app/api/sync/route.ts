import {NextResponse} from 'next/server';
import {persistDrafts, type StoredDraft} from '@/lib/db';
export const runtime='nodejs';
export async function POST(request:Request){
  try{
    const body=await request.json() as {drafts?:StoredDraft[]};
    if(!Array.isArray(body.drafts)||body.drafts.length>100)return NextResponse.json({error:'Send up to 100 drafts.'},{status:400});
    for(const d of body.drafts){if(!d||typeof d.id!=='string'||!/^TZT-\d{4,}$/.test(d.id)||typeof d.name!=='string'||typeof d.product!=='string')return NextResponse.json({error:'A draft is missing its tag ID, artisan, or product.'},{status:400})}
    persistDrafts(body.drafts);
    return NextResponse.json({synced:body.drafts.length});
  }catch{return NextResponse.json({error:'Could not save drafts to the local registry.'},{status:500})}
}

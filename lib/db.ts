import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Vercel functions can only write to /tmp. That filesystem is ephemeral;
// configure a durable database before treating deployed sync as production data.
const dbDir = process.env.VERCEL ? '/tmp' : join(process.cwd(), 'data');
let connection:DatabaseSync|undefined;
function getDb(){
  if(connection)return connection;
  mkdirSync(dbDir, { recursive: true });
  const db=new DatabaseSync(join(dbDir, 'tizita.sqlite'));
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS registered_items (
    tag_id TEXT PRIMARY KEY, sku TEXT NOT NULL, product_name TEXT NOT NULL,
    artisan_name TEXT NOT NULL, payload TEXT NOT NULL, synced_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS tips (
    id INTEGER PRIMARY KEY AUTOINCREMENT, tag_id TEXT NOT NULL,
    artisan_name TEXT NOT NULL, amount_etb INTEGER NOT NULL,
    payment_method TEXT NOT NULL, created_at TEXT NOT NULL
  );
`);
  connection=db;
  return db;
}

export type StoredDraft = { id:string; sku:string; product:string; name:string; price:string; income:string; [key:string]:unknown };
export function persistDrafts(drafts:StoredDraft[]){
  const db=getDb();
  const insert=db.prepare('INSERT OR IGNORE INTO registered_items(tag_id,sku,product_name,artisan_name,payload,synced_at) VALUES(?,?,?,?,?,?)');
  db.exec('BEGIN IMMEDIATE');
  try{const at=new Date().toISOString();for(const d of drafts)insert.run(d.id,d.sku||'UNASSIGNED',d.product||'Unnamed item',d.name,JSON.stringify(d),at);db.exec('COMMIT')}
  catch(error){db.exec('ROLLBACK');throw error}
}
export function persistTip(tip:{tagId:string;artisan:string;amount:number;method:string;at?:string}){
  const db=getDb();
  db.prepare('INSERT INTO tips(tag_id,artisan_name,amount_etb,payment_method,created_at) VALUES(?,?,?,?,?)').run(tip.tagId,tip.artisan,tip.amount,tip.method,tip.at||new Date().toISOString());
}
export function findRegisteredDraft(tagId:string):StoredDraft|null{
  const db=getDb();
  const row=db.prepare('SELECT payload FROM registered_items WHERE tag_id=?').get(tagId) as {payload:string}|undefined;
  return row?JSON.parse(row.payload) as StoredDraft:null;
}

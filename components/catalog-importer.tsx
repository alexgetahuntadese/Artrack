'use client';

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowRight, Check, CloudOff, CloudUpload, Download, FileSpreadsheet, Printer, Upload } from 'lucide-react';
import Link from 'next/link';
import { catalogCsvTemplate, parseCatalogCsv, type CatalogDraft } from '@/lib/catalog-csv';
import { products } from '@/lib/data';

function readList(key: string): CatalogDraft[] {
  try { const parsed: unknown = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(parsed) ? parsed as CatalogDraft[] : []; }
  catch { return []; }
}

export function CatalogImporter() {
  const [queue, setQueue] = useState<CatalogDraft[]>([]);
  const [registered, setRegistered] = useState<CatalogDraft[]>([]);
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [qrData, setQrData] = useState<Array<{ item: CatalogDraft; src: string }>>([]);
  const printReady = useMemo(() => registered.filter(item => !queue.some(pending => pending.id === item.id)), [registered, queue]);

  useEffect(() => {
    const pending = readList('tizita-queue');
    const saved = readList('tizita-synced');
    setQueue(pending);
    setRegistered([...saved, ...pending]);
    setOnline(navigator.onLine);
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  async function importFile(file?: File) {
    if (!file) return;
    setMessage(''); setError('');
    try {
      if (file.size > 2_000_000) throw new Error('Choose a CSV smaller than 2 MB.');
      const firstSerial = 1 + products.length + queue.length + readList('tizita-synced').length;
      const drafts = parseCatalogCsv(await file.text(), firstSerial);
      if (queue.length + drafts.length > 100) throw new Error('Sync your current queue first. Up to 100 tags can be synced at a time.');
      const next = [...queue, ...drafts];
      localStorage.setItem('tizita-queue', JSON.stringify(next));
      setQueue(next);
      setRegistered(current => [...current, ...drafts]);
      setMessage(`${drafts.length} product${drafts.length === 1 ? '' : 's'} added. Sync to activate their public story pages.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not read this CSV. Check the file and try again.');
    }
  }

  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([catalogCsvTemplate()], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'tizitacraft-enterprise-catalog-template.csv'; anchor.click();
    URL.revokeObjectURL(url);
  }

  async function syncQueue() {
    if (!online || queue.length === 0) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch('/api/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ drafts: queue }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'The registry could not sync these products.');
      const saved = [...readList('tizita-synced'), ...queue];
      localStorage.setItem('tizita-synced', JSON.stringify(saved));
      localStorage.removeItem('tizita-queue');
      setRegistered(saved); setQueue([]);
      setMessage(`${saved.length === 0 ? 'Catalog' : `${queue.length} product${queue.length === 1 ? '' : 's'}`} synced. Their QR tags now open public stories.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sync failed. Your catalog remains saved on this device.');
    } finally { setBusy(false); }
  }

  async function preparePrint() {
    const urls = await Promise.all(printReady.map(async item => ({
      item,
      src: await QRCode.toDataURL(`${window.location.origin}/story/${item.id}`, { width: 220, margin: 1, color: { dark: '#173f35', light: '#ffffff' } }),
    })));
    setQrData(urls);
    window.setTimeout(() => window.print(), 300);
  }

  return <div className="mx-auto max-w-7xl px-5 py-10 lg:px-10">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><div className="text-[10px] font-bold uppercase tracking-[.18em] text-forest">ETTE · enterprise challenge</div><h1 className="serif mt-2 text-4xl sm:text-5xl">Carry the story. Scale the craft.</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted">Bring an enterprise product catalog into TizitaCraft. Give every item its own maker story tag, then sync and print the QR sheet.</p></div>
      <Link href="/studio" className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-xs font-semibold">Open individual tag studio <ArrowRight size={14}/></Link>
    </div>

    <section className="mt-8 grid gap-3 sm:grid-cols-3" aria-label="ETTE challenge measures">
      <div className="rounded-2xl border border-line bg-white p-5"><div className="text-[9px] font-bold uppercase tracking-[.17em] text-forest">National ambition · ETTE brief</div><div className="serif mt-3 text-3xl">1 in 10 <span className="text-[#c18a52]">→</span> 3 in 10</div><p className="mt-2 text-[10px] leading-5 text-muted">Share of Ethiopian craft traditions on ETTE shelves today and its stated target.</p></div>
      <div className="rounded-2xl border border-line bg-white p-5"><div className="text-[9px] font-bold uppercase tracking-[.17em] text-forest">Measure the story</div><div className="serif mt-3 text-2xl">Sales + price</div><p className="mt-2 text-[10px] leading-5 text-muted">Compare story-tagged sales with the same products in a comparison shop.</p></div>
      <div className="rounded-2xl border border-line bg-white p-5"><div className="text-[9px] font-bold uppercase tracking-[.17em] text-forest">Measure the value</div><div className="serif mt-3 text-2xl">Income per item</div><p className="mt-2 text-[10px] leading-5 text-muted">Attribute each product sale to the artisan’s recorded per-item income.</p></div>
    </section>

    <div className="mt-8 grid gap-4 lg:grid-cols-[1.05fr_.95fr]">
      <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-mint text-forest"><FileSpreadsheet size={21}/></div>
        <h2 className="serif mt-5 text-2xl">Import an enterprise catalog</h2>
        <p className="mt-2 text-xs leading-5 text-muted">Use one row per product. Artisan details, origin, craft tradition, price, direct income, story and optional YouTube link travel together with each serialized tag.</p>
        <button onClick={downloadTemplate} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-forest underline"><Download size={14}/> Download CSV template</button>
        <label className="mt-6 flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-forest px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#183e34]"><Upload size={16}/> Choose catalog CSV<input className="sr-only" type="file" accept=".csv,text/csv" onChange={event => { void importFile(event.currentTarget.files?.[0]); event.currentTarget.value = ''; }}/></label>
        {message && <p role="status" className="mt-4 rounded-xl bg-mint px-4 py-3 text-xs font-medium leading-5 text-forest"><Check className="mr-2 inline" size={14}/>{message}</p>}
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs leading-5 text-red-800">{error}</p>}
        <div className="mt-5 flex items-center gap-2 text-[10px] text-muted"><span className={`h-2 w-2 rounded-full ${online ? 'bg-forest' : 'bg-amber-600'}`}/>{online ? 'Connected · drafts are saved locally until synced' : 'Offline · imported rows stay in this browser until you reconnect'}<CloudOff className="ml-auto" size={14}/></div>
      </section>

      <section className="rounded-3xl bg-forest p-6 text-white sm:p-8">
        <div className="flex items-center justify-between"><div><div className="text-[10px] font-bold uppercase tracking-[.18em] text-[#c3d4c6]">Batch workflow</div><h2 className="serif mt-2 text-2xl">One catalog. A trail for every item.</h2></div><CloudUpload size={21} className="text-[#d8bf87]"/></div>
        <div className="mt-6 space-y-3">{[
          ['01', 'Upload one CSV', 'Up to 100 product rows, with validated fields and price attribution.'],
          ['02', 'Queue unique story tags', `${queue.length} waiting to sync · ${registered.length} total in this browser`],
          ['03', 'Sync and print QR labels', `${printReady.length} tags ready to print after registry sync.`],
        ].map(([number, title, detail]) => <div key={number} className="flex gap-3 rounded-2xl bg-white/10 p-4"><span className="text-xs font-bold text-[#dfc68f]">{number}</span><div><div className="text-xs font-semibold">{title}</div><div className="mt-1 text-[10px] leading-4 text-white/65">{detail}</div></div></div>)}</div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2"><button disabled={queue.length === 0 || !online || busy} onClick={() => void syncQueue()} className="flex items-center justify-center gap-2 rounded-xl bg-white py-3 text-xs font-semibold text-forest disabled:opacity-45">{busy ? 'Syncing…' : 'Sync catalog now'}</button><button disabled={printReady.length === 0} onClick={() => void preparePrint()} className="flex items-center justify-center gap-2 rounded-xl border border-white/30 py-3 text-xs font-semibold disabled:opacity-45"><Printer size={15}/> Print synced QR tags</button></div>
        <p className="mt-4 text-[10px] leading-5 text-white/55">A tag becomes a public story link after sync. Each print code points to this site’s current address.</p>
      </section>
    </div>

    {registered.length > 0 && <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-white"><div className="flex items-center justify-between border-b border-line p-5"><div><h2 className="text-sm font-semibold">Catalog tags</h2><p className="mt-1 text-[10px] text-muted">Review serial numbers and sync status.</p></div><span className="text-[10px] text-muted">{registered.length} items</span></div><div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">{registered.slice(-12).reverse().map(item => { const pending = queue.some(draft => draft.id === item.id); return <div key={item.id} className="flex items-center justify-between rounded-xl border border-line p-4"><div><div className="text-xs font-semibold">{item.product}</div><div className="mt-1 text-[10px] text-muted">{item.sku} · {item.name}</div></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${pending ? 'bg-amber-50 text-amber-800' : 'bg-mint text-forest'}`}>{pending ? 'Queued' : item.id}</span></div>; })}</div></section>}

    {qrData.length > 0 && <section className="mt-8 rounded-2xl border border-line bg-white p-5"><h2 className="no-print serif text-2xl">Print-ready enterprise hangtags</h2><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{qrData.map(({ item, src }) => <article key={item.id} className="print-card flex items-center gap-3 rounded-xl border border-dashed border-forest p-3"><img src={src} alt={`QR code for ${item.id}`} className="h-16 w-16"/><div><div className="text-[9px] font-bold uppercase tracking-widest text-forest">TizitaCraft</div><div className="mt-1 text-xs font-semibold">{item.product}</div><div className="mt-1 text-[9px] text-muted">{item.sku} · {item.id}</div></div></article>)}</div></section>}
  </div>;
}

import './globals.css';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
export const metadata:Metadata={title:'TizitaCraft — A piece of Ethiopia. A story that stays.',description:'Meet the Ethiopian makers behind every keepsake. Scan a story tag to explore craft, place, and transparent artisan income.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Shell>{children}</Shell></body></html>}

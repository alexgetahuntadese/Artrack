import './globals.css';
import type { Metadata } from 'next';
import { Shell } from '@/components/shell';
export const metadata:Metadata={title:'TizitaCraft — Stories that travel',description:'Ethiopian artisan provenance and pilot insights.'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Shell>{children}</Shell></body></html>}

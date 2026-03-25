import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MaintenanceLog — Property Maintenance Tracker',
  description: 'Track maintenance requests, repairs, and costs across your rental properties. Printable reports for taxes and legal records.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}<div style={{textAlign:"center",padding:"16px",fontSize:"12px"}}><a href="https://landlordsuite.vercel.app" style={{color:"#9ca3af",textDecoration:"none"}}>Part of <span style={{fontWeight:600,color:"#94a3b8"}}>LandlordSuite</span></a></div></body>
    </html>
  );
}

import Script from 'next/script';
import {jsonConfig} from '../lib/config.mjs';
import './globals.css';
export const metadata={metadataBase:new URL('https://hirestaffgcc.com'),verification:{google:'b9E_jR8yztRxZD_XEsDtKpAeyMX0PMnkDeZ_vtZ-2qU'},title:{default:'HireStaff GCC | Staffing & Recruitment Across the Gulf',template:'%s | HireStaff GCC'},description:'Explore domestic and corporate staffing across the six GCC markets.',robots:{index:false,follow:true},icons:{icon:[{url:'/favicon.ico',sizes:'48x48'},{url:'/icon.png',type:'image/png',sizes:'192x192'}],apple:'/apple-touch-icon.png'}};
export default function RootLayout({children}){return <html lang="en"><head><script dangerouslySetInnerHTML={{__html:`window.HIRESTAFF_DATA=${jsonConfig(false)};`}}/></head><body>{children}<Script src="/interactions.js" strategy="afterInteractive"/><Script src="/expanded.js" strategy="afterInteractive"/></body></html>}

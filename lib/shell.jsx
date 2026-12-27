import Script from 'next/script';
import {jsonConfig} from './config.mjs';
// The <html> and <body> of every page. It sits here, not in app/layout.jsx, so Arabic pages are sent with lang="ar".
export default function Shell({lang='en',children}){return <html lang={lang}><head><script dangerouslySetInnerHTML={{__html:`window.HIRESTAFF_DATA=${jsonConfig(false)};`}}/></head><body>{children}<Script src="/interactions.js" strategy="afterInteractive"/><Script src="/expanded.js" strategy="afterInteractive"/></body></html>}

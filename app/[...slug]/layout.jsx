import Shell from '../../lib/shell.jsx';
export default async function PageLayout({children,params}){const {slug}=await params;return <Shell lang={slug?.[0]==='ar'?'ar':'en'}>{children}</Shell>;}

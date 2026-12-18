// Only add a URL after manual content, service coverage, licensing and contact review.
// Example: '/services/...': {approved:true, reviewedOn:'YYYY-MM-DD', summary:'...', paragraphs:['...'], sources:[{label:'...',url:'https://...'}], reviewer:'...'}
// Never approve sample accounts, fake jobs or location combinations without evidence.
export const approvals={};
export const site={name:'HireStaff GCC',url:'https://hirestaffgcc.com',email:process.env.NEXT_PUBLIC_CONTACT_EMAIL||'',whatsapp:process.env.NEXT_PUBLIC_WHATSAPP_NUMBER||''};

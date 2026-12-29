import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: "Mr. Renon's English Proficiency Academy", description: 'Practise with purpose. Track your progress. Achieve your target. An independent, unofficial DET practice platform.' };
export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en" suppressHydrationWarning><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.theme==='dark')document.documentElement.classList.add('dark')}catch(e){}" }} /></head><body>{children}</body></html>);
}

import Link from "next/link";
import { ArrowRight, RadioTower } from "lucide-react";
export default function NotFound() {
 return <section className="nxf-not-found">
  <div className="nxf-radar" aria-hidden="true"><i/><i/><i/><RadioTower size={42}/></div>
  <span className="nxf-error-code">404</span><h1>Matchday signal lost.</h1><p>This page could not be found. Return to your command center.</p>
  <div className="nxf-404-actions"><Link href="/dashboard">Open dashboard <ArrowRight size={16}/></Link><Link href="/">Return home</Link></div>
 </section>;
}

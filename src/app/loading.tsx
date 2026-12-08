export default function Loading() {
  return <div className="nxf-loading" role="status" aria-label="Loading workspace">
    <div className="nxf-radar" aria-hidden="true"><i/><i/><i/><span className="nxf-brand-mark"/></div>
    <strong>NEXUS STUDIO</strong><p>Preparing your workspace…</p><div className="nxf-loading-bar" aria-hidden="true"><i/></div>
  </div>;
}

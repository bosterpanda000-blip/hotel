import { ORG, ROLES, LINKS } from '../hotelData.js';

function Node({ n }) {
  const node = typeof n === 'string' ? { title: n } : n;
  return (
    <li>
      <span className="org-box">{node.title}</span>
      {node.kids && <ul>{node.kids.map(k => <Node key={k.title || k} n={k} />)}</ul>}
    </li>
  );
}

export default function FrontOffice() {
  return (
    <>
      <div className="page-head"><h1>Front Office Department</h1><p>Organisation chart, job roles and links with other departments.</p></div>

      <section className="panel">
        <header><h2>Organisation chart</h2></header>
        <ul className="tree"><Node n={ORG} /></ul>
      </section>

      <h2 className="section-title">Job roles</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Role</th><th>Main duties</th></tr></thead>
          <tbody>{ROLES.map(([r, d]) => <tr key={r}><td><b>{r}</b></td><td>{d}</td></tr>)}</tbody>
        </table>
      </div>

      <h2 className="section-title">Links with other departments</h2>
      <div className="pick-grid">
        {LINKS.map(([d, t]) => (
          <div className="panel" key={d}><h2>{d}</h2><p className="muted">{t}</p></div>
        ))}
      </div>
    </>
  );
}
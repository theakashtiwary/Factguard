const TABS = [
  { name: 'check', label: 'New Check' },
  { name: 'history', label: 'History' },
  { name: 'trends', label: 'Trends' },
];

export default function Navbar({ active, onNavigate }) {
  // The detail screen is reached from History, so keep that tab highlighted.
  const current = active === 'detail' ? 'history' : active;

  return (
    <header className="navbar">
      <button type="button" className="brand" onClick={() => onNavigate('check')}>
        <img src="/favicon.svg" alt="" width="22" height="22" />
        FactGuard
      </button>
      <nav className="nav-links">
        {TABS.map((tab) => (
          <button
            key={tab.name}
            type="button"
            className={tab.name === current ? 'active' : ''}
            onClick={() => onNavigate(tab.name)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <span className="muted nav-note">Offline hallucination detection</span>
    </header>
  );
}

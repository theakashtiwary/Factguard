import { Suspense, lazy, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import NewCheck from './pages/NewCheck.jsx';
import History from './pages/History.jsx';
import CheckDetail from './pages/CheckDetail.jsx';

// Trends pulls in recharts, so it is loaded only when opened.
const Trends = lazy(() => import('./pages/Trends.jsx'));

// The app is a single page: `view` decides which screen is shown.
// { name: 'check' } | { name: 'history' } | { name: 'trends' } | { name: 'detail', id }
export default function App() {
  const [view, setView] = useState({ name: 'check' });

  const open = (name) => setView({ name });
  const openDetail = (id) => setView({ name: 'detail', id });

  return (
    <>
      <Navbar active={view.name} onNavigate={open} />
      <main className="page">
        <Suspense fallback={<p className="muted">Loading...</p>}>
          {view.name === 'check' && <NewCheck onCreated={openDetail} />}
          {view.name === 'history' && <History onOpen={openDetail} onNew={() => open('check')} />}
          {view.name === 'trends' && <Trends onNew={() => open('check')} />}
          {view.name === 'detail' && (
            <CheckDetail id={view.id} onBack={() => open('history')} onDeleted={() => open('history')} />
          )}
        </Suspense>
      </main>
    </>
  );
}

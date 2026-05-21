import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function PageWrapper() {
  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header />
        <main className="flex-1 px-6 py-6">
          <div className="mx-auto max-w-[1400px] fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

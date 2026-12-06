import { Link, useLocation } from 'react-router-dom';
import { Bookmark, Globe, Newspaper, Sparkles } from 'lucide-react';

const SIDEBAR_ITEMS = [
  { key: 'feed', label: 'Feed', to: '/', icon: Newspaper },
  { key: 'my-posts', label: 'My Posts', to: '/?tab=my-posts', icon: Sparkles },
  { key: 'community', label: 'Community', to: '/?tab=community', icon: Globe },
  { key: 'saved', label: 'Saved', to: '/?tab=saved', icon: Bookmark },
];

export default function Sidebar() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const activeTab = location.pathname === '/' ? params.get('tab') || 'feed' : '';

  return (
    <aside className="lg:sticky lg:top-24">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs">
        <nav className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-1">
          {SIDEBAR_ITEMS.map(({ key, label, to, icon: Icon }) => {
            const isActive = activeTab === key;
            return (
              <Link
                key={key}
                to={to}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-semibold transition ${
                  isActive
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}

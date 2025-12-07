import { Link, useLocation } from 'react-router-dom';
import { Brain } from 'lucide-react';

export default function Navigation() {
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  const navLinks = [
    { path: '/roadmap', label: 'Roadmap' },
    { path: '/training', label: 'Training' },
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/reviews', label: 'Reviews' },
    { path: '/magic-library', label: 'Magic Library' },
    { path: '/my-account', label: 'My Account' },
  ];

  return (
    <nav className="bg-rich-black border-b border-divider sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="bg-orange-primary p-2 rounded-lg">
              <Brain className="w-6 h-6 text-rich-black" />
            </div>
            <span className="text-2xl font-bold text-text-primary tracking-heading uppercase">
              C.A.L.L.I.E.
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-8">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`text-sm font-semibold uppercase tracking-wide transition-all duration-200 pb-1 ${
                  isActive(link.path)
                    ? 'text-orange-primary border-b-2 border-orange-primary'
                    : 'text-text-secondary hover:text-orange-primary'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {/* User Section - Placeholder for now */}
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-surface border-2 border-orange-primary flex items-center justify-center">
              <span className="text-orange-primary font-bold text-sm">U</span>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

import { Brain } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="bg-surface border-t border-divider mt-auto">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between">
          {/* Logo and Copyright */}
          <div className="flex items-center gap-3">
            <div className="bg-orange-primary p-2 rounded-lg">
              <Brain className="w-5 h-5 text-rich-black" />
            </div>
            <div>
              <span className="text-xl font-bold text-text-primary tracking-heading uppercase">
                C.A.L.L.I.E.
              </span>
              <p className="text-xs text-text-secondary mt-1">
                © 2025 C.A.L.L.I.E. - Collections Agent Learning & Listening Intelligence Engine
              </p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex items-center gap-4">
            <button className="btn-secondary text-sm">
              Schedule a Demo
            </button>
            <button className="btn-primary text-sm">
              Get Started Now
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

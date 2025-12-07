import { Link } from 'react-router-dom';

export default function HeroSection() {
  return (
    <section className="relative min-h-screen bg-gradient-to-br from-navy via-slate to-navy flex items-center justify-center overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-20 left-10 w-72 h-72 bg-orange rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-amber rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-6 py-32 grid md:grid-cols-2 gap-12 items-center">
        {/* Left: Text Content */}
        <div className="space-y-8">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate/50 backdrop-blur-sm rounded-full border border-orange/30">
            <svg className="w-5 h-5 text-amber" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            <span className="text-white font-medium text-sm">Flight Simulator for Collectors</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight">
            Train Debt Collection Agents with{' AI '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange to-amber">
              AI-Powered Scenarios
            </span>
          </h1>

          {/* Subheading */}
          <p className="text-xl text-gray-300 leading-relaxed">
            C.A.L.L.I.E. helps your team practice complex conversations in a safe environment. Build empathy, master compliance, and improve outcomes.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center gap-4">
            <Link 
              to="/assessment"
              className="px-8 py-4 bg-gradient-to-r from-orange to-orange-dark text-white font-semibold rounded-lg hover:shadow-xl hover:scale-105 transition-all"
            >
              Start Assessment
            </Link>
            <Link 
              to="/login"
              className="px-8 py-4 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-lg border border-white/20 hover:bg-white/20 transition-all"
            >
              Login
            </Link>
          </div>
        </div>

        {/* Right: Visual Element */}
        <div className="relative">
          <div className="relative w-full aspect-square rounded-3xl bg-gradient-to-br from-slate/50 to-navy/50 backdrop-blur-xl border border-orange/20 shadow-card overflow-hidden">
            {/* Custom uploaded image */}
            <div className="absolute inset-0 flex items-center justify-center p-8">
              <img 
                src="https://static.databutton.com/public/dc0c6d31-5356-49b8-b141-72b64f7432f9/Artz Now _ 1973991517501923594.jpeg"
                alt="C.A.L.L.I.E. Training Platform"
                className="w-full h-full object-contain rounded-2xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

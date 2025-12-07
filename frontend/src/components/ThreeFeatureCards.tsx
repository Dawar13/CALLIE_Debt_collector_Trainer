import { Link } from 'react-router-dom';

export default function ThreeFeatureCards() {
  const features = [
    {
      icon: (
        <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
      ),
      title: 'Personalize',
      description: 'Start with a quick assessment of your experience level, background, and training goals. C.A.L.L.I.E. builds a customized 2-week roadmap just for you.',
      link: '/assessment',
      linkText: 'Start Assessment',
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z"/>
          <path d="M7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z"/>
        </svg>
      ),
      title: 'Practice',
      description: 'Work through realistic text and voice conversations with AI-powered borrower personas. Each scenario adapts to your choices, just like real calls.',
    },
    {
      icon: (
        <svg className="w-12 h-12" fill="currentColor" viewBox="0 0 24 24">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
        </svg>
      ),
      title: 'Get Feedback',
      description: 'After each session, receive AI-generated coaching on empathy, compliance, negotiation tactics, and call control. Track your improvement over time.',
    },
  ];

  return (
    <section className="py-20 bg-gradient-to-br from-slate via-navy to-slate">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="bg-navy/60 backdrop-blur-sm rounded-card-lg p-10 border border-orange/20 hover:border-orange/50 transition-all hover:shadow-card group text-center"
            >
              {/* Icon */}
              <div className="inline-flex w-20 h-20 rounded-2xl bg-gradient-to-br from-amber/20 to-orange/20 items-center justify-center mb-6 text-orange group-hover:scale-110 transition-transform">
                {feature.icon}
              </div>

              {/* Title */}
              <h3 className="text-2xl font-bold text-white mb-4">
                {feature.title}
              </h3>

              {/* Description */}
              <p className="text-gray-300 leading-relaxed mb-6">
                {feature.description}
              </p>

              {/* CTA Button (only for features with link) */}
              {feature.link && (
                <Link
                  to={feature.link}
                  className="inline-block px-6 py-3 bg-gradient-to-r from-orange to-amber text-white font-semibold rounded-lg hover:shadow-lg hover:scale-105 transition-all"
                >
                  {feature.linkText}
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

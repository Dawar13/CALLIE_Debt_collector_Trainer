export default function HowItWorksSection() {
  const steps = [
    {
      number: 1,
      title: 'Personalize',
      description: 'Tell us about your experience, goals, and the scenarios you want to master',
    },
    {
      number: 2,
      title: 'Practice',
      description: 'Work through realistic scenarios with AI personas that respond like real debtors',
    },
    {
      number: 3,
      title: 'Get Feedback',
      description: 'Review detailed analytics and coaching on compliance, empathy, and technique',
    },
  ];

  return (
    <section id="how-it-works" className="py-24 bg-navy">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">
            How It Works
          </h2>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            Three simple steps to better collection outcomes
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid md:grid-cols-3 gap-8">
          {steps.map((step) => (
            <div 
              key={step.number}
              className="bg-slate/50 backdrop-blur-sm rounded-card-lg p-8 border border-slate/30 hover:border-orange/50 transition-all hover:shadow-card group"
            >
              {/* Number Circle */}
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber/20 to-orange/20 border-2 border-amber flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <span className="text-3xl font-bold text-amber">{step.number}</span>
              </div>

              {/* Title */}
              <h3 className="text-2xl font-bold text-white mb-4">
                {step.title}
              </h3>

              {/* Description */}
              <p className="text-gray-300 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

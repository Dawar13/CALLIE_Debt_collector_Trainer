import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

interface AssessmentData {
  // Step 1: Basic Info
  fullName: string;
  yearsExperience: string;
  region: string;
  languages: string[];
  scenariosHandled: string[];
  
  // Step 2: Self-Assessment
  empathyScore: number;
  negotiationScore: number;
  complianceScore: number;
  callControlScore: number;
  
  // Step 3: Quiz Answers
  quizAnswers: Record<string, string>;
  
  // Step 4: Goals
  goals: string;
  consent: boolean;
}

export default function Assessment() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [data, setData] = useState<AssessmentData>({
    fullName: '',
    yearsExperience: '',
    region: '',
    languages: [],
    scenariosHandled: [],
    empathyScore: 5,
    negotiationScore: 5,
    complianceScore: 5,
    callControlScore: 5,
    quizAnswers: {},
    goals: '',
    consent: false,
  });

  const totalSteps = 4;

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    // TODO: Save to database and call Gemini API to generate roadmap
    console.log('Assessment Data:', data);
    
    setTimeout(() => {
      setLoading(false);
      navigate('/roadmap');
    }, 2000);
  };

  const toggleArrayItem = (array: string[], item: string) => {
    return array.includes(item)
      ? array.filter(i => i !== item)
      : [...array, item];
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy via-slate to-navy py-12 px-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal to-teal-dark flex items-center justify-center">
              <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5zm0 18c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/>
              </svg>
            </div>
            <span className="text-3xl font-bold text-white">C.A.L.L.I.E.</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Agent Assessment</h1>
          <p className="text-gray-300">Help us personalize your training journey</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                  step <= currentStep
                    ? 'bg-gradient-to-br from-teal to-teal-dark text-white'
                    : 'bg-slate/50 text-gray-400 border border-slate/30'
                }`}>
                  {step}
                </div>
                {step < 4 && (
                  <div className={`flex-1 h-1 mx-2 rounded transition-all ${
                    step < currentStep ? 'bg-teal' : 'bg-slate/30'
                  }`} />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-400">
            <span>Basic Info</span>
            <span>Self-Rate</span>
            <span>Quiz</span>
            <span>Goals</span>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-slate/50 backdrop-blur-xl rounded-card-lg p-8 border border-slate/30 shadow-card">
          {/* Step 1: Basic Info */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-white mb-6">Tell Us About Yourself</h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Full Name</label>
                <input
                  type="text"
                  value={data.fullName}
                  onChange={(e) => setData({ ...data, fullName: e.target.value })}
                  className="w-full px-4 py-3 bg-navy/50 border border-slate/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal"
                  placeholder="Your name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Years of Experience in Collections</label>
                <select
                  value={data.yearsExperience}
                  onChange={(e) => setData({ ...data, yearsExperience: e.target.value })}
                  className="w-full px-4 py-3 bg-navy/50 border border-slate/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-teal"
                >
                  <option value="">Select experience level</option>
                  <option value="0-1">0-1 years</option>
                  <option value="1-3">1-3 years</option>
                  <option value="3-5">3-5 years</option>
                  <option value="5+">5+ years</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Primary Region</label>
                <select
                  value={data.region}
                  onChange={(e) => setData({ ...data, region: e.target.value })}
                  className="w-full px-4 py-3 bg-navy/50 border border-slate/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-teal"
                >
                  <option value="">Select region</option>
                  <option value="US">United States</option>
                  <option value="CA">Canada</option>
                  <option value="UK">United Kingdom</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">Languages (select all that apply)</label>
                <div className="grid grid-cols-2 gap-3">
                  {['English', 'Spanish', 'French', 'Other'].map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setData({ ...data, languages: toggleArrayItem(data.languages, lang) })}
                      className={`px-4 py-3 rounded-lg font-medium transition-all ${
                        data.languages.includes(lang)
                          ? 'bg-teal text-white'
                          : 'bg-navy/50 text-gray-300 border border-slate/50 hover:border-teal/50'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">Scenario Types You Handle</label>
                <div className="grid grid-cols-2 gap-3">
                  {['Medical', 'Credit Card', 'Student Loan', 'Auto Loan', 'Rental', 'Utilities'].map((scenario) => (
                    <button
                      key={scenario}
                      type="button"
                      onClick={() => setData({ ...data, scenariosHandled: toggleArrayItem(data.scenariosHandled, scenario) })}
                      className={`px-4 py-3 rounded-lg font-medium transition-all ${
                        data.scenariosHandled.includes(scenario)
                          ? 'bg-teal text-white'
                          : 'bg-navy/50 text-gray-300 border border-slate/50 hover:border-teal/50'
                      }`}
                    >
                      {scenario}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Self-Assessment */}
          {currentStep === 2 && (
            <div className="space-y-8">
              <h2 className="text-2xl font-bold text-white mb-6">Rate Your Current Skills</h2>
              <p className="text-gray-300 -mt-4 mb-6">Be honest - this helps us personalize your training</p>

              {[
                { key: 'empathyScore', label: 'Empathy & Active Listening', description: 'Understanding borrower situations and showing compassion' },
                { key: 'negotiationScore', label: 'Negotiation Skills', description: 'Finding payment solutions and closing deals' },
                { key: 'complianceScore', label: 'Compliance Knowledge', description: 'Understanding FDCPA, TCPA, and state regulations' },
                { key: 'callControlScore', label: 'Call Control', description: 'Managing difficult conversations and staying on track' },
              ].map((skill) => (
                <div key={skill.key}>
                  <div className="flex justify-between items-center mb-3">
                    <div>
                      <label className="block text-sm font-medium text-white">{skill.label}</label>
                      <p className="text-xs text-gray-400">{skill.description}</p>
                    </div>
                    <span className="text-2xl font-bold text-teal">{data[skill.key as keyof AssessmentData]}/10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={data[skill.key as keyof AssessmentData] as number}
                    onChange={(e) => setData({ ...data, [skill.key]: parseInt(e.target.value) })}
                    className="w-full h-3 bg-navy/50 rounded-lg appearance-none cursor-pointer accent-teal"
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Beginner</span>
                    <span>Expert</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Step 3: Behavioral Quiz */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-white mb-6">Quick Scenario Questions</h2>
              <p className="text-gray-300 -mt-4 mb-6">Choose the best response for each situation</p>

              {[
                {
                  id: 'q1',
                  question: 'A borrower says they can\'t pay because they lost their job. You should:',
                  options: [
                    'Express empathy and ask about their timeline for new employment',
                    'Remind them of their obligation to pay regardless',
                    'Immediately offer a reduced settlement',
                    'End the call and try again later',
                  ],
                },
                {
                  id: 'q2',
                  question: 'A borrower becomes hostile and starts yelling. Your first step is to:',
                  options: [
                    'Match their energy to show you won\'t be intimidated',
                    'Stay calm, acknowledge their frustration, and lower your voice',
                    'Put them on hold to let them cool down',
                    'Warn them about consequences of non-payment',
                  ],
                },
                {
                  id: 'q3',
                  question: 'A borrower disputes the debt. You must:',
                  options: [
                    'Argue that your records are accurate',
                    'Stop collection efforts and note the dispute',
                    'Ask them to prove the debt is invalid',
                    'Offer a settlement to resolve it quickly',
                  ],
                },
              ].map((quiz, index) => (
                <div key={quiz.id} className="bg-navy/30 rounded-lg p-6 border border-slate/30">
                  <p className="text-white font-medium mb-4">
                    <span className="text-amber font-bold">Q{index + 1}.</span> {quiz.question}
                  </p>
                  <div className="space-y-2">
                    {quiz.options.map((option, optIndex) => (
                      <button
                        key={optIndex}
                        type="button"
                        onClick={() => setData({ ...data, quizAnswers: { ...data.quizAnswers, [quiz.id]: option } })}
                        className={`w-full text-left px-4 py-3 rounded-lg transition-all ${
                          data.quizAnswers[quiz.id] === option
                            ? 'bg-teal text-white font-medium'
                            : 'bg-navy/50 text-gray-300 border border-slate/50 hover:border-teal/50'
                        }`}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Step 4: Goals & Consent */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-white mb-6">Your Training Goals</h2>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  What do you want to improve most? (Optional)
                </label>
                <textarea
                  value={data.goals}
                  onChange={(e) => setData({ ...data, goals: e.target.value })}
                  rows={5}
                  className="w-full px-4 py-3 bg-navy/50 border border-slate/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal resize-none"
                  placeholder="e.g., I want to feel more confident handling hostile callers and learn better negotiation tactics..."
                />
              </div>

              <div className="bg-navy/30 rounded-lg p-6 border border-teal/30">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="consent"
                    checked={data.consent}
                    onChange={(e) => setData({ ...data, consent: e.target.checked })}
                    className="mt-1 w-5 h-5 rounded border-slate/50 bg-navy/50 text-teal focus:ring-2 focus:ring-teal"
                  />
                  <label htmlFor="consent" className="text-sm text-gray-300 leading-relaxed">
                    I consent to C.A.L.L.I.E. analyzing my responses to generate a personalized training roadmap. 
                    My data will be used solely for training purposes and kept confidential.
                  </label>
                </div>
              </div>

              <div className="bg-amber/10 border border-amber/30 rounded-lg p-4 mt-6">
                <p className="text-amber text-sm">
                  <strong>What happens next:</strong> We'll use AI to create your custom 14-day training roadmap 
                  with scenarios matched to your experience level and goals.
                </p>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between items-center mt-8 pt-6 border-t border-slate/30">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="px-6 py-3 bg-navy/50 text-white font-medium rounded-lg border border-slate/50 hover:bg-navy transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-8 py-3 bg-gradient-to-r from-teal to-teal-dark text-white font-semibold rounded-lg hover:shadow-xl hover:scale-105 transition-all"
              >
                Next Step
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!data.consent || loading}
                className="px-8 py-3 bg-gradient-to-r from-amber to-teal text-navy font-bold rounded-lg hover:shadow-xl hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Generating Roadmap...' : 'Generate My Roadmap'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

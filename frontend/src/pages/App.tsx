import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import HeroSection from 'components/HeroSection';
import ThreeFeatureCards from 'components/ThreeFeatureCards';
import HowItWorksSection from 'components/HowItWorksSection';
import FeaturesSection from 'components/FeaturesSection';

export default function App() {
  // const { user, userProfile, loading } = useAuth();
  const navigate = useNavigate();

  // // Redirect authenticated users based on onboarding status
  // useEffect(() => {
  //   if (!loading && user && userProfile) {
  //     if (userProfile.onboarding_status === 'ready') {
  //       navigate('/roadmap');
  //     } else if (userProfile.onboarding_status === 'assessment_pending') {
  //       navigate('/assessment');
  //     }
  //   }
  // }, [user, userProfile, loading, navigate]);

  // // Don't show landing page to authenticated users (will redirect)
  // if (user && userProfile) {
  //   return (
  //     <div className="min-h-screen bg-navy flex items-center justify-center">
  //       <div className="flex flex-col items-center gap-4">
  //         <div className="w-16 h-16 border-4 border-orange border-t-transparent rounded-full animate-spin"></div>
  //         <p className="text-gray-300 text-lg">Redirecting...</p>
  //       </div>
  //     </div>
  //   );
  // }

  return (
    <div className="min-h-screen bg-navy">
      <HeroSection />
      <ThreeFeatureCards />
      <HowItWorksSection />
      <FeaturesSection />
    </div>
  );
}

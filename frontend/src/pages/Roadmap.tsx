import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Lock, CheckCircle2, PlayCircle, Clock, Target, Award, Smile, Frown, HelpCircle, Users, Crosshair, Trophy, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DailySession {
  day: number;
  title: string;
  persona: string;
  personaIcon: any;
  duration: string;
  focusTags: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  status: 'locked' | 'continue' | 'completed';
}

const ROADMAP_DATA: DailySession[] = [
  {
    day: 1,
    title: 'First Contact Protocol',
    persona: 'Cooperative Borrower',
    personaIcon: Smile,
    duration: '15 min',
    focusTags: ['Recording notice', 'Mini-Miranda timing', 'Verify party'],
    difficulty: 'Beginner',
    status: 'completed'
  },
  {
    day: 2,
    title: 'Building Rapport & Trust',
    persona: 'Hardship Borrower',
    personaIcon: Frown,
    duration: '20 min',
    focusTags: ['Empathy techniques', 'Active listening', 'Documentation'],
    difficulty: 'Beginner',
    status: 'continue'
  },
  {
    day: 3,
    title: 'Handling Disputes',
    persona: 'Disputing Borrower',
    personaIcon: HelpCircle,
    duration: '25 min',
    focusTags: ['Debt verification', 'FDCPA compliance', 'Dispute process'],
    difficulty: 'Intermediate',
    status: 'locked'
  },
  {
    day: 4,
    title: 'Payment Negotiation Basics',
    persona: 'Cooperative Borrower',
    personaIcon: Smile,
    duration: '20 min',
    focusTags: ['Payment plans', 'Settlement options', 'Documentation'],
    difficulty: 'Intermediate',
    status: 'locked'
  },
  {
    day: 5,
    title: 'De-escalation Techniques',
    persona: 'Hostile Borrower',
    personaIcon: UserCheck,
    duration: '30 min',
    focusTags: ['Calm communication', 'Boundary setting', 'Call control'],
    difficulty: 'Advanced',
    status: 'locked'
  },
  {
    day: 6,
    title: 'Complex Hardship Cases',
    persona: 'Hardship Borrower',
    personaIcon: Frown,
    duration: '25 min',
    focusTags: ['Financial assessment', 'Alternative solutions', 'Empathy'],
    difficulty: 'Advanced',
    status: 'locked'
  },
  {
    day: 7,
    title: 'Week 1 Review & Practice',
    persona: 'Mixed Scenarios',
    personaIcon: Crosshair,
    duration: '30 min',
    focusTags: ['All compliance', 'Negotiation', 'Call control'],
    difficulty: 'Intermediate',
    status: 'locked'
  },
  {
    day: 8,
    title: 'Advanced Dispute Resolution',
    persona: 'Disputing Borrower',
    personaIcon: HelpCircle,
    duration: '30 min',
    focusTags: ['Evidence review', 'Legal compliance', 'Documentation'],
    difficulty: 'Advanced',
    status: 'locked'
  },
  {
    day: 9,
    title: 'Strategic Payment Plans',
    persona: 'Hardship Borrower',
    personaIcon: Frown,
    duration: '25 min',
    focusTags: ['Flexible options', 'Long-term solutions', 'Follow-up'],
    difficulty: 'Advanced',
    status: 'locked'
  },
  {
    day: 10,
    title: 'High-Pressure Scenarios',
    persona: 'Hostile Borrower',
    personaIcon: UserCheck,
    duration: '35 min',
    focusTags: ['Professionalism', 'FDCPA boundaries', 'Self-control'],
    difficulty: 'Advanced',
    status: 'locked'
  },
  {
    day: 11,
    title: 'Third-Party Communication',
    persona: 'Family Member',
    personaIcon: Users,
    duration: '20 min',
    focusTags: ['Privacy compliance', 'Mini-Miranda', 'Information limits'],
    difficulty: 'Intermediate',
    status: 'locked'
  },
  {
    day: 12,
    title: 'Settlement Negotiation',
    persona: 'Cooperative Borrower',
    personaIcon: Smile,
    duration: '30 min',
    focusTags: ['Offer strategy', 'Documentation', 'Closing techniques'],
    difficulty: 'Advanced',
    status: 'locked'
  },
  {
    day: 13,
    title: 'Complex Multi-Issue Calls',
    persona: 'Mixed Scenarios',
    personaIcon: Crosshair,
    duration: '35 min',
    focusTags: ['All skills', 'Prioritization', 'Adaptive strategy'],
    difficulty: 'Advanced',
    status: 'locked'
  },
  {
    day: 14,
    title: 'Final Assessment',
    persona: 'Mixed Scenarios',
    personaIcon: Trophy,
    duration: '40 min',
    focusTags: ['Complete evaluation', 'All compliance', 'Performance metrics'],
    difficulty: 'Advanced',
    status: 'locked'
  }
];

export default function Roadmap() {
  const navigate = useNavigate();
  const [selectedWeek, setSelectedWeek] = useState('1');
  
  // Calculate progress
  const completedSessions = ROADMAP_DATA.filter(s => s.status === 'completed').length;
  const totalSessions = ROADMAP_DATA.length;
  const progressPercentage = Math.round((completedSessions / totalSessions) * 100);
  
  // Filter sessions by week
  const filteredSessions = ROADMAP_DATA.filter(session => {
    if (selectedWeek === '1') return session.day <= 7;
    return session.day > 7;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'Beginner': return 'bg-green-500/10 text-green-400 border-green-500/30';
      case 'Intermediate': return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'Advanced': return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/30';
    }
  };

  const handleSessionClick = (session: DailySession) => {
    if (session.status === 'locked') return;
    
    if (session.status === 'completed') {
      navigate('/reviews');
    } else {
      navigate('/training');
    }
  };

  return (
    <div className="min-h-screen bg-bg">
      {/* Top Nav Bar */}
      <div className="border-b border-divider bg-surface/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold">
              <span className="text-crimson">C.A.L.L.I.E.</span>
              <span className="text-subtext mx-3">/</span>
              <span className="text-text">Roadmap</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <Select value={selectedWeek} onValueChange={setSelectedWeek}>
              <SelectTrigger className="w-32 bg-surface border-divider text-text">
                <SelectValue placeholder="Week" />
              </SelectTrigger>
              <SelectContent className="bg-surface border-divider text-text">
                <SelectItem value="1">Week 1</SelectItem>
                <SelectItem value="2">Week 2</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Main Header */}
        <div className="mb-12">
          <h1 className="text-5xl font-bold text-text mb-4">Your Training Roadmap</h1>
          <p className="text-xl text-subtext">14-day personalized training plan</p>
        </div>

        {/* Overall Progress Card */}
        <Card className="bg-surface border-divider p-8 mb-12 rounded-xl shadow-card hover:border-crimson/30 transition-all duration-300">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-text mb-2">Overall Progress</h2>
              <p className="text-subtext">
                {completedSessions} of {totalSessions} sessions completed
              </p>
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold text-crimson">
                {progressPercentage}%
              </div>
              <div className="text-sm text-subtext">Complete</div>
            </div>
          </div>
          <Progress 
            value={progressPercentage} 
            className="h-3 bg-surface"
          />
        </Card>

        {/* Daily Session Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {filteredSessions.map((session) => {
            const PersonaIcon = session.personaIcon;
            return (
              <Card
                key={session.day}
                onClick={() => handleSessionClick(session)}
                className={`
                  bg-surface border-l-4 border-crimson p-6 rounded-xl
                  transition-all duration-300 
                  ${
                    session.status === 'locked' 
                      ? 'opacity-50 cursor-not-allowed' 
                      : 'hover:scale-[1.02] hover:shadow-glow cursor-pointer hover:border-crimson'
                  }
                `}
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="text-sm font-semibold text-crimson mb-1">Day {session.day}</div>
                    <h3 className="text-xl font-bold text-text mb-2">{session.title}</h3>
                  </div>
                  <Badge className={getDifficultyColor(session.difficulty)}>
                    {session.difficulty}
                  </Badge>
                </div>

                {/* Persona & Duration */}
                <div className="flex items-center gap-4 mb-4">
                  <div className="flex items-center gap-2 text-text">
                    <PersonaIcon className="h-5 w-5 text-subtext" />
                    <span className="text-sm">{session.persona}</span>
                  </div>
                  <div className="flex items-center gap-1 text-subtext">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm">{session.duration}</span>
                  </div>
                </div>

                {/* Compliance Focus Section */}
                <div className="mb-6">
                  <div className="text-xs font-semibold text-subtext mb-2 uppercase tracking-wide">
                    Compliance Focus
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {session.focusTags.map((tag, idx) => (
                      <Badge
                        key={idx}
                        className="bg-surface border border-divider text-subtext text-xs"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Status/Action Button */}
                <div>
                  {session.status === 'locked' && (
                    <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-surface border border-divider text-subtext">
                      <Lock className="h-4 w-4" />
                      <span className="text-sm font-medium">Locked</span>
                    </div>
                  )}
                  {session.status === 'continue' && (
                    <Button className="w-full bg-crimson hover:bg-crimson/90 text-white font-semibold">
                      <PlayCircle className="h-4 w-4 mr-2" />
                      Continue Session
                    </Button>
                  )}
                  {session.status === 'completed' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-green-500/10 text-green-400 border border-green-500/30">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="text-sm font-medium">Completed</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="border-crimson/30 text-crimson hover:bg-crimson/10"
                        >
                          View Review
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="border-divider text-subtext hover:bg-surface"
                        >
                          Practice Again
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Training Tips Footer */}
        <Card className="bg-surface border-crimson/30 p-8 rounded-xl">
          <div className="flex gap-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-crimson/10 flex items-center justify-center">
                <Target className="h-6 w-6 text-crimson" />
              </div>
            </div>
            <div>
              <h3 className="text-xl font-bold text-text mb-4">Training Tips</h3>
              <ul className="space-y-3 text-subtext">
                <li className="flex items-start gap-3">
                  <Award className="h-5 w-5 text-crimson flex-shrink-0 mt-0.5" />
                  <span>Complete sessions sequentially to unlock advanced levels</span>
                </li>
                <li className="flex items-start gap-3">
                  <Award className="h-5 w-5 text-crimson flex-shrink-0 mt-0.5" />
                  <span>Review compliance notes before each call simulation</span>
                </li>
                <li className="flex items-start gap-3">
                  <Award className="h-5 w-5 text-crimson flex-shrink-0 mt-0.5" />
                  <span>Repeat challenging scenarios to improve your scores</span>
                </li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

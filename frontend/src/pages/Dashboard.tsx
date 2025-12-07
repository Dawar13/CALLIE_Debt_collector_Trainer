import { useState, useEffect } from 'react';
import brain from 'brain';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Loader2, Upload, FileText, TrendingUp, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('paste');
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  
  // Form state
  const [transcriptText, setTranscriptText] = useState('');
  const [personaId, setPersonaId] = useState('harry');
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  
  // Filters
  const [daysFilter, setDaysFilter] = useState(30);

  // Load dashboard data
  const loadDashboard = async () => {
    setLoading(true);
    try {
      const response = await brain.get_dashboard_data({ days: daysFilter });
      const data = await response.json();
      setDashboardData(data);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [daysFilter]);

  // Analyze transcript
  const handleAnalyze = async () => {
    if (!transcriptText.trim()) {
      toast.error('Please enter a transcript');
      return;
    }
    if (!sessionTitle.trim()) {
      toast.error('Please enter a session title');
      return;
    }

    setAnalyzing(true);
    try {
      const response = await brain.analyze_transcript({
        title: sessionTitle,
        persona_id: personaId,
        date: new Date(sessionDate).toISOString(),
        transcript_text: transcriptText,
        user_id: 'demo-user'
      });
      const result = await response.json();
      setAnalysisResult(result);
      toast.success(`Analysis complete! Score: ${result.overall_score}/100`);
      
      // Reload dashboard
      await loadDashboard();
      
      // Clear form
      setTranscriptText('');
      setSessionTitle('');
    } catch (error) {
      console.error('Error analyzing:', error);
      toast.error('Failed to analyze transcript');
    } finally {
      setAnalyzing(false);
    }
  };

  // Transcribe and analyze
  const handleTranscribeAnalyze = async () => {
    if (!audioFile) {
      toast.error('Please select an audio file');
      return;
    }
    if (!sessionTitle.trim()) {
      toast.error('Please enter a session title');
      return;
    }

    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('file', audioFile);
      formData.append('title', sessionTitle);
      formData.append('persona_id', personaId);
      formData.append('date', new Date(sessionDate).toISOString());
      formData.append('user_id', 'demo-user');

      const response = await brain.transcribe_and_analyze(formData);
      const result = await response.json();
      setAnalysisResult(result);
      toast.success(`Analysis complete! Score: ${result.overall_score}/100`);
      
      // Reload dashboard
      await loadDashboard();
      
      // Clear form
      setAudioFile(null);
      setSessionTitle('');
    } catch (error: any) {
      console.error('Error transcribing:', error);
      toast.error(error.message || 'Failed to transcribe audio');
    } finally {
      setAnalyzing(false);
    }
  };

  const COLORS = ['#FF6B35', '#FFA726', '#FFC857', '#66BB6A'];
  
  // Prepare category pie chart data
  const getCategoryPieData = () => {
    if (!analysisResult?.analysis?.category_scores) return [];
    return Object.entries(analysisResult.analysis.category_scores).map(([key, value]: [string, any]) => ({
      name: key.replace(/_/g, ' ').split(' ').map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '),
      value: value,
      percentage: (value / 10) * 100
    }));
  };
  
  // Prepare core skills data (empathy, negotiation, compliance, call_control)
  const getCoreSkillsData = () => {
    if (!dashboardData?.recent_sessions?.length) return [];
    
    // Average scores across recent sessions
    const sessions = dashboardData.recent_sessions.filter((s: any) => s.analysis);
    if (sessions.length === 0) return [];
    
    const skills = ['empathy', 'negotiation', 'compliance', 'call_control'];
    return skills.map(skill => {
      const avg = sessions.reduce((sum: number, s: any) => {
        try {
          const analysis = typeof s.analysis === 'string' ? JSON.parse(s.analysis) : s.analysis;
          const catScores = analysis?.category_scores || {};
          // Map to our category names
          let value = 0;
          if (skill === 'empathy') value = catScores.problem_understanding || 0;
          if (skill === 'negotiation') value = catScores.negotiation || 0;
          if (skill === 'compliance') value = catScores.compliance_professionalism || 0;
          if (skill === 'call_control') value = (catScores.opening + catScores.closing) / 2 || 0;
          return sum + value;
        } catch {
          return sum;
        }
      }, 0) / sessions.length;
      
      return {
        skill: skill.charAt(0).toUpperCase() + skill.slice(1),
        score: Math.round(avg * 10) // Convert to 0-100
      };
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-white">Performance Dashboard</h1>
            <p className="text-slate-400 mt-1">Track your training progress and analyze sessions</p>
          </div>
          <div className="flex gap-2">
            {[7, 14, 30, 90].map((days) => (
              <Button
                key={days}
                variant={daysFilter === days ? 'default' : 'outline'}
                size="sm"
                onClick={() => setDaysFilter(days)}
                className={daysFilter === days ? 'bg-orange-600 hover:bg-orange-700' : ''}
              >
                {days}d
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-orange-500" />
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-400">Overall Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-white">
                    {dashboardData?.kpis?.overall_score ? Math.round(dashboardData.kpis.overall_score) : '—'}
                    <span className="text-lg text-slate-400">/100</span>
                  </div>
                  <Progress 
                    value={dashboardData?.kpis?.overall_score || 0} 
                    className="mt-2 h-2"
                  />
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-400">Hours Practiced</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-white">
                    {dashboardData?.kpis?.hours_practiced?.toFixed(1) || '0.0'}
                    <span className="text-lg text-slate-400">h</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-400">Sessions Completed</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-white">
                    {dashboardData?.kpis?.sessions_completed || 0}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-slate-400">Compliance Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-white">
                    {dashboardData?.kpis?.compliance_rate?.toFixed(0) || '0'}
                    <span className="text-lg text-slate-400">%</span>
                  </div>
                  <Progress 
                    value={dashboardData?.kpis?.compliance_rate || 0} 
                    className="mt-2 h-2"
                  />
                </CardContent>
              </Card>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Manual Ingestion Card */}
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Analyze Session</CardTitle>
                  <CardDescription>Paste a transcript or upload audio to analyze</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <TabsList className="grid w-full grid-cols-2 bg-slate-800">
                      <TabsTrigger value="paste" className="data-[state=active]:bg-orange-600">
                        <FileText className="w-4 h-4 mr-2" />
                        Paste Transcript
                      </TabsTrigger>
                      <TabsTrigger value="upload" className="data-[state=active]:bg-orange-600">
                        <Upload className="w-4 h-4 mr-2" />
                        Upload Audio
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="paste" className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label htmlFor="transcript" className="text-slate-300">Transcript</Label>
                        <Textarea
                          id="transcript"
                          placeholder="Paste your call transcript here...\n\nAgent: Good morning, this is John from Resolve First Collections...\nBorrower: Hello...\n\n(Use 'Agent:' and 'Borrower:' labels)"
                          value={transcriptText}
                          onChange={(e) => setTranscriptText(e.target.value)}
                          className="min-h-[200px] font-mono text-sm bg-slate-950 border-slate-700 text-white"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="title" className="text-slate-300">Session Title</Label>
                          <Input
                            id="title"
                            placeholder="e.g., Payment Plan Negotiation"
                            value={sessionTitle}
                            onChange={(e) => setSessionTitle(e.target.value)}
                            className="bg-slate-950 border-slate-700 text-white"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="persona" className="text-slate-300">Borrower Persona</Label>
                          <Select value={personaId} onValueChange={setPersonaId}>
                            <SelectTrigger className="bg-slate-950 border-slate-700 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="harry">Harry (Cooperative)</SelectItem>
                              <SelectItem value="sarah">Sarah (Disputing)</SelectItem>
                              <SelectItem value="robert">Robert (Financial Hardship)</SelectItem>
                              <SelectItem value="jennifer">Jennifer (Hostile)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="date" className="text-slate-300">Session Date</Label>
                        <Input
                          id="date"
                          type="date"
                          value={sessionDate}
                          onChange={(e) => setSessionDate(e.target.value)}
                          className="bg-slate-950 border-slate-700 text-white"
                        />
                      </div>

                      <Button
                        onClick={handleAnalyze}
                        disabled={analyzing}
                        className="w-full bg-orange-600 hover:bg-orange-700"
                      >
                        {analyzing ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Analyzing with AI...
                          </>
                        ) : (
                          'Analyze with AI'
                        )}
                      </Button>
                    </TabsContent>

                    <TabsContent value="upload" className="space-y-4 mt-4">
                      <div className="space-y-2">
                        <Label htmlFor="audio" className="text-slate-300">Audio File</Label>
                        <div className="border-2 border-dashed border-slate-700 rounded-lg p-8 text-center hover:border-orange-600 transition-colors cursor-pointer bg-slate-950"
                          onClick={() => document.getElementById('audio-input')?.click()}
                        >
                          <Upload className="w-12 h-12 mx-auto text-slate-500 mb-2" />
                          <p className="text-slate-400">
                            {audioFile ? audioFile.name : 'Click to select audio file'}
                          </p>
                          <p className="text-xs text-slate-500 mt-1">MP3, WAV, M4A supported</p>
                        </div>
                        <input
                          id="audio-input"
                          type="file"
                          accept=".mp3,.wav,.m4a"
                          className="hidden"
                          onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="title2" className="text-slate-300">Session Title</Label>
                          <Input
                            id="title2"
                            placeholder="e.g., Payment Plan Negotiation"
                            value={sessionTitle}
                            onChange={(e) => setSessionTitle(e.target.value)}
                            className="bg-slate-950 border-slate-700 text-white"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="persona2" className="text-slate-300">Borrower Persona</Label>
                          <Select value={personaId} onValueChange={setPersonaId}>
                            <SelectTrigger className="bg-slate-950 border-slate-700 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="harry">Harry (Cooperative)</SelectItem>
                              <SelectItem value="sarah">Sarah (Disputing)</SelectItem>
                              <SelectItem value="robert">Robert (Financial Hardship)</SelectItem>
                              <SelectItem value="jennifer">Jennifer (Hostile)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="date2" className="text-slate-300">Session Date</Label>
                        <Input
                          id="date2"
                          type="date"
                          value={sessionDate}
                          onChange={(e) => setSessionDate(e.target.value)}
                          className="bg-slate-950 border-slate-700 text-white"
                        />
                      </div>

                      <Button
                        onClick={handleTranscribeAnalyze}
                        disabled={analyzing}
                        className="w-full bg-orange-600 hover:bg-orange-700"
                      >
                        {analyzing ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Transcribing & Analyzing...
                          </>
                        ) : (
                          'Transcribe & Analyze'
                        )}
                      </Button>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>

              {/* Results Card */}
              {analysisResult && (
                <Card className="bg-slate-900/50 border-slate-800">
                  <CardHeader>
                    <CardTitle className="text-white">Analysis Results</CardTitle>
                    <CardDescription>AI-powered insights and scoring</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Overall Score Donut */}
                    <div className="text-center">
                      <div className="relative inline-block">
                        <svg className="w-32 h-32">
                          <circle
                            cx="64"
                            cy="64"
                            r="56"
                            fill="none"
                            stroke="#334155"
                            strokeWidth="12"
                          />
                          <circle
                            cx="64"
                            cy="64"
                            r="56"
                            fill="none"
                            stroke="#FF6B35"
                            strokeWidth="12"
                            strokeDasharray={`${(analysisResult.overall_score / 100) * 351.86} 351.86`}
                            strokeLinecap="round"
                            transform="rotate(-90 64 64)"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            <div className="text-3xl font-bold text-white">{analysisResult.overall_score}</div>
                            <div className="text-xs text-slate-400">/ 100</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dashboard Skills */}
                    {analysisResult.analysis?.dashboard_skills && (
                      <div className="grid grid-cols-2 gap-3">
                        {Object.entries(analysisResult.analysis.dashboard_skills).map(([skill, score]: [string, any]) => (
                          <div key={skill} className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                            <div className="text-xs text-slate-400 uppercase mb-1">
                              {skill.replace(/_/g, ' ')}
                            </div>
                            <div className="text-2xl font-bold text-white">
                              {typeof score === 'number' ? score.toFixed(1) : score}
                              <span className="text-sm text-slate-400">/10</span>
                            </div>
                            <div className="mt-2 w-full bg-slate-800 rounded-full h-1.5">
                              <div 
                                className="bg-orange-600 h-1.5 rounded-full transition-all"
                                style={{ width: `${((typeof score === 'number' ? score : 0) / 10) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Coaching */}
                    {analysisResult.analysis?.coaching && (
                      <div className="space-y-4">
                        {/* Top Wins */}
                        {analysisResult.analysis.coaching.top_wins?.length > 0 && (
                          <div className="bg-green-900/20 border border-green-800/50 rounded-lg p-3">
                            <h4 className="font-semibold text-green-400 text-sm mb-2 flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4" />
                              Top Wins
                            </h4>
                            <ul className="space-y-1">
                              {analysisResult.analysis.coaching.top_wins.map((win: string, idx: number) => (
                                <li key={idx} className="text-sm text-green-200 flex items-start gap-2">
                                  <span className="text-green-500 mt-0.5">•</span>
                                  <span>{win}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Focus Areas */}
                        {analysisResult.analysis.coaching.focus_areas?.length > 0 && (
                          <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-lg p-3">
                            <h4 className="font-semibold text-yellow-400 text-sm mb-2 flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4" />
                              Focus Areas
                            </h4>
                            <ul className="space-y-1">
                              {analysisResult.analysis.coaching.focus_areas.map((area: string, idx: number) => (
                                <li key={idx} className="text-sm text-yellow-200 flex items-start gap-2">
                                  <span className="text-yellow-500 mt-0.5">•</span>
                                  <span>{area}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Next Steps */}
                        {analysisResult.analysis.coaching.next_steps?.length > 0 && (
                          <div className="bg-blue-900/20 border border-blue-800/50 rounded-lg p-3">
                            <h4 className="font-semibold text-blue-400 text-sm mb-2 flex items-center gap-2">
                              <ArrowRight className="w-4 h-4" />
                              Next Steps
                            </h4>
                            <ul className="space-y-1">
                              {analysisResult.analysis.coaching.next_steps.map((step: string, idx: number) => (
                                <li key={idx} className="text-sm text-blue-200 flex items-start gap-2">
                                  <span className="text-blue-500 mt-0.5">•</span>
                                  <span>{step}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Category Pie Chart */}
                    {getCategoryPieData().length > 0 && (
                      <div>
                        <h4 className="font-semibold text-white text-sm mb-3">Category Distribution</h4>
                        <ResponsiveContainer width="100%" height={200}>
                          <PieChart>
                            <Pie
                              data={getCategoryPieData()}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={80}
                              fill="#8884d8"
                              paddingAngle={2}
                              dataKey="value"
                              label={({ name, percentage }) => `${name}: ${percentage.toFixed(0)}%`}
                            >
                              {getCategoryPieData().map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                              labelStyle={{ color: '#e2e8f0' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Core Skills Performance Chart */}
            {getCoreSkillsData().length > 0 && (
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-orange-500" />
                    Core Skills Performance
                  </CardTitle>
                  <CardDescription>Empathy, Negotiation, Compliance, Call Control</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={getCoreSkillsData()} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis type="number" domain={[0, 100]} stroke="#94a3b8" />
                      <YAxis type="category" dataKey="skill" stroke="#94a3b8" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                        labelStyle={{ color: '#e2e8f0' }}
                      />
                      <Bar dataKey="score" fill="#FF6B35" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Trends Section */}
            {dashboardData?.trend_data?.length > 0 && (
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-orange-500" />
                    Performance Trends
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={dashboardData.trend_data}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="date" stroke="#94a3b8" />
                      <YAxis stroke="#94a3b8" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                        labelStyle={{ color: '#e2e8f0' }}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="overall_score" 
                        stroke="#FF6B35" 
                        strokeWidth={2}
                        name="Overall Score"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Recent Sessions Table */}
            {dashboardData?.recent_sessions?.length > 0 && (
              <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Recent Sessions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-slate-800">
                          <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Date</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Title</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Persona</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Duration</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Score</th>
                          <th className="text-left py-3 px-4 text-sm font-medium text-slate-400">Outcome</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboardData.recent_sessions.map((session: any) => (
                          <tr key={session.session_id} className="border-b border-slate-800 hover:bg-slate-800/50">
                            <td className="py-3 px-4 text-sm text-slate-300">
                              {session.started_at ? new Date(session.started_at).toLocaleDateString() : '—'}
                            </td>
                            <td className="py-3 px-4 text-sm text-white">{session.title || 'Untitled'}</td>
                            <td className="py-3 px-4 text-sm text-slate-300 capitalize">{session.persona_id}</td>
                            <td className="py-3 px-4 text-sm text-slate-300">
                              {session.duration_mins ? `${session.duration_mins.toFixed(1)}m` : '—'}
                            </td>
                            <td className="py-3 px-4 text-sm">
                              {session.overall_score ? (
                                <span className="font-semibold text-white">{session.overall_score}/100</span>
                              ) : (
                                <span className="text-slate-500">—</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-sm">
                              {session.outcome ? (
                                <Badge variant="outline" className="capitalize">
                                  {session.outcome}
                                </Badge>
                              ) : (
                                <span className="text-slate-500">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}

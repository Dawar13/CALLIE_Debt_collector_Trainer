import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import brain from 'brain';
import { toast } from 'sonner';
import {
  FileText,
  ThumbsUp,
  Download,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  Copy,
  ChevronRight,
} from 'lucide-react';

export default function Reviews() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<any>(null);
  const [peerReviews, setPeerReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('ai-review');
  
  // Filters
  const [personaFilter, setPersonaFilter] = useState<string>('all');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('date');
  const [page, setPage] = useState(1);
  const [totalSessions, setTotalSessions] = useState(0);
  
  // Peer review form
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [toneRating, setToneRating] = useState([3]);
  const [clarityRating, setClarityRating] = useState([3]);
  const [complianceRating, setComplianceRating] = useState([3]);
  const [negotiationRating, setNegotiationRating] = useState([3]);
  const [positiveComment, setPositiveComment] = useState('');
  const [suggestionsComment, setSuggestionsComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  
  // Transcript search
  const [transcriptSearch, setTranscriptSearch] = useState('');

  // Load sessions on mount
  useEffect(() => {
    loadSessions();
  }, [personaFilter, outcomeFilter, sortBy, page]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const params: any = {
        user_id: 'demo_user',
        page,
        page_size: 20,
        sort_by: sortBy,
      };
      
      if (personaFilter !== 'all') params.persona_id = personaFilter;
      if (outcomeFilter !== 'all') params.outcome = outcomeFilter;
      
      const response = await brain.list_reviews(params);
      const data = await response.json();
      
      setSessions(data.sessions || []);
      setTotalSessions(data.total || 0);
      
      // Auto-select first session if none selected
      if (data.sessions?.length > 0 && !selectedSession) {
        loadSessionDetails(data.sessions[0].session_id);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const loadSessionDetails = async (sessionId: string) => {
    try {
      setDetailsLoading(true);
      const params = { user_id: 'demo_user' };
      
      const [sessionResponse, peerResponse] = await Promise.all([
        brain.get_session_review(sessionId, params),
        brain.get_peer_reviews(sessionId, { sort_by: 'newest' }),
      ]);
      
      const sessionData = await sessionResponse.json();
      const peerData = await peerResponse.json();
      
      setSelectedSession(sessionData);
      setPeerReviews(peerData.reviews || []);
    } catch (error) {
      console.error('Failed to load session details:', error);
      toast.error('Failed to load session details');
    } finally {
      setDetailsLoading(false);
    }
  };

  const submitPeerReview = async () => {
    if (!selectedSession) return;
    
    if (positiveComment.length < 100) {
      toast.error('Positive feedback must be at least 100 characters');
      return;
    }
    if (suggestionsComment.length < 100) {
      toast.error('Suggestions must be at least 100 characters');
      return;
    }
    
    try {
      const reviewData = {
        is_anonymous: isAnonymous,
        ratings: {
          tone: toneRating[0],
          clarity: clarityRating[0],
          compliance_awareness: complianceRating[0],
          negotiation: negotiationRating[0],
        },
        comment_positive: positiveComment,
        comment_suggestions: suggestionsComment,
        tags: selectedTags,
      };
      
      await brain.create_peer_review(selectedSession.session_id, { user_id: 'demo_user' }, reviewData);
      
      toast.success('Peer review submitted successfully!');
      
      // Reset form
      setPositiveComment('');
      setSuggestionsComment('');
      setSelectedTags([]);
      setToneRating([3]);
      setClarityRating([3]);
      setComplianceRating([3]);
      setNegotiationRating([3]);
      
      // Reload peer reviews
      const peerResponse = await brain.get_peer_reviews(selectedSession.session_id, { sort_by: 'newest' });
      const peerData = await peerResponse.json();
      setPeerReviews(peerData.reviews || []);
    } catch (error) {
      console.error('Failed to submit peer review:', error);
      toast.error('Failed to submit peer review');
    }
  };

  const copyTranscript = () => {
    if (selectedSession?.transcript_text) {
      navigator.clipboard.writeText(selectedSession.transcript_text);
      toast.success('Transcript copied to clipboard');
    }
  };

  const highlightText = (text: string, search: string) => {
    if (!search) return text;
    const parts = text.split(new RegExp(`(${search})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === search.toLowerCase() ? (
        <mark key={i} className="bg-[#dc2626] text-[#f5f5f5] px-1 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#f5f5f5]">
      <div className="max-w-[1600px] mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-[#f5f5f5] mb-2">Session Reviews</h1>
          <p className="text-[#a0a0a0]">Deep-dive analysis and peer feedback on your training sessions</p>
        </div>

        {/* Filters */}
        <div className="flex gap-4 mb-6 flex-wrap">
          <Select value={personaFilter} onValueChange={setPersonaFilter}>
            <SelectTrigger className="w-48 bg-[#1a1a1a] border-[#2a2a2a] text-[#f5f5f5]">
              <SelectValue placeholder="All Personas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Personas</SelectItem>
              <SelectItem value="sarah">Sarah (Cooperative)</SelectItem>
              <SelectItem value="robert">Robert (Disputing)</SelectItem>
              <SelectItem value="jennifer">Jennifer (Struggling)</SelectItem>
              <SelectItem value="harry">Harry (Hostile)</SelectItem>
            </SelectContent>
          </Select>

          <Select value={outcomeFilter} onValueChange={setOutcomeFilter}>
            <SelectTrigger className="w-48 bg-[#1a1a1a] border-[#2a2a2a] text-[#f5f5f5]">
              <SelectValue placeholder="All Outcomes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Outcomes</SelectItem>
              <SelectItem value="resolved">Resolved</SelectItem>
              <SelectItem value="partial">Partial</SelectItem>
              <SelectItem value="unresolved">Unresolved</SelectItem>
              <SelectItem value="dispute">Dispute</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-48 bg-[#1a1a1a] border-[#2a2a2a] text-[#f5f5f5]">
              <SelectValue placeholder="Sort By" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Newest First</SelectItem>
              <SelectItem value="score">Lowest Score First</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Main Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Sessions List */}
          <div className="lg:col-span-1 space-y-3 max-h-[800px] overflow-y-auto pr-2">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-32 bg-[#1a1a1a]" />
              ))
            ) : sessions.length === 0 ? (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-8 text-center">
                <FileText className="w-12 h-12 mx-auto mb-3 text-[#a0a0a0]" />
                <p className="text-[#a0a0a0]">No analyzed sessions found</p>
              </Card>
            ) : (
              sessions.map((session) => (
                <Card
                  key={session.session_id}
                  onClick={() => loadSessionDetails(session.session_id)}
                  className={`p-4 cursor-pointer transition-all hover:bg-[#2a2a2a] ${
                    selectedSession?.session_id === session.session_id
                      ? 'bg-[#2a2a2a] border-[#dc2626]'
                      : 'bg-[#1a1a1a] border-[#2a2a2a]'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-[#f5f5f5] text-sm mb-1">{session.title}</h3>
                      <p className="text-xs text-[#a0a0a0]">
                        {new Date(session.date).toLocaleDateString()} • {session.persona_name}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#a0a0a0]" />
                  </div>
                  
                  <div className="flex items-center gap-2 mt-2">
                    {session.overall_score !== null && (
                      <Badge className="bg-[#dc2626]/20 text-[#dc2626] border-[#dc2626]/30">
                        {session.overall_score}/100
                      </Badge>
                    )}
                    {session.outcome && (
                      <Badge variant="outline" className="text-xs border-[#2a2a2a] text-[#a0a0a0]">
                        {session.outcome}
                      </Badge>
                    )}
                    {session.flags?.length > 0 && (
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                  
                  {session.peer_review_count > 0 && (
                    <div className="flex items-center gap-1 mt-2 text-xs text-[#a0a0a0]">
                      <ThumbsUp className="w-3 h-3" />
                      <span>{session.peer_review_count} peer reviews</span>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>

          {/* Right: Details Drawer */}
          <div className="lg:col-span-2">
            {detailsLoading ? (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-8">
                <Skeleton className="h-12 bg-[#2a2a2a] mb-4" />
                <Skeleton className="h-64 bg-[#2a2a2a]" />
              </Card>
            ) : !selectedSession ? (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-12 text-center">
                <FileText className="w-16 h-16 mx-auto mb-4 text-[#a0a0a0]" />
                <p className="text-[#a0a0a0]">Select a session to view details</p>
              </Card>
            ) : (
              <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-6">
                {/* Session Header */}
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-[#f5f5f5] mb-2">{selectedSession.title}</h2>
                  <div className="flex items-center gap-3 text-sm text-[#a0a0a0]">
                    <span>{new Date(selectedSession.started_at).toLocaleString()}</span>
                    <span>•</span>
                    <span>{Math.floor((selectedSession.duration_sec || 0) / 60)} min</span>
                    <span>•</span>
                    <span>{selectedSession.persona_name}</span>
                  </div>
                </div>

                {/* Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="bg-[#2a2a2a] border border-[#2a2a2a] mb-6">
                    <TabsTrigger value="ai-review" className="data-[state=active]:bg-[#dc2626] data-[state=active]:text-[#f5f5f5]">
                      AI Review
                    </TabsTrigger>
                    <TabsTrigger value="peer-reviews" className="data-[state=active]:bg-[#dc2626] data-[state=active]:text-[#f5f5f5]">
                      Peer Reviews ({peerReviews.length})
                    </TabsTrigger>
                    <TabsTrigger value="transcript" className="data-[state=active]:bg-[#dc2626] data-[state=active]:text-[#f5f5f5]">
                      Transcript
                    </TabsTrigger>
                  </TabsList>

                  {/* AI Review Tab */}
                  <TabsContent value="ai-review" className="space-y-6">
                    {/* Overall Score */}
                    <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-[#2a2a2a]">
                      <h3 className="text-lg font-semibold mb-4 text-[#f5f5f5]">Overall Performance</h3>
                      <div className="flex items-center gap-4">
                        <div className="text-5xl font-bold text-[#dc2626]">
                          {selectedSession.overall_score || 0}
                        </div>
                        <div className="flex-1">
                          <div className="h-3 bg-[#2a2a2a] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#dc2626] to-[#b91c1c]"
                              style={{ width: `${selectedSession.overall_score || 0}%` }}
                            />
                          </div>
                          <p className="text-sm text-[#a0a0a0] mt-2">
                            {selectedSession.overall_score >= 80
                              ? 'Excellent performance!'
                              : selectedSession.overall_score >= 60
                              ? 'Good work, room for improvement'
                              : 'Needs significant improvement'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Category Scores */}
                    {selectedSession.category_scores && (
                      <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-[#2a2a2a]">
                        <h3 className="text-lg font-semibold mb-4 text-[#f5f5f5]">Category Breakdown</h3>
                        <div className="space-y-4">
                          {Object.entries(selectedSession.category_scores).map(([category, score]: [string, any]) => (
                            <div key={category}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium capitalize text-[#f5f5f5]">
                                  {category.replace(/_/g, ' ')}
                                </span>
                                <span className="text-[#dc2626] font-semibold">{score}/10</span>
                              </div>
                              <div className="h-2 bg-[#2a2a2a] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#dc2626]"
                                  style={{ width: `${(score / 10) * 100}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Dashboard Skills */}
                    {selectedSession.dashboard_skills && (
                      <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-[#2a2a2a]">
                        <h3 className="text-lg font-semibold mb-4 text-[#f5f5f5]">Core Skills</h3>
                        <div className="grid grid-cols-2 gap-4">
                          {Object.entries(selectedSession.dashboard_skills).map(([skill, value]: [string, any]) => (
                            <div key={skill} className="bg-[#2a2a2a] rounded-xl p-4">
                              <div className="text-2xl font-bold text-[#dc2626] mb-1">{value}</div>
                              <div className="text-xs text-[#a0a0a0] capitalize">{skill.replace(/_/g, ' ')}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Compliance Flags */}
                    {selectedSession.flags && selectedSession.flags.length > 0 && (
                      <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-6">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="w-5 h-5 text-rose-400 mt-1" />
                          <div>
                            <h3 className="text-lg font-semibold mb-2 text-rose-300">Compliance Flags</h3>
                            <ul className="space-y-1">
                              {selectedSession.flags.map((flag: string, idx: number) => (
                                <li key={idx} className="text-sm text-rose-200">
                                  • {flag}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Coaching */}
                    {selectedSession.coaching && (
                      <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-[#2a2a2a]">
                        <h3 className="text-lg font-semibold mb-4 text-[#f5f5f5]">Coaching from CALLIE</h3>
                        
                        {selectedSession.coaching.wins && selectedSession.coaching.wins.length > 0 && (
                          <div className="mb-4">
                            <div className="flex items-center gap-2 mb-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                              <h4 className="font-semibold text-emerald-400">Top Wins</h4>
                            </div>
                            <ul className="space-y-1 ml-6">
                              {selectedSession.coaching.wins.map((win: string, idx: number) => (
                                <li key={idx} className="text-sm text-[#f5f5f5]">• {win}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {selectedSession.coaching.focus_areas && selectedSession.coaching.focus_areas.length > 0 && (
                          <div className="mb-4">
                            <div className="flex items-center gap-2 mb-2">
                              <XCircle className="w-4 h-4 text-amber-400" />
                              <h4 className="font-semibold text-amber-400">Focus Areas</h4>
                            </div>
                            <ul className="space-y-1 ml-6">
                              {selectedSession.coaching.focus_areas.map((area: string, idx: number) => (
                                <li key={idx} className="text-sm text-[#f5f5f5]">• {area}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {selectedSession.coaching.next_steps && selectedSession.coaching.next_steps.length > 0 && (
                          <div>
                            <h4 className="font-semibold text-[#f5f5f5] mb-2">Next Steps</h4>
                            <ul className="space-y-1 ml-6">
                              {selectedSession.coaching.next_steps.map((step: string, idx: number) => (
                                <li key={idx} className="text-sm text-[#f5f5f5]">• {step}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Export Button */}
                    <Button
                      onClick={() => toast.info('PDF export coming soon!')}
                      className="w-full bg-[#dc2626] hover:bg-[#b91c1c] text-[#f5f5f5]"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export as PDF
                    </Button>
                  </TabsContent>

                  {/* Peer Reviews Tab */}
                  <TabsContent value="peer-reviews" className="space-y-6">
                    {/* New Review Form */}
                    <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-[#2a2a2a]">
                      <h3 className="text-lg font-semibold mb-4 text-[#f5f5f5]">Submit Peer Review</h3>
                      
                      <div className="flex items-center gap-2 mb-6">
                        <Switch checked={isAnonymous} onCheckedChange={setIsAnonymous} />
                        <Label className="text-[#f5f5f5]">Post anonymously</Label>
                      </div>
                      
                      <div className="space-y-4 mb-4">
                        <div>
                          <Label className="text-[#f5f5f5] mb-2 block">Tone ({toneRating[0]}/5)</Label>
                          <Slider value={toneRating} onValueChange={setToneRating} max={5} step={1} />
                        </div>
                        <div>
                          <Label className="text-[#f5f5f5] mb-2 block">Clarity ({clarityRating[0]}/5)</Label>
                          <Slider value={clarityRating} onValueChange={setClarityRating} max={5} step={1} />
                        </div>
                        <div>
                          <Label className="text-[#f5f5f5] mb-2 block">Compliance Awareness ({complianceRating[0]}/5)</Label>
                          <Slider value={complianceRating} onValueChange={setComplianceRating} max={5} step={1} />
                        </div>
                        <div>
                          <Label className="text-[#f5f5f5] mb-2 block">Negotiation ({negotiationRating[0]}/5)</Label>
                          <Slider value={negotiationRating} onValueChange={setNegotiationRating} max={5} step={1} />
                        </div>
                      </div>
                      
                      <div className="space-y-4 mb-4">
                        <div>
                          <Label className="text-[#f5f5f5] mb-2 block">
                            What went well ({positiveComment.length}/100 min)
                          </Label>
                          <Textarea
                            value={positiveComment}
                            onChange={(e) => setPositiveComment(e.target.value)}
                            placeholder="Describe what the agent did well..."
                            className="bg-[#2a2a2a] border-[#2a2a2a] text-[#f5f5f5] min-h-24"
                          />
                        </div>
                        <div>
                          <Label className="text-[#f5f5f5] mb-2 block">
                            Suggestions ({suggestionsComment.length}/100 min)
                          </Label>
                          <Textarea
                            value={suggestionsComment}
                            onChange={(e) => setSuggestionsComment(e.target.value)}
                            placeholder="Provide constructive suggestions..."
                            className="bg-[#2a2a2a] border-[#2a2a2a] text-[#f5f5f5] min-h-24"
                          />
                        </div>
                      </div>
                      
                      <Button
                        onClick={submitPeerReview}
                        className="w-full bg-[#dc2626] hover:bg-[#b91c1c] text-[#f5f5f5]"
                      >
                        Submit Review
                      </Button>
                    </div>

                    {/* Existing Reviews */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-[#f5f5f5]">All Reviews ({peerReviews.length})</h3>
                      
                      {peerReviews.length === 0 ? (
                        <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-8 text-center">
                          <p className="text-[#a0a0a0]">No peer reviews yet. Be the first!</p>
                        </Card>
                      ) : (
                        peerReviews.map((review) => (
                          <Card key={review.review_id} className="bg-[#1a1a1a] border-[#2a2a2a] p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <p className="font-semibold text-[#f5f5f5]">{review.author_alias}</p>
                                <p className="text-xs text-[#a0a0a0]">
                                  {new Date(review.created_at).toLocaleString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" className="text-[#a0a0a0] hover:text-[#dc2626]">
                                  <ThumbsUp className="w-4 h-4 mr-1" />
                                  {review.upvotes}
                                </Button>
                              </div>
                            </div>
                            
                            <div className="grid grid-cols-4 gap-2 mb-3">
                              <div className="text-center bg-[#2a2a2a] rounded p-2">
                                <div className="text-[#dc2626] font-semibold">{review.ratings.tone}/5</div>
                                <div className="text-xs text-[#a0a0a0]">Tone</div>
                              </div>
                              <div className="text-center bg-[#2a2a2a] rounded p-2">
                                <div className="text-[#dc2626] font-semibold">{review.ratings.clarity}/5</div>
                                <div className="text-xs text-[#a0a0a0]">Clarity</div>
                              </div>
                              <div className="text-center bg-[#2a2a2a] rounded p-2">
                                <div className="text-[#dc2626] font-semibold">{review.ratings.compliance_awareness}/5</div>
                                <div className="text-xs text-[#a0a0a0]">Compliance</div>
                              </div>
                              <div className="text-center bg-[#2a2a2a] rounded p-2">
                                <div className="text-[#dc2626] font-semibold">{review.ratings.negotiation}/5</div>
                                <div className="text-xs text-[#a0a0a0]">Negotiation</div>
                              </div>
                            </div>
                            
                            <div className="space-y-2">
                              <div>
                                <p className="text-sm font-semibold text-emerald-400 mb-1">✓ What went well:</p>
                                <p className="text-sm text-[#f5f5f5]">{review.comment_positive}</p>
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-amber-400 mb-1">→ Suggestions:</p>
                                <p className="text-sm text-[#f5f5f5]">{review.comment_suggestions}</p>
                              </div>
                            </div>
                          </Card>
                        ))
                      )}
                    </div>
                  </TabsContent>

                  {/* Transcript Tab */}
                  <TabsContent value="transcript" className="space-y-4">
                    <div className="flex gap-2 mb-4">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a0a0a0]" />
                        <input
                          type="text"
                          placeholder="Search transcript..."
                          value={transcriptSearch}
                          onChange={(e) => setTranscriptSearch(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg text-[#f5f5f5] placeholder:text-[#a0a0a0]"
                        />
                      </div>
                      <Button
                        onClick={copyTranscript}
                        variant="outline"
                        className="border-[#2a2a2a] text-[#f5f5f5] hover:bg-[#2a2a2a]"
                      >
                        <Copy className="w-4 h-4 mr-2" />
                        Copy
                      </Button>
                    </div>
                    
                    {selectedSession.transcript_text ? (
                      <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-6">
                        <pre className="whitespace-pre-wrap font-mono text-sm text-[#f5f5f5] leading-relaxed">
                          {highlightText(selectedSession.transcript_text, transcriptSearch)}
                        </pre>
                      </Card>
                    ) : (
                      <Card className="bg-[#1a1a1a] border-[#2a2a2a] p-8 text-center">
                        <p className="text-[#a0a0a0]">No transcript available</p>
                      </Card>
                    )}
                  </TabsContent>
                </Tabs>
              </Card>
            )}
          </div>
        </div>

        {/* Pagination */}
        {totalSessions > 20 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <Button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              variant="outline"
              className="border-[#2a2a2a] text-[#f5f5f5]"
            >
              Previous
            </Button>
            <span className="text-[#a0a0a0] px-4">
              Page {page} of {Math.ceil(totalSessions / 20)}
            </span>
            <Button
              onClick={() => setPage(page + 1)}
              disabled={page >= Math.ceil(totalSessions / 20)}
              variant="outline"
              className="border-[#2a2a2a] text-[#f5f5f5]"
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

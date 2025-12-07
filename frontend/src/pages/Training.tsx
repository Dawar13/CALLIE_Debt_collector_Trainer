import { useEffect, useState, useRef } from 'react';
import Vapi from '@vapi-ai/web';
import brain from 'brain';
import { PersonaData, SessionSummary } from 'types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Clock, Mic, MessageSquare, Loader2, FileText, Phone, PhoneOff, ChevronLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import ChatInterface from 'components/ChatInterface';

let vapi: Vapi | null = null;

export default function Training() {
  // Demo user ID for open access
  const userId = 'demo-user';
  const [personas, setPersonas] = useState<PersonaData[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPersona, setSelectedPersona] = useState<PersonaData | null>(null);
  const [isCallActive, setIsCallActive] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [currentPersonaId, setCurrentPersonaId] = useState<string | null>(null);
  const [currentCallId, setCurrentCallId] = useState<string | null>(null);
  const [transcriptModal, setTranscriptModal] = useState<SessionSummary | null>(null);
  const [fetchingTranscript, setFetchingTranscript] = useState(false);
  const [vapiReady, setVapiReady] = useState(false);

  // Chat state
  const [activeChatSession, setActiveChatSession] = useState<{
    sessionId: string;
    personaName: string;
    personaDescription: string;
  } | null>(null);
  const [startingChat, setStartingChat] = useState(false);

  // Use refs to avoid stale closures in event handlers
  const sessionIdRef = useRef<string | null>(null);
  const personaIdRef = useRef<string | null>(null);

  // Sync refs with state
  useEffect(() => {
    sessionIdRef.current = currentSessionId;
    personaIdRef.current = currentPersonaId;
    console.log('📌 Updated refs:', { sessionId: currentSessionId, personaId: currentPersonaId });
  }, [currentSessionId, currentPersonaId]);

  // Initialize VAPI client
  useEffect(() => {
    const initVapi = async () => {
      try {
        const response = await brain.get_vapi_config();
        const config = await response.json();
        
        if (config.public_key) {
          vapi = new Vapi(config.public_key);
          
          // Register event listeners immediately on init
          vapi.on('call-start', async (data: any) => {
            console.log('🎯 VAPI call-start event fired!');
            console.log('📦 Full event data:', JSON.stringify(data, null, 2));
            console.log('📦 data keys:', Object.keys(data || {}));
            
            // Try all possible locations for call ID
            const callId = data?.call?.id || data?.callId || data?.id;
            console.log('🔍 Extracted call ID:', callId);
            
            // Use refs to get current values (not stale closures)
            const sessionId = sessionIdRef.current;
            const personaId = personaIdRef.current;
            
            // Log current state
            console.log('📊 Current state (from refs):', {
              sessionId,
              personaId,
              hasCallId: !!callId
            });
            
            if (callId && sessionId && personaId) {
              console.log('✅ All required data present - triggering analysis');
              console.log('📤 Calling fetch_one with:', {
                session_id: sessionId,
                call_id: callId,
                persona_id: personaId
              });
              
              try {
                const response = await brain.fetch_one({
                  session_id: sessionId,
                  call_id: callId,
                  persona_id: personaId
                });
                const result = await response.json();
                console.log('✅ fetch_one response:', result);
                toast.success('AI analysis in progress...');
              } catch (error) {
                console.error('❌ fetch_one failed:', error);
                toast.error('Failed to start AI analysis');
              }
            } else {
              console.error('❌ Missing required data:', {
                hasCallId: !!callId,
                hasSessionId: !!sessionId,
                hasPersonaId: !!personaId
              });
            }
          });
          
          vapi.on('call-end', (data: any) => {
            console.log('🎯 VAPI call-end event fired!');
            console.log('📦 Full event data:', JSON.stringify(data, null, 2));
            
            const callId = data?.callId || data?.call?.id || data?.id || null;
            console.log('🔍 Extracted call ID:', callId);
            
            if (callId) {
              handleCallEnd(callId);
            } else {
              console.error('❌ No call ID in call-end event');
              toast.error('Call ended but could not capture call ID');
              setIsCallActive(false);
            }
          });
          
          vapi.on('speech-start', () => {
            console.log('🎯 VAPI speech-start event');
          });
          
          vapi.on('speech-end', () => {
            console.log('🎯 VAPI speech-end event');
          });
          
          vapi.on('message', (msg: any) => {
            console.log('🎯 VAPI message event:', msg);
          });
          
          vapi.on('error', (error: any) => {
            console.error('🎯 VAPI error event:', error);
            toast.error('Voice call error occurred');
            setIsCallActive(false);
          });
          
          setVapiReady(true);
          console.log('✅ VAPI client initialized with event listeners');
        } else {
          console.error('❌ No VAPI public key found');
          toast.error('VAPI configuration missing');
        }
      } catch (error) {
        console.error('Failed to initialize VAPI:', error);
        toast.error('Failed to initialize voice client');
      }
    };
    
    initVapi();
    
    // Cleanup on unmount
    return () => {
      if (vapi) {
        console.log('🧹 Cleaning up VAPI listeners');
        vapi.removeAllListeners();
      }
    };
  }, []);

  // Load personas and sessions
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [personasRes, sessionsRes] = await Promise.all([
        brain.list_personas(),
        brain.list_sessions({ limit: 20 })
      ]);
      
      const personasData = await personasRes.json();
      const sessionsData = await sessionsRes.json();
      
      setPersonas(personasData);
      setSessions(sessionsData.sessions); // Extract sessions array from response
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error('Failed to load training data');
    } finally {
      setLoading(false);
    }
  };

  // Start voice call
  const handleStartVoice = async (persona: PersonaData) => {
    if (!vapi || !vapiReady) {
      toast.error('Voice client not ready');
      return;
    }

    try {
      const response = await brain.start_voice_call({ persona_id: persona.persona_id });
      const data = await response.json();
      
      // Store all IDs BEFORE starting VAPI call
      setCurrentSessionId(data.session_id);
      setCurrentPersonaId(persona.persona_id);
      setSelectedPersona(null);
      
      console.log('📞 Starting VAPI call with:', {
        session_id: data.session_id,
        assistant_id: data.assistant_id,
        persona_id: persona.persona_id
      });
      
      // Start VAPI call
      await vapi.start(data.assistant_id, {
        metadata: {
          sessionId: data.session_id,
          userId: userId,
          personaName: data.persona_name
        }
      });
      
      setIsCallActive(true);
      toast.success(`Call started with ${data.persona_name}`);
      
    } catch (error) {
      console.error('Failed to start call:', error);
      toast.error('Failed to start voice call');
    }
  };

  // Start chat session
  const handleStartChat = async (persona: PersonaData) => {
    setStartingChat(true);
    try {
      const response = await brain.start_chat({
        persona_id: persona.persona_id,
        user_id: userId
      });
      const data = await response.json();
      
      setActiveChatSession({
        sessionId: data.session_id,
        personaName: persona.name,
        personaDescription: persona.description
      });
      setSelectedPersona(null);
      toast.success(`Chat started with ${persona.name}`);
    } catch (error) {
      console.error('Failed to start chat:', error);
      toast.error('Failed to start chat session');
    } finally {
      setStartingChat(false);
    }
  };

  // End chat session
  const handleEndChat = () => {
    // Close instantly - no API call needed just to close the UI
    setActiveChatSession(null);
    // Reload sessions to show the completed chat in history
    loadData();
  };

  // Handle call end
  const handleCallEnd = async (callId: string) => {
    console.log('🔍 handleCallEnd called with:', {
      callId,
      currentSessionId,
      hasVapi: !!vapi,
      sessionsCount: sessions.length
    });
    
    setIsCallActive(false);
    setCurrentCallId(callId);
    
    if (!currentSessionId) {
      console.error('❌ No currentSessionId found!');
      toast.error('Session ID not found - cannot analyze call');
      return;
    }
    
    // Fetch transcript and analyze with Gemini
    setFetchingTranscript(true);
    toast.info('Analyzing call with AI...');
    
    try {
      // Just reload sessions - the analysis already happened on call-start
      await loadData();
      toast.success('Call analyzed successfully!');
    } catch (error) {
      console.error('❌ Failed to load updated sessions:', error);
      toast.error('Failed to refresh session data');
    } finally {
      setFetchingTranscript(false);
      setCurrentSessionId(null);
      setCurrentPersonaId(null);
      setCurrentCallId(null);
    }
  };

  // End call manually
  const handleEndCall = () => {
    if (vapi) {
      vapi.stop();
    }
  };

  // VAPI event listeners
  useEffect(() => {
    if (!vapi) return;

    vapi.on('call-start', async (data: any) => {
      console.log('✅ VAPI call started');
      console.log('🔍 VAPI call-start data:', JSON.stringify(data, null, 2));
      
      // Capture call ID from call-start event
      const callId = data?.call?.id || data?.callId || data?.id;
      console.log('🔍 Captured call ID:', callId);
      console.log('🔍 Current session:', currentSessionId);
      console.log('🔍 Current persona:', currentPersonaId);
      
      if (callId && currentSessionId && currentPersonaId) {
        console.log('📝 Triggering analysis for session:', currentSessionId);
        try {
          const response = await brain.fetch_one({
            session_id: currentSessionId,
            call_id: callId,
            persona_id: currentPersonaId
          });
          const result = await response.json();
          console.log('✅ Analysis triggered:', result);
          toast.success('AI analysis in progress...');
        } catch (error) {
          console.error('❌ Failed to trigger analysis:', error);
          toast.error('Failed to start AI analysis');
        }
      } else {
        console.error('❌ Missing required data for analysis:', {
          hasCallId: !!callId,
          hasSessionId: !!currentSessionId,
          hasPersonaId: !!currentPersonaId
        });
      }
    });
    
    vapi.on('call-end', (data: any) => {
      console.log('✅ VAPI call ended');
      console.log('🔍 VAPI call-end data:', JSON.stringify(data, null, 2));
      
      // Try multiple possible call ID locations
      const callId = data?.callId || data?.call?.id || data?.id || null;
      console.log('🔍 Resolved callId:', callId);
      
      if (callId) {
        handleCallEnd(callId);
      } else {
        console.error('❌ No call ID found in VAPI call-end event data');
        toast.error('Call ended but could not capture call ID for analysis');
        setIsCallActive(false);
      }
    });
    
    vapi.on('error', (error: any) => {
      console.error('❌ VAPI error:', error);
      toast.error('Voice call error occurred');
      setIsCallActive(false);
    });
    
    return () => {
      if (vapi) {
        vapi.removeAllListeners();
      }
    };
  }, [vapi, currentSessionId, currentPersonaId]);

  // Format duration
  const formatDuration = (seconds: number | null | undefined) => {
    if (!seconds) return '-';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Format date
  const formatDate = (date: string | null | undefined) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get status badge
  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      completed: { className: 'bg-success/10 text-success border-success/20', label: 'Completed' },
      processing: { className: 'bg-orange/10 text-orange border-orange/20', label: 'Processing' },
      failed: { className: 'bg-error/10 text-error border-error/20', label: 'Failed' },
      initiated: { className: 'bg-slate-500/10 text-slate-400 border-slate-500/20', label: 'Initiated' }
    };
    
    const variant = variants[status] || variants.initiated;
    return (
      <Badge className={variant.className}>
        {variant.label}
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-navy flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-orange animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy">
      {/* Call Status Indicator */}
      {isCallActive && (
        <div className="sticky top-0 z-50 bg-orange/10 border-b border-orange/20 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 bg-orange rounded-full animate-pulse" />
              <span className="text-sm font-medium text-orange">In call...</span>
            </div>
            <Button
              onClick={handleEndCall}
              variant="destructive"
              size="sm"
              className="bg-error hover:bg-error/90"
            >
              <PhoneOff className="h-4 w-4 mr-2" />
              End Call
            </Button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Show Chat Interface if active */}
        {activeChatSession ? (
          <div>
            {/* Chat Header */}
            <div className="mb-6">
              <Button
                onClick={handleEndChat}
                variant="outline"
                className="border-white/10 text-white hover:bg-white/5 mb-4"
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                End Chat & Return
              </Button>
              <h1 className="text-4xl font-bold text-white mb-3">
                Chat with {activeChatSession.personaName}
              </h1>
              <p className="text-lg text-white/70">
                {activeChatSession.personaDescription}
              </p>
            </div>

            {/* Chat Interface */}
            <ChatInterface 
              sessionId={activeChatSession.sessionId}
              personaName={activeChatSession.personaName}
              personaDescription={activeChatSession.personaDescription}
              onClose={handleEndChat}
            />
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="mb-12">
              <h1 className="text-4xl font-bold text-white mb-3">Voice Training Simulator</h1>
              <p className="text-lg text-white/70">
                Select an AI persona below to start a realistic voice simulation and practice your collection skills.
              </p>
            </div>

            {/* Persona Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
              {personas.map((persona) => (
                <Card
                  key={persona.persona_id}
                  className="bg-slate border-white/10 hover:border-orange/30 transition-all duration-300 overflow-hidden group"
                >
                  <div className="p-6">
                    {/* Avatar */}
                    <div 
                      className="w-16 h-16 rounded-full mb-4 flex items-center justify-center text-2xl font-bold text-navy"
                      style={{ backgroundColor: persona.avatar_color }}
                    >
                      {persona.name.charAt(0)}
                    </div>

                    {/* Name & Title */}
                    <h3 className="text-xl font-bold text-white mb-1">{persona.name}</h3>
                    <p className="text-sm text-orange mb-3">{persona.title}</p>

                    {/* Description */}
                    <p className="text-sm text-white/70 mb-4 line-clamp-2">
                      {persona.description}
                    </p>

                    {/* Skills Tested */}
                    <div className="flex flex-wrap gap-2 mb-6">
                      {persona.tags.slice(0, 3).map((tag, idx) => (
                        <Badge
                          key={idx}
                          className="bg-white/5 text-white/60 border-white/10 text-xs"
                        >
                          {tag}
                        </Badge>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    <div className="space-y-2">
                      <Button
                        onClick={() => setSelectedPersona(persona)}
                        disabled={isCallActive || !persona.vapi_assistant_id}
                        className="w-full bg-gradient-to-r from-orange to-amber hover:from-orange/90 hover:to-amber/90 text-navy font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        title={!persona.vapi_assistant_id ? 'VAPI assistant not configured for this persona' : ''}
                      >
                        <Mic className="h-4 w-4 mr-2" />
                        Start Voice Call
                      </Button>
                      <Button
                        onClick={() => handleStartChat(persona)}
                        disabled={isCallActive || startingChat}
                        variant="outline"
                        className="w-full border-orange/20 text-orange hover:bg-orange/10 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {startingChat ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <MessageSquare className="h-4 w-4 mr-2" />
                        )}
                        Start Chat Session
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            {/* Recent Sessions */}
            <div>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Recent Training Sessions</h2>
                <Button
                  onClick={loadData}
                  variant="outline"
                  size="sm"
                  className="border-white/10 text-white hover:bg-white/5"
                >
                  Refresh
                </Button>
              </div>

              {sessions.length === 0 ? (
                <Card className="bg-slate border-white/10 p-12 text-center">
                  <FileText className="h-12 w-12 text-white/30 mx-auto mb-4" />
                  <p className="text-white/60">No training sessions yet. Start your first call above!</p>
                </Card>
              ) : (
                <Card className="bg-slate border-white/10 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="px-6 py-4 text-left text-sm font-semibold text-white/70">Date</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-white/70">Persona</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-white/70">Status</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-white/70">Duration</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold text-white/70">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sessions.map((session) => (
                          <tr key={session.session_id} className="border-b border-white/5 hover:bg-white/5">
                            <td className="px-6 py-4 text-sm text-white">
                              {formatDate(session.created_at)}
                            </td>
                            <td className="px-6 py-4 text-sm text-white font-medium">
                              {session.persona_name}
                            </td>
                            <td className="px-6 py-4">
                              {getStatusBadge(session.status)}
                            </td>
                            <td className="px-6 py-4 text-sm text-white/70">
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4" />
                                {formatDuration(session.duration_sec)}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {session.transcript_text ? (
                                <Button
                                  onClick={() => setTranscriptModal(session)}
                                  size="sm"
                                  variant="outline"
                                  className="border-orange/20 text-orange hover:bg-orange/10"
                                >
                                  <FileText className="h-4 w-4 mr-2" />
                                  View Transcript
                                </Button>
                              ) : (
                                <span className="text-sm text-white/40">No transcript</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </div>
          </>
        )}
      </div>

      {/* Start Call Confirmation Modal */}
      <Dialog open={selectedPersona !== null} onOpenChange={() => setSelectedPersona(null)}>
        <DialogContent className="bg-slate border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-2xl">Start Voice Training</DialogTitle>
            <DialogDescription className="text-white/70">
              You're about to start a live voice simulation with {selectedPersona?.name}.
            </DialogDescription>
          </DialogHeader>
          
          {selectedPersona && (
            <div className="py-4">
              <div 
                className="w-20 h-20 rounded-full mb-4 flex items-center justify-center text-3xl font-bold text-navy mx-auto"
                style={{ backgroundColor: selectedPersona.avatar_color }}
              >
                {selectedPersona.name.charAt(0)}
              </div>
              <h3 className="text-xl font-bold text-center mb-2">
                {selectedPersona.name} — {selectedPersona.title}
              </h3>
              <p className="text-sm text-white/70 text-center mb-4">
                {selectedPersona.description}
              </p>
              <div className="flex flex-wrap gap-2 justify-center">
                {selectedPersona.tags.map((tag, idx) => (
                  <Badge
                    key={idx}
                    className="bg-white/5 text-white/60 border-white/10"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => setSelectedPersona(null)}
              variant="outline"
              className="border-white/10 text-white hover:bg-white/5"
            >
              Cancel
            </Button>
            <Button
              onClick={() => selectedPersona && handleStartVoice(selectedPersona)}
              className="bg-gradient-to-r from-orange to-amber hover:from-orange/90 hover:to-amber/90 text-navy font-semibold"
            >
              <Phone className="h-4 w-4 mr-2" />
              Start Voice Call
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transcript Modal */}
      <Dialog open={transcriptModal !== null} onOpenChange={() => setTranscriptModal(null)}>
        <DialogContent className="bg-slate border-white/10 text-white max-w-3xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-2xl">Call Transcript</DialogTitle>
            <DialogDescription className="text-white/70">
              {transcriptModal?.persona_name} — {formatDate(transcriptModal?.created_at)}
            </DialogDescription>
          </DialogHeader>
          
          {transcriptModal && (
            <div className="py-4">
              <div className="bg-navy/50 rounded-lg p-6 max-h-96 overflow-y-auto">
                <pre className="text-sm text-white/90 whitespace-pre-wrap font-mono leading-relaxed">
                  {transcriptModal.transcript_text || 'No transcript available'}
                </pre>
              </div>
              
              <div className="mt-4 flex items-center justify-between text-sm text-white/60">
                <span>Duration: {formatDuration(transcriptModal.duration_sec)}</span>
                <span>Status: {transcriptModal.status}</span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => setTranscriptModal(null)}
              className="bg-orange hover:bg-orange/90"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * TypeScript types for training session analysis and dashboard data.
 */

// Analysis structure from Gemini
export interface SessionAnalysis {
  scores: {
    empathy: number;
    negotiation: number;
    compliance: number;
    call_control: number;
    overall: number;
  };
  compliance: {
    recording_notice: 'present' | 'missing' | 'unclear';
    party_verification_before_mini_miranda: 'yes' | 'no' | 'unclear';
    mini_miranda: 'correct' | 'incorrect' | 'missing';
    no_threats_or_misreps: boolean;
    third_party_disclosure_avoided: boolean;
    '7_in_7_risk': 'none' | 'possible' | 'likely';
    bankruptcy_or_attorney_protocol: 'n/a' | 'followed' | 'breached';
    notes: string[];
    critical_flags: string[];
  };
  conversation: {
    outcome: 'resolved' | 'partial' | 'unresolved' | 'dispute' | 'escalate';
    payment_details: {
      asked_full: boolean;
      down_payment: string;
      plan_terms: string;
    };
    key_moments: string[];
    quotes: string[];
  };
  coaching: {
    top_wins: string[];
    focus_areas: string[];
    next_steps: string[];
  };
  meta: {
    persona_id: string;
    assistant_id: string;
    model: string;
    version: string;
  };
  summary: string;
}

// Session summary from API
export interface SessionSummary {
  session_id: string;
  persona_id: string;
  persona_name?: string;
  mode: string;
  vapi_call_id?: string;
  started_at?: string;
  ended_at?: string;
  duration_sec?: number;
  status: string;
  analysis?: SessionAnalysis;
  transcript_text?: string;
}

// Dashboard KPI data
export interface DashboardKPIs {
  sessionsCompleted: number;
  averageScore: number;
  practiceTime: number; // in hours
  complianceRate: number; // 0-1
}

// Achievement definition
export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: Date;
}

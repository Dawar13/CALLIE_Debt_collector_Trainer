/** AnalyzeBatchRequest */
export interface AnalyzeBatchRequest {
  /** Session Ids */
  session_ids: string[];
}

/** AnalyzeBatchResponse */
export interface AnalyzeBatchResponse {
  /** Ok */
  ok: boolean;
  /** Processed */
  processed: string[];
  /** Failed */
  failed: Record<string, string>[];
  /** Message */
  message: string;
}

/** AnalyzeSessionRequest */
export interface AnalyzeSessionRequest {
  /** Session Id */
  session_id: string;
}

/** AnalyzeSessionResponse */
export interface AnalyzeSessionResponse {
  /** Ok */
  ok: boolean;
  /** Session Id */
  session_id: string;
  /** Message */
  message?: string | null;
}

/** AnalyzeTranscriptRequest */
export interface AnalyzeTranscriptRequest {
  /** Title */
  title: string;
  /** Persona Id */
  persona_id: string;
  /** Date */
  date: string;
  /** Transcript Text */
  transcript_text: string;
  /**
   * User Id
   * @default "demo-user"
   */
  user_id?: string | null;
}

/** AnalyzeTranscriptResponse */
export interface AnalyzeTranscriptResponse {
  /** Ok */
  ok: boolean;
  /** Session Id */
  session_id: string;
  /** Overall Score */
  overall_score: number;
  /** Analysis */
  analysis: Record<string, any>;
  /** Message */
  message: string;
}

/**
 * BatchResult
 * Result for a single session in batch.
 */
export interface BatchResult {
  /** Session Id */
  session_id: string;
  /** Ok */
  ok: boolean;
  /** Reason */
  reason?: string | null;
}

/** Body_transcribe_and_analyze */
export interface BodyTranscribeAndAnalyze {
  /**
   * File
   * @format binary
   */
  file: File;
  /** Title */
  title: string;
  /** Persona Id */
  persona_id: string;
  /** Date */
  date: string;
  /** User Id */
  user_id: string;
}

/** CategoryTrendDataPoint */
export interface CategoryTrendDataPoint {
  /** Date */
  date: string;
  /** Opening */
  opening: number | null;
  /** Verification */
  verification: number | null;
  /** Problem Understanding */
  problem_understanding: number | null;
  /** Negotiation */
  negotiation: number | null;
  /** Closing */
  closing: number | null;
  /** Compliance Professionalism */
  compliance_professionalism: number | null;
}

/**
 * ChatMessage
 * A single chat message.
 */
export interface ChatMessage {
  /** Role */
  role: string;
  /** Content */
  content: string;
  /** Timestamp */
  timestamp: string;
}

/** DashboardDataResponse */
export interface DashboardDataResponse {
  kpis: KPIData;
  /** Recent Sessions */
  recent_sessions: AppApisDashboardSessionSummary[];
  /** Trend Data */
  trend_data: TrendDataPoint[];
  /** Category Trends */
  category_trends: CategoryTrendDataPoint[];
}

/**
 * FetchBatchRequest
 * Request to fetch and analyze multiple sessions.
 */
export interface FetchBatchRequest {
  /**
   * Sessions
   * List of sessions to process
   */
  sessions: SessionRequest[];
}

/**
 * FetchBatchResponse
 * Response from fetch-batch endpoint.
 */
export interface FetchBatchResponse {
  /** Processed */
  processed: BatchResult[];
  /** Total */
  total: number;
  /** Succeeded */
  succeeded: number;
  /** Failed */
  failed: number;
}

/**
 * FetchOneRequest
 * Request to fetch and analyze a single VAPI call.
 */
export interface FetchOneRequest {
  /**
   * Session Id
   * UUID of the training session
   */
  session_id: string;
  /**
   * Call Id
   * VAPI call ID
   */
  call_id: string;
  /**
   * Persona Id
   * Persona identifier (harry, sarah, robert, jennifer)
   */
  persona_id: string;
  /**
   * Assistant Id
   * VAPI assistant ID (auto-mapped if not provided)
   */
  assistant_id?: string | null;
}

/**
 * FetchOneResponse
 * Response from fetch-one endpoint.
 */
export interface FetchOneResponse {
  /** Ok */
  ok: boolean;
  /** Session Id */
  session_id?: string | null;
  /** Reason */
  reason?: string | null;
  /** Message */
  message?: string | null;
}

/** FetchTranscriptRequest */
export interface FetchTranscriptRequest {
  /** Session Id */
  session_id: string;
  /** Call Id */
  call_id: string;
}

/** FetchTranscriptResponse */
export interface FetchTranscriptResponse {
  /** Ok */
  ok: boolean;
  /** Session Id */
  session_id: string;
  /** Has Transcript */
  has_transcript: boolean;
  /** Reason */
  reason?: string | null;
}

/**
 * GetChatHistoryResponse
 * Response with chat history.
 */
export interface GetChatHistoryResponse {
  /** Ok */
  ok: boolean;
  /** Session Id */
  session_id: string;
  /** Messages */
  messages: ChatMessage[];
}

/** HTTPValidationError */
export interface HTTPValidationError {
  /** Detail */
  detail?: ValidationError[];
}

/** HealthResponse */
export interface HealthResponse {
  /** Status */
  status: string;
}

/** KPIData */
export interface KPIData {
  /** Overall Score */
  overall_score?: number | null;
  /** Hours Practiced */
  hours_practiced: number;
  /** Sessions Completed */
  sessions_completed: number;
  /** Compliance Rate */
  compliance_rate: number;
}

/**
 * PeerReview
 * Peer review response.
 */
export interface PeerReview {
  /** Review Id */
  review_id: string;
  /** Session Id */
  session_id: string;
  /** Author Alias */
  author_alias: string;
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
  /** Ratings */
  ratings: Record<string, any>;
  /** Comment Positive */
  comment_positive: string;
  /** Comment Suggestions */
  comment_suggestions: string;
  /** Tags */
  tags: string[];
  /** Upvotes */
  upvotes: number;
  /** Is Anonymous */
  is_anonymous: boolean;
}

/**
 * PeerReviewCreate
 * Request to create a peer review.
 */
export interface PeerReviewCreate {
  /**
   * Is Anonymous
   * @default true
   */
  is_anonymous?: boolean;
  /**
   * Ratings
   * {tone: 0-5, clarity: 0-5, compliance_awareness: 0-5, negotiation: 0-5}
   */
  ratings: Record<string, any>;
  /**
   * Comment Positive
   * What went well
   * @minLength 100
   */
  comment_positive: string;
  /**
   * Comment Suggestions
   * Suggestions for improvement
   * @minLength 100
   */
  comment_suggestions: string;
  /**
   * Tags
   * @default []
   */
  tags?: string[];
}

/**
 * PeerReviewsResponse
 * List of peer reviews for a session.
 */
export interface PeerReviewsResponse {
  /** Reviews */
  reviews: PeerReview[];
  /** Total */
  total: number;
}

/** PersonaData */
export interface PersonaData {
  /** Persona Id */
  persona_id: string;
  /** Name */
  name: string;
  /** Title */
  title: string;
  /** Description */
  description: string;
  /** Tags */
  tags: string[];
  /** Vapi Assistant Id */
  vapi_assistant_id: string | null;
  /** Voice */
  voice: string | null;
  /** Avatar Color */
  avatar_color: string;
  /** Active */
  active: boolean;
}

/**
 * RefreshByAssistantRequest
 * Request to refresh sessions for a specific assistant.
 */
export interface RefreshByAssistantRequest {
  /**
   * Assistant Id
   * VAPI assistant ID
   */
  assistant_id: string;
  /**
   * Since
   * ISO8601 timestamp to filter calls
   */
  since?: string | null;
}

/**
 * SendMessageRequest
 * Request to send a message in a chat session.
 */
export interface SendMessageRequest {
  /**
   * Sessionid
   * Session ID
   */
  sessionId: string;
  /**
   * User Message
   * The agent's message
   */
  user_message: string;
}

/**
 * SessionFullDetail
 * Complete session details including analysis.
 */
export interface SessionFullDetail {
  /** Session Id */
  session_id: string;
  /** User Id */
  user_id: string;
  /** Persona Id */
  persona_id: string;
  /** Persona Name */
  persona_name?: string | null;
  /** Title */
  title?: string | null;
  /** Mode */
  mode: string;
  /** Started At */
  started_at?: string | null;
  /** Ended At */
  ended_at?: string | null;
  /** Duration Sec */
  duration_sec?: number | null;
  /** Transcript Text */
  transcript_text?: string | null;
  /** Overall Score */
  overall_score?: number | null;
  /** Outcome */
  outcome?: string | null;
  /** Category Scores */
  category_scores?: Record<string, any> | null;
  /**
   * Flags
   * @default []
   */
  flags?: any[];
  /** Analysis */
  analysis?: Record<string, any> | null;
  /** Dashboard Skills */
  dashboard_skills?: Record<string, any> | null;
  /** Coaching */
  coaching?: Record<string, any> | null;
  /** Checkpoints */
  checkpoints?: Record<string, any> | null;
}

/**
 * SessionRequest
 * Individual session in batch request.
 */
export interface SessionRequest {
  /** Session Id */
  session_id: string;
  /** Call Id */
  call_id: string;
  /** Persona Id */
  persona_id: string;
  /** Assistant Id */
  assistant_id?: string | null;
}

/**
 * SessionReviewListItem
 * Session summary for reviews list.
 */
export interface SessionReviewListItem {
  /** Session Id */
  session_id: string;
  /**
   * Date
   * @format date-time
   */
  date: string;
  /** Title */
  title?: string | null;
  /** Persona Id */
  persona_id: string;
  /** Persona Name */
  persona_name?: string | null;
  /** Duration Sec */
  duration_sec?: number | null;
  /** Overall Score */
  overall_score?: number | null;
  /** Outcome */
  outcome?: string | null;
  /**
   * Flags
   * @default []
   */
  flags?: any[];
  /**
   * Peer Review Count
   * @default 0
   */
  peer_review_count?: number;
}

/**
 * SessionReviewsListResponse
 * Paginated list of sessions for review.
 */
export interface SessionReviewsListResponse {
  /** Sessions */
  sessions: SessionReviewListItem[];
  /** Total */
  total: number;
  /** Page */
  page: number;
  /** Page Size */
  page_size: number;
}

/** SessionsResponse */
export interface SessionsResponse {
  /** Sessions */
  sessions: AppApisSessionsSessionSummary[];
  /** Total */
  total: number;
}

/**
 * StartChatRequest
 * Request to start a new chat session.
 */
export interface StartChatRequest {
  /**
   * Persona Id
   * ID of the borrower persona to chat with
   */
  persona_id: string;
  /**
   * User Id
   * ID of the user/agent
   */
  user_id: string;
}

/**
 * StartChatResponse
 * Response with new chat session details.
 */
export interface StartChatResponse {
  /** Ok */
  ok: boolean;
  /** Session Id */
  session_id: string;
  /** Persona Name */
  persona_name: string;
  /** Persona Description */
  persona_description: string;
}

/** StartVoiceRequest */
export interface StartVoiceRequest {
  /** Persona Id */
  persona_id: string;
}

/** StartVoiceResponse */
export interface StartVoiceResponse {
  /** Session Id */
  session_id: string;
  /** Call Id */
  call_id?: string | null;
  /** Assistant Id */
  assistant_id: string;
  /** Persona Name */
  persona_name: string;
}

/** TrainingSession */
export interface TrainingSession {
  /** Session Id */
  session_id: string;
  /** Persona Id */
  persona_id: string;
  /** Persona Name */
  persona_name: string;
  /** Mode */
  mode: string;
  /** Status */
  status: string;
  /** Started At */
  started_at: string | null;
  /** Ended At */
  ended_at: string | null;
  /** Duration Sec */
  duration_sec: number | null;
  /** Transcript Text */
  transcript_text: string | null;
  /**
   * Created At
   * @format date-time
   */
  created_at: string;
}

/** TrendDataPoint */
export interface TrendDataPoint {
  /** Date */
  date: string;
  /** Overall Score */
  overall_score: number | null;
  /** Session Count */
  session_count: number;
}

/** ValidationError */
export interface ValidationError {
  /** Location */
  loc: (string | number)[];
  /** Message */
  msg: string;
  /** Error Type */
  type: string;
}

/** SessionSummary */
export interface AppApisDashboardSessionSummary {
  /** Session Id */
  session_id: string;
  /** Title */
  title: string | null;
  /** Persona Id */
  persona_id: string;
  /** Started At */
  started_at: string | null;
  /** Duration Mins */
  duration_mins: number | null;
  /** Outcome */
  outcome: string | null;
  /** Overall Score */
  overall_score: number | null;
  /** Mode */
  mode: string;
}

/** SessionSummary */
export interface AppApisSessionsSessionSummary {
  /** Session Id */
  session_id: string;
  /** Persona Id */
  persona_id: string;
  /** Persona Name */
  persona_name?: string | null;
  /** Mode */
  mode: string;
  /** Vapi Call Id */
  vapi_call_id?: string | null;
  /** Started At */
  started_at?: string | null;
  /** Ended At */
  ended_at?: string | null;
  /** Duration Sec */
  duration_sec?: number | null;
  /** Status */
  status: string;
  /** Analysis */
  analysis?: Record<string, any> | null;
  /** Transcript Text */
  transcript_text?: string | null;
}

export type CheckHealthData = HealthResponse;

export type AnalyzeSessionData = AnalyzeSessionResponse;

export type AnalyzeSessionError = HTTPValidationError;

export type AnalyzeBatchData = AnalyzeBatchResponse;

export type AnalyzeBatchError = HTTPValidationError;

/** Response Get Unscored Sessions */
export type GetUnscoredSessionsData = string[];

export type GetVapiConfigData = any;

/** Response List Personas */
export type ListPersonasData = PersonaData[];

export type StartVoiceCallData = StartVoiceResponse;

export type StartVoiceCallError = HTTPValidationError;

export type FetchTranscriptData = FetchTranscriptResponse;

export type FetchTranscriptError = HTTPValidationError;

export interface GetRecentSessionsParams {
  /**
   * Limit
   * @default 20
   */
  limit?: number;
}

/** Response Get Recent Sessions */
export type GetRecentSessionsData = TrainingSession[];

export type GetRecentSessionsError = HTTPValidationError;

export type FetchOneData = FetchOneResponse;

export type FetchOneError = HTTPValidationError;

export type FetchBatchData = FetchBatchResponse;

export type FetchBatchError = HTTPValidationError;

export type RefreshByAssistantData = any;

export type RefreshByAssistantError = HTTPValidationError;

export type GetAssistantMapData = any;

export interface ListSessionsParams {
  /**
   * User Id
   * @default "demo_user"
   */
  user_id?: string;
  /**
   * Days
   * @min 1
   * @max 365
   * @default 30
   */
  days?: number;
  /** Persona Id */
  persona_id?: string | null;
  /**
   * Limit
   * @min 1
   * @max 500
   * @default 100
   */
  limit?: number;
}

export type ListSessionsData = SessionsResponse;

export type ListSessionsError = HTTPValidationError;

export type StartChatData = StartChatResponse;

export type StartChatError = HTTPValidationError;

export type SendMessageData = any;

export type SendMessageError = HTTPValidationError;

export interface GetChatHistoryParams {
  /** Session Id */
  sessionId: string;
}

export type GetChatHistoryData = GetChatHistoryResponse;

export type GetChatHistoryError = HTTPValidationError;

export interface EndChatParams {
  /** Session Id */
  sessionId: string;
}

export type EndChatData = any;

export type EndChatError = HTTPValidationError;

export interface GetDashboardDataParams {
  /**
   * User Id
   * @default "demo-user"
   */
  user_id?: string;
  /**
   * Days
   * Number of days to include in trends
   * @default 30
   */
  days?: number;
  /**
   * Persona Ids
   * Comma-separated persona IDs to filter
   */
  persona_ids?: string | null;
}

export type GetDashboardDataData = DashboardDataResponse;

export type GetDashboardDataError = HTTPValidationError;

export interface GetSessionDetailsParams {
  /** Session Id */
  sessionId: string;
}

export type GetSessionDetailsData = any;

export type GetSessionDetailsError = HTTPValidationError;

export interface RecomputeSessionParams {
  /** Session Id */
  sessionId: string;
}

export type RecomputeSessionData = any;

export type RecomputeSessionError = HTTPValidationError;

export type AnalyzeTranscriptData = AnalyzeTranscriptResponse;

export type AnalyzeTranscriptError = HTTPValidationError;

export type TranscribeAndAnalyzeData = AnalyzeTranscriptResponse;

export type TranscribeAndAnalyzeError = HTTPValidationError;

export interface ListReviewsParams {
  /**
   * User Id
   * @default "demo_user"
   */
  user_id?: string;
  /**
   * Page
   * @min 1
   * @default 1
   */
  page?: number;
  /**
   * Page Size
   * @min 1
   * @max 100
   * @default 20
   */
  page_size?: number;
  /** Persona Id */
  persona_id?: string | null;
  /** Outcome */
  outcome?: string | null;
  /** Has Flags */
  has_flags?: boolean | null;
  /**
   * Sort By
   * @default "date"
   * @pattern ^(date|score)$
   */
  sort_by?: string;
}

export type ListReviewsData = SessionReviewsListResponse;

export type ListReviewsError = HTTPValidationError;

export interface GetSessionReviewParams {
  /**
   * User Id
   * @default "demo_user"
   */
  user_id?: string;
  /** Session Id */
  sessionId: string;
}

export type GetSessionReviewData = SessionFullDetail;

export type GetSessionReviewError = HTTPValidationError;

export interface CreatePeerReviewParams {
  /**
   * User Id
   * @default "demo_user"
   */
  user_id?: string;
  /** Session Id */
  sessionId: string;
}

export type CreatePeerReviewData = PeerReview;

export type CreatePeerReviewError = HTTPValidationError;

export interface GetPeerReviewsParams {
  /**
   * Sort By
   * @default "newest"
   * @pattern ^(newest|upvotes)$
   */
  sort_by?: string;
  /** Session Id */
  sessionId: string;
}

export type GetPeerReviewsData = PeerReviewsResponse;

export type GetPeerReviewsError = HTTPValidationError;

export interface ExportReviewPdfParams {
  /**
   * User Id
   * @default "demo_user"
   */
  user_id?: string;
  /** Session Id */
  sessionId: string;
}

/** Response Export Review Pdf */
export type ExportReviewPdfData = Record<string, any>;

export type ExportReviewPdfError = HTTPValidationError;

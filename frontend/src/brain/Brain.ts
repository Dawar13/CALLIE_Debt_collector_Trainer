import {
  AnalyzeBatchData,
  AnalyzeBatchError,
  AnalyzeBatchRequest,
  AnalyzeSessionData,
  AnalyzeSessionError,
  AnalyzeSessionRequest,
  AnalyzeTranscriptData,
  AnalyzeTranscriptError,
  AnalyzeTranscriptRequest,
  BodyTranscribeAndAnalyze,
  CheckHealthData,
  CreatePeerReviewData,
  CreatePeerReviewError,
  CreatePeerReviewParams,
  EndChatData,
  EndChatError,
  EndChatParams,
  ExportReviewPdfData,
  ExportReviewPdfError,
  ExportReviewPdfParams,
  FetchBatchData,
  FetchBatchError,
  FetchBatchRequest,
  FetchOneData,
  FetchOneError,
  FetchOneRequest,
  FetchTranscriptData,
  FetchTranscriptError,
  FetchTranscriptRequest,
  GetAssistantMapData,
  GetChatHistoryData,
  GetChatHistoryError,
  GetChatHistoryParams,
  GetDashboardDataData,
  GetDashboardDataError,
  GetDashboardDataParams,
  GetPeerReviewsData,
  GetPeerReviewsError,
  GetPeerReviewsParams,
  GetRecentSessionsData,
  GetRecentSessionsError,
  GetRecentSessionsParams,
  GetSessionDetailsData,
  GetSessionDetailsError,
  GetSessionDetailsParams,
  GetSessionReviewData,
  GetSessionReviewError,
  GetSessionReviewParams,
  GetUnscoredSessionsData,
  GetVapiConfigData,
  ListPersonasData,
  ListReviewsData,
  ListReviewsError,
  ListReviewsParams,
  ListSessionsData,
  ListSessionsError,
  ListSessionsParams,
  PeerReviewCreate,
  RecomputeSessionData,
  RecomputeSessionError,
  RecomputeSessionParams,
  RefreshByAssistantData,
  RefreshByAssistantError,
  RefreshByAssistantRequest,
  SendMessageData,
  SendMessageError,
  SendMessageRequest,
  StartChatData,
  StartChatError,
  StartChatRequest,
  StartVoiceCallData,
  StartVoiceCallError,
  StartVoiceRequest,
  TranscribeAndAnalyzeData,
  TranscribeAndAnalyzeError,
} from "./data-contracts";
import { ContentType, HttpClient, RequestParams } from "./http-client";

export class Brain<SecurityDataType = unknown> extends HttpClient<SecurityDataType> {
  /**
   * @description Check health of application. Returns 200 when OK, 500 when not.
   *
   * @name check_health
   * @summary Check Health
   * @request GET:/_healthz
   */
  check_health = (params: RequestParams = {}) =>
    this.request<CheckHealthData, any>({
      path: `/_healthz`,
      method: "GET",
      ...params,
    });

  /**
   * @description Analyze a single training session using Gemini AI. Loads the session transcript, calls Gemini for analysis, and stores the structured results in the database.
   *
   * @tags dbtn/module:insights
   * @name analyze_session
   * @summary Analyze Session
   * @request POST:/routes/api/insights/analyze-session
   */
  analyze_session = (data: AnalyzeSessionRequest, params: RequestParams = {}) =>
    this.request<AnalyzeSessionData, AnalyzeSessionError>({
      path: `/routes/api/insights/analyze-session`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Analyze multiple training sessions in batch. Best-effort processing - continues even if some sessions fail. Returns lists of successfully processed and failed session IDs.
   *
   * @tags dbtn/module:insights
   * @name analyze_batch
   * @summary Analyze Batch
   * @request POST:/routes/api/insights/analyze-batch
   */
  analyze_batch = (data: AnalyzeBatchRequest, params: RequestParams = {}) =>
    this.request<AnalyzeBatchData, AnalyzeBatchError>({
      path: `/routes/api/insights/analyze-batch`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get list of session IDs that haven't been analyzed yet. Returns session IDs where analysis is NULL and status is 'completed'.
   *
   * @tags dbtn/module:insights
   * @name get_unscored_sessions
   * @summary Get Unscored Sessions
   * @request GET:/routes/api/insights/unscored-sessions
   */
  get_unscored_sessions = (params: RequestParams = {}) =>
    this.request<GetUnscoredSessionsData, any>({
      path: `/routes/api/insights/unscored-sessions`,
      method: "GET",
      ...params,
    });

  /**
   * @description Get VAPI public configuration (public key for web client).
   *
   * @tags dbtn/module:training
   * @name get_vapi_config
   * @summary Get Vapi Config
   * @request GET:/routes/vapi-config
   */
  get_vapi_config = (params: RequestParams = {}) =>
    this.request<GetVapiConfigData, any>({
      path: `/routes/vapi-config`,
      method: "GET",
      ...params,
    });

  /**
   * @description List all active personas for training.
   *
   * @tags dbtn/module:training
   * @name list_personas
   * @summary List Personas
   * @request GET:/routes/personas
   */
  list_personas = (params: RequestParams = {}) =>
    this.request<ListPersonasData, any>({
      path: `/routes/personas`,
      method: "GET",
      ...params,
    });

  /**
   * @description Create a training session and return VAPI assistant info for web voice call.
   *
   * @tags dbtn/module:training
   * @name start_voice_call
   * @summary Start Voice Call
   * @request POST:/routes/start-voice
   */
  start_voice_call = (data: StartVoiceRequest, params: RequestParams = {}) =>
    this.request<StartVoiceCallData, StartVoiceCallError>({
      path: `/routes/start-voice`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Fetch call transcript from VAPI and persist to training_sessions.
   *
   * @tags dbtn/module:training
   * @name fetch_transcript
   * @summary Fetch Transcript
   * @request POST:/routes/fetch-transcript
   */
  fetch_transcript = (data: FetchTranscriptRequest, params: RequestParams = {}) =>
    this.request<FetchTranscriptData, FetchTranscriptError>({
      path: `/routes/fetch-transcript`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description List user's recent training sessions.
   *
   * @tags dbtn/module:training
   * @name get_recent_sessions
   * @summary Get Recent Sessions
   * @request GET:/routes/sessions
   */
  get_recent_sessions = (query: GetRecentSessionsParams, params: RequestParams = {}) =>
    this.request<GetRecentSessionsData, GetRecentSessionsError>({
      path: `/routes/sessions`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Fetch VAPI call data, extract transcript, analyze with Gemini, and persist. Steps: 1. Fetch call from VAPI API 2. Extract transcript and metadata 3. Update session with transcript and duration 4. Analyze with Gemini 5. Store analysis JSON in database
   *
   * @tags dbtn/module:calls
   * @name fetch_one
   * @summary Fetch One
   * @request POST:/routes/calls/fetch-one
   */
  fetch_one = (data: FetchOneRequest, params: RequestParams = {}) =>
    this.request<FetchOneData, FetchOneError>({
      path: `/routes/calls/fetch-one`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Fetch and analyze multiple VAPI calls in batch. Processes each session sequentially and returns results for all.
   *
   * @tags dbtn/module:calls
   * @name fetch_batch
   * @summary Fetch Batch
   * @request POST:/routes/calls/fetch-batch
   */
  fetch_batch = (data: FetchBatchRequest, params: RequestParams = {}) =>
    this.request<FetchBatchData, FetchBatchError>({
      path: `/routes/calls/fetch-batch`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Refresh sessions by assistant ID. Note: VAPI API may not support listing calls by assistant. This is a placeholder for future implementation.
   *
   * @tags dbtn/module:calls
   * @name refresh_by_assistant
   * @summary Refresh By Assistant
   * @request POST:/routes/calls/refresh-by-assistant
   */
  refresh_by_assistant = (data: RefreshByAssistantRequest, params: RequestParams = {}) =>
    this.request<RefreshByAssistantData, RefreshByAssistantError>({
      path: `/routes/calls/refresh-by-assistant`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get the mapping of persona IDs to assistant IDs.
   *
   * @tags dbtn/module:calls
   * @name get_assistant_map
   * @summary Get Assistant Map
   * @request GET:/routes/calls/assistant-map
   */
  get_assistant_map = (params: RequestParams = {}) =>
    this.request<GetAssistantMapData, any>({
      path: `/routes/calls/assistant-map`,
      method: "GET",
      ...params,
    });

  /**
   * @description Fetch training sessions for a user with optional filters. Args: user_id: User ID (default: demo_user for no-auth demo) days: Number of days to look back (default: 30) persona_id: Optional persona filter limit: Maximum number of sessions to return
   *
   * @tags dbtn/module:sessions
   * @name list_sessions
   * @summary List Sessions
   * @request GET:/routes/api/sessions/list
   */
  list_sessions = (query: ListSessionsParams, params: RequestParams = {}) =>
    this.request<ListSessionsData, ListSessionsError>({
      path: `/routes/api/sessions/list`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Start a new chat training session with a specific borrower persona. Creates a new session in the database and returns the session ID.
   *
   * @tags dbtn/module:chat
   * @name start_chat
   * @summary Start Chat
   * @request POST:/routes/start-chat
   */
  start_chat = (data: StartChatRequest, params: RequestParams = {}) =>
    this.request<StartChatData, StartChatError>({
      path: `/routes/start-chat`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Send a message to the AI borrower and get a streaming response. Stores the conversation in the database and streams the AI response.
   *
   * @tags stream, dbtn/module:chat
   * @name send_message
   * @summary Send Message
   * @request POST:/routes/send-message
   */
  send_message = (data: SendMessageRequest, params: RequestParams = {}) =>
    this.requestStream<SendMessageData, SendMessageError>({
      path: `/routes/send-message`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get the full chat history for a session.
   *
   * @tags dbtn/module:chat
   * @name get_chat_history
   * @summary Get Chat History
   * @request GET:/routes/history/{session_id}
   */
  get_chat_history = ({ sessionId, ...query }: GetChatHistoryParams, params: RequestParams = {}) =>
    this.request<GetChatHistoryData, GetChatHistoryError>({
      path: `/routes/history/${sessionId}`,
      method: "GET",
      ...params,
    });

  /**
   * @description End a chat session and mark it as completed.
   *
   * @tags dbtn/module:chat
   * @name end_chat
   * @summary End Chat
   * @request POST:/routes/end-chat/{session_id}
   */
  end_chat = ({ sessionId, ...query }: EndChatParams, params: RequestParams = {}) =>
    this.request<EndChatData, EndChatError>({
      path: `/routes/end-chat/${sessionId}`,
      method: "POST",
      ...params,
    });

  /**
   * @description Get all dashboard data: KPIs, recent sessions, and trends.
   *
   * @tags dbtn/module:dashboard
   * @name get_dashboard_data
   * @summary Get Dashboard Data
   * @request GET:/routes/dashboard/data
   */
  get_dashboard_data = (query: GetDashboardDataParams, params: RequestParams = {}) =>
    this.request<GetDashboardDataData, GetDashboardDataError>({
      path: `/routes/dashboard/data`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Get full details of a specific session.
   *
   * @tags dbtn/module:dashboard
   * @name get_session_details
   * @summary Get Session Details
   * @request GET:/routes/dashboard/session/{session_id}
   */
  get_session_details = ({ sessionId, ...query }: GetSessionDetailsParams, params: RequestParams = {}) =>
    this.request<GetSessionDetailsData, GetSessionDetailsError>({
      path: `/routes/dashboard/session/${sessionId}`,
      method: "GET",
      ...params,
    });

  /**
   * @description Re-run Gemini analysis on an existing session.
   *
   * @tags dbtn/module:dashboard
   * @name recompute_session
   * @summary Recompute Session
   * @request POST:/routes/dashboard/recompute/{session_id}
   */
  recompute_session = ({ sessionId, ...query }: RecomputeSessionParams, params: RequestParams = {}) =>
    this.request<RecomputeSessionData, RecomputeSessionError>({
      path: `/routes/dashboard/recompute/${sessionId}`,
      method: "POST",
      ...params,
    });

  /**
   * @description Analyze a pasted transcript with Gemini and store the session.
   *
   * @tags dbtn/module:ingest
   * @name analyze_transcript
   * @summary Analyze Transcript
   * @request POST:/routes/ingest/analyze-transcript
   */
  analyze_transcript = (data: AnalyzeTranscriptRequest, params: RequestParams = {}) =>
    this.request<AnalyzeTranscriptData, AnalyzeTranscriptError>({
      path: `/routes/ingest/analyze-transcript`,
      method: "POST",
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Transcribe audio and analyze with Gemini. Note: Audio transcription requires OpenAI Whisper API. Currently returns a helpful error if not configured.
   *
   * @tags dbtn/module:ingest
   * @name transcribe_and_analyze
   * @summary Transcribe And Analyze
   * @request POST:/routes/ingest/transcribe-and-analyze
   */
  transcribe_and_analyze = (data: BodyTranscribeAndAnalyze, params: RequestParams = {}) =>
    this.request<TranscribeAndAnalyzeData, TranscribeAndAnalyzeError>({
      path: `/routes/ingest/transcribe-and-analyze`,
      method: "POST",
      body: data,
      type: ContentType.FormData,
      ...params,
    });

  /**
   * @description Fetch paginated list of sessions with filters for reviews tab. Args: user_id: User ID (default: demo_user for no-auth demo) page: Page number (1-indexed) page_size: Number of items per page persona_id: Filter by persona outcome: Filter by outcome (resolved, partial, etc.) has_flags: Filter sessions with compliance flags sort_by: Sort by 'date' (newest first) or 'score' (lowest first)
   *
   * @tags dbtn/module:reviews
   * @name list_reviews
   * @summary List Reviews
   * @request GET:/routes/api/reviews/list
   */
  list_reviews = (query: ListReviewsParams, params: RequestParams = {}) =>
    this.request<ListReviewsData, ListReviewsError>({
      path: `/routes/api/reviews/list`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Fetch full session details including analysis JSON. Args: session_id: Session UUID user_id: User ID for authorization
   *
   * @tags dbtn/module:reviews
   * @name get_session_review
   * @summary Get Session Review
   * @request GET:/routes/api/reviews/{session_id}
   */
  get_session_review = ({ sessionId, ...query }: GetSessionReviewParams, params: RequestParams = {}) =>
    this.request<GetSessionReviewData, GetSessionReviewError>({
      path: `/routes/api/reviews/${sessionId}`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Create a peer review for a training session. Args: session_id: Session UUID review: Peer review data user_id: User ID of reviewer (used if not anonymous)
   *
   * @tags dbtn/module:reviews
   * @name create_peer_review
   * @summary Create Peer Review
   * @request POST:/routes/api/reviews/{session_id}/peer
   */
  create_peer_review = (
    { sessionId, ...query }: CreatePeerReviewParams,
    data: PeerReviewCreate,
    params: RequestParams = {},
  ) =>
    this.request<CreatePeerReviewData, CreatePeerReviewError>({
      path: `/routes/api/reviews/${sessionId}/peer`,
      method: "POST",
      query: query,
      body: data,
      type: ContentType.Json,
      ...params,
    });

  /**
   * @description Get all peer reviews for a session. Args: session_id: Session UUID sort_by: Sort by 'newest' or 'upvotes'
   *
   * @tags dbtn/module:reviews
   * @name get_peer_reviews
   * @summary Get Peer Reviews
   * @request GET:/routes/api/reviews/{session_id}/peer
   */
  get_peer_reviews = ({ sessionId, ...query }: GetPeerReviewsParams, params: RequestParams = {}) =>
    this.request<GetPeerReviewsData, GetPeerReviewsError>({
      path: `/routes/api/reviews/${sessionId}/peer`,
      method: "GET",
      query: query,
      ...params,
    });

  /**
   * @description Export AI review as PDF (placeholder for now). Args: session_id: Session UUID user_id: User ID for authorization Returns: Dictionary with download URL or data
   *
   * @tags dbtn/module:reviews
   * @name export_review_pdf
   * @summary Export Review Pdf
   * @request GET:/routes/api/reviews/{session_id}/pdf
   */
  export_review_pdf = ({ sessionId, ...query }: ExportReviewPdfParams, params: RequestParams = {}) =>
    this.request<ExportReviewPdfData, ExportReviewPdfError>({
      path: `/routes/api/reviews/${sessionId}/pdf`,
      method: "GET",
      query: query,
      ...params,
    });
}

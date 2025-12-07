import {
  AnalyzeBatchData,
  AnalyzeBatchRequest,
  AnalyzeSessionData,
  AnalyzeSessionRequest,
  AnalyzeTranscriptData,
  AnalyzeTranscriptRequest,
  BodyTranscribeAndAnalyze,
  CheckHealthData,
  CreatePeerReviewData,
  EndChatData,
  ExportReviewPdfData,
  FetchBatchData,
  FetchBatchRequest,
  FetchOneData,
  FetchOneRequest,
  FetchTranscriptData,
  FetchTranscriptRequest,
  GetAssistantMapData,
  GetChatHistoryData,
  GetDashboardDataData,
  GetPeerReviewsData,
  GetRecentSessionsData,
  GetSessionDetailsData,
  GetSessionReviewData,
  GetUnscoredSessionsData,
  GetVapiConfigData,
  ListPersonasData,
  ListReviewsData,
  ListSessionsData,
  PeerReviewCreate,
  RecomputeSessionData,
  RefreshByAssistantData,
  RefreshByAssistantRequest,
  SendMessageData,
  SendMessageRequest,
  StartChatData,
  StartChatRequest,
  StartVoiceCallData,
  StartVoiceRequest,
  TranscribeAndAnalyzeData,
} from "./data-contracts";

export namespace Brain {
  /**
   * @description Check health of application. Returns 200 when OK, 500 when not.
   * @name check_health
   * @summary Check Health
   * @request GET:/_healthz
   */
  export namespace check_health {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = CheckHealthData;
  }

  /**
   * @description Analyze a single training session using Gemini AI. Loads the session transcript, calls Gemini for analysis, and stores the structured results in the database.
   * @tags dbtn/module:insights
   * @name analyze_session
   * @summary Analyze Session
   * @request POST:/routes/api/insights/analyze-session
   */
  export namespace analyze_session {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AnalyzeSessionRequest;
    export type RequestHeaders = {};
    export type ResponseBody = AnalyzeSessionData;
  }

  /**
   * @description Analyze multiple training sessions in batch. Best-effort processing - continues even if some sessions fail. Returns lists of successfully processed and failed session IDs.
   * @tags dbtn/module:insights
   * @name analyze_batch
   * @summary Analyze Batch
   * @request POST:/routes/api/insights/analyze-batch
   */
  export namespace analyze_batch {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AnalyzeBatchRequest;
    export type RequestHeaders = {};
    export type ResponseBody = AnalyzeBatchData;
  }

  /**
   * @description Get list of session IDs that haven't been analyzed yet. Returns session IDs where analysis is NULL and status is 'completed'.
   * @tags dbtn/module:insights
   * @name get_unscored_sessions
   * @summary Get Unscored Sessions
   * @request GET:/routes/api/insights/unscored-sessions
   */
  export namespace get_unscored_sessions {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetUnscoredSessionsData;
  }

  /**
   * @description Get VAPI public configuration (public key for web client).
   * @tags dbtn/module:training
   * @name get_vapi_config
   * @summary Get Vapi Config
   * @request GET:/routes/vapi-config
   */
  export namespace get_vapi_config {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetVapiConfigData;
  }

  /**
   * @description List all active personas for training.
   * @tags dbtn/module:training
   * @name list_personas
   * @summary List Personas
   * @request GET:/routes/personas
   */
  export namespace list_personas {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListPersonasData;
  }

  /**
   * @description Create a training session and return VAPI assistant info for web voice call.
   * @tags dbtn/module:training
   * @name start_voice_call
   * @summary Start Voice Call
   * @request POST:/routes/start-voice
   */
  export namespace start_voice_call {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = StartVoiceRequest;
    export type RequestHeaders = {};
    export type ResponseBody = StartVoiceCallData;
  }

  /**
   * @description Fetch call transcript from VAPI and persist to training_sessions.
   * @tags dbtn/module:training
   * @name fetch_transcript
   * @summary Fetch Transcript
   * @request POST:/routes/fetch-transcript
   */
  export namespace fetch_transcript {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = FetchTranscriptRequest;
    export type RequestHeaders = {};
    export type ResponseBody = FetchTranscriptData;
  }

  /**
   * @description List user's recent training sessions.
   * @tags dbtn/module:training
   * @name get_recent_sessions
   * @summary Get Recent Sessions
   * @request GET:/routes/sessions
   */
  export namespace get_recent_sessions {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * Limit
       * @default 20
       */
      limit?: number;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetRecentSessionsData;
  }

  /**
   * @description Fetch VAPI call data, extract transcript, analyze with Gemini, and persist. Steps: 1. Fetch call from VAPI API 2. Extract transcript and metadata 3. Update session with transcript and duration 4. Analyze with Gemini 5. Store analysis JSON in database
   * @tags dbtn/module:calls
   * @name fetch_one
   * @summary Fetch One
   * @request POST:/routes/calls/fetch-one
   */
  export namespace fetch_one {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = FetchOneRequest;
    export type RequestHeaders = {};
    export type ResponseBody = FetchOneData;
  }

  /**
   * @description Fetch and analyze multiple VAPI calls in batch. Processes each session sequentially and returns results for all.
   * @tags dbtn/module:calls
   * @name fetch_batch
   * @summary Fetch Batch
   * @request POST:/routes/calls/fetch-batch
   */
  export namespace fetch_batch {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = FetchBatchRequest;
    export type RequestHeaders = {};
    export type ResponseBody = FetchBatchData;
  }

  /**
   * @description Refresh sessions by assistant ID. Note: VAPI API may not support listing calls by assistant. This is a placeholder for future implementation.
   * @tags dbtn/module:calls
   * @name refresh_by_assistant
   * @summary Refresh By Assistant
   * @request POST:/routes/calls/refresh-by-assistant
   */
  export namespace refresh_by_assistant {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = RefreshByAssistantRequest;
    export type RequestHeaders = {};
    export type ResponseBody = RefreshByAssistantData;
  }

  /**
   * @description Get the mapping of persona IDs to assistant IDs.
   * @tags dbtn/module:calls
   * @name get_assistant_map
   * @summary Get Assistant Map
   * @request GET:/routes/calls/assistant-map
   */
  export namespace get_assistant_map {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetAssistantMapData;
  }

  /**
   * @description Fetch training sessions for a user with optional filters. Args: user_id: User ID (default: demo_user for no-auth demo) days: Number of days to look back (default: 30) persona_id: Optional persona filter limit: Maximum number of sessions to return
   * @tags dbtn/module:sessions
   * @name list_sessions
   * @summary List Sessions
   * @request GET:/routes/api/sessions/list
   */
  export namespace list_sessions {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListSessionsData;
  }

  /**
   * @description Start a new chat training session with a specific borrower persona. Creates a new session in the database and returns the session ID.
   * @tags dbtn/module:chat
   * @name start_chat
   * @summary Start Chat
   * @request POST:/routes/start-chat
   */
  export namespace start_chat {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = StartChatRequest;
    export type RequestHeaders = {};
    export type ResponseBody = StartChatData;
  }

  /**
   * @description Send a message to the AI borrower and get a streaming response. Stores the conversation in the database and streams the AI response.
   * @tags stream, dbtn/module:chat
   * @name send_message
   * @summary Send Message
   * @request POST:/routes/send-message
   */
  export namespace send_message {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = SendMessageRequest;
    export type RequestHeaders = {};
    export type ResponseBody = SendMessageData;
  }

  /**
   * @description Get the full chat history for a session.
   * @tags dbtn/module:chat
   * @name get_chat_history
   * @summary Get Chat History
   * @request GET:/routes/history/{session_id}
   */
  export namespace get_chat_history {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetChatHistoryData;
  }

  /**
   * @description End a chat session and mark it as completed.
   * @tags dbtn/module:chat
   * @name end_chat
   * @summary End Chat
   * @request POST:/routes/end-chat/{session_id}
   */
  export namespace end_chat {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = EndChatData;
  }

  /**
   * @description Get all dashboard data: KPIs, recent sessions, and trends.
   * @tags dbtn/module:dashboard
   * @name get_dashboard_data
   * @summary Get Dashboard Data
   * @request GET:/routes/dashboard/data
   */
  export namespace get_dashboard_data {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetDashboardDataData;
  }

  /**
   * @description Get full details of a specific session.
   * @tags dbtn/module:dashboard
   * @name get_session_details
   * @summary Get Session Details
   * @request GET:/routes/dashboard/session/{session_id}
   */
  export namespace get_session_details {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetSessionDetailsData;
  }

  /**
   * @description Re-run Gemini analysis on an existing session.
   * @tags dbtn/module:dashboard
   * @name recompute_session
   * @summary Recompute Session
   * @request POST:/routes/dashboard/recompute/{session_id}
   */
  export namespace recompute_session {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = RecomputeSessionData;
  }

  /**
   * @description Analyze a pasted transcript with Gemini and store the session.
   * @tags dbtn/module:ingest
   * @name analyze_transcript
   * @summary Analyze Transcript
   * @request POST:/routes/ingest/analyze-transcript
   */
  export namespace analyze_transcript {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = AnalyzeTranscriptRequest;
    export type RequestHeaders = {};
    export type ResponseBody = AnalyzeTranscriptData;
  }

  /**
   * @description Transcribe audio and analyze with Gemini. Note: Audio transcription requires OpenAI Whisper API. Currently returns a helpful error if not configured.
   * @tags dbtn/module:ingest
   * @name transcribe_and_analyze
   * @summary Transcribe And Analyze
   * @request POST:/routes/ingest/transcribe-and-analyze
   */
  export namespace transcribe_and_analyze {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = BodyTranscribeAndAnalyze;
    export type RequestHeaders = {};
    export type ResponseBody = TranscribeAndAnalyzeData;
  }

  /**
   * @description Fetch paginated list of sessions with filters for reviews tab. Args: user_id: User ID (default: demo_user for no-auth demo) page: Page number (1-indexed) page_size: Number of items per page persona_id: Filter by persona outcome: Filter by outcome (resolved, partial, etc.) has_flags: Filter sessions with compliance flags sort_by: Sort by 'date' (newest first) or 'score' (lowest first)
   * @tags dbtn/module:reviews
   * @name list_reviews
   * @summary List Reviews
   * @request GET:/routes/api/reviews/list
   */
  export namespace list_reviews {
    export type RequestParams = {};
    export type RequestQuery = {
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
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ListReviewsData;
  }

  /**
   * @description Fetch full session details including analysis JSON. Args: session_id: Session UUID user_id: User ID for authorization
   * @tags dbtn/module:reviews
   * @name get_session_review
   * @summary Get Session Review
   * @request GET:/routes/api/reviews/{session_id}
   */
  export namespace get_session_review {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {
      /**
       * User Id
       * @default "demo_user"
       */
      user_id?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetSessionReviewData;
  }

  /**
   * @description Create a peer review for a training session. Args: session_id: Session UUID review: Peer review data user_id: User ID of reviewer (used if not anonymous)
   * @tags dbtn/module:reviews
   * @name create_peer_review
   * @summary Create Peer Review
   * @request POST:/routes/api/reviews/{session_id}/peer
   */
  export namespace create_peer_review {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {
      /**
       * User Id
       * @default "demo_user"
       */
      user_id?: string;
    };
    export type RequestBody = PeerReviewCreate;
    export type RequestHeaders = {};
    export type ResponseBody = CreatePeerReviewData;
  }

  /**
   * @description Get all peer reviews for a session. Args: session_id: Session UUID sort_by: Sort by 'newest' or 'upvotes'
   * @tags dbtn/module:reviews
   * @name get_peer_reviews
   * @summary Get Peer Reviews
   * @request GET:/routes/api/reviews/{session_id}/peer
   */
  export namespace get_peer_reviews {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {
      /**
       * Sort By
       * @default "newest"
       * @pattern ^(newest|upvotes)$
       */
      sort_by?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = GetPeerReviewsData;
  }

  /**
   * @description Export AI review as PDF (placeholder for now). Args: session_id: Session UUID user_id: User ID for authorization Returns: Dictionary with download URL or data
   * @tags dbtn/module:reviews
   * @name export_review_pdf
   * @summary Export Review Pdf
   * @request GET:/routes/api/reviews/{session_id}/pdf
   */
  export namespace export_review_pdf {
    export type RequestParams = {
      /** Session Id */
      sessionId: string;
    };
    export type RequestQuery = {
      /**
       * User Id
       * @default "demo_user"
       */
      user_id?: string;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = ExportReviewPdfData;
  }
}

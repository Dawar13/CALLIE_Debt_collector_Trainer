"""API endpoints for fetching and analyzing VAPI call data."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import databutton as db
import asyncpg
import time
from typing import Optional
from datetime import datetime

from app.libs.vapi_pipeline import (
    VAPIClient,
    normalize_transcript,
    compute_duration_sec,
    extract_timestamps
)
from app.libs.gemini_eval import analyze_with_gemini


router = APIRouter(prefix="/calls")


# Assistant ID mapping for the four personas
def get_assistant_id(persona_id: str) -> Optional[str]:
    """Get assistant ID for a persona, returns None if not configured."""
    key_map = {
        "harry": "ASSISTANT_ID_HARRY",
        "sarah": "ASSISTANT_ID_SARAH",
        "robert": "ASSISTANT_ID_ROBERT",
        "jennifer": "ASSISTANT_ID_JENNIFER"
    }
    
    key = key_map.get(persona_id)
    if not key:
        return None
    
    try:
        return db.secrets.get(key)
    except KeyError:
        return None


# Request/Response Models

class FetchOneRequest(BaseModel):
    """Request to fetch and analyze a single VAPI call."""
    session_id: str = Field(..., description="UUID of the training session")
    call_id: str = Field(..., description="VAPI call ID")
    persona_id: str = Field(..., description="Persona identifier (harry, sarah, robert, jennifer)")
    assistant_id: Optional[str] = Field(None, description="VAPI assistant ID (auto-mapped if not provided)")


class FetchOneResponse(BaseModel):
    """Response from fetch-one endpoint."""
    ok: bool
    session_id: Optional[str] = None
    reason: Optional[str] = None
    message: Optional[str] = None


class SessionRequest(BaseModel):
    """Individual session in batch request."""
    session_id: str
    call_id: str
    persona_id: str
    assistant_id: Optional[str] = None


class FetchBatchRequest(BaseModel):
    """Request to fetch and analyze multiple sessions."""
    sessions: list[SessionRequest] = Field(..., description="List of sessions to process")


class BatchResult(BaseModel):
    """Result for a single session in batch."""
    session_id: str
    ok: bool
    reason: Optional[str] = None


class FetchBatchResponse(BaseModel):
    """Response from fetch-batch endpoint."""
    processed: list[BatchResult]
    total: int
    succeeded: int
    failed: int


class RefreshByAssistantRequest(BaseModel):
    """Request to refresh sessions for a specific assistant."""
    assistant_id: str = Field(..., description="VAPI assistant ID")
    since: Optional[str] = Field(None, description="ISO8601 timestamp to filter calls")


# Endpoints

@router.post("/fetch-one", response_model=FetchOneResponse)
async def fetch_one(body: FetchOneRequest) -> FetchOneResponse:
    """Fetch VAPI call data, extract transcript, analyze with Gemini, and persist.
    
    Steps:
    1. Fetch call from VAPI API
    2. Extract transcript and metadata
    3. Update session with transcript and duration
    4. Analyze with Gemini
    5. Store analysis JSON in database
    """
    print(f"\n🔄 Processing session {body.session_id} for call {body.call_id}...")
    
    try:
        # Get database connection
        conn = await _get_db_connection()
        
        try:
            # Determine assistant ID
            assistant_id = body.assistant_id or get_assistant_id(body.persona_id)
            if not assistant_id:
                return FetchOneResponse(
                    ok=False,
                    reason="missing_assistant_id",
                    message=f"No assistant_id provided or mapped for persona '{body.persona_id}'"
                )
            
            # Step 1: Fetch call from VAPI
            print(f"📞 Fetching call {body.call_id} from VAPI...")
            vapi_client = VAPIClient()
            call_data = vapi_client.get_call(body.call_id)
            
            # Step 2: Extract transcript and metadata
            transcript = normalize_transcript(call_data)
            
            # If transcript is empty, it might still be processing
            if not transcript:
                print("⏳ Transcript empty, waiting 3 seconds and retrying...")
                time.sleep(3)
                call_data = vapi_client.get_call(body.call_id)
                transcript = normalize_transcript(call_data)
                
                if not transcript:
                    return FetchOneResponse(
                        ok=False,
                        reason="processing",
                        message="Transcript not yet available. Please retry in a few seconds."
                    )
            
            duration_sec = compute_duration_sec(call_data)
            started_at, ended_at = extract_timestamps(call_data)
            
            print(f"✅ Transcript extracted ({len(transcript)} chars, {duration_sec}s duration)")
            
            # Step 3: Update session with transcript and metadata
            await conn.execute(
                """
                UPDATE training_sessions
                SET 
                    transcript_text = $1,
                    started_at = $2,
                    ended_at = $3,
                    duration_sec = $4,
                    vapi_raw = $5,
                    status = 'completed'
                WHERE session_id = $6
                """,
                transcript,
                started_at,
                ended_at,
                duration_sec,
                call_data,
                body.session_id
            )
            
            # Step 4: Analyze with Gemini
            print(f"🤖 Analyzing with Gemini...")
            analysis = analyze_with_gemini(
                transcript=transcript,
                persona_id=body.persona_id,
                assistant_id=assistant_id
            )
            
            # Step 5: Store analysis in database
            await conn.execute(
                """
                UPDATE training_sessions
                SET analysis = $1
                WHERE session_id = $2
                """,
                analysis,
                body.session_id
            )
            
            print(f"✅ Session {body.session_id} processed successfully!")
            
            return FetchOneResponse(
                ok=True,
                session_id=body.session_id,
                message="Session analyzed successfully"
            )
            
        finally:
            await conn.close()
            
    except Exception as e:
        print(f"❌ Error processing session {body.session_id}: {e}")
        
        # Update session with error status
        try:
            conn = await _get_db_connection()
            await conn.execute(
                """
                UPDATE training_sessions
                SET status = 'failed', error = $1
                WHERE session_id = $2
                """,
                str(e),
                body.session_id
            )
            await conn.close()
        except Exception as db_error:
            print(f"⚠️ Failed to update error status: {db_error}")
        
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/fetch-batch", response_model=FetchBatchResponse)
async def fetch_batch(body: FetchBatchRequest) -> FetchBatchResponse:
    """Fetch and analyze multiple VAPI calls in batch.
    
    Processes each session sequentially and returns results for all.
    """
    print(f"\n📦 Processing batch of {len(body.sessions)} sessions...")
    
    results: list[BatchResult] = []
    succeeded = 0
    failed = 0
    
    for session_req in body.sessions:
        try:
            # Call fetch_one for each session
            fetch_req = FetchOneRequest(
                session_id=session_req.session_id,
                call_id=session_req.call_id,
                persona_id=session_req.persona_id,
                assistant_id=session_req.assistant_id
            )
            
            response = await fetch_one(fetch_req)
            
            results.append(BatchResult(
                session_id=session_req.session_id,
                ok=response.ok,
                reason=response.reason
            ))
            
            if response.ok:
                succeeded += 1
            else:
                failed += 1
                
        except Exception as e:
            print(f"❌ Batch error for session {session_req.session_id}: {e}")
            results.append(BatchResult(
                session_id=session_req.session_id,
                ok=False,
                reason=str(e)
            ))
            failed += 1
    
    print(f"✅ Batch complete: {succeeded} succeeded, {failed} failed")
    
    return FetchBatchResponse(
        processed=results,
        total=len(body.sessions),
        succeeded=succeeded,
        failed=failed
    )


@router.post("/refresh-by-assistant")
async def refresh_by_assistant(body: RefreshByAssistantRequest):
    """Refresh sessions by assistant ID.
    
    Note: VAPI API may not support listing calls by assistant.
    This is a placeholder for future implementation.
    """
    return {
        "ok": False,
        "message": "This endpoint requires VAPI API support for listing calls by assistant. Not yet implemented.",
        "assistant_id": body.assistant_id
    }


@router.get("/assistant-map")
async def get_assistant_map():
    """Get the mapping of persona IDs to assistant IDs."""
    personas = ["harry", "sarah", "robert", "jennifer"]
    return {
        "assistants": {
            persona: (get_assistant_id(persona) or "not_configured")
            for persona in personas
        }
    }


# Helper functions

async def _get_db_connection():
    """Get database connection."""
    from app.env import Mode, mode
    
    if mode == Mode.PROD:
        database_url = db.secrets.get("DATABASE_URL_PROD")
    else:
        database_url = db.secrets.get("DATABASE_URL_DEV")
    
    return await asyncpg.connect(database_url)

"""API endpoints for AI-powered training insights and analysis."""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import databutton as db
import asyncpg
from typing import List, Dict, Any
import json

from app.libs.gemini_client import analyze_transcript

router = APIRouter(prefix="/api/insights")


class AnalyzeSessionRequest(BaseModel):
    session_id: str


class AnalyzeSessionResponse(BaseModel):
    ok: bool
    session_id: str
    message: str | None = None


class AnalyzeBatchRequest(BaseModel):
    session_ids: List[str]


class AnalyzeBatchResponse(BaseModel):
    ok: bool
    processed: List[str]
    failed: List[Dict[str, str]]
    message: str


@router.post("/analyze-session")
async def analyze_session(body: AnalyzeSessionRequest) -> AnalyzeSessionResponse:
    """Analyze a single training session using Gemini AI.
    
    Loads the session transcript, calls Gemini for analysis, and stores
    the structured results in the database.
    """
    session_id = body.session_id
    
    try:
        # Connect to database
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Fetch session
            session = await conn.fetchrow(
                """
                SELECT session_id, persona_id, vapi_call_id, transcript_text, analysis
                FROM training_sessions
                WHERE session_id = $1
                """,
                session_id
            )
            
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
            
            # Check if already analyzed
            if session['analysis'] is not None:
                return AnalyzeSessionResponse(
                    ok=True,
                    session_id=session_id,
                    message="Session already analyzed (skipped)"
                )
            
            # Check if transcript exists
            transcript = session['transcript_text']
            if not transcript or len(transcript.strip()) < 50:
                raise HTTPException(
                    status_code=400,
                    detail="Transcript is empty or too short. Cannot analyze."
                )
            
            # Get persona details
            persona = await conn.fetchrow(
                "SELECT vapi_assistant_id FROM persona_catalog WHERE persona_id = $1",
                session['persona_id']
            )
            
            assistant_id = persona['vapi_assistant_id'] if persona else "unknown"
            
            print(f"📊 Analyzing session {session_id}...")
            print(f"   Persona: {session['persona_id']}")
            print(f"   Transcript length: {len(transcript)} chars")
            
            # Call Gemini for analysis
            analysis_result = await analyze_transcript(
                transcript=transcript,
                persona_id=session['persona_id'],
                assistant_id=assistant_id or "unknown"
            )
            
            # Store analysis in database
            await conn.execute(
                """
                UPDATE training_sessions
                SET analysis = $1,
                    status = 'completed'
                WHERE session_id = $2
                """,
                json.dumps(analysis_result),
                session_id
            )
            
            print(f"✅ Analysis saved for session {session_id}")
            
            return AnalyzeSessionResponse(
                ok=True,
                session_id=session_id,
                message="Analysis completed successfully"
            )
            
        finally:
            await conn.close()
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error analyzing session {session_id}: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}"
        )


@router.post("/analyze-batch")
async def analyze_batch(body: AnalyzeBatchRequest) -> AnalyzeBatchResponse:
    """Analyze multiple training sessions in batch.
    
    Best-effort processing - continues even if some sessions fail.
    Returns lists of successfully processed and failed session IDs.
    """
    session_ids = body.session_ids
    
    if not session_ids:
        return AnalyzeBatchResponse(
            ok=True,
            processed=[],
            failed=[],
            message="No sessions to process"
        )
    
    processed = []
    failed = []
    
    print(f"📊 Batch analyzing {len(session_ids)} sessions...")
    
    for session_id in session_ids:
        try:
            # Call the single-session analyzer
            result = await analyze_session(AnalyzeSessionRequest(session_id=session_id))
            
            if result.ok:
                processed.append(session_id)
                print(f"  ✅ {session_id} - {result.message}")
            else:
                failed.append({
                    "session_id": session_id,
                    "error": result.message or "Unknown error"
                })
                print(f"  ❌ {session_id} - {result.message}")
                
        except Exception as e:
            error_msg = str(e)
            failed.append({
                "session_id": session_id,
                "error": error_msg
            })
            print(f"  ❌ {session_id} - {error_msg}")
    
    message = f"Processed {len(processed)}/{len(session_ids)} sessions"
    if failed:
        message += f", {len(failed)} failed"
    
    print(f"✅ Batch analysis complete: {message}")
    
    return AnalyzeBatchResponse(
        ok=True,
        processed=processed,
        failed=failed,
        message=message
    )


@router.get("/unscored-sessions")
async def get_unscored_sessions() -> List[str]:
    """Get list of session IDs that haven't been analyzed yet.
    
    Returns session IDs where analysis is NULL and status is 'completed'.
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            rows = await conn.fetch(
                """
                SELECT session_id
                FROM training_sessions
                WHERE analysis IS NULL
                  AND transcript_text IS NOT NULL
                  AND LENGTH(transcript_text) > 50
                ORDER BY created_at DESC
                LIMIT 100
                """
            )
            
            session_ids = [row['session_id'] for row in rows]
            return session_ids
            
        finally:
            await conn.close()
            
    except Exception as e:
        print(f"❌ Error fetching unscored sessions: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch unscored sessions: {str(e)}"
        )

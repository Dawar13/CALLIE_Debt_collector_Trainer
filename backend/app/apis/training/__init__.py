from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import databutton as db
import asyncpg
import requests
from datetime import datetime

router = APIRouter()

# Pydantic models
class StartVoiceRequest(BaseModel):
    persona_id: str

class StartVoiceResponse(BaseModel):
    session_id: str
    call_id: Optional[str] = None
    assistant_id: str
    persona_name: str

class FetchTranscriptRequest(BaseModel):
    session_id: str
    call_id: str

class FetchTranscriptResponse(BaseModel):
    ok: bool
    session_id: str
    has_transcript: bool
    reason: Optional[str] = None

class PersonaData(BaseModel):
    persona_id: str
    name: str
    title: str
    description: str
    tags: List[str]
    vapi_assistant_id: Optional[str]
    voice: Optional[str]
    avatar_color: str
    active: bool

class TrainingSession(BaseModel):
    session_id: str
    persona_id: str
    persona_name: str
    mode: str
    status: str
    started_at: Optional[datetime]
    ended_at: Optional[datetime]
    duration_sec: Optional[int]
    transcript_text: Optional[str]
    created_at: datetime

# Database connection helper
async def get_db_conn():
    database_url = db.secrets.get("DATABASE_URL_DEV")
    return await asyncpg.connect(database_url)

# VAPI helper
def get_vapi_headers():
    api_key = db.secrets.get("VAPI_API_KEY")
    return {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }

VAPI_BASE_URL = "https://api.vapi.ai"


@router.get("/vapi-config")
async def get_vapi_config():
    """Get VAPI public configuration (public key for web client)."""
    return {
        "public_key": db.secrets.get("VITE_VAPI_PUBLIC_KEY")
    }


@router.get("/personas")
async def list_personas() -> List[PersonaData]:
    """List all active personas for training."""
    conn = await get_db_conn()
    try:
        rows = await conn.fetch(
            """
            SELECT persona_id, name, title, description, tags, 
                   vapi_assistant_id, voice, avatar_color, active
            FROM persona_catalog
            WHERE active = true
            ORDER BY persona_id
            """
        )
        
        personas = []
        for row in rows:
            personas.append(PersonaData(
                persona_id=row['persona_id'],
                name=row['name'],
                title=row['title'],
                description=row['description'],
                tags=row['tags'],
                vapi_assistant_id=row['vapi_assistant_id'],
                voice=row['voice'],
                avatar_color=row['avatar_color'],
                active=row['active']
            ))
        
        return personas
    finally:
        await conn.close()


@router.post("/start-voice")
async def start_voice_call(body: StartVoiceRequest) -> StartVoiceResponse:
    """
    Create a training session and return VAPI assistant info for web voice call.
    """
    # Use demo user for open access
    user_id = "demo-user"
    
    conn = await get_db_conn()
    try:
        # Get persona details
        persona = await conn.fetchrow(
            "SELECT name, vapi_assistant_id FROM persona_catalog WHERE persona_id = $1",
            body.persona_id
        )
        
        if not persona:
            raise HTTPException(status_code=404, detail="Persona not found")
        
        if not persona['vapi_assistant_id']:
            raise HTTPException(status_code=400, detail="Persona does not have a VAPI assistant configured")
        
        # Create training session
        session = await conn.fetchrow(
            """
            INSERT INTO training_sessions (user_id, persona_id, mode, status)
            VALUES ($1, $2, 'voice', 'initiated')
            RETURNING session_id
            """,
            user_id,
            body.persona_id
        )
        
        session_id = str(session['session_id'])
        
        print(f"✅ Created training session {session_id} for user {user_id} with persona {body.persona_id}")
        
        return StartVoiceResponse(
            session_id=session_id,
            assistant_id=persona['vapi_assistant_id'],
            persona_name=persona['name']
        )
        
    finally:
        await conn.close()


@router.post("/fetch-transcript")
async def fetch_transcript(body: FetchTranscriptRequest) -> FetchTranscriptResponse:
    """
    Fetch call transcript from VAPI and persist to training_sessions.
    """
    # Use demo user for open access
    user_id = "demo-user"
    
    conn = await get_db_conn()
    try:
        # Verify session belongs to user
        session = await conn.fetchrow(
            "SELECT user_id, status FROM training_sessions WHERE session_id = $1",
            body.session_id
        )
        
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
        
        if session['user_id'] != user_id:
            raise HTTPException(status_code=403, detail="Not authorized to access this session")
        
        # Fetch call details from VAPI
        headers = get_vapi_headers()
        
        try:
            # Get call details
            call_response = requests.get(
                f"{VAPI_BASE_URL}/call/{body.call_id}",
                headers=headers,
                timeout=10
            )
            
            if call_response.status_code != 200:
                print(f"❌ VAPI call fetch failed: {call_response.status_code} - {call_response.text}")
                return FetchTranscriptResponse(
                    ok=False,
                    session_id=body.session_id,
                    has_transcript=False,
                    reason="vapi_error"
                )
            
            call_data = call_response.json()
            
            # Extract transcript if available
            transcript_text = None
            
            # Check if transcript is in the call data
            if 'transcript' in call_data and call_data['transcript']:
                transcript_text = call_data['transcript']
            elif 'messages' in call_data:
                # Format messages as transcript
                messages = call_data['messages']
                formatted_lines = []
                for msg in messages:
                    role = msg.get('role', 'unknown')
                    content = msg.get('content', '')
                    speaker = "Agent" if role == "user" else "AI Persona"
                    if content:
                        formatted_lines.append(f"{speaker}: {content}")
                
                if formatted_lines:
                    transcript_text = "\n".join(formatted_lines)
            
            # Extract timing info
            started_at = None
            ended_at = None
            duration_sec = None
            
            if 'startedAt' in call_data:
                started_at = datetime.fromisoformat(call_data['startedAt'].replace('Z', '+00:00'))
            if 'endedAt' in call_data:
                ended_at = datetime.fromisoformat(call_data['endedAt'].replace('Z', '+00:00'))
            if started_at and ended_at:
                duration_sec = int((ended_at - started_at).total_seconds())
            
            # Update session with transcript
            await conn.execute(
                """
                UPDATE training_sessions
                SET vapi_call_id = $1,
                    status = $2,
                    transcript_text = $3,
                    started_at = $4,
                    ended_at = $5,
                    duration_sec = $6,
                    vapi_raw = $7
                WHERE session_id = $8
                """,
                body.call_id,
                "completed" if transcript_text else "processing",
                transcript_text,
                started_at,
                ended_at,
                duration_sec,
                call_data,
                body.session_id
            )
            
            print(f"✅ Saved transcript for session {body.session_id}, has_transcript: {transcript_text is not None}")
            
            return FetchTranscriptResponse(
                ok=True,
                session_id=body.session_id,
                has_transcript=transcript_text is not None,
                reason="processing" if not transcript_text else None
            )
            
        except requests.RequestException as e:
            print(f"❌ VAPI request failed: {str(e)}")
            await conn.execute(
                "UPDATE training_sessions SET status = 'failed', error = $1 WHERE session_id = $2",
                f"VAPI request failed: {str(e)}",
                body.session_id
            )
            return FetchTranscriptResponse(
                ok=False,
                session_id=body.session_id,
                has_transcript=False,
                reason="network_error"
            )
            
    finally:
        await conn.close()


@router.get("/sessions")
async def get_recent_sessions(limit: int = 20) -> List[TrainingSession]:
    """List user's recent training sessions."""
    # Use demo user for open access
    user_id = "demo-user"
    
    conn = await get_db_conn()
    try:
        rows = await conn.fetch(
            """
            SELECT ts.session_id, ts.persona_id, ts.mode, ts.status,
                   ts.started_at, ts.ended_at, ts.duration_sec,
                   ts.transcript_text, ts.created_at,
                   pc.name as persona_name
            FROM training_sessions ts
            JOIN persona_catalog pc ON ts.persona_id = pc.persona_id
            WHERE ts.user_id = $1
            ORDER BY ts.created_at DESC
            LIMIT $2
            """,
            user_id,
            limit
        )
        
        sessions = []
        for row in rows:
            sessions.append(TrainingSession(
                session_id=str(row['session_id']),
                persona_id=row['persona_id'],
                persona_name=row['persona_name'],
                mode=row['mode'],
                status=row['status'],
                started_at=row['started_at'],
                ended_at=row['ended_at'],
                duration_sec=row['duration_sec'],
                transcript_text=row['transcript_text'],
                created_at=row['created_at']
            ))
        
        return sessions
        
    finally:
        await conn.close()

"""API endpoints for fetching training session data."""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
import databutton as db
import asyncpg
from typing import List, Optional
from datetime import datetime, timedelta

router = APIRouter(prefix="/api/sessions")


class SessionSummary(BaseModel):
    session_id: str
    persona_id: str
    persona_name: str | None = None
    mode: str
    vapi_call_id: str | None = None
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_sec: int | None = None
    status: str
    analysis: dict | None = None
    transcript_text: str | None = None


class SessionsResponse(BaseModel):
    sessions: List[SessionSummary]
    total: int


@router.get("/list")
async def list_sessions(
    user_id: str = Query(default="demo_user"),
    days: int = Query(default=30, ge=1, le=365),
    persona_id: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500)
) -> SessionsResponse:
    """Fetch training sessions for a user with optional filters.
    
    Args:
        user_id: User ID (default: demo_user for no-auth demo)
        days: Number of days to look back (default: 30)
        persona_id: Optional persona filter
        limit: Maximum number of sessions to return
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Build query with filters
            cutoff_date = datetime.now() - timedelta(days=days)
            
            query = """
                SELECT 
                    ts.session_id,
                    ts.persona_id,
                    ts.mode,
                    ts.vapi_call_id,
                    ts.started_at,
                    ts.ended_at,
                    ts.duration_sec,
                    ts.status,
                    ts.analysis,
                    ts.transcript_text,
                    pc.name as persona_name
                FROM training_sessions ts
                LEFT JOIN persona_catalog pc ON ts.persona_id = pc.persona_id
                WHERE ts.user_id = $1
                  AND ts.created_at >= $2
            """
            
            params = [user_id, cutoff_date]
            param_count = 2
            
            if persona_id:
                param_count += 1
                query += f" AND ts.persona_id = ${param_count}"
                params.append(persona_id)
            
            query += f"""
                ORDER BY ts.created_at DESC
                LIMIT ${param_count + 1}
            """
            params.append(limit)
            
            rows = await conn.fetch(query, *params)
            
            # Get total count
            count_query = """
                SELECT COUNT(*) as total
                FROM training_sessions
                WHERE user_id = $1
                  AND created_at >= $2
            """
            count_params = [user_id, cutoff_date]
            
            if persona_id:
                count_query += " AND persona_id = $3"
                count_params.append(persona_id)
            
            total_row = await conn.fetchrow(count_query, *count_params)
            total = total_row['total'] if total_row else 0
            
            # Convert to response models
            sessions = [
                SessionSummary(
                    session_id=str(row['session_id']),
                    persona_id=row['persona_id'],
                    persona_name=row['persona_name'],
                    mode=row['mode'],
                    vapi_call_id=row['vapi_call_id'],
                    started_at=row['started_at'],
                    ended_at=row['ended_at'],
                    duration_sec=row['duration_sec'],
                    status=row['status'],
                    analysis=row['analysis'],
                    transcript_text=row['transcript_text']
                )
                for row in rows
            ]
            
            return SessionsResponse(sessions=sessions, total=total)
            
        finally:
            await conn.close()
            
    except Exception as e:
        print(f"❌ Error fetching sessions: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch sessions: {str(e)}"
        )

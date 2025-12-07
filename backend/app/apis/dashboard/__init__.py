"""Dashboard data API for KPIs, sessions, and analytics."""

import json
from datetime import datetime, timedelta
from typing import Optional

import databutton as db
from fastapi import APIRouter, Query
from pydantic import BaseModel

router = APIRouter(prefix="/dashboard")


class KPIData(BaseModel):
    overall_score: Optional[float] = None
    hours_practiced: float
    sessions_completed: int
    compliance_rate: float


class SessionSummary(BaseModel):
    session_id: str
    title: Optional[str]
    persona_id: str
    started_at: Optional[str]
    duration_mins: Optional[float]
    outcome: Optional[str]
    overall_score: Optional[int]
    mode: str


class TrendDataPoint(BaseModel):
    date: str
    overall_score: Optional[float]
    session_count: int


class CategoryTrendDataPoint(BaseModel):
    date: str
    opening: Optional[float]
    verification: Optional[float]
    problem_understanding: Optional[float]
    negotiation: Optional[float]
    closing: Optional[float]
    compliance_professionalism: Optional[float]


class DashboardDataResponse(BaseModel):
    kpis: KPIData
    recent_sessions: list[SessionSummary]
    trend_data: list[TrendDataPoint]
    category_trends: list[CategoryTrendDataPoint]


@router.get("/data", response_model=DashboardDataResponse)
async def get_dashboard_data(
    user_id: str = Query("demo-user"),
    days: int = Query(30, description="Number of days to include in trends"),
    persona_ids: Optional[str] = Query(None, description="Comma-separated persona IDs to filter")
):
    """Get all dashboard data: KPIs, recent sessions, and trends."""
    import asyncpg
    
    db_url = db.secrets.get("DATABASE_URL_DEV")
    conn = await asyncpg.connect(db_url)
    
    try:
        # Parse persona filter
        persona_filter = persona_ids.split(',') if persona_ids else None
        
        # Build WHERE clause for persona filter
        persona_where = ""
        if persona_filter:
            persona_list = "', '".join(persona_filter)
            persona_where = f"AND persona_id IN ('{persona_list}')"
        
        # KPI 1: Overall Score (average of all sessions with scores)
        avg_score_row = await conn.fetchrow(f"""
            SELECT AVG(overall_score) as avg_score
            FROM training_sessions
            WHERE user_id = $1 
            AND overall_score IS NOT NULL
            {persona_where}
        """, user_id)
        
        avg_score = float(avg_score_row['avg_score']) if avg_score_row['avg_score'] else None
        
        # KPI 2: Hours Practiced (sum of duration_sec / 3600)
        hours_row = await conn.fetchrow(f"""
            SELECT COALESCE(SUM(duration_sec), 0) / 3600.0 as hours
            FROM training_sessions
            WHERE user_id = $1
            AND duration_sec IS NOT NULL
            {persona_where}
        """, user_id)
        
        hours_practiced = float(hours_row['hours']) if hours_row else 0.0
        
        # KPI 3: Sessions Completed
        count_row = await conn.fetchrow(f"""
            SELECT COUNT(*) as count
            FROM training_sessions
            WHERE user_id = $1
            AND status = 'completed'
            {persona_where}
        """, user_id)
        
        sessions_completed = int(count_row['count']) if count_row else 0
        
        # KPI 4: Compliance Rate (% with compliance >= 8 and no critical flags)
        compliance_row = await conn.fetchrow(f"""
            SELECT 
                COUNT(*) FILTER (
                    WHERE (category_scores->>'compliance_professionalism')::float >= 8
                    AND NOT (flags @> '["THREAT"]'::jsonb OR flags @> '["PROFANITY"]'::jsonb)
                ) as compliant,
                COUNT(*) as total
            FROM training_sessions
            WHERE user_id = $1
            AND category_scores IS NOT NULL
            {persona_where}
        """, user_id)
        
        compliance_rate = 0.0
        if compliance_row and compliance_row['total'] > 0:
            compliance_rate = (float(compliance_row['compliant']) / float(compliance_row['total'])) * 100
        
        # Recent Sessions (last 10)
        sessions_rows = await conn.fetch(f"""
            SELECT 
                session_id,
                title,
                persona_id,
                started_at,
                duration_sec,
                outcome,
                overall_score,
                mode
            FROM training_sessions
            WHERE user_id = $1
            {persona_where}
            ORDER BY created_at DESC
            LIMIT 10
        """, user_id)
        
        recent_sessions = [
            SessionSummary(
                session_id=str(row['session_id']),
                title=row['title'],
                persona_id=row['persona_id'],
                started_at=row['started_at'].isoformat() if row['started_at'] else None,
                duration_mins=float(row['duration_sec']) / 60.0 if row['duration_sec'] else None,
                outcome=row['outcome'],
                overall_score=row['overall_score'],
                mode=row['mode'] or 'voice'
            )
            for row in sessions_rows
        ]
        
        # Trend Data (daily aggregates for last N days)
        start_date = datetime.now() - timedelta(days=days)
        
        trend_rows = await conn.fetch(f"""
            SELECT 
                DATE(started_at) as date,
                AVG(overall_score) as avg_score,
                COUNT(*) as session_count
            FROM training_sessions
            WHERE user_id = $1
            AND started_at >= $2
            AND overall_score IS NOT NULL
            {persona_where}
            GROUP BY DATE(started_at)
            ORDER BY date
        """, user_id, start_date)
        
        trend_data = [
            TrendDataPoint(
                date=row['date'].isoformat(),
                overall_score=float(row['avg_score']) if row['avg_score'] else None,
                session_count=int(row['session_count'])
            )
            for row in trend_rows
        ]
        
        # Category Trends (daily category score averages)
        category_trend_rows = await conn.fetch(f"""
            SELECT 
                DATE(started_at) as date,
                AVG((category_scores->>'opening')::float) as opening,
                AVG((category_scores->>'verification')::float) as verification,
                AVG((category_scores->>'problem_understanding')::float) as problem_understanding,
                AVG((category_scores->>'negotiation')::float) as negotiation,
                AVG((category_scores->>'closing')::float) as closing,
                AVG((category_scores->>'compliance_professionalism')::float) as compliance_professionalism
            FROM training_sessions
            WHERE user_id = $1
            AND started_at >= $2
            AND category_scores IS NOT NULL
            {persona_where}
            GROUP BY DATE(started_at)
            ORDER BY date
        """, user_id, start_date)
        
        category_trends = [
            CategoryTrendDataPoint(
                date=row['date'].isoformat(),
                opening=float(row['opening']) if row['opening'] else None,
                verification=float(row['verification']) if row['verification'] else None,
                problem_understanding=float(row['problem_understanding']) if row['problem_understanding'] else None,
                negotiation=float(row['negotiation']) if row['negotiation'] else None,
                closing=float(row['closing']) if row['closing'] else None,
                compliance_professionalism=float(row['compliance_professionalism']) if row['compliance_professionalism'] else None
            )
            for row in category_trend_rows
        ]
        
        return DashboardDataResponse(
            kpis=KPIData(
                overall_score=avg_score,
                hours_practiced=hours_practiced,
                sessions_completed=sessions_completed,
                compliance_rate=compliance_rate
            ),
            recent_sessions=recent_sessions,
            trend_data=trend_data,
            category_trends=category_trends
        )
        
    finally:
        await conn.close()


@router.get("/session/{session_id}")
async def get_session_details(session_id: str):
    """Get full details of a specific session."""
    import asyncpg
    
    db_url = db.secrets.get("DATABASE_URL_DEV")
    conn = await asyncpg.connect(db_url)
    
    try:
        row = await conn.fetchrow("""
            SELECT 
                session_id,
                title,
                persona_id,
                mode,
                started_at,
                ended_at,
                duration_sec,
                transcript_text,
                overall_score,
                category_scores,
                dashboard_skills,
                coaching,
                flags,
                outcome,
                checkpoints,
                coaching_notes,
                analysis
            FROM training_sessions
            WHERE session_id = $1
        """, session_id)
        
        if not row:
            return {"ok": False, "error": "Session not found"}
        
        return {
            "ok": True,
            "session": {
                "session_id": str(row['session_id']),
                "title": row['title'],
                "persona_id": row['persona_id'],
                "mode": row['mode'],
                "started_at": row['started_at'].isoformat() if row['started_at'] else None,
                "ended_at": row['ended_at'].isoformat() if row['ended_at'] else None,
                "duration_sec": row['duration_sec'],
                "transcript_text": row['transcript_text'],
                "overall_score": row['overall_score'],
                "category_scores": row['category_scores'],
                "dashboard_skills": row['dashboard_skills'],
                "coaching": row['coaching'],
                "flags": row['flags'],
                "outcome": row['outcome'],
                "checkpoints": row['checkpoints'],
                "coaching_notes": row['coaching_notes'],
                "analysis": row['analysis']
            }
        }
        
    finally:
        await conn.close()


@router.post("/recompute/{session_id}")
async def recompute_session(session_id: str):
    """Re-run Gemini analysis on an existing session."""
    import asyncpg
    from app.apis.ingest import analyze_with_gemini, compute_overall_score, normalize_transcript
    
    db_url = db.secrets.get("DATABASE_URL_DEV")
    conn = await asyncpg.connect(db_url)
    
    try:
        # Get existing session
        row = await conn.fetchrow("""
            SELECT transcript_text, persona_id, user_id, title, started_at
            FROM training_sessions
            WHERE session_id = $1
        """, session_id)
        
        if not row or not row['transcript_text']:
            return {"ok": False, "error": "Session not found or has no transcript"}
        
        # Re-analyze
        normalized = normalize_transcript(row['transcript_text'])
        analysis = analyze_with_gemini(normalized)
        
        # Compute new score
        category_scores = analysis.get("category_scores", {})
        overall_score = compute_overall_score(category_scores)
        
        # Update database
        await conn.execute("""
            UPDATE training_sessions
            SET 
                analysis = $1,
                overall_score = $2,
                category_scores = $3,
                flags = $4,
                outcome = $5,
                checkpoints = $6,
                coaching_notes = $7
            WHERE session_id = $8
        """, 
            json.dumps(analysis),
            overall_score,
            json.dumps(category_scores),
            json.dumps(analysis.get("prohibited_flags", [])),
            analysis.get("outcome", "unresolved"),
            json.dumps(analysis.get("checkpoints", {})),
            json.dumps(analysis.get("notes", [])),
            session_id
        )
        
        return {
            "ok": True,
            "session_id": session_id,
            "overall_score": overall_score,
            "message": "Session recomputed successfully"
        }
        
    finally:
        await conn.close()

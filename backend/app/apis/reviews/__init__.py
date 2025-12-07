"""API endpoints for training session reviews and peer feedback."""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
import databutton as db
import asyncpg
from typing import List, Optional
from datetime import datetime
import random

router = APIRouter(prefix="/api/reviews")

# ============================================================================
# MODELS
# ============================================================================

class SessionReviewListItem(BaseModel):
    """Session summary for reviews list."""
    session_id: str
    date: datetime
    title: str | None = None
    persona_id: str
    persona_name: str | None = None
    duration_sec: int | None = None
    overall_score: int | None = None
    outcome: str | None = None
    flags: list = []
    peer_review_count: int = 0


class SessionReviewsListResponse(BaseModel):
    """Paginated list of sessions for review."""
    sessions: List[SessionReviewListItem]
    total: int
    page: int
    page_size: int


class SessionFullDetail(BaseModel):
    """Complete session details including analysis."""
    session_id: str
    user_id: str
    persona_id: str
    persona_name: str | None = None
    title: str | None = None
    mode: str
    started_at: datetime | None = None
    ended_at: datetime | None = None
    duration_sec: int | None = None
    transcript_text: str | None = None
    overall_score: int | None = None
    outcome: str | None = None
    category_scores: dict | None = None
    flags: list = []
    analysis: dict | None = None
    dashboard_skills: dict | None = None
    coaching: dict | None = None
    checkpoints: dict | None = None


class PeerReviewCreate(BaseModel):
    """Request to create a peer review."""
    is_anonymous: bool = True
    ratings: dict = Field(..., description="{tone: 0-5, clarity: 0-5, compliance_awareness: 0-5, negotiation: 0-5}")
    comment_positive: str = Field(..., min_length=100, description="What went well")
    comment_suggestions: str = Field(..., min_length=100, description="Suggestions for improvement")
    tags: List[str] = []


class PeerReview(BaseModel):
    """Peer review response."""
    review_id: str
    session_id: str
    author_alias: str
    created_at: datetime
    ratings: dict
    comment_positive: str
    comment_suggestions: str
    tags: List[str]
    upvotes: int
    is_anonymous: bool


class PeerReviewsResponse(BaseModel):
    """List of peer reviews for a session."""
    reviews: List[PeerReview]
    total: int


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def generate_animal_alias() -> str:
    """Generate random animal alias for anonymous reviews."""
    colors = ["Crimson", "Azure", "Emerald", "Golden", "Silver", "Violet", "Teal", "Coral", "Amber", "Indigo"]
    animals = ["Falcon", "Panther", "Phoenix", "Dragon", "Tiger", "Eagle", "Wolf", "Hawk", "Lion", "Bear"]
    return f"{random.choice(colors)} {random.choice(animals)}"


# ============================================================================
# ENDPOINTS
# ============================================================================

@router.get("/list")
async def list_reviews(
    user_id: str = Query(default="demo_user"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    persona_id: Optional[str] = Query(default=None),
    outcome: Optional[str] = Query(default=None),
    has_flags: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="date", regex="^(date|score)$")
) -> SessionReviewsListResponse:
    """Fetch paginated list of sessions with filters for reviews tab.
    
    Args:
        user_id: User ID (default: demo_user for no-auth demo)
        page: Page number (1-indexed)
        page_size: Number of items per page
        persona_id: Filter by persona
        outcome: Filter by outcome (resolved, partial, etc.)
        has_flags: Filter sessions with compliance flags
        sort_by: Sort by 'date' (newest first) or 'score' (lowest first)
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Build query with filters
            offset = (page - 1) * page_size
            
            query = """
                SELECT 
                    ts.session_id,
                    ts.started_at,
                    ts.title,
                    ts.persona_id,
                    ts.duration_sec,
                    ts.overall_score,
                    ts.outcome,
                    ts.flags,
                    pc.name as persona_name,
                    COUNT(pr.review_id) as peer_review_count
                FROM training_sessions ts
                LEFT JOIN persona_catalog pc ON ts.persona_id = pc.persona_id
                LEFT JOIN peer_reviews pr ON ts.session_id = pr.session_id
                WHERE ts.user_id = $1
                  AND ts.analysis IS NOT NULL
            """
            
            params = [user_id]
            param_count = 1
            
            if persona_id:
                param_count += 1
                query += f" AND ts.persona_id = ${param_count}"
                params.append(persona_id)
            
            if outcome:
                param_count += 1
                query += f" AND ts.outcome = ${param_count}"
                params.append(outcome)
            
            if has_flags is not None:
                if has_flags:
                    query += " AND jsonb_array_length(ts.flags) > 0"
                else:
                    query += " AND (ts.flags IS NULL OR jsonb_array_length(ts.flags) = 0)"
            
            query += " GROUP BY ts.session_id, ts.started_at, ts.title, ts.persona_id, ts.duration_sec, ts.overall_score, ts.outcome, ts.flags, pc.name"
            
            # Sort
            if sort_by == "score":
                query += " ORDER BY ts.overall_score ASC NULLS LAST, ts.started_at DESC"
            else:
                query += " ORDER BY ts.started_at DESC"
            
            query += f" LIMIT ${param_count + 1} OFFSET ${param_count + 2}"
            params.extend([page_size, offset])
            
            rows = await conn.fetch(query, *params)
            
            # Get total count
            count_query = """
                SELECT COUNT(*) as total
                FROM training_sessions
                WHERE user_id = $1
                  AND analysis IS NOT NULL
            """
            count_params = [user_id]
            count_param_count = 1
            
            if persona_id:
                count_param_count += 1
                count_query += f" AND persona_id = ${count_param_count}"
                count_params.append(persona_id)
            
            if outcome:
                count_param_count += 1
                count_query += f" AND outcome = ${count_param_count}"
                count_params.append(outcome)
            
            if has_flags is not None:
                if has_flags:
                    count_query += " AND jsonb_array_length(flags) > 0"
                else:
                    count_query += " AND (flags IS NULL OR jsonb_array_length(flags) = 0)"
            
            total_row = await conn.fetchrow(count_query, *count_params)
            total = total_row['total'] if total_row else 0
            
            # Convert to response models
            sessions = [
                SessionReviewListItem(
                    session_id=str(row['session_id']),
                    date=row['started_at'] or datetime.utcnow(),
                    title=row['title'] or f"Session with {row['persona_name'] or row['persona_id']}",
                    persona_id=row['persona_id'],
                    persona_name=row['persona_name'],
                    duration_sec=row['duration_sec'],
                    overall_score=row['overall_score'],
                    outcome=row['outcome'],
                    flags=row['flags'] or [],
                    peer_review_count=row['peer_review_count']
                )
                for row in rows
            ]
            
            return SessionReviewsListResponse(
                sessions=sessions,
                total=total,
                page=page,
                page_size=page_size
            )
            
        finally:
            await conn.close()
            
    except Exception as e:
        print(f"❌ Error fetching reviews list: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch reviews list: {str(e)}"
        )


@router.get("/{session_id}")
async def get_session_review(
    session_id: str,
    user_id: str = Query(default="demo_user")
) -> SessionFullDetail:
    """Fetch full session details including analysis JSON.
    
    Args:
        session_id: Session UUID
        user_id: User ID for authorization
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            query = """
                SELECT 
                    ts.session_id,
                    ts.user_id,
                    ts.persona_id,
                    ts.title,
                    ts.mode,
                    ts.started_at,
                    ts.ended_at,
                    ts.duration_sec,
                    ts.transcript_text,
                    ts.overall_score,
                    ts.outcome,
                    ts.category_scores,
                    ts.flags,
                    ts.analysis,
                    ts.dashboard_skills,
                    ts.coaching,
                    ts.checkpoints,
                    pc.name as persona_name
                FROM training_sessions ts
                LEFT JOIN persona_catalog pc ON ts.persona_id = pc.persona_id
                WHERE ts.session_id = $1 AND ts.user_id = $2
            """
            
            row = await conn.fetchrow(query, session_id, user_id)
            
            if not row:
                raise HTTPException(
                    status_code=404,
                    detail="Session not found or access denied"
                )
            
            return SessionFullDetail(
                session_id=str(row['session_id']),
                user_id=row['user_id'],
                persona_id=row['persona_id'],
                persona_name=row['persona_name'],
                title=row['title'],
                mode=row['mode'],
                started_at=row['started_at'],
                ended_at=row['ended_at'],
                duration_sec=row['duration_sec'],
                transcript_text=row['transcript_text'],
                overall_score=row['overall_score'],
                outcome=row['outcome'],
                category_scores=row['category_scores'],
                flags=row['flags'] or [],
                analysis=row['analysis'],
                dashboard_skills=row['dashboard_skills'],
                coaching=row['coaching'],
                checkpoints=row['checkpoints']
            )
            
        finally:
            await conn.close()
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error fetching session details: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch session details: {str(e)}"
        )


@router.post("/{session_id}/peer")
async def create_peer_review(
    session_id: str,
    review: PeerReviewCreate,
    user_id: str = Query(default="demo_user")
) -> PeerReview:
    """Create a peer review for a training session.
    
    Args:
        session_id: Session UUID
        review: Peer review data
        user_id: User ID of reviewer (used if not anonymous)
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Verify session exists
            session_check = await conn.fetchrow(
                "SELECT session_id FROM training_sessions WHERE session_id = $1",
                session_id
            )
            
            if not session_check:
                raise HTTPException(
                    status_code=404,
                    detail="Session not found"
                )
            
            # Generate alias and determine author_id
            if review.is_anonymous:
                author_alias = generate_animal_alias()
                author_id = None
            else:
                author_alias = user_id  # In production, fetch actual user name
                author_id = user_id
            
            # Insert peer review
            insert_query = """
                INSERT INTO peer_reviews (
                    session_id,
                    author_id,
                    author_alias,
                    ratings,
                    comment_positive,
                    comment_suggestions,
                    tags,
                    is_anonymous
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                RETURNING review_id, created_at, upvotes
            """
            
            result = await conn.fetchrow(
                insert_query,
                session_id,
                author_id,
                author_alias,
                review.ratings,
                review.comment_positive,
                review.comment_suggestions,
                review.tags,
                review.is_anonymous
            )
            
            print(f"✅ Created peer review {result['review_id']} for session {session_id}")
            
            return PeerReview(
                review_id=str(result['review_id']),
                session_id=session_id,
                author_alias=author_alias,
                created_at=result['created_at'],
                ratings=review.ratings,
                comment_positive=review.comment_positive,
                comment_suggestions=review.comment_suggestions,
                tags=review.tags,
                upvotes=result['upvotes'],
                is_anonymous=review.is_anonymous
            )
            
        finally:
            await conn.close()
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error creating peer review: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create peer review: {str(e)}"
        )


@router.get("/{session_id}/peer")
async def get_peer_reviews(
    session_id: str,
    sort_by: str = Query(default="newest", regex="^(newest|upvotes)$")
) -> PeerReviewsResponse:
    """Get all peer reviews for a session.
    
    Args:
        session_id: Session UUID
        sort_by: Sort by 'newest' or 'upvotes'
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Build query with sort
            query = """
                SELECT 
                    review_id,
                    session_id,
                    author_alias,
                    created_at,
                    ratings,
                    comment_positive,
                    comment_suggestions,
                    tags,
                    upvotes,
                    is_anonymous
                FROM peer_reviews
                WHERE session_id = $1
            """
            
            if sort_by == "upvotes":
                query += " ORDER BY upvotes DESC, created_at DESC"
            else:
                query += " ORDER BY created_at DESC"
            
            rows = await conn.fetch(query, session_id)
            
            reviews = [
                PeerReview(
                    review_id=str(row['review_id']),
                    session_id=str(row['session_id']),
                    author_alias=row['author_alias'],
                    created_at=row['created_at'],
                    ratings=row['ratings'],
                    comment_positive=row['comment_positive'],
                    comment_suggestions=row['comment_suggestions'],
                    tags=row['tags'] or [],
                    upvotes=row['upvotes'],
                    is_anonymous=row['is_anonymous']
                )
                for row in rows
            ]
            
            return PeerReviewsResponse(
                reviews=reviews,
                total=len(reviews)
            )
            
        finally:
            await conn.close()
            
    except Exception as e:
        print(f"❌ Error fetching peer reviews: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch peer reviews: {str(e)}"
        )


@router.get("/{session_id}/pdf")
async def export_review_pdf(
    session_id: str,
    user_id: str = Query(default="demo_user")
) -> dict:
    """Export AI review as PDF (placeholder for now).
    
    Args:
        session_id: Session UUID
        user_id: User ID for authorization
    
    Returns:
        Dictionary with download URL or data
    """
    try:
        # For now, return a placeholder response
        # In production, this would generate a PDF using ReportLab or similar
        return {
            "message": "PDF export coming soon",
            "session_id": session_id,
            "format": "pdf",
            "status": "not_implemented"
        }
    except Exception as e:
        print(f"❌ Error exporting PDF: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to export PDF: {str(e)}"
        )

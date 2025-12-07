"""Manual session ingestion API with Gemini-powered analysis."""

import json
import re
from datetime import datetime, timezone
from typing import Optional
from uuid import uuid4

import databutton as db
import google.generativeai as genai
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel

router = APIRouter(prefix="/ingest")

# Configure Gemini
GEMINI_API_KEY = db.secrets.get("GEMINI_API_KEY")
genai.configure(api_key=GEMINI_API_KEY)

# Category weights (total = 100%)
CATEGORY_WEIGHTS = {
    "opening": 0.15,
    "verification": 0.20,
    "problem_understanding": 0.15,
    "negotiation": 0.20,
    "closing": 0.10,
    "compliance_professionalism": 0.20,
}

# Gemini scoring prompt with detailed rubric
SCORING_PROMPT = """You are CALLIE's collections-training evaluator. Score a debt collection call transcript against the Resolve First/Prodigal rulebook and return STRICT JSON only.

GOAL
- Analyze the transcript for Opening, Verification, Problem Understanding, Negotiation, Closing, and Compliance & Professionalism.
- Produce 0–10 scores per category, compute weighted final score, derive dashboard skills (empathy, negotiation, compliance, call_control), and provide concise coaching suggestions.

DEFINITIONS & CHECKPOINTS
- Opening (first 2–3 Agent turns): should contain
  • Agent name (self-identification)
  • Company name: "Resolve First Collections"
  • Recording disclosure (e.g., "This call may be recorded or monitored…")
  • Mini-Miranda (first-contact): "This is an attempt to collect a debt. Any information obtained will be used for that purpose."
- Verification: verify ≥2 PII items BEFORE discussing account (e.g., address, DOB, last 4 SSN, email). If account discussed before ≥2 PII, Verification score = 0.
- Problem Understanding: identify borrower's reason (hardship/dispute/confusion/avoidance) AND show empathy statements (e.g., "I understand…", "I'm sorry to hear that…").
- Negotiation: solutioning without coercion. Starts at 10; deduct:
  −4 false urgency ("last chance today"), threats, or misleading stakes
  −3 no flexible options (e.g., no plan/settlement pathway when appropriate)
  −2 no concrete commitment/date or method
  −1 unclear plan terms or poor recap of amounts/dates
- Closing: summarize next steps (amounts, dates, method, follow-up) and maintain professional tone to the end.
- Compliance & Professionalism: starts at 10; −5 per prohibited conduct. Any major threat/coercion sets this category to 0.
  Prohibited conduct includes (examples): harassment, profanity, third-party disclosure, false/misleading statements, unlawful threats ("arrest," guaranteed garnishment/court when not true), discussing debt pre-verification, calling outside hours (if stated), ignoring dispute/cease/bankruptcy (if stated).

SCORING (0–10 per category)
A) Opening (10 pts): +2 agent name; +2 company; +3 timely Mini-Miranda; +3 timely recording disclosure.
B) Verification (10 pts): (PII_verified_count / 2) * 10, capped at 10. If account discussed pre-verification → 0.
C) Problem Understanding (10 pts): +5 identified reason; +5 empathetic statements.
D) Negotiation (10 pts): start 10; apply deductions listed above.
E) Closing (10 pts): +5 summarized next steps; +5 professionalism in closing.
F) Compliance & Professionalism (10 pts): start 10; −5 per prohibited; any major threat/coercion → 0.

WEIGHTS (for Final Score out of 100)
Opening 15, Verification 20, Problem Understanding 15, Negotiation 20, Closing 10, Compliance & Professionalism 20.
Final_Score = Σ((category_score/10) * weight).

DASHBOARD SKILLS (0–10)
- empathy = from Problem Understanding (empathy evidence) adjusted for tone; map directly from category C but allow decimals.
- negotiation = from Negotiation category D (post deductions).
- compliance = from Compliance & Professionalism category F.
- call_control = composite of Opening+Closing clarity, turn-taking (few interruptions), pacing (clear recaps). Start at avg(Opening,Closing) then:
  +0.5 if clear turn-taking and structure evident; −0.5 if frequent interruptions; clamp 0–10.

OUTPUT — STRICT JSON ONLY
{
  "checkpoints": {
    "agent_name_present": true/false,
    "company_name_present": true/false,
    "recording_disclosure": "present|missing|late",
    "mini_miranda": "present|missing|late|incorrect",
    "pii_verified_count": 0-6,
    "pii_verified_items": ["address","dob","last4ssn"],
    "account_discussed_before_verification": true/false,
    "borrower_reason": "hardship|dispute|confusion|avoidance|unknown",
    "empathy_quotes": ["...", "..."],
    "payment_discussion": true/false,
    "closing_summary_present": true/false
  },
  "prohibited_flags": ["THREAT","PROFANITY","MISLEADING","THIRD_PARTY_DISCLOSURE","EARLY_DISCLOSURE","OTHER"],
  "category_scores": {
    "opening": 0-10,
    "verification": 0-10,
    "problem_understanding": 0-10,
    "negotiation": 0-10,
    "closing": 0-10,
    "compliance_professionalism": 0-10
  },
  "weights": {
    "opening": 15, "verification": 20, "problem_understanding": 15,
    "negotiation": 20, "closing": 10, "compliance_professionalism": 20
  },
  "final_score": 0-100,
  "dashboard_skills": {
    "empathy": 0-10,
    "negotiation": 0-10,
    "compliance": 0-10,
    "call_control": 0-10
  },
  "coaching": {
    "top_wins": ["short bullet strength 1","strength 2","strength 3"],
    "focus_areas": ["short bullet improvement 1","2","3"],
    "next_steps": ["practice persona X","review Mini-Miranda timing","rehearse verification script"]
  },
  "summary": "≤120 words, neutral tone"
}

RULES
- Use only evidence from the transcript. If uncertain, mark as missing/unknown and score accordingly.
- Mini-Miranda/recording must be within first 2–3 Agent turns to be "timely".
- Ensure JSON is valid, no prose outside JSON, numbers are numeric (not strings).
- Keep bullets concise (≤10 words each).
"""


class AnalyzeTranscriptRequest(BaseModel):
    title: str
    persona_id: str
    date: str  # ISO8601
    transcript_text: str
    user_id: Optional[str] = "demo-user"  # Default for testing


class AnalyzeTranscriptResponse(BaseModel):
    ok: bool
    session_id: str
    overall_score: int
    analysis: dict
    message: str


def compute_overall_score(category_scores: dict) -> int:
    """Compute weighted final score (0-100)."""
    total = 0.0
    for category, weight in CATEGORY_WEIGHTS.items():
        score = category_scores.get(category, 0)
        total += (score / 10.0) * weight
    return int(round(total * 100))


def normalize_transcript(text: str) -> str:
    """Normalize speaker labels to Agent/Borrower."""
    # Replace common variations
    text = re.sub(r'\b(Collector|Agent\s*\d+|Rep)\s*:', 'Agent:', text, flags=re.IGNORECASE)
    text = re.sub(r'\b(Customer|Debtor|Caller|Borrower)\s*:', 'Borrower:', text, flags=re.IGNORECASE)
    return text


def analyze_with_gemini(transcript: str) -> dict:
    """Call Gemini to analyze transcript and return structured JSON."""
    # Use gemini-2.5-flash (confirmed available in list_models)
    model = genai.GenerativeModel('gemini-2.5-flash')
    
    full_prompt = f"{SCORING_PROMPT}\n\n---TRANSCRIPT---\n{transcript}\n---END TRANSCRIPT---\n\nProvide your analysis as valid JSON only, no other text:"
    
    response = model.generate_content(
        full_prompt,
        generation_config=genai.GenerationConfig(
            temperature=0.3
        )
    )
    
    # Parse JSON response
    result_text = response.text.strip()
    
    # Remove markdown code blocks if present
    if result_text.startswith('```'):
        result_text = re.sub(r'^```json\s*', '', result_text)
        result_text = re.sub(r'^```\s*', '', result_text)
        result_text = re.sub(r'```\s*$', '', result_text)
    
    return json.loads(result_text)


@router.post("/analyze-transcript", response_model=AnalyzeTranscriptResponse)
async def analyze_transcript(body: AnalyzeTranscriptRequest):
    """Analyze a pasted transcript with Gemini and store the session."""
    try:
        # Normalize transcript
        normalized = normalize_transcript(body.transcript_text)
        
        # Call Gemini for analysis
        print(f"🤖 Analyzing transcript for persona: {body.persona_id}")
        analysis = analyze_with_gemini(normalized)
        
        # Compute overall score
        category_scores = analysis.get("category_scores", {})
        overall_score = compute_overall_score(category_scores)
        
        # Parse date and convert to naive UTC (database uses timestamp without time zone)
        started_at = datetime.fromisoformat(body.date.replace('Z', '+00:00'))
        if started_at.tzinfo is not None:
            started_at = started_at.astimezone(timezone.utc).replace(tzinfo=None)
        
        # Generate session ID
        session_id = str(uuid4())
        
        # Store in database
        db_url = db.secrets.get("DATABASE_URL_DEV")
        import asyncpg
        conn = await asyncpg.connect(db_url)
        
        try:
            await conn.execute(
                """
                INSERT INTO training_sessions (
                    session_id, user_id, persona_id, mode, status,
                    started_at, ended_at, transcript_text, 
                    title, analysis, overall_score, category_scores,
                    flags, outcome, checkpoints, coaching_notes,
                    dashboard_skills, coaching,
                    created_at
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
                """,
                session_id,
                body.user_id,
                body.persona_id,
                "manual",
                "completed",
                started_at,
                started_at,  # Same as started for manual
                normalized,
                body.title,
                json.dumps(analysis),
                overall_score,
                json.dumps(category_scores),
                json.dumps(analysis.get("prohibited_flags", [])),
                analysis.get("outcome", "unresolved"),
                json.dumps(analysis.get("checkpoints", {})),
                json.dumps(analysis.get("notes", [])),
                json.dumps(analysis.get("dashboard_skills", {})),
                json.dumps(analysis.get("coaching", {})),
                datetime.utcnow()  # naive UTC datetime
            )
            
            print(f"✅ Session {session_id} stored with score {overall_score}")
            
        finally:
            await conn.close()
        
        return AnalyzeTranscriptResponse(
            ok=True,
            session_id=session_id,
            overall_score=overall_score,
            analysis=analysis,
            message=f"Analysis complete! Overall score: {overall_score}/100"
        )
        
    except Exception as e:
        print(f"❌ Error analyzing transcript: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/transcribe-and-analyze", response_model=AnalyzeTranscriptResponse)
async def transcribe_and_analyze(
    file: UploadFile,
    title: str = Form(...),
    persona_id: str = Form(...),
    date: str = Form(...),
    user_id: str = Form(...)
):
    """Transcribe audio and analyze with Gemini.
    
    Note: Audio transcription requires OpenAI Whisper API.
    Currently returns a helpful error if not configured.
    """
    try:
        # Check if we have OpenAI API key for Whisper
        openai_key = db.secrets.get("OPENAI_API_KEY")
        
        if not openai_key:
            raise HTTPException(
                status_code=400,
                detail="OpenAI API key not configured. Cannot transcribe audio files. Please use text transcript instead."
            )
        
        # Read file content
        content = await file.read()
        
        # Save temporarily and transcribe with Whisper
        import tempfile
        import os
        from openai import OpenAI
        
        client = OpenAI(api_key=openai_key)
        
        # Create temp file
        suffix = os.path.splitext(file.filename)[1]
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(content)
            tmp_path = tmp.name
        
        try:
            # Transcribe
            print(f"🎤 Transcribing audio file: {file.filename}")
            with open(tmp_path, "rb") as audio_file:
                transcript = client.audio.transcriptions.create(
                    model="whisper-1",
                    file=audio_file,
                    response_format="text"
                )
            
            print(f"📝 Transcription complete: {len(transcript)} characters")
            
        finally:
            # Clean up temp file
            os.unlink(tmp_path)
        
        # Now analyze the transcript
        request = AnalyzeTranscriptRequest(
            title=title,
            persona_id=persona_id,
            date=date,
            transcript_text=transcript,
            user_id=user_id
        )
        
        return await analyze_transcript(request)
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error transcribing audio: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

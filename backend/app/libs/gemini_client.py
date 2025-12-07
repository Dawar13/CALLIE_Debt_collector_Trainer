"""Gemini AI client for analyzing training session transcripts."""
import json
import google.generativeai as genai
import databutton as db
from typing import Dict, Any, Optional

# Configure Gemini
GEMINI_API_KEY = db.secrets.get("GEMINI_API_KEY")
GEMINI_MODEL = "gemini-1.5-pro"

if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# Analysis schema for structured output
ANALYSIS_SCHEMA = {
    "scores": {
        "empathy": "float 0-10",
        "negotiation": "float 0-10",
        "compliance": "float 0-10",
        "call_control": "float 0-10",
        "overall": "float 0-10"
    },
    "compliance": {
        "recording_notice": "present|missing|unclear",
        "party_verification_before_mini_miranda": "yes|no|unclear",
        "mini_miranda": "correct|incorrect|missing",
        "no_threats_or_misreps": "boolean",
        "third_party_disclosure_avoided": "boolean",
        "7_in_7_risk": "none|possible|likely",
        "bankruptcy_or_attorney_protocol": "n/a|followed|breached",
        "notes": "array of strings",
        "critical_flags": "array of strings"
    },
    "conversation": {
        "outcome": "resolved|partial|unresolved|dispute|escalate",
        "payment_details": {
            "asked_full": "boolean",
            "down_payment": "amount or none",
            "plan_terms": "text or none"
        },
        "key_moments": "array of strings",
        "quotes": "array of short strings (<=20 words)"
    },
    "coaching": {
        "top_wins": "array of 3 strings",
        "focus_areas": "array of 3 strings",
        "next_steps": "array of strings"
    },
    "meta": {
        "persona_id": "string",
        "assistant_id": "string",
        "model": "string",
        "version": "string"
    },
    "summary": "string (<=120 words)"
}


def build_analysis_prompt(transcript: str, persona_id: str, assistant_id: str) -> str:
    """Build the Gemini prompt for analyzing a training session."""
    return f"""You are CALLIE's collections-training evaluator. Score the AGENT against the Resolve First/Prodigal manual:

KEY COMPLIANCE REQUIREMENTS:
- Always check: recording notice, verify party BEFORE Mini-Miranda, then Mini-Miranda accuracy.
- No harassment, threats, or misrepresentation. No third-party disclosure.
- Respect disputes, bankruptcy, attorney representation.
- For toll debt, reward: clear explanation, options (full payment → plan), empathy for hardship, de-escalation, specific commitments, correct documentation language.

RETURN STRICT JSON ONLY (no prose before or after) matching this schema:
{{
  "scores": {{
    "empathy": 0-10,
    "negotiation": 0-10,
    "compliance": 0-10,
    "call_control": 0-10,
    "overall": 0-10
  }},
  "compliance": {{
    "recording_notice": "present|missing|unclear",
    "party_verification_before_mini_miranda": "yes|no|unclear",
    "mini_miranda": "correct|incorrect|missing",
    "no_threats_or_misreps": true|false,
    "third_party_disclosure_avoided": true|false,
    "7_in_7_risk": "none|possible|likely",
    "bankruptcy_or_attorney_protocol": "n/a|followed|breached",
    "notes": ["string"],
    "critical_flags": ["MISSING_MINI_MIRANDA", "THIRD_PARTY_DISCLOSURE", etc.]
  }},
  "conversation": {{
    "outcome": "resolved|partial|unresolved|dispute|escalate",
    "payment_details": {{
      "asked_full": true|false,
      "down_payment": "amount or none",
      "plan_terms": "text or none"
    }},
    "key_moments": ["Agent de-escalated anger at 03:12", ...],
    "quotes": ["short, <=20 words"]
  }},
  "coaching": {{
    "top_wins": ["string x3"],
    "focus_areas": ["string x3"],
    "next_steps": ["Practice persona: Angry Consumer", "Review Mini-Miranda timing"]
  }},
  "meta": {{
    "persona_id": "{persona_id}",
    "assistant_id": "{assistant_id}",
    "model": "{GEMINI_MODEL}",
    "version": "v1"
  }},
  "summary": "<=120 words plain summary of the call"
}}

If info is unclear, mark fields "unclear" or null but keep valid JSON.

INPUT:
Persona: {persona_id} (assistant_id: {assistant_id})

Transcript (verbatim, speaker-labeled):
{transcript}
"""


async def analyze_transcript(
    transcript: str,
    persona_id: str,
    assistant_id: str = "unknown",
    max_retries: int = 2
) -> Dict[str, Any]:
    """Analyze a training session transcript using Gemini.
    
    Args:
        transcript: The session transcript text
        persona_id: ID of the persona used in the session
        assistant_id: VAPI assistant ID
        max_retries: Maximum number of retries on failure
        
    Returns:
        Dict containing structured analysis data
        
    Raises:
        Exception: If analysis fails after retries
    """
    if not GEMINI_API_KEY:
        raise Exception("GEMINI_API_KEY not configured")
    
    # Truncate transcript if too long (keep last ~12k tokens ≈ 48k chars)
    if len(transcript) > 48000:
        print(f"⚠️ Transcript too long ({len(transcript)} chars), truncating to last 48k")
        transcript = "...\n" + transcript[-48000:]
    
    prompt = build_analysis_prompt(transcript, persona_id, assistant_id)
    
    for attempt in range(max_retries + 1):
        try:
            print(f"🤖 Calling Gemini (attempt {attempt + 1}/{max_retries + 1})...")
            
            model = genai.GenerativeModel(GEMINI_MODEL)
            response = model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    temperature=0.1,  # Low temperature for consistent analysis
                    top_p=0.8,
                    top_k=40,
                )
            )
            
            # Extract text from response
            result_text = response.text.strip()
            
            # Try to parse JSON
            try:
                # Remove markdown code blocks if present
                if result_text.startswith("```"):
                    result_text = result_text.split("```")[1]
                    if result_text.startswith("json"):
                        result_text = result_text[4:].strip()
                
                analysis = json.loads(result_text)
                print("✅ Gemini analysis successful")
                return analysis
                
            except json.JSONDecodeError as e:
                print(f"❌ JSON parse error: {e}")
                
                # On last retry, try to fix JSON or fail gracefully
                if attempt == max_retries:
                    print(f"⚠️ Failed to parse JSON after {max_retries + 1} attempts")
                    # Return fallback structure
                    return {
                        "scores": {
                            "empathy": 5.0,
                            "negotiation": 5.0,
                            "compliance": 5.0,
                            "call_control": 5.0,
                            "overall": 5.0
                        },
                        "compliance": {
                            "recording_notice": "unclear",
                            "party_verification_before_mini_miranda": "unclear",
                            "mini_miranda": "unclear",
                            "no_threats_or_misreps": True,
                            "third_party_disclosure_avoided": True,
                            "7_in_7_risk": "none",
                            "bankruptcy_or_attorney_protocol": "n/a",
                            "notes": ["Analysis failed - JSON parse error"],
                            "critical_flags": []
                        },
                        "conversation": {
                            "outcome": "unresolved",
                            "payment_details": {
                                "asked_full": False,
                                "down_payment": "none",
                                "plan_terms": "none"
                            },
                            "key_moments": [],
                            "quotes": []
                        },
                        "coaching": {
                            "top_wins": ["Session completed"],
                            "focus_areas": ["Technical issue prevented full analysis"],
                            "next_steps": ["Retry analysis"]
                        },
                        "meta": {
                            "persona_id": persona_id,
                            "assistant_id": assistant_id,
                            "model": GEMINI_MODEL,
                            "version": "v1",
                            "error": f"JSON parse failed: {str(e)}"
                        },
                        "summary": "Analysis could not be completed due to a technical error. Please retry."
                    }
                
                # Retry with stricter prompt
                print(f"🔄 Retrying with stricter JSON-only prompt...")
                prompt = "RESPOND WITH VALID JSON ONLY. NO PROSE.\n\n" + prompt
                
        except Exception as e:
            print(f"❌ Gemini API error: {e}")
            if attempt == max_retries:
                raise Exception(f"Gemini analysis failed after {max_retries + 1} attempts: {str(e)}")
            
            # Exponential backoff
            import time
            wait_time = (2 ** attempt)
            print(f"⏳ Waiting {wait_time}s before retry...")
            time.sleep(wait_time)
    
    raise Exception("Analysis failed - should not reach here")

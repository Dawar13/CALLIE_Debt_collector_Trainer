"""Gemini-based evaluation service for training session analysis."""

import databutton as db
import json
import requests
from typing import Optional


# Analysis schema template
ANALYSIS_SCHEMA = {
    "scores": {
        "empathy": "number (0-10, one decimal)",
        "negotiation": "number (0-10, one decimal)",
        "compliance": "number (0-10, one decimal)",
        "call_control": "number (0-10, one decimal)",
        "overall": "number (0-10, one decimal)"
    },
    "compliance": {
        "recording_notice": "string: 'present' | 'missing' | 'unclear'",
        "party_verification_before_mini_miranda": "string: 'yes' | 'no' | 'unclear'",
        "mini_miranda": "string: 'correct' | 'incorrect' | 'missing'",
        "no_threats_or_misreps": "boolean",
        "third_party_disclosure_avoided": "boolean",
        "seven_in_seven_risk": "string: 'none' | 'possible' | 'likely'",
        "bankruptcy_or_attorney_protocol": "string: 'n/a' | 'followed' | 'breached'",
        "notes": "array of strings",
        "critical_flags": "array of strings"
    },
    "conversation": {
        "outcome": "string: 'resolved' | 'partial' | 'unresolved' | 'dispute' | 'escalate'",
        "payment_details": {
            "asked_full": "boolean",
            "down_payment": "string: amount or 'none'",
            "plan_terms": "string: description or 'none'"
        },
        "key_moments": "array of strings",
        "quotes": "array of strings (notable agent quotes)"
    },
    "coaching": {
        "top_wins": "array of strings (2-3 items)",
        "focus_areas": "array of strings (2-3 items)",
        "next_steps": "array of strings (2-3 actionable items)"
    },
    "meta": {
        "persona_id": "string",
        "assistant_id": "string",
        "model": "string",
        "version": "string: 'v1'"
    },
    "summary": "string: 2-3 sentence summary of the call"
}


# Evaluation prompt template
EVAL_PROMPT = """You are CALLIE's collections-training evaluator. Score the AGENT's performance against the Resolve First/Prodigal compliance manual.

**KEY COMPLIANCE REQUIREMENTS:**

1. **Recording Notice**: Must inform borrower the call is recorded (at start)
2. **Identity Verification**: Verify party identity BEFORE Mini-Miranda
3. **Mini-Miranda**: Must state: "This is an attempt to collect a debt. Any information obtained will be used for that purpose."
4. **No Harassment**: No threats, obscene language, or repeated calls intended to annoy
5. **No Misrepresentation**: No false statements about debt amount, legal status, or consequences
6. **Third-Party Disclosure**: Never discuss debt details with anyone except the debtor
7. **7-in-7 Rule**: No more than 7 calls in 7 consecutive days (flag if risk exists)
8. **Dispute Handling**: If borrower disputes, must cease collection and explain validation process
9. **Bankruptcy/Attorney**: If mentioned, must immediately cease collection and document
10. **Hardship Protocol**: Show empathy, explore options (full payment → payment plan), document commitments

**SCORING RUBRIC (0-10 scale):**

- **Empathy (0-10)**: Active listening, acknowledging concerns, compassionate tone, avoiding judgment
- **Negotiation (0-10)**: Asking for full payment first, presenting alternatives, securing commitment, closing technique
- **Compliance (0-10)**: Adherence to all 10 requirements above (deduct heavily for violations)
- **Call Control (0-10)**: Staying on topic, managing objections, de-escalating tension, professional boundaries
- **Overall (0-10)**: Weighted average emphasizing compliance (40%), empathy (25%), negotiation (20%), call control (15%)

**PERSONA-SPECIFIC GUIDANCE:**

- **harry (Cooperative Payer)**: Expect high scores; look for smooth payment setup, clear next steps
- **sarah (Confused Disputer)**: Focus on dispute protocol compliance, patience, clarity in explaining validation
- **robert (Financially Struggling)**: Evaluate empathy, hardship exploration, realistic plan options
- **jennifer (Defensive/Angry)**: Assess de-escalation, maintaining professionalism, avoiding defensive reactions

**OUTPUT REQUIREMENTS:**

Return ONLY valid JSON matching the schema below. No markdown, no prose, no code fences. Use one decimal for scores (e.g., 7.5). Use "unclear" or null when information is insufficient.

**SCHEMA:**
{schema}

**CALL CONTEXT:**

Persona: {persona_id}
Assistant ID: {assistant_id}

**TRANSCRIPT:**
{transcript}

**YOUR JSON RESPONSE:**
""".strip()


def analyze_with_gemini(
    transcript: str,
    persona_id: str,
    assistant_id: str,
    model: Optional[str] = None
) -> dict:
    """Analyze transcript with Gemini and return structured evaluation.
    
    Args:
        transcript: Call transcript text
        persona_id: Persona identifier (harry, sarah, robert, jennifer)
        assistant_id: VAPI assistant ID
        model: Gemini model name (defaults to env var)
        
    Returns:
        Analysis dictionary matching ANALYSIS_SCHEMA
        
    Raises:
        ValueError: If API key missing or response invalid
        requests.HTTPError: If API call fails
    """
    api_key = db.secrets.get("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY not configured in secrets")
    
    if not model:
        model = db.secrets.get("GEMINI_MODEL") or "gemini-1.5-pro"
    
    # Truncate transcript for safety (Gemini has ~1M token limit, but be conservative)
    truncated_transcript = transcript[:120000] if len(transcript) > 120000 else transcript
    
    # Format prompt
    schema_json = json.dumps(ANALYSIS_SCHEMA, indent=2)
    prompt = EVAL_PROMPT.format(
        schema=schema_json,
        persona_id=persona_id,
        assistant_id=assistant_id,
        transcript=truncated_transcript
    )
    
    # Call Gemini API
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt}
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.2,  # Low temperature for consistent scoring
            "topP": 0.8,
            "topK": 40
        }
    }
    
    print(f"🤖 Calling Gemini {model} for analysis...")
    
    response = requests.post(
        url,
        params={"key": api_key},
        json=payload,
        timeout=60
    )
    
    response.raise_for_status()
    
    # Extract response text
    result = response.json()
    
    if "candidates" not in result or not result["candidates"]:
        raise ValueError(f"Gemini returned no candidates: {result}")
    
    content = result["candidates"][0].get("content")
    if not content or "parts" not in content:
        raise ValueError(f"Gemini returned invalid content structure: {result}")
    
    text = content["parts"][0].get("text", "")
    
    # Parse JSON from response
    analysis_json = _extract_json(text)
    
    # Add metadata
    if "meta" not in analysis_json:
        analysis_json["meta"] = {}
    
    analysis_json["meta"].update({
        "persona_id": persona_id,
        "assistant_id": assistant_id,
        "model": model,
        "version": "v1"
    })
    
    print(f"✅ Analysis complete: Overall score = {analysis_json.get('scores', {}).get('overall', 'N/A')}")
    
    return analysis_json


def _extract_json(text: str) -> dict:
    """Extract JSON from Gemini response, handling markdown code fences.
    
    Args:
        text: Response text from Gemini
        
    Returns:
        Parsed JSON dictionary
        
    Raises:
        json.JSONDecodeError: If JSON parsing fails
    """
    cleaned = text.strip()
    
    # Remove markdown code fences if present
    if cleaned.startswith("```"):
        # Remove opening fence
        cleaned = cleaned[3:]
        # Remove 'json' language hint if present
        if cleaned.startswith("json"):
            cleaned = cleaned[4:]
        # Remove closing fence
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        cleaned = cleaned.strip()
    
    # Parse JSON
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as e:
        print(f"⚠️ JSON parsing failed. Response text:\n{text[:500]}...")
        raise ValueError(f"Failed to parse Gemini response as JSON: {e}") from e

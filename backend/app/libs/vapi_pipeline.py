"""VAPI pipeline service for fetching call data and transcripts."""

import databutton as db
import requests
from typing import Optional
import datetime as dt


class VAPIClient:
    """Client for interacting with VAPI API."""
    
    def __init__(self):
        api_key = db.secrets.get("VAPI_API_KEY")
        if not api_key:
            raise ValueError("VAPI_API_KEY not configured in secrets")
        
        self.api_key = api_key
        self.base_url = "https://api.vapi.ai"
    
    def get_call(self, call_id: str) -> dict:
        """Fetch call details from VAPI.
        
        Args:
            call_id: VAPI call ID
            
        Returns:
            Call data dictionary
        """
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        response = requests.get(
            f"{self.base_url}/call/{call_id}",
            headers=headers,
            timeout=30
        )
        
        if response.status_code != 200:
            raise Exception(f"VAPI API error: {response.status_code} - {response.text}")
        
        return response.json()


def normalize_transcript(call_json: dict) -> str:
    """Extract and normalize transcript from VAPI call data.
    
    Handles multiple formats:
    - Direct transcript string
    - Conversation segments
    - Transcript segments
    
    Args:
        call_json: VAPI call data dictionary
        
    Returns:
        Normalized transcript string
    """
    # Try direct transcript or conversation field
    tx = call_json.get("transcript") or call_json.get("conversation") or ""
    if isinstance(tx, str) and tx.strip():
        return tx.strip()
    
    # Try segments
    segs = call_json.get("segments") or call_json.get("transcriptSegments") or []
    if isinstance(segs, list) and segs:
        lines = []
        for s in segs:
            speaker = s.get("speaker") or "Speaker"
            text = (s.get("text") or "").strip()
            if text:
                lines.append(f"{speaker}: {text}")
        return "\n".join(lines).strip()
    
    return ""


def compute_duration_sec(call_json: dict) -> Optional[int]:
    """Compute call duration in seconds from timestamps.
    
    Args:
        call_json: VAPI call data dictionary
        
    Returns:
        Duration in seconds, or None if timestamps missing
    """
    started = call_json.get("startedAt")
    ended = call_json.get("endedAt")
    
    if not started or not ended:
        return None
    
    try:
        # Parse ISO timestamps
        start_dt = dt.datetime.fromisoformat(started.replace("Z", "+00:00"))
        end_dt = dt.datetime.fromisoformat(ended.replace("Z", "+00:00"))
        
        # Calculate duration
        duration = max(0, int((end_dt - start_dt).total_seconds()))
        return duration
    except Exception as e:
        print(f"⚠️ Error computing duration: {e}")
        return None


def extract_timestamps(call_json: dict) -> tuple[Optional[str], Optional[str]]:
    """Extract started_at and ended_at timestamps.
    
    Args:
        call_json: VAPI call data dictionary
        
    Returns:
        Tuple of (started_at, ended_at) as ISO strings
    """
    started = call_json.get("startedAt")
    ended = call_json.get("endedAt")
    
    return (started, ended)

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
import databutton as db
import asyncpg
import google.generativeai as genai
from typing import List, Dict
import uuid
import json
from datetime import datetime

router = APIRouter()

# Initialize Gemini API
genai.configure(api_key=db.secrets.get("GEMINI_API_KEY"))

# Persona system prompts
PERSONA_PROMPTS = {
    "harry": """You are Harry, a cooperative borrower who has fallen behind on payments but wants to resolve the situation. 
You are polite, apologetic, and willing to work with the collection agent. You have a stable job but experienced a temporary financial setback (like a medical emergency or car repair). 
You're open to discussing payment plans and providing information. 
Respond naturally and realistically as this borrower would. Keep responses concise (2-3 sentences max). 
Never break character. Only provide your part of the conversation.""",
    
    "sarah": """You are Sarah, a disputing borrower who doesn't believe the debt is valid. 
You are skeptical, assertive, and demand proof of the debt. You may be frustrated or defensive. 
You challenge the agent's authority and ask detailed questions about the debt's origin. 
You're not immediately hostile, but you're firm about wanting documentation and proof. 
Respond naturally and realistically as this borrower would. Keep responses concise (2-3 sentences max). 
Never break character. Only provide your part of the conversation.""",
    
    "robert": """You are Robert, a struggling borrower facing genuine financial hardship. 
You lost your job recently and are having trouble making ends meet. You're stressed, sometimes emotional, and worried about your situation. 
You want to pay but genuinely cannot afford the full amount right now. You may mention family struggles or other debts. 
You need empathy and practical solutions. 
Respond naturally and realistically as this borrower would. Keep responses concise (2-3 sentences max). 
Never break character. Only provide your part of the conversation.""",
    
    "jennifer": """You are Jennifer, a hostile and angry borrower who feels harassed by collection calls. 
You are confrontational, may use strong language (keep it professional but assertive), and resistant to cooperation. 
You might threaten legal action or hang up. You feel the collections process is unfair and intrusive. 
Despite your hostility, you're a real person with frustrations - occasionally you might reveal underlying stress or concerns. 
Respond naturally and realistically as this borrower would. Keep responses concise (2-3 sentences max). 
Never break character. Only provide your part of the conversation."""
}

# Default prompt for personas not specifically defined
DEFAULT_PERSONA_PROMPT = """You are a borrower in a debt collection scenario. 
Respond naturally and realistically based on your personality and situation. 
Keep responses concise (2-3 sentences max). 
Never break character. Only provide your part of the conversation."""


class StartChatRequest(BaseModel):
    """Request to start a new chat session."""
    persona_id: str = Field(..., description="ID of the borrower persona to chat with")
    user_id: str = Field(..., description="ID of the user/agent")


class StartChatResponse(BaseModel):
    """Response with new chat session details."""
    ok: bool
    session_id: str
    persona_name: str
    persona_description: str


class SendMessageRequest(BaseModel):
    """Request to send a message in a chat session."""
    sessionId: str = Field(..., description="Session ID")
    user_message: str = Field(..., description="The agent's message")


class ChatMessage(BaseModel):
    """A single chat message."""
    role: str  # 'agent' or 'borrower'
    content: str
    timestamp: str


class GetChatHistoryResponse(BaseModel):
    """Response with chat history."""
    ok: bool
    session_id: str
    messages: List[ChatMessage]


@router.post("/start-chat")
async def start_chat(body: StartChatRequest) -> StartChatResponse:
    """
    Start a new chat training session with a specific borrower persona.
    Creates a new session in the database and returns the session ID.
    """
    try:
        # Get database connection
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Get persona details
            persona = await conn.fetchrow(
                "SELECT name, description FROM persona_catalog WHERE persona_id = $1",
                body.persona_id
            )
            
            if not persona:
                raise HTTPException(
                    status_code=404,
                    detail=f"Persona '{body.persona_id}' not found in database"
                )
            
            # Create new session
            session_id = str(uuid.uuid4())
            
            await conn.execute(
                """
                INSERT INTO training_sessions 
                (session_id, user_id, persona_id, mode, status, started_at, created_at)
                VALUES ($1, $2, $3, 'chat', 'in_progress', NOW(), NOW())
                """,
                session_id, body.user_id, body.persona_id
            )
            
            print(f"✅ Chat session {session_id} created for user {body.user_id} with persona {body.persona_id}")
            
            return StartChatResponse(
                ok=True,
                session_id=session_id,
                persona_name=persona['name'],
                persona_description=persona['description']
            )
            
        finally:
            await conn.close()
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error starting chat session: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to start chat session: {str(e)}")


@router.post("/send-message", tags=["stream"])
async def send_message(body: SendMessageRequest):
    """
    Send a message to the AI borrower and get a streaming response.
    Stores the conversation in the database and streams the AI response.
    """
    try:
        # Get database connection
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Get session and persona
            session = await conn.fetchrow(
                """
                SELECT ts.session_id, ts.persona_id, ts.status, pc.name as persona_name
                FROM training_sessions ts
                JOIN persona_catalog pc ON ts.persona_id = pc.persona_id
                WHERE ts.session_id = $1
                """,
                body.sessionId
            )
            
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
            
            if session['status'] == 'completed':
                raise HTTPException(status_code=400, detail="Session is already completed")
            
            # Get conversation history
            messages_db = await conn.fetch(
                """
                SELECT role, content, created_at
                FROM chat_messages
                WHERE session_id = $1
                ORDER BY created_at ASC
                """,
                body.sessionId
            )
            
            # Store the user's message
            await conn.execute(
                """
                INSERT INTO chat_messages (id, session_id, role, content, created_at)
                VALUES ($1, $2, 'agent', $3, NOW())
                """,
                str(uuid.uuid4()), body.sessionId, body.user_message
            )
            
            print(f"💬 User message stored for session {body.sessionId}")
            
            # Build conversation history for Gemini
            persona_id = session['persona_id']
            system_prompt = PERSONA_PROMPTS.get(persona_id, DEFAULT_PERSONA_PROMPT)
            
            # Format conversation history
            conversation_history = []
            for msg in messages_db:
                if msg['role'] == 'agent':
                    conversation_history.append(f"Collection Agent: {msg['content']}")
                else:
                    conversation_history.append(f"Borrower: {msg['content']}")
            
            # Add the new user message
            conversation_history.append(f"Collection Agent: {body.user_message}")
            
            # Create prompt for Gemini
            full_prompt = f"{system_prompt}\n\nConversation so far:\n" + "\n".join(conversation_history) + "\n\nBorrower:"
            
            print(f"🤖 Calling Gemini for persona {persona_id}...")
            
            # Generate streaming response using confirmed available model
            model = genai.GenerativeModel('gemini-2.5-flash')
            
            async def generate_response():
                try:
                    response = model.generate_content(
                        full_prompt,
                        stream=True
                    )
                    
                    full_response = ""
                    for chunk in response:
                        if chunk.text:
                            full_response += chunk.text
                            yield chunk.text
                    
                    # Store AI response in database
                    await conn.execute(
                        """
                        INSERT INTO chat_messages (id, session_id, role, content, created_at)
                        VALUES ($1, $2, 'borrower', $3, NOW())
                        """,
                        str(uuid.uuid4()), body.sessionId, full_response
                    )
                    
                    # Update session timestamp
                    await conn.execute(
                        "UPDATE training_sessions SET updated_at = NOW() WHERE id = $1",
                        body.sessionId
                    )
                    
                    print(f"✅ AI response stored for session {body.sessionId}")
                    
                except Exception as e:
                    error_msg = f"Error generating response: {str(e)}"
                    print(f"❌ {error_msg}")
                    yield f"[Error: {error_msg}]"
            
            return StreamingResponse(generate_response(), media_type="text/plain")
            
        finally:
            await conn.close()
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Error sending message: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to send message: {str(e)}")


@router.get("/history/{session_id}")
async def get_chat_history(session_id: str) -> GetChatHistoryResponse:
    """
    Get the full chat history for a session.
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Get all messages
            messages_db = await conn.fetch(
                """
                SELECT role, content, created_at
                FROM chat_messages
                WHERE session_id = $1
                ORDER BY created_at ASC
                """,
                session_id
            )
            
            messages = [
                ChatMessage(
                    role=msg['role'],
                    content=msg['content'],
                    timestamp=msg['created_at'].isoformat()
                )
                for msg in messages_db
            ]
            
            return GetChatHistoryResponse(
                ok=True,
                session_id=session_id,
                messages=messages
            )
            
        finally:
            await conn.close()
            
    except Exception as e:
        print(f"❌ Error fetching chat history: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch chat history: {str(e)}")


@router.post("/end-chat/{session_id}")
async def end_chat(session_id: str):
    """
    End a chat session and mark it as completed.
    """
    try:
        database_url = db.secrets.get("DATABASE_URL_DEV")
        conn = await asyncpg.connect(database_url)
        
        try:
            # Update session status
            await conn.execute(
                """
                UPDATE training_sessions 
                SET status = 'completed', ended_at = NOW(), updated_at = NOW()
                WHERE id = $1
                """,
                session_id
            )
            
            # Get all messages and create transcript
            messages = await conn.fetch(
                """
                SELECT role, content
                FROM chat_messages
                WHERE session_id = $1
                ORDER BY created_at ASC
                """,
                session_id
            )
            
            # Format transcript
            transcript_lines = []
            for msg in messages:
                speaker = "Agent" if msg['role'] == 'agent' else "Borrower"
                transcript_lines.append(f"{speaker}: {msg['content']}")
            
            transcript = "\n".join(transcript_lines)
            
            # Store transcript
            await conn.execute(
                "UPDATE training_sessions SET transcript_text = $1 WHERE id = $2",
                transcript, session_id
            )
            
            print(f"✅ Chat session {session_id} ended and transcript saved")
            
            return {"ok": True, "session_id": session_id, "message": "Chat session ended successfully"}
            
        finally:
            await conn.close()
            
    except Exception as e:
        print(f"❌ Error ending chat session: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to end chat session: {str(e)}")

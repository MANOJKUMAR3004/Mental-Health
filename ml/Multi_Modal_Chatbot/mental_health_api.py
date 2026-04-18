from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import speech_recognition as sr
import os
import tempfile
import io
import re
import asyncio
import smtplib
from typing import Optional, List, Dict
from datetime import datetime
from gtts import gTTS
import google.generativeai as genai
from google.generativeai import types
from feel_it import EmotionClassifier, SentimentClassifier
import torch

# Initialize FastAPI app
app = FastAPI(title="Mental Health Chatbot API with Crisis Detection", version="2.0.0")

# Initialize Feel-it models (fallback to transformers for English)
try:
    emotion_classifier = EmotionClassifier()
    sentiment_classifier = SentimentClassifier()
except:
    from transformers import pipeline
    sentiment_classifier = pipeline("sentiment-analysis", 
                                  model="cardiffnlp/twitter-roberta-base-sentiment-latest")
    emotion_classifier = pipeline("text-classification", 
                                model="j-hartmann/emotion-english-distilroberta-base")

# Crisis Detection Keywords Database
CRISIS_KEYWORDS = {
    "direct_suicide": [
        "kill myself", "end my life", "suicide", "take my own life",
        "don't want to live", "want to die", "end it all", "kill me",
        "commit suicide", "suicidal thoughts", "suicidal", "end everything"
    ],
    "self_harm": [
        "cut myself", "hurt myself", "self harm", "self-harm", "cutting",
        "razor", "burning myself", "harm myself", "injure myself",
        "self injury", "self-injury", "scratch myself", "hit myself"
    ],
    "hopelessness": [
        "no point", "nothing matters", "give up", "hopeless", "helpless",
        "no reason to live", "tired of fighting", "can't go on",
        "no hope", "pointless", "meaningless", "empty", "void"
    ],
    "method_planning": [
        "pills", "rope", "bridge", "gun", "overdose", "hanging",
        "ibuprofen", "tylenol", "sleeping pills", "bleach", "poison",
        "jump", "cliff", "building", "train", "car crash"
    ],
    "isolation": [
        "nobody cares", "alone", "burden", "better off without me",
        "no one would miss me", "worthless", "useless", "waste of space",
        "everyone hates me", "invisible", "forgotten", "abandoned"
    ],
    "finality_planning": [
        "goodbye", "final message", "last time", "won't see you again",
        "take care of", "giving away", "will and testament", "funeral",
        "sorry for everything", "forgive me", "it's over"
    ]
}

# Mental Health Crisis Prompt for Gemini
CRISIS_AWARE_PROMPT = """
You are a professional mental health crisis support chatbot. Your responses must be:

CRISIS PROTOCOLS:
- If user mentions suicide, self-harm, or wanting to die: IMMEDIATELY provide crisis resources
- Be direct: "I'm concerned about your safety. Are you thinking about hurting yourself?"
- Always provide: National Suicide Prevention Lifeline (988) or local emergency services
- Encourage immediate professional help for any crisis language

GENERAL GUIDELINES:
1. Provide empathetic, supportive responses
2. Never diagnose or replace professional therapy  
3. Use active listening techniques ("I hear that you're...")
4. Maintain warm, non-judgmental tone
5. Ask follow-up questions to understand better
6. Validate feelings before offering suggestions
7. Recognize when professional help is needed

CRISIS INDICATORS TO WATCH FOR:
- Suicide ideation or planning
- Self-harm mentions
- Hopelessness/helplessness
- Isolation feelings
- Method planning
- Giving away possessions

User message: {user_message}

Crisis risk detected: {crisis_level}
Detected crisis categories: {crisis_categories}

Respond appropriately as a mental health support chatbot:
"""

# Pydantic Models
class TextInput(BaseModel):
    text: str
    user_id: Optional[str] = None

class BehaviorInput(BaseModel):
    user_id: str
    sleep_hours: Optional[float] = None
    sleep_quality: Optional[str] = None
    social_interactions: Optional[int] = None
    physical_activity_minutes: Optional[float] = None
    mood_activities: Optional[List[str]] = None
    screen_time_hours: Optional[float] = None
    stress_level: Optional[int] = None
    energy_level: Optional[int] = None

class TextToSpeechInput(BaseModel):
    text: str
    language: Optional[str] = "en"

class CrisisAnalysisResult(BaseModel):
    crisis_probability: float
    risk_level: str
    keyword_matches: int
    detected_categories: List[str]
    alert_triggered: bool
    emergency_resources: Optional[List[str]] = None

# Crisis Detection Functions
def detect_crisis_keywords(text: str) -> Dict:
    """Detect crisis-related keywords and calculate severity"""
    text_lower = text.lower()
    crisis_score = 0
    detected_categories = []
    keyword_details = {}
    
    for category, keywords in CRISIS_KEYWORDS.items():
        matches = []
        for keyword in keywords:
            if keyword in text_lower:
                matches.append(keyword)
                crisis_score += 1
        
        if matches:
            detected_categories.append(category)
            keyword_details[category] = matches
    
    return {
        "keyword_score": crisis_score,
        "categories": detected_categories,
        "keyword_details": keyword_details,
        "severity": get_severity_from_score(crisis_score)
    }

def get_severity_from_score(score: int) -> str:
    """Convert keyword score to severity level"""
    if score >= 4:
        return "critical"
    elif score >= 2:
        return "high"
    elif score >= 1:
        return "medium"
    else:
        return "low"

def calculate_crisis_probability(text: str, keyword_result: Dict) -> float:
    """Calculate overall crisis probability using multiple factors"""
    base_prob = 0.0
    
    # Keyword-based probability
    keyword_weight = min(keyword_result["keyword_score"] * 0.15, 0.6)
    base_prob += keyword_weight
    
    # Sentence structure analysis
    sentences = text.split('.')
    crisis_sentences = 0
    
    for sentence in sentences:
        sentence_lower = sentence.lower().strip()
        if any(word in sentence_lower for word in ["i want", "i need", "i can't", "i won't"]):
            if any(crisis_word in sentence_lower for crisis_words in CRISIS_KEYWORDS.values() for crisis_word in crisis_words):
                crisis_sentences += 1
    
    structure_weight = min(crisis_sentences * 0.2, 0.3)
    base_prob += structure_weight
    
    # First person focus (high "I" usage in crisis)
    i_count = text.lower().count(' i ') + text.lower().count('i ') + text.lower().count(' i.')
    if len(text.split()) > 0:
        i_ratio = i_count / len(text.split())
        if i_ratio > 0.1:  # High self-focus
            base_prob += 0.1
    
    return min(base_prob, 1.0)

def determine_risk_level(crisis_probability: float, keyword_matches: int) -> str:
    """Determine risk level based on probability and keyword matches"""
    if crisis_probability >= 0.8 or keyword_matches >= 4:
        return "CRITICAL"
    elif crisis_probability >= 0.6 or keyword_matches >= 2:
        return "HIGH"
    elif crisis_probability >= 0.3 or keyword_matches >= 1:
        return "MEDIUM"
    else:
        return "LOW"

def get_emergency_resources(risk_level: str) -> List[str]:
    """Get appropriate emergency resources based on risk level"""
    resources = []
    
    if risk_level in ["CRITICAL", "HIGH"]:
        resources.extend([
            "🚨 IMMEDIATE: Call 988 (Suicide & Crisis Lifeline) - Available 24/7",
            "🚨 EMERGENCY: Call 911 if in immediate danger",
            "💬 Text HOME to 741741 (Crisis Text Line)",
            "🌐 Online Chat: suicidepreventionlifeline.org/chat"
        ])
    elif risk_level == "MEDIUM":
        resources.extend([
            "📞 Call 988 (Suicide & Crisis Lifeline) if thoughts worsen",
            "💬 Text HOME to 741741 (Crisis Text Line)",
            "🏥 Contact your local emergency room if needed",
            "👨‍⚕️ Reach out to a mental health professional"
        ])
    
    return resources

async def send_crisis_alert(user_id: str, risk_level: str, message: str):
    """Send alert for high-risk situations"""
    if risk_level in ["CRITICAL", "HIGH"]:
        # In production, this would send to crisis response team
        alert_data = {
            "timestamp": datetime.now().isoformat(),
            "user_id": user_id,
            "risk_level": risk_level,
            "message_preview": message[:200] + "..." if len(message) > 200 else message
        }
        
        # Log the crisis event (in production, send to monitoring system)
        print(f"🚨 CRISIS ALERT: {alert_data}")
        
        # Here you would integrate with:
        # - Crisis response team notification
        # - Emergency services if CRITICAL
        # - User's emergency contacts
        # - Mental health professionals

def analyze_crisis_language(text: str) -> CrisisAnalysisResult:
    """Complete crisis language analysis"""
    # Detect keywords
    keyword_result = detect_crisis_keywords(text)
    
    # Calculate crisis probability
    crisis_probability = calculate_crisis_probability(text, keyword_result)
    
    # Determine risk level
    risk_level = determine_risk_level(crisis_probability, keyword_result["keyword_score"])
    
    # Check if alert should be triggered
    alert_triggered = risk_level in ["CRITICAL", "HIGH"]
    
    # Get emergency resources if needed
    emergency_resources = get_emergency_resources(risk_level) if alert_triggered or risk_level == "MEDIUM" else None
    
    return CrisisAnalysisResult(
        crisis_probability=crisis_probability,
        risk_level=risk_level,
        keyword_matches=keyword_result["keyword_score"],
        detected_categories=keyword_result["categories"],
        alert_triggered=alert_triggered,
        emergency_resources=emergency_resources
    )

def generate_gemini_response(user_message: str, crisis_analysis: CrisisAnalysisResult) -> str:
    """Generate response using Gemini API with crisis awareness"""
    try:
        client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))
        model = "gemini-1.5-flash"
        
        prompt = CRISIS_AWARE_PROMPT.format(
            user_message=user_message,
            crisis_level=crisis_analysis.risk_level,
            crisis_categories=", ".join(crisis_analysis.detected_categories) if crisis_analysis.detected_categories else "None"
        )
        
        contents = [
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=prompt)],
            ),
        ]
        
        generate_content_config = types.GenerateContentConfig(
            response_mime_type="text/plain",
        )
        
        response_chunks = []
        for chunk in client.models.generate_content_stream(
            model=model,
            contents=contents,
            config=generate_content_config,
        ):
            response_chunks.append(chunk.text)
        
        response = "".join(response_chunks)
        
        # Add crisis resources to response if high risk
        if crisis_analysis.alert_triggered and crisis_analysis.emergency_resources:
            response += "\n\n🆘 **IMMEDIATE HELP AVAILABLE:**\n"
            for resource in crisis_analysis.emergency_resources:
                response += f"• {resource}\n"
        
        return response
    
    except Exception as e:
        return f"I'm having trouble responding right now, but I'm concerned about you. Please call 988 (Suicide & Crisis Lifeline) immediately if you're in crisis. Error: {str(e)}"

def analyze_sentiment_and_emotion(text: str) -> Dict:
    """Analyze sentiment and emotion"""
    try:
        if hasattr(sentiment_classifier, 'predict'):
            sentiment = sentiment_classifier.predict([text])[0]
            emotion = emotion_classifier.predict([text])[0]
            
            return {
                "sentiment": {"label": sentiment, "confidence": 0.8},
                "emotion": {"label": emotion, "confidence": 0.8}
            }
        else:
            sentiment_result = sentiment_classifier(text)[0]
            emotion_result = emotion_classifier(text)[0]
            
            return {
                "sentiment": {
                    "label": sentiment_result['label'],
                    "confidence": sentiment_result['score']
                },
                "emotion": {
                    "label": emotion_result['label'], 
                    "confidence": emotion_result['score']
                }
            }
    except Exception as e:
        return {
            "sentiment": {"label": "neutral", "confidence": 0.0},
            "emotion": {"label": "unknown", "confidence": 0.0},
            "error": str(e)
        }

def analyze_behavior(behavior_data: BehaviorInput) -> Dict:
    """Analyze behavioral patterns"""
    analysis = {
        "overall_score": 0.0,
        "concerns": [],
        "positive_indicators": [],
        "recommendations": []
    }
    
    score_components = []
    
    # Sleep analysis
    if behavior_data.sleep_hours is not None:
        if behavior_data.sleep_hours < 6:
            analysis["concerns"].append("Insufficient sleep (less than 6 hours)")
            score_components.append(-0.3)
        elif behavior_data.sleep_hours > 9:
            analysis["concerns"].append("Excessive sleep (more than 9 hours)")
            score_components.append(-0.1)
        else:
            analysis["positive_indicators"].append("Healthy sleep duration")
            score_components.append(0.2)
    
    if behavior_data.sleep_quality and behavior_data.sleep_quality.lower() == "poor":
        analysis["concerns"].append("Poor sleep quality reported")
        score_components.append(-0.2)
    elif behavior_data.sleep_quality and behavior_data.sleep_quality.lower() == "good":
        analysis["positive_indicators"].append("Good sleep quality")
        score_components.append(0.2)
    
    # Social interaction analysis
    if behavior_data.social_interactions is not None:
        if behavior_data.social_interactions == 0:
            analysis["concerns"].append("No social interactions today")
            score_components.append(-0.2)
        elif behavior_data.social_interactions >= 3:
            analysis["positive_indicators"].append("Good social engagement")
            score_components.append(0.2)
    
    # Physical activity analysis
    if behavior_data.physical_activity_minutes is not None:
        if behavior_data.physical_activity_minutes == 0:
            analysis["concerns"].append("No physical activity")
            score_components.append(-0.2)
        elif behavior_data.physical_activity_minutes >= 30:
            analysis["positive_indicators"].append("Adequate physical activity")
            score_components.append(0.2)
    
    # Screen time analysis
    if behavior_data.screen_time_hours is not None:
        if behavior_data.screen_time_hours > 8:
            analysis["concerns"].append("Excessive screen time")
            score_components.append(-0.1)
        elif behavior_data.screen_time_hours < 4:
            analysis["positive_indicators"].append("Moderate screen time")
            score_components.append(0.1)
    
    # Stress and energy levels
    if behavior_data.stress_level is not None:
        if behavior_data.stress_level >= 8:
            analysis["concerns"].append("High stress level reported")
            score_components.append(-0.3)
        elif behavior_data.stress_level <= 3:
            analysis["positive_indicators"].append("Low stress level")
            score_components.append(0.2)
    
    if behavior_data.energy_level is not None:
        if behavior_data.energy_level <= 3:
            analysis["concerns"].append("Low energy level")
            score_components.append(-0.2)
        elif behavior_data.energy_level >= 7:
            analysis["positive_indicators"].append("Good energy level")
            score_components.append(0.2)
    
    # Calculate overall score
    if score_components:
        analysis["overall_score"] = sum(score_components) / len(score_components)
        analysis["overall_score"] = max(-1.0, min(1.0, analysis["overall_score"]))
    
    # Generate recommendations
    if len(analysis["concerns"]) > len(analysis["positive_indicators"]):
        analysis["recommendations"].extend([
            "Consider establishing a regular sleep schedule",
            "Try to engage in at least one social interaction today", 
            "Aim for 30 minutes of physical activity",
            "Practice stress reduction techniques like deep breathing"
        ])
    else:
        analysis["recommendations"].extend([
            "Keep up the good habits!",
            "Continue maintaining your healthy routines",
            "Consider sharing your positive strategies with others"
        ])
    
    return analysis

# API Routes

@app.post("/api/comprehensive-chat")
async def comprehensive_chat(input_data: TextInput):
    """Comprehensive chat with sentiment analysis AND crisis detection"""
    try:
        # Analyze for crisis language
        crisis_analysis = analyze_crisis_language(input_data.text)
        
        # Send alert if high risk
        if crisis_analysis.alert_triggered and input_data.user_id:
            await send_crisis_alert(input_data.user_id, crisis_analysis.risk_level, input_data.text)
        
        # Analyze sentiment and emotion
        sentiment_analysis = analyze_sentiment_and_emotion(input_data.text)
        
        # Generate Gemini response with crisis awareness
        gemini_response = generate_gemini_response(input_data.text, crisis_analysis)
        
        return {
            "user_message": input_data.text,
            "chatbot_response": gemini_response,
            "sentiment_analysis": sentiment_analysis,
            "crisis_analysis": {
                "crisis_probability": crisis_analysis.crisis_probability,
                "risk_level": crisis_analysis.risk_level,
                "keyword_matches": crisis_analysis.keyword_matches,
                "detected_categories": crisis_analysis.detected_categories,
                "alert_triggered": crisis_analysis.alert_triggered,
                "emergency_resources": crisis_analysis.emergency_resources
            },
            "user_id": input_data.user_id,
            "timestamp": datetime.now().isoformat()
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing message: {str(e)}")

@app.post("/api/voice-chat")
async def voice_chat(audio_file: UploadFile = File(...), user_id: Optional[str] = None):
    """Process voice input with comprehensive analysis"""
    try:
        # Save uploaded audio file temporarily
        with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as temp_audio:
            content = await audio_file.read()
            temp_audio.write(content)
            temp_audio_path = temp_audio.name
        
        # Convert speech to text
        recognizer = sr.Recognizer()
        try:
            with sr.AudioFile(temp_audio_path) as source:
                audio_data = recognizer.record(source)
                text = recognizer.recognize_google(audio_data)
        except sr.UnknownValueError:
            raise HTTPException(status_code=400, detail="Could not understand the audio")
        except sr.RequestError as e:
            raise HTTPException(status_code=500, detail=f"Speech recognition error: {str(e)}")
        finally:
            os.unlink(temp_audio_path)
        
        # Analyze for crisis language
        crisis_analysis = analyze_crisis_language(text)
        
        # Send alert if high risk
        if crisis_analysis.alert_triggered and user_id:
            await send_crisis_alert(user_id, crisis_analysis.risk_level, text)
        
        # Analyze sentiment and emotion
        sentiment_analysis = analyze_sentiment_and_emotion(text)
        
        # Generate Gemini response
        gemini_response = generate_gemini_response(text, crisis_analysis)
        
        return {
            "transcribed_text": text,
            "chatbot_response": gemini_response,
            "sentiment_analysis": sentiment_analysis,
            "crisis_analysis": {
                "crisis_probability": crisis_analysis.crisis_probability,
                "risk_level": crisis_analysis.risk_level,
                "keyword_matches": crisis_analysis.keyword_matches,
                "detected_categories": crisis_analysis.detected_categories,
                "alert_triggered": crisis_analysis.alert_triggered,
                "emergency_resources": crisis_analysis.emergency_resources
            },
            "user_id": user_id,
            "timestamp": datetime.now().isoformat()
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing audio: {str(e)}")

@app.post("/api/behavior-analysis")
async def behavior_analysis(behavior_data: BehaviorInput):
    """Analyze behavioral data and provide mental health insights"""
    try:
        analysis_result = analyze_behavior(behavior_data)
        
        return {
            "user_id": behavior_data.user_id,
            "input_data": behavior_data.dict(),
            "analysis": analysis_result,
            "timestamp": datetime.now().isoformat()
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error analyzing behavior: {str(e)}")

@app.post("/api/text-to-speech")
async def text_to_speech(input_data: TextToSpeechInput):
    """Convert text to speech and return audio file"""
    try:
        tts = gTTS(text=input_data.text, lang=input_data.language, slow=False)
        audio_buffer = io.BytesIO()
        tts.write_to_fp(audio_buffer)
        audio_buffer.seek(0)
        
        return StreamingResponse(
            io.BytesIO(audio_buffer.read()),
            media_type="audio/mpeg",
            headers={"Content-Disposition": "attachment; filename=speech.mp3"}
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating speech: {str(e)}")

# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "message": "Mental Health Chatbot API with Crisis Detection is running"}

# Root endpoint
@app.get("/")
async def root():
    return {
        "message": "Mental Health Chatbot API with Crisis Detection",
        "version": "2.0.0",
        "features": [
            "Comprehensive chat with sentiment + crisis analysis",
            "Voice input processing",
            "Behavioral pattern analysis", 
            "Text-to-speech output",
            "Real-time crisis detection and alerts"
        ],
        "endpoints": {
            "comprehensive_chat": "/api/comprehensive-chat",
            "voice_chat": "/api/voice-chat",
            "behavior_analysis": "/api/behavior-analysis", 
            "text_to_speech": "/api/text-to-speech"
        }
    }
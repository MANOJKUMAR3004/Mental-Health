from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator
import joblib
import numpy as np
import pandas as pd
from typing import List, Dict, Optional
import os
import logging
from datetime import datetime
import pickle

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Mental Health Digital Behavior Prediction API",
    description="API for predicting digital wellbeing scores based on digital behavior patterns",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure this properly for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables for models
ensemble_model = None
scaler = None
model_metadata = None

# Pydantic models for request/response
class DigitalBehaviorInput(BaseModel):
    daily_screen_time_min: float = Field(
        ..., 
        ge=0, 
        le=1440,  # Max 24 hours
        description="Daily screen time in minutes"
    )
    num_app_switches: int = Field(
        ..., 
        ge=0, 
        le=1000,
        description="Number of app switches per day"
    )
    sleep_hours: float = Field(
        ..., 
        ge=0, 
        le=24,
        description="Hours of sleep per night"
    )
    notification_count: int = Field(
        ..., 
        ge=0, 
        le=1000,
        description="Number of notifications received per day"
    )
    social_media_time_min: float = Field(
        ..., 
        ge=0, 
        le=1440,
        description="Time spent on social media in minutes"
    )
    focus_score: float = Field(
        ..., 
        ge=0, 
        le=10,
        description="Focus score (0-10 scale)"
    )
    mood_score: float = Field(
        ..., 
        ge=0, 
        le=10,
        description="Mood score (0-10 scale)"
    )
    anxiety_level: float = Field(
        ..., 
        ge=0, 
        le=10,
        description="Anxiety level (0-10 scale)"
    )

    @validator('social_media_time_min')
    def social_media_time_validation(cls, v, values):
        if 'daily_screen_time_min' in values and v > values['daily_screen_time_min']:
            raise ValueError('Social media time cannot exceed daily screen time')
        return v

    class Config:
        schema_extra = {
            "example": {
                "daily_screen_time_min": 480.0,
                "num_app_switches": 75,
                "sleep_hours": 7.5,
                "notification_count": 120,
                "social_media_time_min": 90.0,
                "focus_score": 6.5,
                "mood_score": 7.0,
                "anxiety_level": 3.2
            }
        }

class BatchPredictionInput(BaseModel):
    inputs: List[DigitalBehaviorInput] = Field(
        ...,
        min_items=1,
        max_items=100,
        description="List of digital behavior inputs (max 100 items)"
    )

class PredictionResponse(BaseModel):
    digital_wellbeing_score: float = Field(..., description="Predicted digital wellbeing score")
    confidence_interval: Optional[Dict[str, float]] = Field(None, description="Confidence interval (if available)")
    risk_category: str = Field(..., description="Risk category based on the score")
    recommendations: List[str] = Field(..., description="Personalized recommendations")
    input_summary: Dict[str, float] = Field(..., description="Summary of input values")

class BatchPredictionResponse(BaseModel):
    predictions: List[PredictionResponse]
    summary: Dict[str, float] = Field(..., description="Summary statistics of all predictions")

class HealthCheckResponse(BaseModel):
    status: str
    model_loaded: bool
    timestamp: str
    model_info: Optional[Dict] = None

# Utility functions
def load_models():
    """Load the ensemble model, scaler, and metadata"""
    global ensemble_model, scaler, model_metadata
    
    try:
        # You can modify these paths to match your saved model files
        # For now, using the most recent files (you'll need to update the timestamp)
        model_files = [f for f in os.listdir('.') if f.startswith('ensemble_mental_health_model_') and f.endswith('.pkl')]
        scaler_files = [f for f in os.listdir('.') if f.startswith('scaler_') and f.endswith('.pkl')]
        metadata_files = [f for f in os.listdir('.') if f.startswith('model_metadata_') and f.endswith('.pkl')]
        
        if not model_files:
            raise FileNotFoundError("No ensemble model file found")
        if not scaler_files:
            raise FileNotFoundError("No scaler file found")
            
        # Use the most recent files
        model_file = sorted(model_files)[-1]
        scaler_file = sorted(scaler_files)[-1]
        
        ensemble_model = joblib.load(model_file)
        scaler = joblib.load(scaler_file)
        
        logger.info(f"Loaded ensemble model from: {model_file}")
        logger.info(f"Loaded scaler from: {scaler_file}")
        
        # Load metadata if available
        if metadata_files:
            metadata_file = sorted(metadata_files)[-1]
            with open(metadata_file, 'rb') as f:
                model_metadata = pickle.load(f)
            logger.info(f"Loaded metadata from: {metadata_file}")
        
        return True
        
    except Exception as e:
        logger.error(f"Error loading models: {str(e)}")
        return False

def get_risk_category(score: float) -> str:
    """Categorize digital wellbeing score into risk levels"""
    if score >= 8.0:
        return "Excellent"
    elif score >= 6.5:
        return "Good"
    elif score >= 5.0:
        return "Moderate"
    elif score >= 3.5:
        return "At Risk"
    else:
        return "High Risk"

def generate_recommendations(input_data: DigitalBehaviorInput, score: float) -> List[str]:
    """Generate personalized recommendations based on input data and score"""
    recommendations = []
    
    # Screen time recommendations
    if input_data.daily_screen_time_min > 360:  # More than 6 hours
        recommendations.append("Consider reducing daily screen time. Try setting app usage limits.")
    
    # Sleep recommendations
    if input_data.sleep_hours < 7:
        recommendations.append("Aim for 7-9 hours of sleep. Good sleep is crucial for digital wellbeing.")
    elif input_data.sleep_hours > 9:
        recommendations.append("Consider if excessive sleep might indicate other issues. Maintain a consistent sleep schedule.")
    
    # App switching behavior
    if input_data.num_app_switches > 80:
        recommendations.append("High app switching may indicate distraction. Try single-tasking and mindful device use.")
    
    # Notifications
    if input_data.notification_count > 100:
        recommendations.append("Consider reducing notification frequency to improve focus and reduce anxiety.")
    
    # Social media time
    social_media_ratio = input_data.social_media_time_min / input_data.daily_screen_time_min
    if social_media_ratio > 0.3:  # More than 30% of screen time
        recommendations.append("Social media usage is high. Consider setting specific times for social media use.")
    
    # Mental health indicators
    if input_data.anxiety_level > 6:
        recommendations.append("High anxiety levels detected. Consider digital detox periods and relaxation techniques.")
    
    if input_data.mood_score < 5:
        recommendations.append("Low mood score. Consider limiting negative content and engaging with positive digital content.")
    
    if input_data.focus_score < 5:
        recommendations.append("Low focus score. Try using focus apps, eliminating distractions, and taking regular breaks.")
    
    # Overall score recommendations
    if score < 5:
        recommendations.append("Consider consulting with a mental health professional about your digital habits.")
        recommendations.append("Implement a structured digital wellness plan with specific daily limits.")
    
    # Default recommendation if none triggered
    if not recommendations:
        recommendations.append("Maintain your current healthy digital habits and monitor regularly.")
    
    return recommendations

# Dependency to ensure models are loaded
async def get_models():
    if ensemble_model is None or scaler is None:
        if not load_models():
            raise HTTPException(status_code=503, detail="Models not available. Please check server configuration.")
    return ensemble_model, scaler

# API Endpoints
@app.on_event("startup")
async def startup_event():
    """Load models on startup"""
    success = load_models()
    if success:
        logger.info("Models loaded successfully on startup")
    else:
        logger.warning("Failed to load models on startup")

@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint with API information"""
    return {
        "message": "Mental Health Digital Behavior Prediction API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health"
    }

@app.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """Health check endpoint"""
    model_loaded = ensemble_model is not None and scaler is not None
    
    response = HealthCheckResponse(
        status="healthy" if model_loaded else "unhealthy",
        model_loaded=model_loaded,
        timestamp=datetime.now().isoformat()
    )
    
    if model_metadata:
        response.model_info = {
            "model_type": model_metadata.get("model_type"),
            "training_date": model_metadata.get("training_date"),
            "performance_r2": model_metadata.get("performance_metrics", {}).get("r2_score")
        }
    
    return response

@app.post("/predict", response_model=PredictionResponse)
async def predict_digital_wellbeing(
    input_data: DigitalBehaviorInput,
    models: tuple = Depends(get_models)
):
    """
    Predict digital wellbeing score based on digital behavior patterns
    """
    try:
        model, scaler_obj = models
        
        # Prepare input data
        features = [
            input_data.daily_screen_time_min,
            input_data.num_app_switches,
            input_data.sleep_hours,
            input_data.notification_count,
            input_data.social_media_time_min,
            input_data.focus_score,
            input_data.mood_score,
            input_data.anxiety_level
        ]
        
        # Scale the input data
        features_scaled = scaler_obj.transform([features])
        
        # Make prediction
        prediction = model.predict(features_scaled)[0]
        
        # Generate response
        risk_category = get_risk_category(prediction)
        recommendations = generate_recommendations(input_data, prediction)
        
        # Input summary
        input_summary = {
            "screen_time_hours": round(input_data.daily_screen_time_min / 60, 2),
            "social_media_hours": round(input_data.social_media_time_min / 60, 2),
            "sleep_hours": input_data.sleep_hours,
            "notifications_per_day": input_data.notification_count,
            "app_switches": input_data.num_app_switches
        }
        
        return PredictionResponse(
            digital_wellbeing_score=round(prediction, 2),
            risk_category=risk_category,
            recommendations=recommendations,
            input_summary=input_summary
        )
        
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/predict/batch", response_model=BatchPredictionResponse)
async def predict_batch(
    batch_input: BatchPredictionInput,
    models: tuple = Depends(get_models)
):
    """
    Batch prediction for multiple inputs
    """
    try:
        model, scaler_obj = models
        predictions = []
        scores = []
        
        for input_data in batch_input.inputs:
            # Prepare input data
            features = [
                input_data.daily_screen_time_min,
                input_data.num_app_switches,
                input_data.sleep_hours,
                input_data.notification_count,
                input_data.social_media_time_min,
                input_data.focus_score,
                input_data.mood_score,
                input_data.anxiety_level
            ]
            
            # Scale and predict
            features_scaled = scaler_obj.transform([features])
            prediction = model.predict(features_scaled)[0]
            scores.append(prediction)
            
            # Generate individual response
            risk_category = get_risk_category(prediction)
            recommendations = generate_recommendations(input_data, prediction)
            
            input_summary = {
                "screen_time_hours": round(input_data.daily_screen_time_min / 60, 2),
                "social_media_hours": round(input_data.social_media_time_min / 60, 2),
                "sleep_hours": input_data.sleep_hours,
                "notifications_per_day": input_data.notification_count,
                "app_switches": input_data.num_app_switches
            }
            
            predictions.append(PredictionResponse(
                digital_wellbeing_score=round(prediction, 2),
                risk_category=risk_category,
                recommendations=recommendations,
                input_summary=input_summary
            ))
        
        # Calculate summary statistics
        summary = {
            "total_predictions": len(scores),
            "average_score": round(np.mean(scores), 2),
            "min_score": round(np.min(scores), 2),
            "max_score": round(np.max(scores), 2),
            "std_score": round(np.std(scores), 2)
        }
        
        return BatchPredictionResponse(
            predictions=predictions,
            summary=summary
        )
        
    except Exception as e:
        logger.error(f"Batch prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Batch prediction failed: {str(e)}")

@app.get("/model/info")
async def get_model_info():
    """Get information about the loaded model"""
    if model_metadata is None:
        raise HTTPException(status_code=404, detail="Model metadata not available")
    
    return {
        "model_metadata": model_metadata,
        "features": [
            "daily_screen_time_min", "num_app_switches", "sleep_hours",
            "notification_count", "social_media_time_min", "focus_score",
            "mood_score", "anxiety_level"
        ],
        "target": "digital_wellbeing_score"
    }

# Error handlers
@app.exception_handler(ValueError)
async def value_error_handler(request, exc):
    return HTTPException(status_code=400, detail=str(exc))

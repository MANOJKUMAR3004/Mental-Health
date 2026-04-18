from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, validator
import joblib
import numpy as np
import pandas as pd
from typing import List, Dict, Optional
import pickle
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(
    title="Mental Health Treatment Prediction API",
    description="API for predicting mental health treatment needs based on behavioral and psychological factors",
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

# Hardcoded model filenames (update these with your actual saved model names)
ENSEMBLE_MODEL_FILE = "ensemble_treatment_model_20241208_143000.pkl"  # Update with your actual filename
SCALER_FILE = "treatment_scaler_20241208_143000.pkl"  # Update with your actual filename
ENCODINGS_FILE = "encodings_20241208_143000.pkl"  # Update with your actual filename

# Global variables for models
ensemble_model = None
scaler = None
encodings = None
reverse_encodings = None

# Pydantic models for request/response
class TreatmentPredictionInput(BaseModel):
    gender: str = Field(..., description="Gender: 'male' or 'female'")
    occupation: str = Field(..., description="Occupation: 'Business', 'Corporate', 'Housewife', 'Others', 'Student'")
    self_employed: str = Field(..., description="Self employed: 'Yes' or 'No'")
    family_history: str = Field(..., description="Family history of mental health: 'Yes' or 'No'")
    days_indoors: str = Field(..., description="Days indoors: '1-14 days', '15-30 days', '31-60 days', 'Go out Every day', 'More than 2 months'")
    growing_stress: str = Field(..., description="Growing stress: 'Yes', 'No', 'Maybe'")
    changes_habits: str = Field(..., description="Changes in habits: 'Yes', 'No', 'Maybe'")
    mental_health_history: str = Field(..., description="Mental health history: 'Yes', 'No', 'Maybe'")
    mood_swings: str = Field(..., description="Mood swings: 'High', 'Medium', 'Low'")
    coping_struggles: str = Field(..., description="Coping struggles: 'Yes' or 'No'")
    work_interest: str = Field(..., description="Work interest: 'Yes', 'No', 'Maybe'")
    social_weakness: str = Field(..., description="Social weakness: 'Yes', 'No', 'Maybe'")
    mental_health_interview: str = Field(..., description="Mental health interview: 'Yes', 'No', 'Maybe'")
    care_options: str = Field(..., description="Care options: 'Yes', 'No', 'Not sure'")

    @validator('gender')
    def validate_gender(cls, v):
        if v.lower() not in ['male', 'female']:
            raise ValueError('Gender must be "male" or "female"')
        return v.lower()

    @validator('occupation')
    def validate_occupation(cls, v):
        valid_occupations = ['Business', 'Corporate', 'Housewife', 'Others', 'Student']
        if v not in valid_occupations:
            raise ValueError(f'Occupation must be one of: {valid_occupations}')
        return v

    @validator('self_employed', 'family_history', 'coping_struggles')
    def validate_yes_no(cls, v):
        if v not in ['Yes', 'No']:
            raise ValueError('Must be "Yes" or "No"')
        return v

    @validator('days_indoors')
    def validate_days_indoors(cls, v):
        valid_days = ['1-14 days', '15-30 days', '31-60 days', 'Go out Every day', 'More than 2 months']
        if v not in valid_days:
            raise ValueError(f'Days indoors must be one of: {valid_days}')
        return v

    @validator('growing_stress', 'changes_habits', 'mental_health_history', 'work_interest', 'social_weakness', 'mental_health_interview')
    def validate_yes_no_maybe(cls, v):
        if v not in ['Yes', 'No', 'Maybe']:
            raise ValueError('Must be "Yes", "No", or "Maybe"')
        return v

    @validator('mood_swings')
    def validate_mood_swings(cls, v):
        if v not in ['High', 'Medium', 'Low']:
            raise ValueError('Mood swings must be "High", "Medium", or "Low"')
        return v

    @validator('care_options')
    def validate_care_options(cls, v):
        if v not in ['Yes', 'No', 'Not sure']:
            raise ValueError('Care options must be "Yes", "No", or "Not sure"')
        return v

    class Config:
        schema_extra = {
            "example": {
                "gender": "male",
                "occupation": "Student",
                "self_employed": "No",
                "family_history": "Yes",
                "days_indoors": "1-14 days",
                "growing_stress": "No",
                "changes_habits": "Yes",
                "mental_health_history": "Yes",
                "mood_swings": "High",
                "coping_struggles": "No",
                "work_interest": "Yes",
                "social_weakness": "Yes",
                "mental_health_interview": "No",
                "care_options": "Yes"
            }
        }

class BatchPredictionInput(BaseModel):
    inputs: List[TreatmentPredictionInput] = Field(
        ...,
        min_items=1,
        max_items=50,
        description="List of treatment prediction inputs (max 50 items)"
    )

class TreatmentPredictionResponse(BaseModel):
    treatment_needed: bool = Field(..., description="Whether treatment is needed")
    confidence: float = Field(..., description="Prediction confidence (0-1)")
    probability_treatment: float = Field(..., description="Probability of needing treatment")
    probability_no_treatment: float = Field(..., description="Probability of not needing treatment")
    confidence_level: str = Field(..., description="Confidence level: High, Medium, or Low")
    recommendation: str = Field(..., description="Treatment recommendation")
    individual_model_votes: Dict[str, str] = Field(..., description="Individual model predictions")
    risk_factors: List[str] = Field(..., description="Identified risk factors")

class BatchPredictionResponse(BaseModel):
    predictions: List[TreatmentPredictionResponse]
    summary: Dict[str, float] = Field(..., description="Summary statistics")

class HealthCheckResponse(BaseModel):
    status: str
    models_loaded: bool
    timestamp: str
    model_info: Optional[Dict] = None

# Utility functions
def load_models():
    """Load the ensemble model, scaler, and encodings"""
    global ensemble_model, scaler, encodings, reverse_encodings
    
    try:
        # Load ensemble model
        ensemble_model = joblib.load(ENSEMBLE_MODEL_FILE)
        logger.info(f"✓ Loaded ensemble model from: {ENSEMBLE_MODEL_FILE}")
        
        # Load scaler
        scaler = joblib.load(SCALER_FILE)
        logger.info(f"✓ Loaded scaler from: {SCALER_FILE}")
        
        # Load encodings
        with open(ENCODINGS_FILE, 'rb') as f:
            encoding_data = pickle.load(f)
            encodings = encoding_data['encodings']
            reverse_encodings = encoding_data['reverse_encodings']
        logger.info(f"✓ Loaded encodings from: {ENCODINGS_FILE}")
        
        return True
        
    except FileNotFoundError as e:
        logger.error(f"Model file not found: {str(e)}")
        logger.error("Please make sure the following files exist in the current directory:")
        logger.error(f"- {ENSEMBLE_MODEL_FILE}")
        logger.error(f"- {SCALER_FILE}")
        logger.error(f"- {ENCODINGS_FILE}")
        return False
    except Exception as e:
        logger.error(f"Error loading models: {str(e)}")
        return False

def identify_risk_factors(input_data: TreatmentPredictionInput) -> List[str]:
    """Identify potential risk factors based on input data"""
    risk_factors = []
    
    if input_data.family_history == "Yes":
        risk_factors.append("Family history of mental health issues")
    
    if input_data.mental_health_history in ["Yes", "Maybe"]:
        risk_factors.append("Personal mental health history")
    
    if input_data.growing_stress in ["Yes", "Maybe"]:
        risk_factors.append("Increasing stress levels")
    
    if input_data.mood_swings == "High":
        risk_factors.append("High mood swings")
    
    if input_data.coping_struggles == "Yes":
        risk_factors.append("Difficulty coping with stress")
    
    if input_data.changes_habits in ["Yes", "Maybe"]:
        risk_factors.append("Changes in daily habits")
    
    if input_data.work_interest in ["No", "Maybe"]:
        risk_factors.append("Decreased work/activity interest")
    
    if input_data.social_weakness in ["Yes", "Maybe"]:
        risk_factors.append("Social interaction difficulties")
    
    if input_data.days_indoors in ["31-60 days", "More than 2 months"]:
        risk_factors.append("Extended periods of isolation")
    
    if input_data.care_options == "No":
        risk_factors.append("Limited access to care options")
    
    return risk_factors

def predict_treatment_need(input_data: TreatmentPredictionInput):
    """Make treatment prediction with detailed analysis"""
    # Prepare input in the correct order
    user_input = [
        input_data.gender,
        input_data.occupation,
        input_data.self_employed,
        input_data.family_history,
        input_data.days_indoors,
        input_data.growing_stress,
        input_data.changes_habits,
        input_data.mental_health_history,
        input_data.mood_swings,
        input_data.coping_struggles,
        input_data.work_interest,
        input_data.social_weakness,
        input_data.mental_health_interview,
        input_data.care_options
    ]
    
    # Column names matching the training data
    columns = [
        'Gender', 'Occupation', 'self_employed', 'family_history',
        'Days_Indoors', 'Growing_Stress', 'Changes_Habits', 'Mental_Health_History',
        'Mood_Swings', 'Coping_Struggles', 'Work_Interest', 'Social_Weakness',
        'mental_health_interview', 'care_options'
    ]
    
    # Encode input parameters
    input_parameters = []
    for feature, value in zip(columns, user_input):
        if feature in encodings:
            encoded_value = encodings[feature].get(value, -1)
            if encoded_value == -1:
                raise ValueError(f"Unknown value '{value}' for feature '{feature}'")
            input_parameters.append(encoded_value)
        else:
            input_parameters.append(value)
    
    # Scale the input
    input_parameters = np.array(input_parameters).reshape(1, -1)
    input_parameters_scaled = scaler.transform(input_parameters)
    
    # Make prediction
    prediction = ensemble_model.predict(input_parameters_scaled)[0]
    prediction_proba = ensemble_model.predict_proba(input_parameters_scaled)[0]
    
    # Get individual model predictions
    individual_predictions = {}
    for name, individual_model in ensemble_model.named_estimators_.items():
        pred = individual_model.predict(input_parameters_scaled)[0]
        individual_predictions[name] = 'Treatment Needed' if pred == 1 else 'No Treatment'
    
    # Determine confidence level
    confidence = max(prediction_proba)
    if confidence > 0.8:
        confidence_level = "High"
    elif confidence > 0.6:
        confidence_level = "Medium"
    else:
        confidence_level = "Low"
    
    # Generate recommendation
    if prediction == 1:
        if confidence > 0.8:
            recommendation = "Strongly recommend seeking professional mental health treatment"
        elif confidence > 0.6:
            recommendation = "Consider consulting with a mental health professional"
        else:
            recommendation = "May benefit from mental health support - consult a professional for proper assessment"
    else:
        if confidence > 0.8:
            recommendation = "Treatment may not be immediately necessary, but continue monitoring mental health"
        else:
            recommendation = "Continue monitoring mental health and consult a professional if symptoms worsen"
    
    # Identify risk factors
    risk_factors = identify_risk_factors(input_data)
    
    return {
        'treatment_needed': bool(prediction),
        'confidence': round(confidence, 3),
        'probability_treatment': round(prediction_proba[1], 3),
        'probability_no_treatment': round(prediction_proba[0], 3),
        'confidence_level': confidence_level,
        'recommendation': recommendation,
        'individual_model_votes': individual_predictions,
        'risk_factors': risk_factors
    }

# API Endpoints
@app.on_event("startup")
async def startup_event():
    """Load models on startup"""
    success = load_models()
    if success:
        logger.info("✅ All models loaded successfully on startup")
    else:
        logger.error("❌ Failed to load models on startup")

@app.get("/", response_model=Dict[str, str])
async def root():
    """Root endpoint with API information"""
    return {
        "message": "Mental Health Treatment Prediction API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
        "description": "Predict mental health treatment needs using ensemble machine learning"
    }

@app.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """Health check endpoint"""
    models_loaded = all([
        ensemble_model is not None,
        scaler is not None,
        encodings is not None
    ])
    
    model_info = None
    if models_loaded:
        model_info = {
            "ensemble_components": len(ensemble_model.named_estimators_),
            "component_models": list(ensemble_model.named_estimators_.keys()),
            "features_count": 14
        }
    
    return HealthCheckResponse(
        status="healthy" if models_loaded else "unhealthy",
        models_loaded=models_loaded,
        timestamp=datetime.now().isoformat(),
        model_info=model_info
    )

@app.post("/predict", response_model=TreatmentPredictionResponse)
async def predict_treatment(input_data: TreatmentPredictionInput):
    """
    Predict mental health treatment needs based on behavioral and psychological factors
    """
    # Check if models are loaded
    if ensemble_model is None or scaler is None or encodings is None:
        raise HTTPException(
            status_code=503, 
            detail="Models not loaded. Please check server configuration."
        )
    
    try:
        # Make prediction
        result = predict_treatment_need(input_data)
        
        return TreatmentPredictionResponse(**result)
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Prediction error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(e)}")

@app.post("/predict/batch", response_model=BatchPredictionResponse)
async def predict_batch_treatment(batch_input: BatchPredictionInput):
    """
    Batch prediction for multiple treatment assessments
    """
    if ensemble_model is None or scaler is None or encodings is None:
        raise HTTPException(
            status_code=503, 
            detail="Models not loaded. Please check server configuration."
        )
    
    try:
        predictions = []
        treatment_probabilities = []
        
        for input_data in batch_input.inputs:
            result = predict_treatment_need(input_data)
            predictions.append(TreatmentPredictionResponse(**result))
            treatment_probabilities.append(result['probability_treatment'])
        
        # Calculate summary statistics
        summary = {
            "total_predictions": len(predictions),
            "treatment_recommended_count": sum(1 for p in predictions if p.treatment_needed),
            "average_treatment_probability": round(np.mean(treatment_probabilities), 3),
            "high_confidence_predictions": sum(1 for p in predictions if p.confidence_level == "High"),
            "medium_confidence_predictions": sum(1 for p in predictions if p.confidence_level == "Medium"),
            "low_confidence_predictions": sum(1 for p in predictions if p.confidence_level == "Low")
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
    if ensemble_model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    return {
        "model_type": "Ensemble Classifier",
        "voting_method": "Soft (probability-based)",
        "component_models": list(ensemble_model.named_estimators_.keys()),
        "total_components": len(ensemble_model.named_estimators_),
        "features": [
            "Gender", "Occupation", "Self_employed", "Family_history",
            "Days_Indoors", "Growing_Stress", "Changes_Habits", "Mental_Health_History",
            "Mood_Swings", "Coping_Struggles", "Work_Interest", "Social_Weakness",
            "Mental_health_interview", "Care_options"
        ],
        "target": "treatment (0: No Treatment, 1: Treatment Needed)",
        "model_files": {
            "ensemble_model": ENSEMBLE_MODEL_FILE,
            "scaler": SCALER_FILE,
            "encodings": ENCODINGS_FILE
        }
    }

@app.get("/encodings")
async def get_valid_values():
    """Get all valid values for each input field"""
    if encodings is None:
        raise HTTPException(status_code=503, detail="Encodings not loaded")
    
    valid_values = {}
    for feature, encoding_dict in encodings.items():
        valid_values[feature] = list(encoding_dict.keys())
    
    return {
        "valid_values": valid_values,
        "description": "Valid input values for each field"
    }

# Error handlers
@app.exception_handler(ValueError)
async def value_error_handler(request, exc):
    return HTTPException(status_code=400, detail=str(exc))

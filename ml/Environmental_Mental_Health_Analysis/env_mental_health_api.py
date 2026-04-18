# Environmental Mental Health Analysis API
# FastAPI implementation with WeatherAPI integration

from fastapi import FastAPI, HTTPException, BackgroundTasks
from pydantic import BaseModel, validator
from typing import List, Dict, Optional, Union
import requests
import json
import os
import datetime
from datetime import datetime as dt, timedelta
import statistics
import asyncio
import uvicorn

# Initialize FastAPI app
app = FastAPI(
    title="Environmental Mental Health Analysis API",
    description="AI-powered system analyzing environmental factors impact on mental health",
    version="1.0.0"
)

# Configuration
WEATHER_API_KEY = "c79b7657eeab46fc85b115422241110"
WEATHER_API_BASE = "http://api.weatherapi.com/v1"
DATA_DIR = "data"
USERS_FILE = os.path.join(DATA_DIR, "users.json")
HISTORY_FILE = os.path.join(DATA_DIR, "environmental_history.json")

# Create data directory if it doesn't exist
os.makedirs(DATA_DIR, exist_ok=True)

# Pydantic Models
class Location(BaseModel):
    latitude: float
    longitude: float
    city: Optional[str] = None
    country: Optional[str] = None
    timezone: Optional[str] = None

class MoodEntry(BaseModel):
    date: str
    mood_score: int  # 1-10 scale
    anxiety_level: int  # 1-10 scale
    depression_score: int  # 1-10 scale
    sleep_quality: int  # 1-10 scale
    energy_level: int  # 1-10 scale
    stress_level: int  # 1-10 scale
    
    @validator('mood_score', 'anxiety_level', 'depression_score', 'sleep_quality', 'energy_level', 'stress_level')
    def validate_scores(cls, v):
        if not 1 <= v <= 10:
            raise ValueError('Score must be between 1 and 10')
        return v

class EnvironmentalSensitivity(BaseModel):
    weather_sensitive: bool = True
    seasonal_pattern: Optional[str] = None  # "winter_depression", "summer_anxiety", etc.
    temperature_sensitive: bool = True
    pressure_sensitive: bool = True
    air_quality_sensitive: bool = True
    humidity_sensitive: bool = False

class UserProfile(BaseModel):
    user_id: str
    name: str
    age: int
    location: Location
    diagnosed_conditions: List[str] = []
    medications: List[str] = []
    environmental_sensitivity: EnvironmentalSensitivity
    mood_history: List[MoodEntry] = []

class AnalysisRequest(BaseModel):
    user_id: str
    location: Optional[Location] = None
    include_forecast: bool = True
    forecast_days: int = 7

# Data Storage Functions
def load_json_file(filepath: str, default: dict = None) -> dict:
    """Load JSON data from file"""
    if default is None:
        default = {}
    try:
        if os.path.exists(filepath):
            with open(filepath, 'r') as f:
                return json.load(f)
    except Exception as e:
        print(f"Error loading {filepath}: {e}")
    return default

def save_json_file(filepath: str, data: dict):
    """Save data to JSON file"""
    try:
        with open(filepath, 'w') as f:
            json.dump(data, f, indent=2, default=str)
    except Exception as e:
        print(f"Error saving {filepath}: {e}")

# Weather API Functions
async def get_weather_data(location: Location) -> Dict:
    """Get current weather data from WeatherAPI"""
    try:
        # Use coordinates for better accuracy
        location_query = f"{location.latitude},{location.longitude}"
        
        url = f"{WEATHER_API_BASE}/current.json"
        params = {
            "key": WEATHER_API_KEY,
            "q": location_query,
            "aqi": "yes"  # Include air quality data
        }
        
        response = requests.get(url, params=params)
        response.raise_for_status()
        data = response.json()
        
        return {
            "current_weather": {
                "temperature_f": data["current"]["temp_f"],
                "temperature_c": data["current"]["temp_c"],
                "feels_like_f": data["current"]["feelslike_f"],
                "humidity": data["current"]["humidity"],
                "pressure_mb": data["current"]["pressure_mb"],
                "pressure_in": data["current"]["pressure_in"],
                "wind_mph": data["current"]["wind_mph"],
                "wind_dir": data["current"]["wind_dir"],
                "uv_index": data["current"]["uv"],
                "cloud_cover": data["current"]["cloud"],
                "visibility_miles": data["current"]["vis_miles"],
                "condition": data["current"]["condition"]["text"],
                "is_day": data["current"]["is_day"]
            },
            "air_quality": {
                "pm2_5": data["current"]["air_quality"]["pm2_5"],
                "pm10": data["current"]["air_quality"]["pm10"],
                "no2": data["current"]["air_quality"]["no2"],
                "o3": data["current"]["air_quality"]["o3"],
                "so2": data["current"]["air_quality"]["so2"],
                "co": data["current"]["air_quality"]["co"],
                "us_epa_index": data["current"]["air_quality"]["us-epa-index"],
                "gb_defra_index": data["current"]["air_quality"]["gb-defra-index"]
            },
            "location_info": {
                "name": data["location"]["name"],
                "region": data["location"]["region"],
                "country": data["location"]["country"],
                "localtime": data["location"]["localtime"],
                "timezone": data["location"]["tz_id"]
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching weather data: {str(e)}")

async def get_weather_forecast(location: Location, days: int = 7) -> Dict:
    """Get weather forecast from WeatherAPI"""
    try:
        location_query = f"{location.latitude},{location.longitude}"
        
        url = f"{WEATHER_API_BASE}/forecast.json"
        params = {
            "key": WEATHER_API_KEY,
            "q": location_query,
            "days": min(days, 10),  # WeatherAPI supports up to 10 days
            "aqi": "yes",
            "alerts": "yes"
        }
        
        response = requests.get(url, params=params)
        response.raise_for_status()
        data = response.json()
        
        forecast_data = []
        for day in data["forecast"]["forecastday"]:
            forecast_data.append({
                "date": day["date"],
                "max_temp_f": day["day"]["maxtemp_f"],
                "min_temp_f": day["day"]["mintemp_f"],
                "avg_temp_f": day["day"]["avgtemp_f"],
                "max_humidity": day["day"]["maxhumidity"],
                "min_humidity": day["day"]["minhumidity"],
                "avg_humidity": day["day"]["avghumidity"],
                "condition": day["day"]["condition"]["text"],
                "uv_index": day["day"]["uv"],
                "rain_chance": day["day"]["daily_chance_of_rain"],
                "snow_chance": day["day"]["daily_chance_of_snow"],
                "sunrise": day["astro"]["sunrise"],
                "sunset": day["astro"]["sunset"],
                "moonrise": day["astro"]["moonrise"],
                "moonset": day["astro"]["moonset"],
                "moon_phase": day["astro"]["moon_phase"]
            })
        
        return {
            "forecast": forecast_data,
            "alerts": data.get("alerts", {}).get("alert", [])
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching forecast data: {str(e)}")

# Mental Health Analysis Functions
class MentalHealthAnalyzer:
    
    @staticmethod
    def calculate_environmental_risk_score(weather_data: Dict, air_quality: Dict, user_sensitivity: EnvironmentalSensitivity) -> Dict:
        """Calculate environmental risk score based on current conditions"""
        risk_score = 0
        risk_factors = []
        
        # Temperature risk analysis
        temp_f = weather_data["temperature_f"]
        if user_sensitivity.temperature_sensitive:
            if temp_f < 35:  # Cold temperature depression trigger
                risk_score += 3
                risk_factors.append(f"Cold temperature ({temp_f}°F) may trigger depression")
            elif temp_f > 85:  # Hot temperature anxiety trigger
                risk_score += 2
                risk_factors.append(f"High temperature ({temp_f}°F) may increase irritability/anxiety")
        
        # Pressure risk analysis
        pressure = weather_data["pressure_mb"]
        if user_sensitivity.pressure_sensitive:
            if pressure < 1000:  # Low pressure
                risk_score += 2
                risk_factors.append(f"Low barometric pressure ({pressure} mb) may trigger mood changes")
        
        # Air quality risk analysis
        if user_sensitivity.air_quality_sensitive:
            pm25 = air_quality["pm2_5"]
            if pm25 > 35:  # Unhealthy for sensitive groups
                risk_score += 3
                risk_factors.append(f"High PM2.5 levels ({pm25} μg/m³) may worsen anxiety/depression")
            elif pm25 > 15:  # Moderate pollution
                risk_score += 1
                risk_factors.append(f"Moderate PM2.5 levels ({pm25} μg/m³) - monitor symptoms")
        
        # Humidity risk analysis
        humidity = weather_data["humidity"]
        if user_sensitivity.humidity_sensitive:
            if humidity > 80:
                risk_score += 1
                risk_factors.append(f"High humidity ({humidity}%) may increase discomfort")
        
        # UV/Light analysis
        uv = weather_data["uv_index"]
        cloud_cover = weather_data["cloud_cover"]
        if cloud_cover > 80 and uv < 2:  # Very overcast, low light
            risk_score += 2
            risk_factors.append("Low light conditions may trigger seasonal depression")
        
        return {
            "risk_score": min(risk_score, 10),
            "risk_level": "HIGH" if risk_score >= 6 else "MODERATE" if risk_score >= 3 else "LOW",
            "contributing_factors": risk_factors,
            "environmental_conditions": {
                "temperature_risk": "HIGH" if temp_f < 35 or temp_f > 85 else "LOW",
                "air_quality_risk": "HIGH" if air_quality["pm2_5"] > 35 else "MODERATE" if air_quality["pm2_5"] > 15 else "LOW",
                "pressure_risk": "MODERATE" if pressure < 1000 else "LOW",
                "light_risk": "HIGH" if cloud_cover > 80 and uv < 2 else "LOW"
            }
        }
    
    @staticmethod
    def analyze_mood_patterns(mood_history: List[MoodEntry]) -> Dict:
        """Analyze patterns in mood history"""
        if not mood_history:
            return {"patterns": "Insufficient data for pattern analysis"}
        
        # Calculate averages
        mood_scores = [entry.mood_score for entry in mood_history]
        anxiety_scores = [entry.anxiety_level for entry in mood_history]
        depression_scores = [entry.depression_score for entry in mood_history]
        
        return {
            "mood_trends": {
                "average_mood": round(statistics.mean(mood_scores), 2),
                "average_anxiety": round(statistics.mean(anxiety_scores), 2),
                "average_depression": round(statistics.mean(depression_scores), 2),
                "mood_stability": round(statistics.stdev(mood_scores) if len(mood_scores) > 1 else 0, 2),
                "recent_trend": "improving" if len(mood_scores) >= 3 and mood_scores[-1] > mood_scores[-3] else "declining" if len(mood_scores) >= 3 and mood_scores[-1] < mood_scores[-3] else "stable"
            },
            "pattern_analysis": {
                "data_points": len(mood_history),
                "analysis_period": f"{mood_history[0].date} to {mood_history[-1].date}" if len(mood_history) > 1 else "Single entry",
                "recommendations": "Continue tracking for better pattern recognition" if len(mood_history) < 14 else "Sufficient data for reliable analysis"
            }
        }
    
    @staticmethod
    def generate_recommendations(risk_analysis: Dict, weather_data: Dict, user_profile: UserProfile) -> Dict:
        """Generate personalized recommendations based on analysis"""
        recommendations = {
            "immediate_actions": [],
            "preventive_strategies": [],
            "lifestyle_adaptations": [],
            "monitoring_suggestions": []
        }
        
        risk_level = risk_analysis["risk_level"]
        
        # Immediate actions based on risk level
        if risk_level == "HIGH":
            recommendations["immediate_actions"].extend([
                "Consider light therapy if available (30+ minutes)",
                "Practice stress-reduction techniques (breathing, meditation)",
                "Limit outdoor activities if air quality is poor",
                "Ensure adequate indoor heating/cooling for comfort"
            ])
        
        # Temperature-specific recommendations
        temp = weather_data["temperature_f"]
        if temp < 40:
            recommendations["lifestyle_adaptations"].extend([
                "Increase indoor lighting and warmth",
                "Consider vitamin D supplementation (consult doctor)",
                "Plan indoor social activities"
            ])
        elif temp > 80:
            recommendations["lifestyle_adaptations"].extend([
                "Stay hydrated and in cool environments",
                "Limit outdoor activities during peak heat",
                "Use cooling techniques if feeling irritable"
            ])
        
        # Air quality recommendations
        pm25 = risk_analysis.get("environmental_conditions", {}).get("air_quality_risk", "LOW")
        if pm25 in ["HIGH", "MODERATE"]:
            recommendations["preventive_strategies"].extend([
                "Use air purifier indoors if available",
                "Keep windows closed during high pollution",
                "Consider N95 mask for outdoor activities"
            ])
        
        # General monitoring
        recommendations["monitoring_suggestions"].extend([
            "Track mood daily to identify personal patterns",
            "Note environmental conditions during mood changes",
            "Set up weather alerts for your trigger conditions",
            "Regular check-ins with healthcare provider"
        ])
        
        return recommendations

# API Endpoints
@app.get("/")
async def root():
    """API health check"""
    return {
        "message": "Environmental Mental Health Analysis API",
        "status": "active",
        "version": "1.0.0",
        "timestamp": datetime.datetime.now().isoformat()
    }

@app.post("/users/create")
async def create_user(user: UserProfile):
    """Create a new user profile"""
    users = load_json_file(USERS_FILE, {})
    
    if user.user_id in users:
        raise HTTPException(status_code=400, detail="User already exists")
    
    users[user.user_id] = user.dict()
    save_json_file(USERS_FILE, users)
    
    return {"message": f"User {user.user_id} created successfully", "user_id": user.user_id}

@app.get("/users/{user_id}")
async def get_user(user_id: str):
    """Get user profile"""
    users = load_json_file(USERS_FILE, {})
    
    if user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    
    return users[user_id]

@app.post("/users/{user_id}/mood")
async def add_mood_entry(user_id: str, mood_entry: MoodEntry):
    """Add mood entry for user"""
    users = load_json_file(USERS_FILE, {})
    
    if user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    
    users[user_id]["mood_history"].append(mood_entry.dict())
    save_json_file(USERS_FILE, users)
    
    return {"message": "Mood entry added successfully", "date": mood_entry.date}

@app.post("/analyze")
async def analyze_environmental_mental_health(request: AnalysisRequest):
    """Main analysis endpoint - analyze environmental impact on mental health"""
    
    # Load user data
    users = load_json_file(USERS_FILE, {})
    if request.user_id not in users:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_data = users[request.user_id]
    user_profile = UserProfile(**user_data)
    
    # Use provided location or user's default location
    location = request.location or user_profile.location
    
    # Get current environmental data
    current_weather = await get_weather_data(location)
    
    # Get forecast if requested
    forecast_data = None
    if request.include_forecast:
        forecast_data = await get_weather_forecast(location, request.forecast_days)
    
    # Perform mental health analysis
    analyzer = MentalHealthAnalyzer()
    
    # Calculate current risk
    risk_analysis = analyzer.calculate_environmental_risk_score(
        current_weather["current_weather"],
        current_weather["air_quality"],
        user_profile.environmental_sensitivity
    )
    
    # Analyze mood patterns
    mood_patterns = analyzer.analyze_mood_patterns(user_profile.mood_history)
    
    # Generate recommendations
    recommendations = analyzer.generate_recommendations(
        risk_analysis,
        current_weather["current_weather"],
        user_profile
    )
    
    # Prepare response
    analysis_result = {
        "analysis_timestamp": datetime.datetime.now().isoformat(),
        "user_id": request.user_id,
        "location": {
            "coordinates": f"{location.latitude}, {location.longitude}",
            "details": current_weather["location_info"]
        },
        "current_environmental_conditions": {
            "weather": current_weather["current_weather"],
            "air_quality": current_weather["air_quality"]
        },
        "mental_health_analysis": {
            "environmental_risk_assessment": risk_analysis,
            "mood_pattern_analysis": mood_patterns,
            "personalized_recommendations": recommendations
        }
    }
    
    # Add forecast analysis if requested
    if forecast_data:
        analysis_result["forecast_analysis"] = {
            "weather_forecast": forecast_data["forecast"],
            "weather_alerts": forecast_data["alerts"],
            "upcoming_risk_days": [
                {
                    "date": day["date"],
                    "risk_factors": [
                        f"Low temp ({day['min_temp_f']}°F)" if day["min_temp_f"] < 35 else None,
                        f"High temp ({day['max_temp_f']}°F)" if day["max_temp_f"] > 85 else None,
                        f"High rain chance ({day['rain_chance']}%)" if day["rain_chance"] > 80 else None
                    ]
                }
                for day in forecast_data["forecast"]
                if day["min_temp_f"] < 35 or day["max_temp_f"] > 85 or day["rain_chance"] > 80
            ]
        }
    
    # Save analysis to history
    history = load_json_file(HISTORY_FILE, {})
    if request.user_id not in history:
        history[request.user_id] = []
    
    history[request.user_id].append({
        "timestamp": analysis_result["analysis_timestamp"],
        "risk_score": risk_analysis["risk_score"],
        "risk_level": risk_analysis["risk_level"],
        "environmental_conditions": current_weather
    })
    
    save_json_file(HISTORY_FILE, history)
    
    return analysis_result

@app.get("/users/{user_id}/history")
async def get_user_analysis_history(user_id: str, limit: int = 10):
    """Get user's analysis history"""
    history = load_json_file(HISTORY_FILE, {})
    
    if user_id not in history:
        return {"message": "No analysis history found", "history": []}
    
    user_history = history[user_id][-limit:]  # Get last N entries
    
    return {
        "user_id": user_id,
        "history_count": len(history[user_id]),
        "recent_analyses": user_history
    }

@app.get("/weather/current")
async def get_current_weather_info(lat: float, lon: float):
    """Get current weather information for any location"""
    location = Location(latitude=lat, longitude=lon)
    weather_data = await get_weather_data(location)
    return weather_data
"""
Auto-generated Combined FastAPI Application
Generated from folder structure scan
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import individual FastAPI applications
# Note: Make sure to remove the 'if __name__ == "__main__"' blocks from these files
try:
    from ml.Biometric_Mental_Health_Correlation.fastapi_treatment_prediction import app as biometric_mental_health_correlation_app
    from ml.Comprehensive_Behavioral_Analytics.fastapi_mental_health_prediction import app as comprehensive_behavioral_analytics_app
    from ml.Environmental_Mental_Health_Analysis.env_mental_health_api import app as environmental_mental_health_analysis_app
    # from ml.Multi_Modal_Chatbot.mental_health_api import app as multi_modal_chatbot_app
except ImportError as e:
    print(f"Import Error: {e}")
    print("Make sure all required dependencies are installed and paths are correct")
    print("Also ensure you've removed the 'if __name__ == \"__main__\"' blocks from individual API files")
    raise

# Create main application
app = FastAPI(
    title="Combined Mental Health API",
    description="Comprehensive Mental Health Services API combining all microservices",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure as needed for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount all sub-applications
app.mount("/biometric_mental_health_correlation", biometric_mental_health_correlation_app)
app.mount("/comprehensive_behavioral_analytics", comprehensive_behavioral_analytics_app)
app.mount("/environmental_mental_health_analysis", environmental_mental_health_analysis_app)
# app.mount("/multi_modal_chatbot", multi_modal_chatbot_app)

# Root endpoint with API overview
@app.get("/")
async def root():
    return {
        "message": "Mental Health - Combined API Gateway",
        "version": "1.0.0",
        "description": "Comprehensive mental health services platform",
        "total_services": 4,
        "available_services": {
        "biometric_mental_health_correlation": {
            "base_path": "/biometric_mental_health_correlation",
            "description": "Biometric Mental Health Correlation",
            "docs": "/biometric_mental_health_correlation/docs",
            "source_file": "Biometric_Mental_Health_Correlation\\fastapi_treatment_prediction.py"
        },
        "comprehensive_behavioral_analytics": {
            "base_path": "/comprehensive_behavioral_analytics",
            "description": "Comprehensive Behavioral Analytics",
            "docs": "/comprehensive_behavioral_analytics/docs",
            "source_file": "Comprehensive_Behavioral_Analytics\\fastapi_mental_health_prediction.py"
        },
        "environmental_mental_health_analysis": {
            "base_path": "/environmental_mental_health_analysis",
            "description": "Environmental Mental Health Analysis",
            "docs": "/environmental_mental_health_analysis/docs",
            "source_file": "Environmental_Mental_Health_Analysis\\env_mental_health_api.py"
        },
        "multi_modal_chatbot": {
            "base_path": "/multi_modal_chatbot",
            "description": "Multi Modal Chatbot",
            "docs": "/multi_modal_chatbot/docs",
            "source_file": "Multi_Modal_Chatbot\\mental_health_api.py"
        },
    },
        "documentation": {
            "main_docs": "/docs",
            "redoc": "/redoc"
        },
        "usage": {
            "individual_service_docs": "Visit /<service-name>/docs for specific API documentation",
            "example": "/fraud-detection/docs"
        }
    }

# Combined health check endpoint
@app.get("/health")
async def combined_health_check():
    service_names = ["biometric_mental_health_correlation", "comprehensive_behavioral_analytics", "environmental_mental_health_analysis", "multi_modal_chatbot"]
    services_status = {}
    for service_name in service_names:
        services_status[service_name] = {
            "status": "mounted",
            "path": f"/{service_name}",
            "docs": f"/{service_name}/docs"
        }
    
    return {
        "status": "healthy",
        "timestamp": "2025-06-26",
        "services": services_status,
        "total_services": len(services_status)
    }

# Service discovery endpoint
@app.get("/services")
async def list_services():
    return {
        "services": {
        "biometric_mental_health_correlation": {
            "base_path": "/biometric_mental_health_correlation",
            "description": "Biometric Mental Health Correlation",
            "docs": "/biometric_mental_health_correlation/docs",
            "source_file": "Biometric_Mental_Health_Correlation\\fastapi_treatment_prediction.py"
        },
        "comprehensive_behavioral_analytics": {
            "base_path": "/comprehensive_behavioral_analytics",
            "description": "Comprehensive Behavioral Analytics",
            "docs": "/comprehensive_behavioral_analytics/docs",
            "source_file": "Comprehensive_Behavioral_Analytics\\fastapi_mental_health_prediction.py"
        },
        "environmental_mental_health_analysis": {
            "base_path": "/environmental_mental_health_analysis",
            "description": "Environmental Mental Health Analysis",
            "docs": "/environmental_mental_health_analysis/docs",
            "source_file": "Environmental_Mental_Health_Analysis\\env_mental_health_api.py"
        },
        "multi_modal_chatbot": {
            "base_path": "/multi_modal_chatbot",
            "description": "Multi Modal Chatbot",
            "docs": "/multi_modal_chatbot/docs",
            "source_file": "Multi_Modal_Chatbot\\mental_health_api.py"
        },
    },
        "total_count": 4
    }

# Quick access endpoint for service URLs
@app.get("/urls")
async def get_service_urls():
    base_url = "http://localhost:8000"  # Change this to your actual domain
    service_names = ["biometric_mental_health_correlation", "comprehensive_behavioral_analytics", "environmental_mental_health_analysis", "multi_modal_chatbot"]
    urls = {}
    for service_name in service_names:
        urls[service_name] = {
            "base": f"{base_url}/{service_name}",
            "docs": f"{base_url}/{service_name}/docs",
            "health": f"{base_url}/{service_name}/health"  # if available
        }
    return urls

if __name__ == "__main__":
    import uvicorn
    print("Starting Combined Mental Health API...")
    print(f"Found and mounted 4 services:")
    service_names = ["biometric_mental_health_correlation", "comprehensive_behavioral_analytics", "environmental_mental_health_analysis", "multi_modal_chatbot"]
    for service in service_names:
        print(f"  - {service}: /{service}")
    print("\nAccess the API at: http://localhost:8000")
    print("Main documentation: http://localhost:8000/docs")
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)

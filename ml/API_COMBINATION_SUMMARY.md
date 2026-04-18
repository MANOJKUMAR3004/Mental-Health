# Combined API Generation Summary

## Generated Files:
1. `main_combined_api.py` - The combined FastAPI application
2. `remove_main_blocks.py` - Script to clean up individual API files

## Found APIs (4):
- **Biometric_Mental_Health_Correlation**: `/biometric_mental_health_correlation` (from `Biometric_Mental_Health_Correlation\fastapi_treatment_prediction.py`)
- **Comprehensive_Behavioral_Analytics**: `/comprehensive_behavioral_analytics` (from `Comprehensive_Behavioral_Analytics\fastapi_mental_health_prediction.py`)
- **Environmental_Mental_Health_Analysis**: `/environmental_mental_health_analysis` (from `Environmental_Mental_Health_Analysis\env_mental_health_api.py`)
- **Multi_Modal_Chatbot**: `/multi_modal_chatbot` (from `Multi_Modal_Chatbot\mental_health_api.py`)

## Next Steps:

1. **Clean up individual API files:**
   ```bash
   python remove_main_blocks.py
   ```

2. **Install dependencies** (make sure all required packages are installed):
   ```bash
   pip install fastapi uvicorn
   # Install other dependencies from individual requirement files
   ```

3. **Run the combined API:**
   ```bash
   python main_combined_api.py
   ```

4. **Access your APIs:**
   - Main documentation: http://localhost:8000/docs
   - Service discovery: http://localhost:8000/services
   - Individual APIs: http://localhost:8000/<service-name>/docs

## Service URLs:
- Biometric_Mental_Health_Correlation: http://localhost:8000/biometric_mental_health_correlation/docs
- Comprehensive_Behavioral_Analytics: http://localhost:8000/comprehensive_behavioral_analytics/docs
- Environmental_Mental_Health_Analysis: http://localhost:8000/environmental_mental_health_analysis/docs
- Multi_Modal_Chatbot: http://localhost:8000/multi_modal_chatbot/docs

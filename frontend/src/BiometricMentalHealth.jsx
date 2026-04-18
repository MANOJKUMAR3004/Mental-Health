import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const BiometricAnalysis = () => {
  const [formData, setFormData] = useState({
    gender: '',
    occupation: '',
    self_employed: '',
    family_history: '',
    days_indoors: '',
    growing_stress: '',
    changes_habits: '',
    mental_health_history: '',
    mood_swings: '',
    coping_struggles: '',
    work_interest: '',
    social_weakness: '',
    mental_health_interview: '',
    care_options: ''
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // In a real app, you would call your FastAPI endpoint here
      // const response = await fetch('/biometric_mental_health_correlation/predict', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(formData)
      // });
      // const data = await response.json();
      
      // Mock response for demo purposes
      const mockResponse = {
        treatment_needed: true,
        confidence: 0.87,
        probability_treatment: 0.87,
        probability_no_treatment: 0.13,
        confidence_level: "High",
        recommendation: "Strongly recommend seeking professional mental health treatment",
        individual_model_votes: {
          "RandomForest": "Treatment Needed",
          "GradientBoosting": "Treatment Needed",
          "LogisticRegression": "Treatment Needed"
        },
        risk_factors: [
          "Family history of mental health issues",
          "High mood swings",
          "Social interaction difficulties"
        ]
      };
      
      setResult(mockResponse);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center mb-6">
        <button 
          onClick={() => navigate(-1)} 
          className="mr-4 p-2 rounded-full hover:bg-gray-100"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <h1 className="text-3xl font-bold text-gray-800">Biometric Mental Health Analysis</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Assessment Form</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Occupation</label>
                <select
                  name="occupation"
                  value={formData.occupation}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Business">Business</option>
                  <option value="Corporate">Corporate</option>
                  <option value="Housewife">Housewife</option>
                  <option value="Student">Student</option>
                  <option value="Others">Others</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Self Employed</label>
                <select
                  name="self_employed"
                  value={formData.self_employed}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Family History</label>
                <select
                  name="family_history"
                  value={formData.family_history}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Days Indoors</label>
                <select
                  name="days_indoors"
                  value={formData.days_indoors}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="1-14 days">1-14 days</option>
                  <option value="15-30 days">15-30 days</option>
                  <option value="31-60 days">31-60 days</option>
                  <option value="Go out Every day">Go out Every day</option>
                  <option value="More than 2 months">More than 2 months</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Growing Stress</label>
                <select
                  name="growing_stress"
                  value={formData.growing_stress}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Maybe">Maybe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Changes in Habits</label>
                <select
                  name="changes_habits"
                  value={formData.changes_habits}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Maybe">Maybe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mental Health History</label>
                <select
                  name="mental_health_history"
                  value={formData.mental_health_history}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Maybe">Maybe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mood Swings</label>
                <select
                  name="mood_swings"
                  value={formData.mood_swings}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Coping Struggles</label>
                <select
                  name="coping_struggles"
                  value={formData.coping_struggles}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Work Interest</label>
                <select
                  name="work_interest"
                  value={formData.work_interest}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Maybe">Maybe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Social Weakness</label>
                <select
                  name="social_weakness"
                  value={formData.social_weakness}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Maybe">Maybe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mental Health Interview</label>
                <select
                  name="mental_health_interview"
                  value={formData.mental_health_interview}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Maybe">Maybe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Care Options</label>
                <select
                  name="care_options"
                  value={formData.care_options}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select</option>
                  <option value="Yes">Yes</option>
                  <option value="No">No</option>
                  <option value="Not sure">Not sure</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md transition duration-200 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {loading ? 'Analyzing...' : 'Submit Assessment'}
            </button>
          </form>
        </div>

        {result && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Analysis Results</h2>
            
            <div className={`p-4 rounded-lg mb-6 ${result.treatment_needed ? 'bg-red-50 border border-red-200' : 'bg-green-50 border border-green-200'}`}>
              <div className="flex items-center">
                <div className={`p-2 rounded-full mr-3 ${result.treatment_needed ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                  {result.treatment_needed ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-lg">
                    {result.treatment_needed ? 'Treatment Recommended' : 'No Immediate Treatment Needed'}
                  </h3>
                  <p className="text-sm">
                    Confidence: {result.confidence_level} ({Math.round(result.confidence * 100)}%)
                  </p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="font-bold text-gray-700 mb-2">Recommendation</h3>
              <p className="text-gray-800">{result.recommendation}</p>
            </div>

            <div className="mb-6">
              <h3 className="font-bold text-gray-700 mb-2">Identified Risk Factors</h3>
              <ul className="list-disc pl-5 space-y-1">
                {result.risk_factors.map((factor, index) => (
                  <li key={index} className="text-gray-800">{factor}</li>
                ))}
              </ul>
            </div>

            <div className="mb-6">
              <h3 className="font-bold text-gray-700 mb-2">Model Predictions</h3>
              <div className="space-y-2">
                {Object.entries(result.individual_model_votes).map(([model, prediction]) => (
                  <div key={model} className="flex justify-between items-center">
                    <span className="text-gray-700">{model}:</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${prediction === 'Treatment Needed' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                      {prediction}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-bold text-gray-700 mb-2">Probability Distribution</h3>
              <div className="w-full bg-gray-200 rounded-full h-4 mb-2">
                <div 
                  className="bg-blue-600 h-4 rounded-full" 
                  style={{ width: `${result.probability_treatment * 100}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>No Treatment: {Math.round(result.probability_no_treatment * 100)}%</span>
                <span>Treatment Needed: {Math.round(result.probability_treatment * 100)}%</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BiometricAnalysis;
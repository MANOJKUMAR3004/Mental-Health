import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const EnvironmentalAnalysis = () => {
  const [formData, setFormData] = useState({
    latitude: '',
    longitude: '',
    mood_score: '',
    anxiety_level: '',
    depression_score: '',
    sleep_quality: '',
    energy_level: '',
    stress_level: ''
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
      // Mock response for demo purposes
      const mockResponse = {
        analysis_timestamp: new Date().toISOString(),
        location: {
          coordinates: `${formData.latitude}, ${formData.longitude}`,
          details: {
            name: "New York",
            region: "New York",
            country: "United States",
            localtime: new Date().toLocaleString(),
            timezone: "America/New_York"
          }
        },
        current_environmental_conditions: {
          weather: {
            temperature_f: 72.5,
            temperature_c: 22.5,
            feels_like_f: 74.3,
            humidity: 65,
            pressure_mb: 1012,
            pressure_in: 29.89,
            wind_mph: 8.1,
            wind_dir: "SW",
            uv_index: 5,
            cloud_cover: 30,
            visibility_miles: 10,
            condition: "Partly cloudy",
            is_day: 1
          },
          air_quality: {
            pm2_5: 12.3,
            pm10: 18.7,
            no2: 5.2,
            o3: 32.1,
            so2: 1.2,
            co: 0.4,
            us_epa_index: 2,
            gb_defra_index: 3
          }
        },
        mental_health_analysis: {
          environmental_risk_assessment: {
            risk_score: 4,
            risk_level: "MODERATE",
            contributing_factors: [
              "Moderate PM2.5 levels (12.3 μg/m³) - monitor symptoms",
              "Low light conditions may trigger seasonal depression"
            ],
            environmental_conditions: {
              temperature_risk: "LOW",
              air_quality_risk: "MODERATE",
              pressure_risk: "LOW",
              light_risk: "HIGH"
            }
          },
          mood_pattern_analysis: {
            mood_trends: {
              average_mood: 6.2,
              average_anxiety: 5.8,
              average_depression: 4.5,
              mood_stability: 1.2,
              recent_trend: "improving"
            },
            pattern_analysis: {
              data_points: 14,
              analysis_period: "2023-06-12 to 2023-06-26",
              recommendations: "Sufficient data for reliable analysis"
            }
          },
          personalized_recommendations: [
            "Consider light therapy if available (30+ minutes)",
            "Practice stress-reduction techniques (breathing, meditation)",
            "Track mood daily to identify personal patterns",
            "Note environmental conditions during mood changes"
          ]
        },
        forecast_analysis: {
          weather_forecast: [
            {
              date: "2023-06-27",
              max_temp_f: 76,
              min_temp_f: 65,
              avg_temp_f: 70.5,
              max_humidity: 70,
              min_humidity: 60,
              avg_humidity: 65,
              condition: "Partly cloudy",
              uv_index: 6,
              rain_chance: 20,
              snow_chance: 0,
              sunrise: "5:30 AM",
              sunset: "8:30 PM",
              moonrise: "10:30 AM",
              moonset: "11:30 PM",
              moon_phase: "Waxing Crescent"
            },
            {
              date: "2023-06-28",
              max_temp_f: 80,
              min_temp_f: 68,
              avg_temp_f: 74,
              max_humidity: 75,
              min_humidity: 65,
              avg_humidity: 70,
              condition: "Sunny",
              uv_index: 8,
              rain_chance: 10,
              snow_chance: 0,
              sunrise: "5:30 AM",
              sunset: "8:30 PM",
              moonrise: "11:30 AM",
              moonset: "12:30 AM",
              moon_phase: "Waxing Crescent"
            }
          ],
          upcoming_risk_days: [
            {
              date: "2023-06-29",
              risk_factors: [
                "High temp (89°F)"
              ]
            }
          ]
        }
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
        <h1 className="text-3xl font-bold text-gray-800">Environmental Mental Health Analysis</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Current Assessment</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location Latitude</label>
              <input
                type="number"
                name="latitude"
                value={formData.latitude}
                onChange={handleChange}
                step="0.000001"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location Longitude</label>
              <input
                type="number"
                name="longitude"
                value={formData.longitude}
                onChange={handleChange}
                step="0.000001"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mood Score (1-10)</label>
              <input
                type="number"
                name="mood_score"
                value={formData.mood_score}
                onChange={handleChange}
                min="1"
                max="10"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Anxiety Level (1-10)</label>
              <input
                type="number"
                name="anxiety_level"
                value={formData.anxiety_level}
                onChange={handleChange}
                min="1"
                max="10"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Depression Score (1-10)</label>
              <input
                type="number"
                name="depression_score"
                value={formData.depression_score}
                onChange={handleChange}
                min="1"
                max="10"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sleep Quality (1-10)</label>
              <input
                type="number"
                name="sleep_quality"
                value={formData.sleep_quality}
                onChange={handleChange}
                min="1"
                max="10"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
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

        {result ? (
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Environmental Analysis Results</h2>
              
              <div className={`p-4 rounded-lg mb-6 ${result.mental_health_analysis.environmental_risk_assessment.risk_level === 'HIGH' ? 'bg-red-50 border border-red-200' : result.mental_health_analysis.environmental_risk_assessment.risk_level === 'MODERATE' ? 'bg-yellow-50 border border-yellow-200' : 'bg-green-50 border border-green-200'}`}>
                <div className="flex items-center">
                  <div className={`p-2 rounded-full mr-3 ${result.mental_health_analysis.environmental_risk_assessment.risk_level === 'HIGH' ? 'bg-red-100 text-red-600' : result.mental_health_analysis.environmental_risk_assessment.risk_level === 'MODERATE' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'}`}>
                    {result.mental_health_analysis.environmental_risk_assessment.risk_level === 'HIGH' ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    ) : result.mental_health_analysis.environmental_risk_assessment.risk_level === 'MODERATE' ? (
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
                    <h3 className="font-bold text-lg">Environmental Risk: {result.mental_health_analysis.environmental_risk_assessment.risk_level}</h3>
                    <p className="text-sm">Score: {result.mental_health_analysis.environmental_risk_assessment.risk_score}/10</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="font-bold text-gray-700 mb-2">Current Weather Conditions</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">Temperature:</span>
                      <span className="font-medium">{result.current_environmental_conditions.weather.temperature_f}°F ({result.current_environmental_conditions.weather.temperature_c}°C)</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">Feels Like:</span>
                      <span className="font-medium">{result.current_environmental_conditions.weather.feels_like_f}°F</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">Humidity:</span>
                      <span className="font-medium">{result.current_environmental_conditions.weather.humidity}%</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">Condition:</span>
                      <span className="font-medium">{result.current_environmental_conditions.weather.condition}</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">UV Index:</span>
                      <span className="font-medium">{result.current_environmental_conditions.weather.uv_index}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-gray-700 mb-2">Air Quality</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">PM2.5:</span>
                      <span className="font-medium">{result.current_environmental_conditions.air_quality.pm2_5} μg/m³</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">PM10:</span>
                      <span className="font-medium">{result.current_environmental_conditions.air_quality.pm10} μg/m³</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">Ozone (O3):</span>
                      <span className="font-medium">{result.current_environmental_conditions.air_quality.o3}</span>
                    </div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-600">EPA Index:</span>
                      <span className="font-medium">{result.current_environmental_conditions.air_quality.us_epa_index}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Overall Risk:</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${result.mental_health_analysis.environmental_risk_assessment.environmental_conditions.air_quality_risk === 'HIGH' ? 'bg-red-100 text-red-800' : result.mental_health_analysis.environmental_risk_assessment.environmental_conditions.air_quality_risk === 'MODERATE' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                        {result.mental_health_analysis.environmental_risk_assessment.environmental_conditions.air_quality_risk}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-bold text-gray-700 mb-2">Contributing Risk Factors</h3>
                <ul className="list-disc pl-5 space-y-1">
                  {result.mental_health_analysis.environmental_risk_assessment.contributing_factors.map((factor, index) => (
                    <li key={index} className="text-gray-800">{factor}</li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-gray-700 mb-2">Personalized Recommendations</h3>
                <ul className="list-disc pl-5 space-y-2">
                  {result.mental_health_analysis.personalized_recommendations.map((rec, index) => (
                    <li key={index} className="text-gray-800">{rec}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Weather Forecast</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                {result.forecast_analysis.weather_forecast.slice(0, 2).map((day, index) => (
                  <div key={index} className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-bold text-gray-800 mb-2">{new Date(day.date).toLocaleDateString('en-US', { weekday: 'long' })}</h3>
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600">High:</span>
                      <span className="font-medium">{day.max_temp_f}°F</span>
                    </div>
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600">Low:</span>
                      <span className="font-medium">{day.min_temp_f}°F</span>
                    </div>
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600">Condition:</span>
                      <span className="font-medium">{day.condition}</span>
                    </div>
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600">Rain Chance:</span>
                      <span className="font-medium">{day.rain_chance}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">UV Index:</span>
                      <span className="font-medium">{day.uv_index}</span>
                    </div>
                  </div>
                ))}
              </div>

              {result.forecast_analysis.upcoming_risk_days.length > 0 && (
                <div>
                  <h3 className="font-bold text-gray-700 mb-2">Upcoming Risk Days</h3>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    {result.forecast_analysis.upcoming_risk_days.map((day, index) => (
                      <div key={index} className="mb-2 last:mb-0">
                        <p className="font-medium">{new Date(day.date).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                        <ul className="list-disc pl-5">
                          {day.risk_factors.filter(f => f).map((factor, i) => (
                            <li key={i} className="text-sm">{factor}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="lg:col-span-2 bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">How Environmental Factors Affect Mental Health</h2>
            <div className="prose max-w-none">
              <p>Environmental factors can significantly impact mental health and wellbeing. Our analysis examines:</p>
              <ul>
                <li>Weather conditions (temperature, humidity, sunlight)</li>
                <li>Air quality and pollution levels</li>
                <li>Seasonal patterns and daylight exposure</li>
                <li>Barometric pressure changes</li>
              </ul>
              <p>Submit your current location and mood assessment to receive personalized insights about how your environment may be affecting your mental health, along with recommendations to mitigate any negative impacts.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnvironmentalAnalysis;
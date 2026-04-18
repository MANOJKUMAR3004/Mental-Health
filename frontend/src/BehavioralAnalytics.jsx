import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const BehavioralAnalytics = () => {
  const [formData, setFormData] = useState({
    daily_screen_time_min: '',
    num_app_switches: '',
    sleep_hours: '',
    notification_count: '',
    social_media_time_min: '',
    focus_score: '',
    mood_score: '',
    anxiety_level: ''
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // Mock data for the chart
  const wellbeingData = [
    { day: 'Mon', score: 6.2 },
    { day: 'Tue', score: 5.8 },
    { day: 'Wed', score: 6.5 },
    { day: 'Thu', score: 7.1 },
    { day: 'Fri', score: 7.4 },
    { day: 'Sat', score: 7.8 },
    { day: 'Sun', score: 8.2 }
  ];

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
        digital_wellbeing_score: 7.2,
        risk_category: "Good",
        recommendations: [
          "Consider reducing daily screen time. Try setting app usage limits.",
          "Aim for 7-9 hours of sleep. Good sleep is crucial for digital wellbeing.",
          "High app switching may indicate distraction. Try single-tasking and mindful device use."
        ],
        input_summary: {
          screen_time_hours: 8.0,
          social_media_hours: 1.5,
          sleep_hours: 7.5,
          notifications_per_day: 120,
          app_switches: 75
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
        <h1 className="text-3xl font-bold text-gray-800">Digital Wellbeing Analysis</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Daily Behavior Input</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Daily Screen Time (min)</label>
                <input
                  type="number"
                  name="daily_screen_time_min"
                  value={formData.daily_screen_time_min}
                  onChange={handleChange}
                  min="0"
                  max="1440"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">App Switches</label>
                <input
                  type="number"
                  name="num_app_switches"
                  value={formData.num_app_switches}
                  onChange={handleChange}
                  min="0"
                  max="1000"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sleep Hours</label>
                <input
                  type="number"
                  name="sleep_hours"
                  value={formData.sleep_hours}
                  onChange={handleChange}
                  min="0"
                  max="24"
                  step="0.1"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notifications</label>
                <input
                  type="number"
                  name="notification_count"
                  value={formData.notification_count}
                  onChange={handleChange}
                  min="0"
                  max="1000"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Social Media Time (min)</label>
                <input
                  type="number"
                  name="social_media_time_min"
                  value={formData.social_media_time_min}
                  onChange={handleChange}
                  min="0"
                  max="1440"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Focus Score (1-10)</label>
                <input
                  type="number"
                  name="focus_score"
                  value={formData.focus_score}
                  onChange={handleChange}
                  min="0"
                  max="10"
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
                  min="0"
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
                  min="0"
                  max="10"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md transition duration-200 ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {loading ? 'Analyzing...' : 'Submit Data'}
            </button>
          </form>
        </div>

        <div className="space-y-6">
          {result ? (
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Analysis Results</h2>
              
              <div className={`p-4 rounded-lg mb-6 ${result.risk_category === 'High Risk' ? 'bg-red-50 border border-red-200' : result.risk_category === 'At Risk' ? 'bg-yellow-50 border border-yellow-200' : 'bg-green-50 border border-green-200'}`}>
                <div className="flex items-center">
                  <div className={`p-2 rounded-full mr-3 ${result.risk_category === 'High Risk' ? 'bg-red-100 text-red-600' : result.risk_category === 'At Risk' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'}`}>
                    {result.risk_category === 'High Risk' ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    ) : result.risk_category === 'At Risk' ? (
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
                    <h3 className="font-bold text-lg">Digital Wellbeing Score: {result.digital_wellbeing_score}/10</h3>
                    <p className="text-sm">Risk Category: {result.risk_category}</p>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-bold text-gray-700 mb-2">Input Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">Screen Time</p>
                    <p className="font-medium">{result.input_summary.screen_time_hours}h</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">Social Media</p>
                    <p className="font-medium">{result.input_summary.social_media_hours}h</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">Sleep</p>
                    <p className="font-medium">{result.input_summary.sleep_hours}h</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">Notifications</p>
                    <p className="font-medium">{result.input_summary.notifications_per_day}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">App Switches</p>
                    <p className="font-medium">{result.input_summary.app_switches}</p>
                  </div>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="font-bold text-gray-700 mb-2">Personalized Recommendations</h3>
                <ul className="list-disc pl-5 space-y-2">
                  {result.recommendations.map((rec, index) => (
                    <li key={index} className="text-gray-800">{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-md p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Weekly Wellbeing Trend</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={wellbeingData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis domain={[0, 10]} />
                    <Tooltip />
                    <Legend />
                    <Line 
                      type="monotone" 
                      dataKey="score" 
                      name="Wellbeing Score" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Wellbeing Score Guide</h2>
            <div className="space-y-3">
              <div className="flex items-center">
                <div className="w-4 h-4 rounded-full bg-green-500 mr-2"></div>
                <span className="text-gray-700">8.0-10.0: Excellent digital wellbeing</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 rounded-full bg-blue-500 mr-2"></div>
                <span className="text-gray-700">6.5-7.9: Good digital habits</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 rounded-full bg-yellow-500 mr-2"></div>
                <span className="text-gray-700">5.0-6.4: Moderate - room for improvement</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 rounded-full bg-orange-500 mr-2"></div>
                <span className="text-gray-700">3.5-4.9: At risk - consider changes</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 rounded-full bg-red-500 mr-2"></div>
                <span className="text-gray-700">0-3.4: High risk - seek support</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BehavioralAnalytics;
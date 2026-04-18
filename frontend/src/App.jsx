import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './Dashboard';
import BiometricMentalHealth from './BiometricMentalHealth';
import MentalHealthChatbot from './MentalHealthChatbot';
import BehavioralAnalytics from './BehavioralAnalytics';
import EnvironmentalAnalysis  from './EnvironmentalAnalysis'
const App = () => {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="//biometric-mental-health" element={<BiometricMentalHealth/>} />
          <Route path="/behavioral-analytics" element={<BehavioralAnalytics  />} />
          <Route path="/environmental-analysis" element={<EnvironmentalAnalysis  />} />
          <Route path="/mental-health-chatbot" element={<MentalHealthChatbot   />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
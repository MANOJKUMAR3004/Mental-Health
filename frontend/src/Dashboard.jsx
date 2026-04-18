import React from 'react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const featureCards = [
    {
      title: "Biometric Mental Health",
      description: "Predict treatment needs based on behavioral and psychological factors",
      icon: "🧠",
      path: "/biometric-mental-health",
      bgColor: "bg-gradient-to-br from-purple-600 to-indigo-600"
    },
    {
      title: "Behavioral Analytics",
      description: "Analyze digital behavior patterns and mental wellbeing",
      icon: "📊",
      path: "/behavioral-analytics",
      bgColor: "bg-gradient-to-br from-blue-600 to-cyan-500"
    },
    {
      title: "Environmental Analysis",
      description: "Assess environmental impact on mental health",
      icon: "🌦️",
      path: "/environmental-analysis",
      bgColor: "bg-gradient-to-br from-green-600 to-teal-500"
    },
    {
      title: "Mental Health Chatbot",
      description: "AI-powered support with crisis detection",
      icon: "💬",
      path: "/mental-health-chatbot",
      bgColor: "bg-gradient-to-br from-pink-600 to-rose-500"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-12">
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold text-gray-800 mb-3">MindCare Analytics Dashboard</h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Comprehensive mental health monitoring and support platform powered by AI
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {featureCards.map((card, index) => (
            <Link 
              to={card.path} 
              key={index}
              className={`${card.bgColor} rounded-xl shadow-lg overflow-hidden transform transition-all hover:scale-[1.02] hover:shadow-xl text-white`}
            >
              <div className="p-6 h-full flex flex-col">
                <div className="text-5xl mb-4">{card.icon}</div>
                <h2 className="text-2xl font-bold mb-2">{card.title}</h2>
                <p className="opacity-90 flex-grow">{card.description}</p>
                <div className="mt-4 text-sm font-medium flex items-center">
                  Explore feature
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-md p-6 lg:col-span-2">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Recent Assessments</h2>
            <div className="space-y-4">
              <div className="flex items-center p-4 bg-gray-50 rounded-lg border border-gray-100">
                <div className="bg-indigo-100 text-indigo-600 p-3 rounded-full mr-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="flex-grow">
                  <p className="font-medium">Biometric assessment completed</p>
                  <p className="text-sm text-gray-500">Treatment recommended with 82% confidence</p>
                </div>
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Completed</span>
              </div>
              
              <div className="flex items-center p-4 bg-gray-50 rounded-lg border border-gray-100">
                <div className="bg-blue-100 text-blue-600 p-3 rounded-full mr-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-grow">
                  <p className="font-medium">Environmental risk detected</p>
                  <p className="text-sm text-gray-500">High temperature and humidity may affect mood</p>
                </div>
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full">Warning</span>
              </div>
              
              <div className="flex items-center p-4 bg-gray-50 rounded-lg border border-gray-100">
                <div className="bg-pink-100 text-pink-600 p-3 rounded-full mr-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </div>
                <div className="flex-grow">
                  <p className="font-medium">Chatbot conversation flagged</p>
                  <p className="text-sm text-gray-500">Potential crisis detected in user message</p>
                </div>
                <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full">Critical</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">System Status</h2>
            <div className="space-y-4">
              <div className="p-4 bg-green-50 rounded-lg border border-green-100">
                <div className="flex items-center">
                  <div className="bg-green-100 text-green-600 p-2 rounded-full mr-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-medium">All systems operational</p>
                    <p className="text-sm text-gray-600">4/4 services running</p>
                  </div>
                </div>
              </div>
              
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                <h3 className="font-medium text-blue-800 mb-2">Active Users</h3>
                <p className="text-3xl font-bold text-blue-600">142</p>
                <p className="text-sm text-blue-600 mt-1">+12 this week</p>
              </div>
              
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-100">
                <h3 className="font-medium text-purple-800 mb-2">Assessments Today</h3>
                <p className="text-3xl font-bold text-purple-600">27</p>
                <p className="text-sm text-purple-600 mt-1">5 flagged for review</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaMicrophone, FaPaperPlane, FaUser, FaRobot } from 'react-icons/fa';

const MentalHealthChatbot = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hello! I'm your mental health support assistant. How are you feeling today?",
      sender: 'bot',
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [crisisMode, setCrisisMode] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  // Mock function for sending messages to your FastAPI endpoint
  const sendMessageToAPI = async (message) => {
    // In a real app, you would call your FastAPI endpoint here
    // const response = await fetch('/multi_modal_chatbot/api/comprehensive-chat', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ text: message, user_id: 'current-user-id' })
    // });
    // const data = await response.json();
    
    // Mock response for demo purposes
    return new Promise((resolve) => {
      setTimeout(() => {
        let responseText = "";
        let newCrisisMode = crisisMode;
        
        // Check for crisis keywords
        const crisisKeywords = [
          'suicide', 'kill myself', 'end my life', 'self harm', 
          'cut myself', 'hopeless', 'no reason to live'
        ];
        
        const hasCrisisKeyword = crisisKeywords.some(keyword => 
          message.toLowerCase().includes(keyword)
        );
        
        if (hasCrisisKeyword && !crisisMode) {
          newCrisisMode = true;
          setCrisisMode(true);
          responseText = "I'm really concerned about what you're saying. Your safety is important. Are you thinking about harming yourself? If so, please call the National Suicide Prevention Lifeline at 988 immediately. You're not alone, and help is available.";
        } else if (crisisMode) {
          responseText = "I want to make sure you're safe. Have you been able to reach out to someone for support? Remember, you can call 988 anytime to talk to someone who can help.";
        } else {
          // Generate empathetic response based on sentiment
          if (message.toLowerCase().includes('sad') || message.toLowerCase().includes('depressed')) {
            responseText = "I'm sorry to hear you're feeling this way. It's okay to feel sad sometimes. Would you like to talk more about what's been on your mind?";
          } else if (message.toLowerCase().includes('anxious') || message.toLowerCase().includes('stressed')) {
            responseText = "Stress and anxiety can be really challenging. Have you tried any relaxation techniques like deep breathing? I'm here to listen if you'd like to share more.";
          } else if (message.toLowerCase().includes('happy') || message.toLowerCase().includes('good')) {
            responseText = "I'm glad to hear you're feeling good! Celebrating positive moments is important. Is there anything specific that's contributing to these feelings?";
          } else {
            responseText = "Thank you for sharing that with me. I'm here to listen and support you. Can you tell me more about how you're feeling?";
          }
        }
        
        resolve({
          chatbot_response: responseText,
          sentiment_analysis: {
            sentiment: { label: "neutral", confidence: 0.8 },
            emotion: { label: "neutral", confidence: 0.7 }
          },
          crisis_analysis: {
            crisis_probability: hasCrisisKeyword ? 0.85 : 0.15,
            risk_level: hasCrisisKeyword ? "HIGH" : "LOW",
            keyword_matches: hasCrisisKeyword ? 1 : 0,
            detected_categories: hasCrisisKeyword ? ["direct_suicide"] : [],
            alert_triggered: hasCrisisKeyword,
            emergency_resources: hasCrisisKeyword ? [
              "🚨 IMMEDIATE: Call 988 (Suicide & Crisis Lifeline) - Available 24/7",
              "💬 Text HOME to 741741 (Crisis Text Line)"
            ] : null
          }
        });
      }, 1000);
    });
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    // Add user message to chat
    const userMessage = {
      id: messages.length + 1,
      text: inputMessage,
      sender: 'user',
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');

    // Get bot response
    const response = await sendMessageToAPI(inputMessage);
    
    // Add bot response to chat
    const botMessage = {
      id: messages.length + 2,
      text: response.chatbot_response,
      sender: 'bot',
      timestamp: new Date().toISOString(),
      isCrisis: response.crisis_analysis.alert_triggered
    };
    setMessages(prev => [...prev, botMessage]);
  };

  const handleVoiceInput = () => {
    // In a real app, you would use the Web Speech API
    // This is a mock implementation
    setIsListening(true);
    setTimeout(() => {
      const mockTranscript = "I've been feeling really anxious lately";
      setInputMessage(mockTranscript);
      setIsListening(false);
    }, 2000);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
        <h1 className="text-3xl font-bold text-gray-800">Mental Health Support Chatbot</h1>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-blue-600 text-white">
          <h2 className="text-xl font-bold">Mental Health Assistant</h2>
          <p className="text-sm opacity-90">Confidential and supportive conversations</p>
        </div>

        <div className="h-96 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div 
              key={message.id} 
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-xs md:max-w-md lg:max-w-lg rounded-lg px-4 py-2 ${message.sender === 'user' 
                  ? 'bg-blue-100 text-blue-900' 
                  : message.isCrisis 
                    ? 'bg-red-50 border border-red-200 text-red-900' 
                    : 'bg-gray-100 text-gray-800'}`}
              >
                <div className="flex items-center mb-1">
                  {message.sender === 'user' ? (
                    <FaUser className="mr-2 text-blue-600" />
                  ) : (
                    <FaRobot className="mr-2 text-gray-600" />
                  )}
                  <span className="font-medium">
                    {message.sender === 'user' ? 'You' : 'Support Assistant'}
                  </span>
                  <span className="text-xs opacity-70 ml-2">
                    {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="whitespace-pre-wrap">{message.text}</p>
                
                {message.isCrisis && (
                  <div className="mt-2 pt-2 border-t border-red-200">
                    <p className="text-xs font-bold mb-1">CRISIS RESOURCES:</p>
                    <ul className="text-xs space-y-1">
                      <li>• Call 988 (Suicide & Crisis Lifeline)</li>
                      <li>• Text HOME to 741741 (Crisis Text Line)</li>
                      <li>• Online Chat: suicidepreventionlifeline.org/chat</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200 flex items-center">
          <button
            type="button"
            onClick={handleVoiceInput}
            disabled={isListening}
            className={`p-2 rounded-full mr-2 ${isListening ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            <FaMicrophone />
          </button>
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!inputMessage.trim()}
            className="ml-2 p-2 rounded-full bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaPaperPlane />
          </button>
        </form>
      </div>

      {crisisMode && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="font-bold text-red-800 mb-2">Crisis Support Activated</h3>
          <p className="text-red-700 mb-3">You've mentioned something concerning. Please know that help is available:</p>
          <ul className="list-disc pl-5 space-y-1 text-red-700">
            <li>Call 988 - Suicide & Crisis Lifeline (available 24/7)</li>
            <li>Text HOME to 741741 - Crisis Text Line</li>
            <li>Contact a trusted friend, family member, or healthcare provider</li>
          </ul>
        </div>
      )}

      <div className="mt-6 bg-white rounded-xl shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">About This Chatbot</h2>
        <div className="prose max-w-none">
          <p>This mental health support chatbot is designed to:</p>
          <ul>
            <li>Provide a safe, non-judgmental space to express your feelings</li>
            <li>Offer basic emotional support and active listening</li>
            <li>Detect potential crisis situations and provide appropriate resources</li>
            <li>Help you understand and track your mental health patterns</li>
          </ul>
          <p className="mt-2 font-medium">Note: This is not a replacement for professional mental healthcare. If you're in crisis, please contact a qualified professional immediately.</p>
        </div>
      </div>
    </div>
  );
};

export default MentalHealthChatbot;
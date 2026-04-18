import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';

const FaceRecognitionApp = () => {
    // Refs
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const detectionCanvasRef = useRef(null);
    const wsRef = useRef(null);
    const dataCollectionWsRef = useRef(null);

    // State management
    const [isConnected, setIsConnected] = useState(false);
    const [recognitionResult, setRecognitionResult] = useState(null);
    const [attendanceRecords, setAttendanceRecords] = useState([]);
    const [databaseStats, setDatabaseStats] = useState({});
    const [modelInfo, setModelInfo] = useState({
        model_name: "Facenet",
        distance_metric: "cosine"
    });
    
    // Camera and recognition state
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [isRecognitionActive, setIsRecognitionActive] = useState(false);
    const [error, setError] = useState(null);
    const [confidenceThreshold, setConfidenceThreshold] = useState(0.6);
    
    // Data collection state
    const [isCollectingData, setIsCollectingData] = useState(false);
    const [newPersonName, setNewPersonName] = useState("");
    const [collectionStatus, setCollectionStatus] = useState(null);

    // Settings
    const [recognitionInterval, setRecognitionInterval] = useState(2000);

    // Initialize camera
    const initCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    width: 640, 
                    height: 480,
                    facingMode: 'user' // Use front camera for face recognition
                } 
            });
            
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                setIsCameraActive(true);
                setError(null);
            }
        } catch (error) {
            console.error('Error accessing camera:', error);
            setError('Failed to access camera. Please check permissions.');
        }
    };

    // Stop camera
    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            videoRef.current.srcObject = null;
            setIsCameraActive(false);
            setIsRecognitionActive(false);
            setIsCollectingData(false);
        }
    };

    // Initialize WebSocket connections
    const initWebSockets = () => {
        // Recognition WebSocket
        wsRef.current = new WebSocket('ws://localhost:8000/ws/face-recognition');
        
        wsRef.current.onopen = () => {
            console.log('Recognition WebSocket connected');
            setIsConnected(true);
        };
        
        wsRef.current.onmessage = (event) => {
            const result = JSON.parse(event.data);
            setRecognitionResult(result);
            
            if (result.status === "recognized") {
                fetchAttendanceRecords();
            }
        };
        
        wsRef.current.onclose = () => {
            console.log('Recognition WebSocket disconnected');
            setIsConnected(false);
        };

        wsRef.current.onerror = (error) => {
            console.error('Recognition WebSocket error:', error);
            setError('Recognition WebSocket connection failed');
        };

        // Data Collection WebSocket
        dataCollectionWsRef.current = new WebSocket('ws://localhost:8000/ws/data-collection');
        
        dataCollectionWsRef.current.onopen = () => {
            console.log('Data Collection WebSocket connected');
        };
        
        dataCollectionWsRef.current.onmessage = (event) => {
            const result = JSON.parse(event.data);
            setCollectionStatus(result);
            
            if (result.status === "success") {
                fetchDatabaseStats();
            }
        };
        
        dataCollectionWsRef.current.onclose = () => {
            console.log('Data Collection WebSocket disconnected');
        };

        dataCollectionWsRef.current.onerror = (error) => {
            console.error('Data Collection WebSocket error:', error);
            setError('Data Collection WebSocket connection failed');
        };
    };

    // Draw face detection box
    const drawFaceBox = (result) => {
        const canvas = detectionCanvasRef.current;
        const video = videoRef.current;
        
        if (!canvas || !video) return;
        
        const ctx = canvas.getContext('2d');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        if (result && result.status === "recognized") {
            // For simplicity, we'll draw a box in the center since DeepFace handles detection internally
            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const boxWidth = 200;
            const boxHeight = 200;
            
            ctx.strokeStyle = '#00FF00';
            ctx.lineWidth = 3;
            ctx.strokeRect(centerX - boxWidth/2, centerY - boxHeight/2, boxWidth, boxHeight);
            
            const label = `${result.name} (${result.confidence}%)`;
            ctx.font = '16px Arial';
            const textMetrics = ctx.measureText(label);
            const textHeight = 20;
            
            ctx.fillStyle = '#00FF00';
            ctx.fillRect(centerX - boxWidth/2, centerY - boxHeight/2 - textHeight - 5, textMetrics.width + 10, textHeight + 5);
            
            ctx.fillStyle = 'white';
            ctx.fillText(label, centerX - boxWidth/2 + 5, centerY - boxHeight/2 - 8);
        }
    };

    // Clear detection canvas
    const clearDetectionCanvas = () => {
        const canvas = detectionCanvasRef.current;
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    };

    // Capture and send frame for recognition
    const captureAndSend = useCallback(() => {
        if (!videoRef.current || !canvasRef.current || !isCameraActive || !isRecognitionActive) return;
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const ctx = canvas.getContext('2d');
        
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        const frameData = {
            image: imageData,
            timestamp: Date.now()
        };
        
        wsRef.current.send(JSON.stringify(frameData));
    }, [isCameraActive, isRecognitionActive]);

    // Capture and send frame for data collection
    const captureForDataCollection = useCallback(() => {
        if (!videoRef.current || !canvasRef.current || !isCameraActive || !isCollectingData) return;
        if (!dataCollectionWsRef.current || dataCollectionWsRef.current.readyState !== WebSocket.OPEN) return;
        if (!newPersonName.trim()) {
            setError("Please enter a name for the person");
            return;
        }

        const canvas = canvasRef.current;
        const video = videoRef.current;
        const ctx = canvas.getContext('2d');
        
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        
        const frameData = {
            image: imageData,
            person_name: newPersonName.trim(),
            timestamp: Date.now()
        };
        
        dataCollectionWsRef.current.send(JSON.stringify(frameData));
    }, [isCameraActive, isCollectingData, newPersonName]);

    // Fetch attendance records
    const fetchAttendanceRecords = async () => {
        try {
            const response = await fetch('http://localhost:8000/attendance/records');
            const records = await response.json();
            setAttendanceRecords(records.slice(-20));
        } catch (error) {
            console.error('Error fetching attendance records:', error);
        }
    };

    // Fetch database statistics
    const fetchDatabaseStats = async () => {
        try {
            const response = await fetch('http://localhost:8000/database/stats');
            const stats = await response.json();
            setDatabaseStats(stats);
        } catch (error) {
            console.error('Error fetching database stats:', error);
        }
    };

    // Clear attendance records
    const clearAttendanceRecords = async () => {
        try {
            await fetch('http://localhost:8000/attendance/records', { method: 'DELETE' });
            setAttendanceRecords([]);
        } catch (error) {
            console.error('Error clearing attendance records:', error);
        }
    };

    // Create new person
    const createPerson = async () => {
        try {
            const response = await fetch('http://localhost:8000/person/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name: newPersonName.trim() })
            });
            const result = await response.json();
            fetchDatabaseStats();
            return result;
        } catch (error) {
            console.error('Error creating person:', error);
            return { error: 'Failed to create person' };
        }
    };

    // Delete person
    const deletePerson = async (personName) => {
        try {
            await fetch(`http://localhost:8000/person/${encodeURIComponent(personName)}`, {
                method: 'DELETE'
            });
            fetchDatabaseStats();
        } catch (error) {
            console.error('Error deleting person:', error);
        }
    };

    // Toggle recognition
    const toggleRecognition = () => {
        if (!isCameraActive) {
            alert('Please start the camera first');
            return;
        }
        setIsRecognitionActive(!isRecognitionActive);
        setIsCollectingData(false);
        if (!isRecognitionActive) {
            clearDetectionCanvas();
        }
    };

    // Toggle data collection
    const toggleDataCollection = () => {
        if (!isCameraActive) {
            alert('Please start the camera first');
            return;
        }
        if (!newPersonName.trim()) {
            alert('Please enter a name for the person');
            return;
        }
        setIsCollectingData(!isCollectingData);
        setIsRecognitionActive(false);
        setCollectionStatus(null);
    };

    // Get status styling
    const getStatusClass = (status) => {
        switch (status) {
            case 'recognized': return 'bg-green-100 text-green-800 border-green-200';
            case 'low_confidence': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'no_match': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'error': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    // Effects
    useEffect(() => {
        initWebSockets();
        fetchAttendanceRecords();
        fetchDatabaseStats();

        return () => {
            stopCamera();
            if (wsRef.current) wsRef.current.close();
            if (dataCollectionWsRef.current) dataCollectionWsRef.current.close();
        };
    }, []);

    useEffect(() => {
        let intervalId;

        if (isRecognitionActive && isConnected) {
            intervalId = setInterval(captureAndSend, recognitionInterval);
        } else if (isCollectingData) {
            intervalId = setInterval(captureForDataCollection, 2000);
        }

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [isRecognitionActive, isConnected, isCollectingData, captureAndSend, captureForDataCollection, recognitionInterval]);

    useEffect(() => {
        drawFaceBox(recognitionResult);
    }, [recognitionResult]);

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Navigation */}
            <nav className="bg-white shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16">
                        <div className="flex">
                            <div className="flex-shrink-0 flex items-center">
                                <Link to="/" className="text-xl font-bold text-gray-900">
                                    Face Recognition System
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Face Recognition Attendance</h1>
                    <div className="flex items-center space-x-4">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${isConnected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                            {isConnected ? 'Connected' : 'Disconnected'}
                        </span>
                        {recognitionResult && (
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusClass(recognitionResult.status)}`}>
                                {recognitionResult.status.toUpperCase()}
                            </span>
                        )}
                    </div>
                </div>

                {error && (
                    <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
                        <div className="flex">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left column - Video feed and controls */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="relative pt-[75%] bg-black">
                                <video 
                                    ref={videoRef} 
                                    autoPlay 
                                    muted 
                                    playsInline
                                    className="absolute top-0 left-0 w-full h-full object-contain"
                                />
                                <canvas 
                                    ref={detectionCanvasRef}
                                    className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
                                />
                                <canvas 
                                    ref={canvasRef} 
                                    className="hidden" 
                                />
                                
                                {recognitionResult && (
                                    <div className="absolute bottom-4 left-4 bg-black bg-opacity-70 text-white px-3 py-2 rounded-lg">
                                        <div className="flex space-x-4">
                                            <span>👤 {recognitionResult.name}</span>
                                            <span>🎯 {recognitionResult.confidence}%</span>
                                            <span>📊 {recognitionResult.status}</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                            
                            <div className="p-4 bg-gray-50 border-t border-gray-200">
                                <div className="flex flex-wrap gap-3">
                                    {!isCameraActive ? (
                                        <button 
                                            onClick={initCamera}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                                        >
                                            <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v8a2 2 0 01-2 2h-2a2 2 0 01-2-2V6z" />
                                            </svg>
                                            Start Camera
                                        </button>
                                    ) : (
                                        <button 
                                            onClick={stopCamera}
                                            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                        >
                                            <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z" clipRule="evenodd" />
                                            </svg>
                                            Stop Camera
                                        </button>
                                    )}
                                    
                                    <button 
                                        onClick={toggleRecognition} 
                                        className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white focus:outline-none focus:ring-2 focus:ring-offset-2 ${isRecognitionActive ? 'bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500' : 'bg-green-600 hover:bg-green-700 focus:ring-green-500'}`}
                                        disabled={!isCameraActive}
                                    >
                                        {isRecognitionActive ? (
                                            <>
                                                <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                                </svg>
                                                Stop Recognition
                                            </>
                                        ) : (
                                            <>
                                                <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                                </svg>
                                                Start Recognition
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Data collection panel */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Add New Person</h3>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="personName" className="block text-sm font-medium text-gray-700">
                                            Person Name
                                        </label>
                                        <div className="mt-1 flex rounded-md shadow-sm">
                                            <input
                                                type="text"
                                                id="personName"
                                                value={newPersonName}
                                                onChange={(e) => setNewPersonName(e.target.value)}
                                                className="focus:ring-indigo-500 focus:border-indigo-500 flex-1 block w-full rounded-none rounded-l-md sm:text-sm border-gray-300"
                                                placeholder="Enter person's name"
                                            />
                                            <button
                                                onClick={createPerson}
                                                className="inline-flex items-center px-3 rounded-r-md border border-l-0 border-gray-300 bg-gray-50 text-gray-500 text-sm hover:bg-gray-100"
                                            >
                                                Create
                                            </button>
                                        </div>
                                    </div>

                                    <div className="flex items-center">
                                        <button
                                            onClick={toggleDataCollection}
                                            disabled={!newPersonName.trim()}
                                            className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white ${isCollectingData ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-purple-600 hover:bg-purple-700'} focus:outline-none focus:ring-2 focus:ring-offset-2 ${!newPersonName.trim() ? 'opacity-50 cursor-not-allowed' : ''}`}
                                        >
                                            {isCollectingData ? (
                                                <>
                                                    <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                                                    </svg>
                                                    Stop Collection
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                                                    </svg>
                                                    Add Face Data
                                                </>
                                            )}
                                        </button>
                                    </div>

                                    {collectionStatus && (
                                        <div className={`p-3 rounded-md ${collectionStatus.status === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                                            {collectionStatus.message}
                                            {collectionStatus.total_images && (
                                                <span className="block text-sm mt-1">Total images: {collectionStatus.total_images}</span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Settings panel */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Recognition Settings</h3>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                <div className="space-y-6">
                                    <div>
                                        <label htmlFor="confidenceThreshold" className="block text-sm font-medium text-gray-700">
                                            Confidence Threshold: {confidenceThreshold}
                                        </label>
                                        <input
                                            type="range"
                                            id="confidenceThreshold"
                                            min="0.1"
                                            max="0.9"
                                            step="0.1"
                                            value={confidenceThreshold}
                                            onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                                            className="mt-2 w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                                        />
                                    </div>

                                    <div>
                                        <label htmlFor="recognitionInterval" className="block text-sm font-medium text-gray-700">
                                            Recognition Interval
                                        </label>
                                        <select
                                            id="recognitionInterval"
                                            value={recognitionInterval}
                                            onChange={(e) => setRecognitionInterval(parseInt(e.target.value))}
                                            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                                        >
                                            <option value={1000}>1 second</option>
                                            <option value={2000}>2 seconds</option>
                                            <option value={3000}>3 seconds</option>
                                            <option value={5000}>5 seconds</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right column - Info panels */}
                    <div className="space-y-6">
                        {/* Model info */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Model Information</h3>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                <dl className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2">
                                    <div className="sm:col-span-1">
                                        <dt className="text-sm font-medium text-gray-500">Model</dt>
                                        <dd className="mt-1 text-sm text-gray-900">{modelInfo.model_name}</dd>
                                    </div>
                                    <div className="sm:col-span-1">
                                        <dt className="text-sm font-medium text-gray-500">Distance Metric</dt>
                                        <dd className="mt-1 text-sm text-gray-900">{modelInfo.distance_metric}</dd>
                                    </div>
                                    <div className="sm:col-span-1">
                                        <dt className="text-sm font-medium text-gray-500">Confidence Threshold</dt>
                                        <dd className="mt-1 text-sm text-gray-900">{confidenceThreshold}</dd>
                                    </div>
                                </dl>
                            </div>
                        </div>

                        {/* Database statistics */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Database Statistics</h3>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-gray-50 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-gray-500 truncate">Total People</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-gray-900">{databaseStats.total_people || 0}</dd>
                                    </div>
                                    <div className="bg-blue-50 p-4 rounded-lg">
                                        <dt className="text-sm font-medium text-blue-500 truncate">Total Images</dt>
                                        <dd className="mt-1 text-3xl font-semibold text-blue-900">{databaseStats.total_images || 0}</dd>
                                    </div>
                                </div>

                                {databaseStats.people_details && Object.keys(databaseStats.people_details).length > 0 && (
                                    <div className="mt-6">
                                        <h4 className="text-sm font-medium text-gray-500 mb-2">People in Database</h4>
                                        <div className="space-y-2 max-h-60 overflow-y-auto">
                                            {Object.entries(databaseStats.people_details).map(([name, count]) => (
                                                <div key={name} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                                                    <span className="text-sm font-medium text-gray-900">{name}</span>
                                                    <div className="flex items-center space-x-2">
                                                        <span className="text-sm text-gray-500">{count} images</span>
                                                        <button
                                                            onClick={() => deletePerson(name)}
                                                            className="text-red-500 hover:text-red-700"
                                                            title="Delete person"
                                                        >
                                                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Attendance records */}
                        <div className="bg-white rounded-lg shadow overflow-hidden">
                            <div className="px-4 py-5 sm:px-6 border-b border-gray-200 flex justify-between items-center">
                                <h3 className="text-lg leading-6 font-medium text-gray-900">Recent Attendance</h3>
                                <button 
                                    onClick={clearAttendanceRecords}
                                    className="inline-flex items-center px-3 py-1 border border-transparent text-sm leading-4 font-medium rounded-md text-red-700 bg-red-100 hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                                >
                                    Clear
                                </button>
                            </div>
                            <div className="px-4 py-5 sm:p-6">
                                {attendanceRecords.length === 0 ? (
                                    <div className="text-center py-4">
                                        <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <h3 className="mt-2 text-sm font-medium text-gray-900">No attendance records</h3>
                                        <p className="mt-1 text-sm text-gray-500">No recognized faces yet.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4 max-h-96 overflow-y-auto">
                                        {attendanceRecords.map((record, index) => (
                                            <div key={index} className="p-4 rounded-lg border border-gray-200">
                                                <div className="flex justify-between items-start">
                                                    <span className="font-medium text-gray-900">{record.person_name}</span>
                                                    <span className="text-xs text-gray-500">
                                                        {new Date(record.timestamp).toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                                                    <div>
                                                        <span className="font-medium">Status:</span> {record.status}
                                                    </div>
                                                    <div>
                                                        <span className="font-medium">Confidence:</span> {record.confidence}%
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default FaceRecognitionApp;
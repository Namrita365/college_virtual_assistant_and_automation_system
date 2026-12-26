import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { Briefcase, FileUp, Mic, Award, FileText, ChevronRight, PlayCircle, RefreshCw, Star, ArrowRight, Upload, Plus, X, Video, Square, Bot, CheckCircle } from 'lucide-react';

const skillsSummary = ({ matched_skills, missing_skills }) =>
    `${matched_skills.length} of ${matched_skills.length + missing_skills.length} skills in the job description found in your resume`;

const SkillLists = ({ result }) => (
    <div className="space-y-4">
        {[
            { title: 'Matched Skills', skills: result.matched_skills, style: 'bg-green-50 text-green-700 border-green-100' },
            { title: 'Missing Skills', skills: result.missing_skills, style: 'bg-red-50 text-red-700 border-red-100' },
        ].filter(({ skills }) => skills.length > 0).map(({ title, skills, style }) => (
            <div key={title}>
                <p className="text-sm font-bold text-gray-700 mb-2">{title}</p>
                <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                        <span key={skill} className={`text-xs font-bold px-2.5 py-1 rounded-md border ${style}`}>{skill}</span>
                    ))}
                </div>
            </div>
        ))}
    </div>
);

const Placement = () => {
    const { user } = useContext(AuthContext);

    // Resume Matcher State
    const [resumeFile, setResumeFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState(false);
    const [drives, setDrives] = useState([]);
    const [matchResults, setMatchResults] = useState({});
    
    // Custom Matcher State
    const [customJobDesc, setCustomJobDesc] = useState('');
    const [customMatchResult, setCustomMatchResult] = useState(null);
    const [isCalculatingCustom, setIsCalculatingCustom] = useState(false);
    
    // Application Form State
    const [applyDrive, setApplyDrive] = useState(null);
    const [isApplying, setIsApplying] = useState(false);
    const [applyForm, setApplyForm] = useState({
        phone_number: '',
        education: '',
        skills: '',
        projects: ''
    });

    // AI Interview State
    const [configForm, setConfigForm] = useState({
        role_selected: '',
        experience_level: 'Student/Fresher',
        skills: '',
        interview_mode: 'Mixed',
        difficulty_level: 'Moderate'
    });
    const [activeSession, setActiveSession] = useState(null);
    const [isStartingInterview, setIsStartingInterview] = useState(false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [answerText, setAnswerText] = useState('');
    const [interviewHistory, setInterviewHistory] = useState([]);
    const [isSubmittingAnswer, setIsSubmittingAnswer] = useState(false);
    const [selectedReport, setSelectedReport] = useState(null);

    // AI Video/Voice State
    const [isCameraOn, setIsCameraOn] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const videoRef = React.useRef(null);
    const streamRef = React.useRef(null);
    const recognitionRef = React.useRef(null);

    // Staff Drive Creation State
    const [isAddDriveOpen, setIsAddDriveOpen] = useState(false);
    const [driveForm, setDriveForm] = useState({ company_name: '', role: '', package: '', eligibility: '', description: '', drive_date: '', registration_deadline: '' });
    const [isCreatingDrive, setIsCreatingDrive] = useState(false);

    // Staff Materials Management
    const [materials, setMaterials] = useState([]);
    const [isAddMaterialOpen, setIsAddMaterialOpen] = useState(false);
    const [materialForm, setMaterialForm] = useState({ company_name: '', role: '', description: '', pdf_or_link: '' });
    const [isCreatingMaterial, setIsCreatingMaterial] = useState(false);

    // Active Tab
    const [activeTab, setActiveTab] = useState('drives');

    useEffect(() => {
        fetchDrives();
        fetchMaterials();
        fetchInterviewHistory();
    }, []);

    const fetchDrives = async () => {
        try {
            const res = await api.get('placement/drives/');
            setDrives(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchMaterials = async () => {
        try {
            const res = await api.get('placement/materials/');
            setMaterials(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchInterviewHistory = async () => {
        try {
            // Only students have history
            if (user.role === 'Student') {
                const res = await api.get('placement/interview/history/');
                setInterviewHistory(res.data);
            }
        } catch (err) {
            console.error(err);
        }
    };

    // --- Resume Upload & Match ---
    const handleFileUpload = async (e) => {
        e.preventDefault();
        if (!resumeFile) return alert("Select a PDF file");

        setIsUploading(true);
        const formData = new FormData();
        formData.append('pdf_file', resumeFile);

        try {
            await api.post('placement/resume/upload/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadSuccess(true);
            setTimeout(() => setUploadSuccess(false), 3000);
        } catch (err) {
            console.error(err);
            alert("Upload failed");
        } finally {
            setIsUploading(false);
            setResumeFile(null);
        }
    };

    const checkMatch = async (driveId) => {
        try {
            const res = await api.post('placement/resume/match/', { drive_id: driveId });
            setMatchResults({ ...matchResults, [driveId]: res.data });
        } catch (err) {
            console.error(err);
            alert("Match failed. Ensure you have uploaded a resume.");
        }
    };

    const submitApplicationForm = async (e) => {
        e.preventDefault();
        if (!applyDrive) return;
        
        setIsApplying(true);
        try {
            await api.post('placement/drives/apply/', {
                drive: applyDrive.id,
                ...applyForm
            });
            alert("Application submitted successfully!");
            setApplyDrive(null);
            setApplyForm({ phone_number: '', education: '', skills: '', projects: '' });
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.detail || "Failed to apply. Please try again.");
            fetchDrives(); // Registration may have closed while the page was open
        } finally {
            setIsApplying(false);
        }
    };

    const handleCreateDrive = async (e) => {
        e.preventDefault();
        setIsCreatingDrive(true);
        try {
            await api.post('placement/drives/', {
                ...driveForm,
                registration_deadline: driveForm.registration_deadline ? new Date(driveForm.registration_deadline).toISOString() : null,
            });
            setIsAddDriveOpen(false);
            setDriveForm({ company_name: '', role: '', package: '', eligibility: '', description: '', drive_date: '', registration_deadline: '' });
            fetchDrives();
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.registration_deadline?.[0] || "Failed to create placement drive");
        } finally {
            setIsCreatingDrive(false);
        }
    };

    const handleCreateMaterial = async (e) => {
        e.preventDefault();
        setIsCreatingMaterial(true);
        try {
            await api.post('placement/materials/', materialForm);
            setIsAddMaterialOpen(false);
            setMaterialForm({ company_name: '', role: '', description: '', pdf_or_link: '' });
            fetchMaterials();
        } catch (err) {
            console.error(err);
            alert("Failed to upload material");
        } finally {
            setIsCreatingMaterial(false);
        }
    };

    // --- AI Video & Voice Interviewer Logic ---
    const startCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setIsCameraOn(true);
        } catch (err) {
            console.error("Camera access error:", err);
            alert("Could not access camera and microphone. Please check your browser permissions.");
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        setIsCameraOn(false);
    };

    const speakText = (text) => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.onstart = () => setIsSpeaking(true);
            utterance.onend = () => setIsSpeaking(false);
            window.speechSynthesis.speak(utterance);
        }
    };

    const startRecording = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            return alert("Your browser does not support Speech Recognition. Please use Chrome.");
        }
        
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        
        recognitionRef.current.onstart = () => setIsRecording(true);
        recognitionRef.current.onend = () => setIsRecording(false);
        recognitionRef.current.onerror = (e) => {
            console.error("Speech Recognition Error:", e);
            setIsRecording(false);
        };
        
        recognitionRef.current.onresult = (event) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript + ' ';
                }
            }
            if (finalTranscript) {
                setAnswerText(prev => (prev + ' ' + finalTranscript).trim());
            }
        };
        
        recognitionRef.current.start();
    };

    const stopRecording = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
    };

    // Auto-start camera when active session mounts/unmounts
    useEffect(() => {
        if (activeSession) {
            startCamera();
        } else {
            stopCamera();
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
            if (isRecording) stopRecording();
        }
        return () => {
            stopCamera();
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
            if (isRecording) stopRecording();
        };
    }, [activeSession]);

    // Auto-speak the question when the index changes
    useEffect(() => {
        if (activeSession && activeSession.questions && activeSession.questions[currentQuestionIndex]) {
            speakText(activeSession.questions[currentQuestionIndex].question_text);
        }
    }, [activeSession, currentQuestionIndex]);

    // --- AI Interviewer ---
    const startInterview = async (e) => {
        e.preventDefault();
        if (isStartingInterview) return;
        setIsStartingInterview(true);
        try {
            const res = await api.post('placement/interview/start/', configForm);
            setActiveSession(res.data);
            setCurrentQuestionIndex(0);
            setAnswerText('');
        } catch (err) {
            console.error(err);
            alert("Failed to start interview");
        } finally {
            setIsStartingInterview(false);
        }
    };

    const handleCustomMatch = async (e) => {
        e.preventDefault();
        setIsCalculatingCustom(true);
        try {
            const res = await api.post('placement/resume/custom-match/', { job_description: customJobDesc });
            setCustomMatchResult(res.data);
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.error || "Failed to calculate external match score.");
        } finally {
            setIsCalculatingCustom(false);
        }
    };

    const submitAnswer = async (e) => {
        e.preventDefault();
        if (!activeSession) return;

        setIsSubmittingAnswer(true);
        const question = activeSession.questions[currentQuestionIndex];

        try {
            const res = await api.post('placement/interview/submit/', {
                question_id: question.id,
                answer_text: answerText
            });

            if (res.data.session_complete) {
                alert("Interview Complete! Check history for results.");
                setActiveSession(null);
                fetchInterviewHistory();
            } else if (res.data.next_question) {
                setActiveSession(prev => ({
                    ...prev,
                    questions: [...prev.questions, res.data.next_question]
                }));
                setCurrentQuestionIndex(curr => curr + 1);
                setAnswerText('');
            }
        } catch (err) {
            console.error(err);
            alert("Failed to submit answer");
        } finally {
            setIsSubmittingAnswer(false);
        }
    };

    const renderTabs = () => (
        <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-x-auto hide-scrollbar">
            <button
                onClick={() => setActiveTab('drives')}
                className={`flex-1 min-w-[150px] py-3 px-4 text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'drives' ? 'bg-blue-50 text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
            >
                <Briefcase size={18} /> Placement Drives
            </button>
            <button
                onClick={() => setActiveTab('materials')}
                className={`flex-1 min-w-[150px] py-3 px-4 text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'materials' ? 'bg-green-50 text-green-700 shadow-sm' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
            >
                <FileText size={18} /> Study Materials
            </button>
            {user.role === 'Student' && (
                <>
                    <button
                        onClick={() => setActiveTab('custom_match')}
                        className={`flex-1 min-w-[150px] py-3 px-4 text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'custom_match' ? 'bg-amber-50 text-amber-700 shadow-sm' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
                    >
                        <Star size={18} /> Resume Evaluator
                    </button>
                    <button
                        onClick={() => setActiveTab('ai')}
                        className={`flex-1 min-w-[150px] py-3 px-4 text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'ai' ? 'bg-purple-50 text-purple-700 shadow-sm' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
                    >
                        <Mic size={18} /> AI Interviewer
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex-1 min-w-[150px] py-3 px-4 text-sm font-medium rounded-xl transition-all flex items-center justify-center gap-2 ${activeTab === 'history' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
                    >
                        <Award size={18} /> Interview History
                    </button>
                </>
            )}
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <Briefcase className="text-blue-500" size={32} />
                        Placement Prep
                    </h1>
                    <p className="text-gray-500 mt-1">Supercharge your career with AI.</p>
                </div>
                {user.role === 'Staff' && activeTab === 'drives' && (
                    <button
                        onClick={() => setIsAddDriveOpen(true)}
                        className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        <Plus size={20} /> Add New Drive
                    </button>
                )}
                {user.role === 'Staff' && activeTab === 'materials' && (
                    <button
                        onClick={() => setIsAddMaterialOpen(true)}
                        className="flex items-center gap-2 bg-green-600 text-white px-5 py-2.5 rounded-xl hover:bg-green-700 transition-colors shadow-sm"
                    >
                        <Plus size={20} /> Upload Material
                    </button>
                )}
            </div>

            {renderTabs()}

            {/* TAB: PLACEMENT DRIVES */}
            {activeTab === 'drives' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 mb-6">Upcoming Drives</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {drives.map(drive => (
                                <div key={drive.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all flex flex-col group">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{drive.company_name}</h3>
                                            <p className="text-sm font-medium text-blue-600 bg-blue-50 inline-block px-2.5 py-1 rounded-md mt-2">{drive.role}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-lg font-bold text-gray-900">{drive.package}</p>
                                            <p className="text-xs text-gray-500 uppercase tracking-wider mt-1">{new Date(drive.drive_date).toLocaleDateString()}</p>
                                            {drive.registration_deadline && (
                                                <p className="text-xs text-gray-500 mt-1">Register by: {new Date(drive.registration_deadline).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                                            )}
                                            {drive.registration_closed && user.role !== 'Student' && (
                                                <p className="text-xs font-semibold text-gray-500 mt-1">Registration Closed</p>
                                            )}
                                        </div>
                                    </div>

                                    <p className="text-sm text-gray-600 line-clamp-2 mb-4 flex-1">{drive.description}</p>

                                    {user.role === 'Student' && (
                                        <div className="pt-4 border-t border-gray-100 mt-auto flex flex-col gap-3">
                                            {matchResults[drive.id] ? (
                                                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                                                    {matchResults[drive.id].match_percentage === null ? (
                                                        <p className="text-sm text-gray-600">This drive doesn't list any skills we recognise, so there is no score.</p>
                                                    ) : (
                                                        <>
                                                            <div className="flex justify-between items-center mb-2">
                                                                <span className="text-sm font-bold text-gray-700">Skills Match</span>
                                                                <span className={`text-sm font-bold ${matchResults[drive.id].match_percentage > 70 ? 'text-green-600' : 'text-amber-500'}`}>
                                                                    {matchResults[drive.id].match_percentage}%
                                                                </span>
                                                            </div>
                                                            <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                                                                <div className={`h-2 rounded-full ${matchResults[drive.id].match_percentage > 70 ? 'bg-green-500' : 'bg-amber-400'}`} style={{ width: `${matchResults[drive.id].match_percentage}%` }}></div>
                                                            </div>
                                                            <p className="text-xs text-gray-500 mb-4">{skillsSummary(matchResults[drive.id])}</p>
                                                            <SkillLists result={matchResults[drive.id]} />
                                                        </>
                                                    )}
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => checkMatch(drive.id)}
                                                    className="w-full py-2.5 bg-blue-50 text-blue-700 font-medium text-sm rounded-xl hover:bg-blue-100 transition-colors flex justify-center items-center gap-2"
                                                >
                                                    <RefreshCw size={16} /> Calculate Match Score
                                                </button>
                                            )}

                                            <button
                                                onClick={() => setApplyDrive(drive)}
                                                disabled={drive.registration_closed}
                                                className="w-full py-2.5 bg-gray-900 text-white font-medium text-sm rounded-xl hover:bg-gray-800 transition-colors shadow-sm disabled:bg-gray-100 disabled:text-gray-500 disabled:shadow-none disabled:cursor-not-allowed"
                                            >
                                                {drive.registration_closed ? 'Registration Closed' : 'Apply Now'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: PLACEMENT MATERIALS */}
            {activeTab === 'materials' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Preparation & Study Materials</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {materials.length === 0 ? (
                            <div className="col-span-full p-12 text-center flex flex-col items-center bg-white rounded-2xl border border-gray-100 shadow-sm">
                                <FileText size={48} className="text-gray-300 mb-4" />
                                <h3 className="text-lg font-medium text-gray-900">No materials available</h3>
                                <p className="text-gray-500 mt-1">Staff hasn't uploaded any study materials yet.</p>
                            </div>
                        ) : (
                            materials.map(mat => (
                                <div key={mat.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-all flex flex-col">
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
                                                <FileText className="text-green-600" size={20} />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold text-gray-900">{mat.company_name}</h3>
                                                <p className="text-xs font-semibold text-green-600 uppercase tracking-wider">{mat.role}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <p className="text-sm text-gray-600 mb-4 flex-1 whitespace-pre-wrap">{mat.description}</p>
                                    <div className="pt-4 border-t border-gray-100 mt-auto">
                                        <a
                                            href={mat.pdf_or_link.startsWith('http') ? mat.pdf_or_link : `https://${mat.pdf_or_link}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="w-full flex justify-center items-center gap-2 py-2.5 bg-green-50 text-green-700 font-medium text-sm rounded-xl hover:bg-green-100 transition-colors"
                                        >
                                            View Resource <ArrowRight size={16} />
                                        </a>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* CREATE DRIVE MODAL (STAFF ONLY) */}
            {isAddDriveOpen && user.role === 'Staff' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50 shrink-0">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><Briefcase size={20} /> Add Placement Drive</h2>
                            <button onClick={() => setIsAddDriveOpen(false)} className="text-gray-400 hover:text-gray-900 transition-colors">
                                <X size={24} />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <form onSubmit={handleCreateDrive} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
                                        <input type="text" required value={driveForm.company_name} onChange={e => setDriveForm({ ...driveForm, company_name: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border" placeholder="e.g. Google" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Role / Job Title</label>
                                        <input type="text" required value={driveForm.role} onChange={e => setDriveForm({ ...driveForm, role: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border" placeholder="e.g. Software Engineer" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Package (CTC)</label>
                                        <input type="text" required value={driveForm.package} onChange={e => setDriveForm({ ...driveForm, package: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border" placeholder="e.g. 15 LPA" />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Drive Date</label>
                                        <input type="date" required value={driveForm.drive_date} onChange={e => setDriveForm({ ...driveForm, drive_date: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border" />
                                    </div>
                                    <div className="col-span-full">
                                        <label htmlFor="drive-registration-deadline" className="block text-sm font-medium text-gray-700 mb-1">Registration Deadline (Optional)</label>
                                        <input id="drive-registration-deadline" type="datetime-local" value={driveForm.registration_deadline} onChange={e => setDriveForm({ ...driveForm, registration_deadline: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border" />
                                        <p className="text-xs text-gray-500 mt-1">If left blank, registration closes after the drive date.</p>
                                    </div>
                                    <div className="col-span-full">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Eligibility Criteria</label>
                                        <input type="text" required value={driveForm.eligibility} onChange={e => setDriveForm({ ...driveForm, eligibility: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border" placeholder="e.g. B.Tech CS, > 8.0 CGPA" />
                                    </div>
                                    <div className="col-span-full">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Job Description</label>
                                        <textarea required rows="4" value={driveForm.description} onChange={e => setDriveForm({ ...driveForm, description: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border" placeholder="Detailed responsibilities and requirements..." />
                                    </div>
                                </div>
                                <div className="pt-4 flex justify-end">
                                    <button type="submit" disabled={isCreatingDrive} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50">
                                        {isCreatingDrive ? 'Adding Drive...' : 'Add Placement Drive'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* CREATE MATERIAL MODAL (STAFF ONLY) */}
            {isAddMaterialOpen && user.role === 'Staff' && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50 shrink-0">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><FileText size={20} /> Upload Study Material</h2>
                            <button onClick={() => setIsAddMaterialOpen(false)} className="text-gray-400 hover:text-gray-900 transition-colors">
                                <X size={24} />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <form onSubmit={handleCreateMaterial} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Company / Topic</label>
                                    <input type="text" required value={materialForm.company_name} onChange={e => setMaterialForm({ ...materialForm, company_name: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-green-500 focus:border-green-500 py-2.5 px-3 border" placeholder="e.g. Amazon, Google, etc." />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Role Type</label>
                                    <input type="text" required value={materialForm.role} onChange={e => setMaterialForm({ ...materialForm, role: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-green-500 focus:border-green-500 py-2.5 px-3 border" placeholder="e.g. SDE, Data Analyst..." />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Link to Material (Drive/PDF/Site)</label>
                                    <input type="url" required value={materialForm.pdf_or_link} onChange={e => setMaterialForm({ ...materialForm, pdf_or_link: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-green-500 focus:border-green-500 py-2.5 px-3 border" placeholder="https://..." />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Details & Context</label>
                                    <textarea required rows="3" value={materialForm.description} onChange={e => setMaterialForm({ ...materialForm, description: e.target.value })} className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-green-500 focus:border-green-500 py-2.5 px-3 border" placeholder="Previous year questions, syllabus..." />
                                </div>
                                <div className="pt-4 flex justify-end">
                                    <button type="submit" disabled={isCreatingMaterial} className="bg-green-600 text-white px-6 py-2.5 rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50">
                                        {isCreatingMaterial ? 'Uploading...' : 'Publish Material'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: EXTERNAL JOB MATCHER */}
            {activeTab === 'custom_match' && user.role === 'Student' && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-4xl mx-auto">
                    
                    {/* Step 1: Upload Resume (Migrated) */}
                    <div className="bg-gradient-to-r from-amber-500 to-orange-600 rounded-3xl p-8 text-white shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white opacity-10 blur-3xl"></div>

                        <h2 className="text-2xl font-bold mb-2 relative z-10 flex items-center gap-2">Step 1: Upload Your Target Resume</h2>
                        <p className="text-orange-100 mb-6 max-w-2xl relative z-10">Ensure the system has your latest resume PDF so it can accurately calculate your match score against external jobs.</p>

                        <form onSubmit={handleFileUpload} className="flex flex-col sm:flex-row gap-4 items-center relative z-10 bg-white/10 p-2 rounded-2xl backdrop-blur-md border border-white/20 w-fit">
                            <label className="flex items-center gap-2 px-4 py-2 cursor-pointer text-white hover:text-orange-200 transition-colors">
                                <Upload size={20} />
                                <span className="text-sm font-medium">{resumeFile ? resumeFile.name : 'Choose PDF'}</span>
                                <input
                                    type="file" accept=".pdf" className="hidden"
                                    onChange={(e) => setResumeFile(e.target.files[0])}
                                />
                            </label>
                            <button
                                type="submit" disabled={isUploading}
                                className="bg-white text-orange-700 font-bold px-6 py-2.5 rounded-xl hover:bg-orange-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm w-full sm:w-auto"
                            >
                                {isUploading ? 'Analyzing...' : 'Upload & Parse'}
                            </button>
                            {uploadSuccess && <span className="text-green-300 text-sm font-medium px-4 flex items-center gap-1"><CheckCircle size={16} /> Saved!</span>}
                        </form>
                    </div>

                    {/* Step 2: Custom Match Scanner */}
                    <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
                        <div className="flex items-center gap-4 mb-8 border-b border-gray-100 pb-6">
                            <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center shrink-0">
                                <Star className="text-amber-500" size={28} />
                            </div>
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">Step 2: Resume Evaluator</h2>
                                <p className="text-gray-500 mt-1">Found a job on LinkedIn or Indeed? Paste the description here to see how many of its skills are in your resume.</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div>
                                <form onSubmit={handleCustomMatch} className="space-y-4">
                                    <label className="block text-sm font-bold text-gray-700">Paste Job Description</label>
                                    <textarea
                                        required
                                        rows="10"
                                        value={customJobDesc}
                                        onChange={(e) => setCustomJobDesc(e.target.value)}
                                        placeholder="Paste the full duties, requirements, and skillset here..."
                                        className="w-full border-gray-200 rounded-2xl shadow-inner focus:ring-amber-500 focus:border-amber-500 p-4 resize-none transition-all outline-none text-gray-700 bg-gray-50/50"
                                    />
                                    <button
                                        type="submit"
                                        disabled={isCalculatingCustom || !customJobDesc.trim()}
                                        className="w-full bg-amber-500 text-white font-bold px-6 py-4 rounded-xl hover:bg-amber-600 transition-colors disabled:opacity-50 shadow-md hover:shadow-lg flex justify-center items-center gap-2"
                                    >
                                        {isCalculatingCustom ? 'Analyzing...' : 'Scan & Calculate Match'}
                                        <Bot size={20} />
                                    </button>
                                </form>
                            </div>
                            <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 flex flex-col items-center justify-center text-center">
                                {customMatchResult ? (
                                    <div className="animate-in zoom-in-95 duration-300 w-full">
                                        <h3 className="text-lg font-bold text-gray-900 mb-6">Skills Match</h3>

                                        {customMatchResult.match_percentage === null ? (
                                            <p className="text-sm text-gray-600">We couldn't find any skills we recognise in this job description, so there is no score. Try pasting the full requirements section.</p>
                                        ) : (
                                            <>
                                                <div className="relative w-40 h-40 mx-auto mb-6 flex items-center justify-center">
                                                    <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                                                        <circle cx="80" cy="80" r="70" className="text-gray-200 stroke-current" strokeWidth="12" fill="none" />
                                                        <circle cx="80" cy="80" r="70" className={`${customMatchResult.match_percentage > 70 ? 'text-green-500' : customMatchResult.match_percentage > 40 ? 'text-amber-500' : 'text-red-500'} stroke-current transition-all duration-1000 ease-out`} strokeWidth="12" fill="none" strokeDasharray={`${customMatchResult.match_percentage * 4.4} 440`} strokeLinecap="round" />
                                                    </svg>
                                                    <div className="text-4xl font-extrabold text-gray-900">{customMatchResult.match_percentage}%</div>
                                                </div>
                                                <p className="text-sm text-gray-600">{skillsSummary(customMatchResult)}</p>
                                                <div className="text-left w-full mt-8">
                                                    <SkillLists result={customMatchResult} />
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-gray-400 p-8">
                                        <Star size={48} className="mx-auto mb-4 opacity-20" />
                                        <p className="font-medium text-gray-500">Paste a job description and calculate to see your results.</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB: AI INTERVIEWER */}
            {activeTab === 'ai' && user.role === 'Student' && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {!activeSession ? (
                        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 text-center max-w-2xl mx-auto">
                            <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Mic size={40} className="text-purple-600" />
                            </div>
                            <h2 className="text-3xl font-bold text-gray-900 mb-4">AI Mock Interview</h2>
                            <p className="text-gray-500 mb-8 leading-relaxed">Practice with our advanced AI. Select a role, and we'll generate technical questions tailored to your target position. You'll receive instant feedback and scoring.</p>

                            <form onSubmit={startInterview} className="max-w-2xl mx-auto space-y-5 text-left bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="col-span-full">
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Target Role <span className="text-red-500">*</span></label>
                                        <input
                                            type="text" required
                                            value={configForm.role_selected} onChange={(e) => setConfigForm({ ...configForm, role_selected: e.target.value })}
                                            placeholder="E.g. Frontend Developer, Data Scientist..."
                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:ring-purple-500 focus:border-purple-500 transition-all text-gray-900 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Experience Level</label>
                                        <select
                                            value={configForm.experience_level} onChange={(e) => setConfigForm({ ...configForm, experience_level: e.target.value })}
                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:ring-purple-500 focus:border-purple-500 transition-all text-gray-900 outline-none bg-white"
                                        >
                                            <option>Student/Fresher</option>
                                            <option>0-1 Years</option>
                                            <option>1-3 Years</option>
                                            <option>3-5 Years</option>
                                            <option>5+ Years</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Interview Mode</label>
                                        <select
                                            value={configForm.interview_mode} onChange={(e) => setConfigForm({ ...configForm, interview_mode: e.target.value })}
                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:ring-purple-500 focus:border-purple-500 transition-all text-gray-900 outline-none bg-white"
                                        >
                                            <option>Mixed</option>
                                            <option>Technical</option>
                                            <option>HR</option>
                                            <option>Behavioral</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-1">
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Difficulty</label>
                                        <select
                                            value={configForm.difficulty_level} onChange={(e) => setConfigForm({ ...configForm, difficulty_level: e.target.value })}
                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:ring-purple-500 focus:border-purple-500 transition-all text-gray-900 outline-none bg-white"
                                        >
                                            <option>Easy</option>
                                            <option>Moderate</option>
                                            <option>Hard</option>
                                        </select>
                                    </div>
                                    <div className="col-span-full">
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Key Skills (Optional)</label>
                                        <input
                                            type="text"
                                            value={configForm.skills} onChange={(e) => setConfigForm({ ...configForm, skills: e.target.value })}
                                            placeholder="e.g. React, Python, Machine Learning (Leave blank to use Resume skills)"
                                            className="w-full px-4 py-3 rounded-xl border border-gray-200 shadow-sm focus:ring-purple-500 focus:border-purple-500 transition-all text-gray-900 outline-none"
                                        />
                                    </div>
                                </div>
                                <div className="pt-4 text-center">
                                    <button type="submit" disabled={isStartingInterview} className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3.5 rounded-full font-medium transition-colors inline-flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed">
                                        {isStartingInterview ? 'Starting...' : 'Start Mock Interview'} <PlayCircle size={20} />
                                    </button>
                                </div>
                            </form>
                        </div>
                    ) : (
                        <div className="max-w-5xl mx-auto">
                            <div className="flex justify-between items-center mb-6">
                                <div className="flex items-center gap-3">
                                    <span className="bg-purple-100 text-purple-800 text-sm font-bold px-4 py-1.5 rounded-full border border-purple-200">
                                        Role: {activeSession.role_selected}
                                    </span>
                                    <span className="text-sm font-medium text-gray-500 bg-white px-4 py-1.5 rounded-full shadow-sm border border-gray-100">
                                        Question {currentQuestionIndex + 1} of {activeSession.total_questions}
                                    </span>
                                </div>
                                <button 
                                    onClick={() => {
                                        if (window.confirm("Are you sure you want to end the interview? Your progress will only be saved up to the last submitted question.")) {
                                            setActiveSession(null);
                                            fetchInterviewHistory();
                                        }
                                    }}
                                    className="bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 px-4 py-1.5 rounded-full text-sm font-bold transition-colors flex items-center gap-2"
                                >
                                    <X size={16} /> End Interview
                                </button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                                {/* Left Column: Local Video Feed & Controls */}
                                <div className="lg:col-span-2 bg-gray-900 rounded-3xl overflow-hidden shadow-xl relative aspect-[4/3] lg:aspect-auto flex flex-col min-h-[300px]">
                                    <video 
                                        ref={videoRef} 
                                        autoPlay 
                                        muted 
                                        playsInline 
                                        className={`absolute inset-0 w-full h-full object-cover -scale-x-100 ${isCameraOn ? 'block' : 'hidden'}`}
                                    />
                                    {!isCameraOn && (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 bg-gray-800">
                                            <Video size={48} className="mb-4 opacity-50" />
                                            <p className="text-sm">Camera is off</p>
                                        </div>
                                    )}
                                    
                                    {/* Overlay recording indicator */}
                                    {isRecording && (
                                        <div className="absolute top-4 right-4 bg-red-500/90 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-2 animate-pulse shadow-md z-10">
                                            <div className="w-2 h-2 bg-white rounded-full"></div> Recording
                                        </div>
                                    )}
                                    
                                    {/* Bottom Overlay Controls */}
                                    <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-gray-900/90 to-transparent flex justify-center items-end z-10 h-32">
                                        <button
                                            type="button"
                                            onClick={isRecording ? stopRecording : startRecording}
                                            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-2xl backdrop-blur-md border ${isRecording ? 'bg-red-500 text-white hover:bg-red-600 border-red-400' : 'bg-white/20 text-white hover:bg-white/30 border-white/40'}`}
                                            title={isRecording ? "Stop Recording" : "Start Answering (Mic)"}
                                        >
                                            {isRecording ? <Square size={24} className="fill-current" /> : <Mic size={28} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Right Column: Question Panel & Form */}
                                <div className="lg:col-span-3 flex flex-col">
                                    <div className="bg-white rounded-3xl p-6 md:p-8 shadow-md border border-gray-100 flex-1 flex flex-col h-full">
                                        
                                        <div className="flex items-start gap-4 mb-8">
                                            <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 ${isSpeaking ? 'bg-purple-600 scale-110 shadow-purple-200' : 'bg-gradient-to-br from-purple-500 to-indigo-600'}`}>
                                                <Bot size={28} className="text-white" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3 mb-1">
                                                    <p className="text-sm font-bold text-purple-600 tracking-wide uppercase">
                                                        AI Interviewer
                                                    </p>
                                                    {isSpeaking && (
                                                        <span className="flex gap-1 items-center">
                                                            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce"></span>
                                                            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                                                            <span className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="text-xl md:text-2xl font-semibold text-gray-900 leading-snug">
                                                    {activeSession.questions[currentQuestionIndex].question_text}
                                                </h3>
                                            </div>
                                        </div>

                                        <form onSubmit={submitAnswer} className="flex-1 flex flex-col">
                                            <label className="text-sm font-semibold text-gray-700 mb-2 flex justify-between items-center">
                                                <span>Your Answer Transcript</span>
                                                <span className="text-xs font-normal text-gray-400">(Click Mic to Dictate or Type)</span>
                                            </label>
                                            <textarea
                                                required 
                                                value={answerText} onChange={(e) => setAnswerText(e.target.value)}
                                                placeholder="Push the microphone button to start answering..."
                                                className="w-full flex-1 border border-gray-200 rounded-2xl shadow-inner focus:ring-purple-500 focus:border-purple-500 p-5 bg-gray-50 resize-none outline-none transition-all text-gray-800 text-lg leading-relaxed min-h-[160px]"
                                            />
                                            <div className="flex justify-end mt-6">
                                                <button
                                                    type="submit" disabled={isSubmittingAnswer || isRecording}
                                                    className="bg-gray-900 text-white px-8 py-3.5 rounded-xl text-lg font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                                                >
                                                    {isSubmittingAnswer ? 'Evaluating...' : 'Submit Answer'}
                                                    <ArrowRight size={20} />
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB: INTERVIEW HISTORY */}
            {activeTab === 'history' && user.role === 'Student' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {interviewHistory.length === 0 ? (
                        <div className="col-span-full p-12 text-center flex flex-col items-center bg-white rounded-2xl border border-gray-100 shadow-sm">
                            <Award size={48} className="text-gray-300 mb-4" />
                            <h3 className="text-lg font-medium text-gray-900">No history yet</h3>
                            <p className="text-gray-500 mt-1">Complete an AI interview to see your scores here.</p>
                        </div>
                    ) : (
                        interviewHistory.map(session => (
                            <div key={session.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col hover:border-purple-200 transition-colors">
                                <div className="flex justify-between items-start mb-4">
                                    <h3 className="font-bold text-gray-900 text-lg">{session.role_selected}</h3>
                                    <span className="bg-purple-100 text-purple-700 font-bold text-lg px-3 pl-2.5 py-1 rounded-xl flex items-center gap-1">
                                        {session.total_score ? session.total_score.toFixed(1) : '-'} <span className="text-xs font-medium text-purple-400">/ 10</span>
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 uppercase tracking-wider mb-4 border-b border-gray-100 pb-4">
                                    {new Date(session.created_at).toLocaleDateString()}
                                </p>
                                <div className="flex-1 space-y-4">
                                    {session.questions.slice(0, 2).map((q, i) => ( // Preview first 2 queries
                                        <div key={i} className="bg-gray-50 rounded-xl p-3">
                                            <p className="text-xs font-semibold text-gray-700 line-clamp-1 mb-1 border-b border-gray-200 pb-1">Q: {q.question_text}</p>
                                            {q.response ? (
                                                <div>
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="text-xs text-green-700 font-semibold bg-green-100 px-2 py-0.5 rounded-md">Score: {q.response.score}</span>
                                                    </div>
                                                    <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">{q.response.feedback}</p>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-amber-600 italic">Not answered</span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                {session.questions.length > 2 && (
                                    <button 
                                        onClick={() => setSelectedReport(session)}
                                        className="mt-4 w-full text-center text-sm font-medium text-purple-600 hover:text-purple-800 transition-colors py-2"
                                    >
                                        View Full Report
                                    </button>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}
            {applyDrive && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-3xl p-8 w-full max-w-lg shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-900">Application Form</h2>
                            <button onClick={() => setApplyDrive(null)} className="text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
                            <p className="text-sm text-blue-800 font-medium">You are applying for <strong>{applyDrive.role}</strong> at <strong>{applyDrive.company_name}</strong>.</p>
                            <p className="text-xs text-blue-600 mt-2 font-medium bg-blue-100/50 inline-block px-2 py-1 rounded">Make sure you have uploaded your latest resume in the profile section before submitting.</p>
                        </div>

                        <form onSubmit={submitApplicationForm} className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="col-span-1">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
                                    <input type="text" readOnly value={user.name || ''} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed outline-none text-sm" />
                                </div>
                                <div className="col-span-1">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
                                    <input type="email" readOnly value={user.email || ''} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed outline-none text-sm" />
                                </div>
                                <div className="col-span-full">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number <span className="text-red-500">*</span></label>
                                    <input type="tel" required value={applyForm.phone_number} onChange={(e) => setApplyForm({...applyForm, phone_number: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 outline-none focus:ring-blue-500 focus:border-blue-500 text-sm transition-all shadow-sm" placeholder="Enter active phone number" />
                                </div>
                                <div className="col-span-full">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Educational Details <span className="text-red-500">*</span></label>
                                    <textarea required value={applyForm.education} onChange={(e) => setApplyForm({...applyForm, education: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 outline-none focus:ring-blue-500 focus:border-blue-500 resize-none h-20 text-sm transition-all shadow-sm" placeholder="Degree, Branch, CGPA, Graduation Year"></textarea>
                                </div>
                                <div className="col-span-full">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Key Skills <span className="text-red-500">*</span></label>
                                    <input type="text" required value={applyForm.skills} onChange={(e) => setApplyForm({...applyForm, skills: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 outline-none focus:ring-blue-500 focus:border-blue-500 text-sm transition-all shadow-sm" placeholder="E.g. JavaScript, React, Python" />
                                </div>
                                <div className="col-span-full">
                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Projects & Internships</label>
                                    <textarea value={applyForm.projects} onChange={(e) => setApplyForm({...applyForm, projects: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 outline-none focus:ring-blue-500 focus:border-blue-500 resize-none h-20 text-sm transition-all shadow-sm" placeholder="Briefly detail relevant projects or internships"></textarea>
                                </div>
                            </div>
                            
                            <div className="pt-4 flex gap-3 mt-4 border-t border-gray-100 pb-2">
                                <button type="button" onClick={() => setApplyDrive(null)} className="flex-1 py-3.5 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors shadow-sm">
                                    Cancel
                                </button>
                                <button type="submit" disabled={isApplying} className="flex-1 py-3.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 disabled:opacity-50 flex items-center justify-center gap-2">
                                    {isApplying ? 'Applying...' : 'Submit Application'} <ArrowRight size={18} />
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* FULL REPORT MODAL */}
            {selectedReport && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-3xl p-8 w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center mb-6 shrink-0 border-b border-gray-100 pb-4">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900">{selectedReport.role_selected} Interview Report</h2>
                                <p className="text-sm text-gray-500 mt-1">{new Date(selectedReport.created_at).toLocaleString()}</p>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className="bg-purple-100 text-purple-700 font-bold text-xl px-4 py-2 rounded-xl flex items-center gap-1 shadow-sm">
                                    {selectedReport.total_score ? selectedReport.total_score.toFixed(1) : '-'} <span className="text-sm font-medium text-purple-400">/ 10</span>
                                </span>
                                <button onClick={() => setSelectedReport(null)} className="text-gray-400 hover:text-red-500 bg-gray-100 p-2.5 rounded-full transition-colors hover:bg-red-50">
                                    <X size={20} />
                                </button>
                            </div>
                        </div>

                        <div className="overflow-y-auto pr-2 custom-scrollbar flex-1 space-y-6">
                            {selectedReport.questions.map((q, i) => (
                                <div key={q.id || i} className="bg-gray-50 rounded-2xl p-5 border border-gray-100 shadow-sm">
                                    <p className="font-bold text-gray-800 mb-3 border-b border-gray-200 pb-3 flex gap-2">
                                        <span className="text-purple-600">Q{i + 1}:</span> {q.question_text}
                                    </p>
                                    
                                    {q.response ? (
                                        <div className="space-y-4">
                                            <div>
                                                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">Your Answer</span>
                                                <p className="text-gray-600 bg-white p-3 rounded-xl border border-gray-100 italic">"{q.response.transcript || 'No transcript available.'}"</p>
                                            </div>
                                            <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-gray-100">
                                                <div>
                                                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block mb-1">AI Feedback</span>
                                                    <p className="text-gray-700 text-sm">{q.response.feedback}</p>
                                                </div>
                                                <div className="ml-4 shrink-0 text-center">
                                                    <span className="block text-2xl font-black text-green-600">{q.response.score}</span>
                                                    <span className="text-[10px] uppercase font-bold text-green-700">points</span>
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-amber-50 text-amber-600 p-4 rounded-xl border border-amber-100 flex items-center justify-center font-medium italic">
                                            This question was not answered.
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Placement;

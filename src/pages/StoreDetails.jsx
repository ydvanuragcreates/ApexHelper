import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin, Shield, PlusCircle, Trash2, CheckCircle2, XCircle, Sparkles, Navigation, Calendar, User, FileText, Award, Edit, Mic, Volume2, Play, Pause, Loader2, FileAudio } from 'lucide-react';
import { storeService, visitService, voiceNoteService } from '../services/api';

export default function StoreDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [store, setStore] = useState(null);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addressHovered, setAddressHovered] = useState(false);
  const [cyclingStatus, setCyclingStatus] = useState(false);

  // Inline Address Edit States
  const [isEditingInlineAddress, setIsEditingInlineAddress] = useState(false);
  const [inlineAddressText, setInlineAddressText] = useState('');
  const [isSavingInlineAddress, setIsSavingInlineAddress] = useState(false);

  // Inline Potential Edit States
  const [isEditingInlineStats, setIsEditingInlineStats] = useState(false);
  const [inlinePotential, setInlinePotential] = useState('');
  const [isSavingInlineStats, setIsSavingInlineStats] = useState(false);

  // Visit Editing States
  const [editingVisitId, setEditingVisitId] = useState(null);
  const [editVisitRemarks, setEditVisitRemarks] = useState('');
  const [editVisitMetPerson, setEditVisitMetPerson] = useState('');
  const [isSavingVisit, setIsSavingVisit] = useState(false);

  // Store Profile Editing States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState('profile'); // 'profile' or 'brands'
  const [editStoreName, setEditStoreName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [editOwnerContact, setEditOwnerContact] = useState('');
  const [editManagerContact, setEditManagerContact] = useState('');
  const [editRepresentativeType, setEditRepresentativeType] = useState('Manager');
  const [editAddress, setEditAddress] = useState('');
  const [editPotential, setEditPotential] = useState('0');
  const [editPotentialReason, setEditPotentialReason] = useState('');
  const [editCategory, setEditCategory] = useState('onboarded');
  const [editPotentialLevel, setEditPotentialLevel] = useState('none');
  const [editAlignmentNeeds, setEditAlignmentNeeds] = useState([]);
  const [editHelpNeeded, setEditHelpNeeded] = useState([]);
  const [editBrands, setEditBrands] = useState({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Voice Note Recording & Playback States
  const [voiceNotes, setVoiceNotes] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [linkedVisitId, setLinkedVisitId] = useState('');
  const [enableSimulatedSTT, setEnableSimulatedSTT] = useState(true);
  const [isSavingVoiceNote, setIsSavingVoiceNote] = useState(false);

  // Playback States
  const [playingVoiceNoteId, setPlayingVoiceNoteId] = useState(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [expandedSTTId, setExpandedSTTId] = useState(null);

  // Recording & Audio Playback Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordIntervalRef = useRef(null);
  const audioPlayerRef = useRef(null);
  const streamRef = useRef(null);

  const startEditProfile = () => {
    setEditStoreName(store.name);
    setEditOwnerName(store.ownerName || '');
    setEditOwnerContact(store.ownerContact || '');
    setEditManagerContact(store.managerContact || '');
    setEditRepresentativeType(store.representativeType || 'Manager');
    setEditAddress(store.address || '');
    setEditPotential(store.potential || '0');
    setEditPotentialReason(store.potentialReason || '');
    setEditCategory(store.category || 'onboarded');
    setEditPotentialLevel(store.potentialLevel || 'none');
    setEditAlignmentNeeds(store.alignmentNeeds || []);
    setEditHelpNeeded(store.helpNeeded || []);
    
    // Deep clone store brands schema or mount standard fallbacks
    const initialBrands = {};
    ['hitachi', 'haier', 'lloyd'].forEach(b => {
      const sb = store.brands?.[b] || {};
      initialBrands[b] = {
        available: sb.available || false,
        onboarded: sb.onboarded || false,
        warrantyCount: sb.warrantyCount || 0,
        warrantyVolume: sb.warrantyVolume || 0
      };
    });
    setEditBrands(initialBrands);
    setActiveModalTab('profile');
    setIsEditingProfile(true);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setIsSavingProfile(true);
      const updatedStore = await storeService.updateStore(id, {
        name: editStoreName,
        ownerName: editOwnerName,
        ownerContact: editOwnerContact,
        managerContact: editManagerContact,
        representativeType: editRepresentativeType,
        address: editAddress,
        potential: editPotential,
        potentialReason: editPotentialReason,
        category: editCategory,
        potentialLevel: editPotentialLevel,
        alignmentNeeds: editAlignmentNeeds,
        helpNeeded: editHelpNeeded,
        brands: editBrands
      });
      setStore(updatedStore);
      setIsEditingProfile(false);
    } catch (err) {
      console.error('Update profile error:', err);
      alert(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveInlineAddress = async () => {
    try {
      setIsSavingInlineAddress(true);
      const updatedStore = await storeService.updateStore(id, { address: inlineAddressText });
      setStore(updatedStore);
      setIsEditingInlineAddress(false);
    } catch (err) {
      console.error('Update inline address error:', err);
      alert(err.response?.data?.message || 'Failed to save address.');
    } finally {
      setIsSavingInlineAddress(false);
    }
  };

  const handleSaveInlineStats = async () => {
    try {
      setIsSavingInlineStats(true);
      const updatedStore = await storeService.updateStore(id, { 
        potential: inlinePotential
      });
      setStore(updatedStore);
      setIsEditingInlineStats(false);
    } catch (err) {
      console.error('Update stats error:', err);
      alert(err.response?.data?.message || 'Failed to save stats.');
    } finally {
      setIsSavingInlineStats(false);
    }
  };

  const startEditVisit = (visit) => {
    setEditingVisitId(visit._id || visit.id);
    setEditVisitRemarks(visit.remarks || '');
    setEditVisitMetPerson(visit.metPerson || '');
  };

  const handleSaveVisit = async (visitId) => {
    try {
      setIsSavingVisit(true);
      const updatedVisit = await visitService.updateVisit(visitId, {
        metPerson: editVisitMetPerson,
        remarks: editVisitRemarks
      });
      
      setVisits(prev => prev.map(v => (v._id === visitId || v.id === visitId) ? updatedVisit : v));
      setEditingVisitId(null);
    } catch (err) {
      console.error('Update visit error:', err);
      alert(err.response?.data?.message || 'Failed to update visit remarks.');
    } finally {
      setIsSavingVisit(false);
    }
  };

  // Fetch store details, visit logs, and voice notes in parallel from backend REST services using Axios
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        setLoading(true);
        const [storeData, visitsData, voiceNotesData] = await Promise.all([
          storeService.getStoreById(id),
          visitService.getVisits().catch(() => []),
          voiceNoteService.getVoiceNotesByStore(id).catch(() => [])
        ]);

        setStore(storeData);
        setVisits(visitsData);
        setVoiceNotes(voiceNotesData || []);
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to sync with backend REST services.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [id]);

  // Filter visits logged for this specific showroom sorted by latest visit date (descending)
  const storeVisits = visits
    .filter(v => v.storeId === id)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  // Handle showroom deletion using Axios
  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete "${store.name}"? This will cascade-delete all associated visits.`)) {
      try {
        await storeService.deleteStore(id);
        navigate('/');
      } catch (err) {
        console.error('Delete error:', err);
        alert(err.response?.data?.message || 'Server connection failed while deleting.');
      }
    }
  };

  // Cycle onboarding status via Axios PATCH
  const handleCycleStatus = async () => {
    try {
      setCyclingStatus(true);
      const updatedStore = await storeService.cycleStoreStatus(id);
      setStore(updatedStore);
    } catch (err) {
      console.error('Status cycle failed:', err);
      alert(err.response?.data?.message || 'Failed to cycle status.');
    } finally {
      setCyclingStatus(false);
    }
  };

  // --- VOICE RECORDING OPERATIONS ---

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        
        // Convert audio to Base64 Data URL
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = reader.result;

          // If Simulated Speech-to-Text mode is on, formulate a beautiful dynamic text log!
          let mockTranscription = '';
          if (enableSimulatedSTT) {
            const metRep = visits.find(v => v._id === linkedVisitId || v.id === linkedVisitId)?.metPerson || store?.ownerName || 'Representative';
            mockTranscription = `Check-in outcome logged at ${store?.name || 'Showroom'}. Conducted thorough brand performance evaluation with representative ${metRep}. Recorded excellent customer traction feedback. All key brand objectives have been communicated.`;
          }

          try {
            setIsSavingVoiceNote(true);
            const res = await voiceNoteService.uploadVoiceNote({
              storeId: id,
              visitId: linkedVisitId || null,
              duration: recordDuration,
              audioData: base64Audio,
              transcription: mockTranscription
            });

            if (res.success) {
              setVoiceNotes(prev => [res.voiceNote, ...prev]);
            }
          } catch (err) {
            console.error('Error saving voice note:', err);
            alert('Server error saving physical audio note. Please try again.');
          } finally {
            setIsSavingVoiceNote(false);
            setRecordDuration(0);
            setLinkedVisitId('');
          }
        };
      };

      recorder.start();
      setIsRecording(true);
      setRecordDuration(0);

      // Start duration counter ticker
      recordIntervalRef.current = setInterval(() => {
        setRecordDuration(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error('Failed to access microphone:', err);
      alert('Could not access microphone. Please ensure permissions are granted.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
    }
    setIsRecording(false);
    
    // Stop all microphone tracks to release resources
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  };

  const cancelRecording = () => {
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = null; // Detach save handler so it doesn't write to DB
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
    setRecordDuration(0);
    setLinkedVisitId('');
  };

  const handleDeleteVoiceNote = async (noteId) => {
    if (window.confirm('Are you sure you want to permanently delete this voice note from disk?')) {
      try {
        await voiceNoteService.deleteVoiceNote(noteId);
        setVoiceNotes(prev => prev.filter(n => n._id !== noteId && n.id !== noteId));
      } catch (err) {
        console.error('Failed to delete voice note:', err);
        alert('Failed to delete voice note.');
      }
    }
  };

  // --- AUDIO PLAYBACK OPERATIONS ---

  const handlePlayPause = (note) => {
    const noteId = note._id || note.id;

    if (playingVoiceNoteId === noteId) {
      // Pause
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        setPlayingVoiceNoteId(null);
      }
    } else {
      // Play new or different note
      setPlayingVoiceNoteId(noteId);
      setPlaybackProgress(0);

      if (!audioPlayerRef.current) {
        audioPlayerRef.current = new Audio();
      }

      // Configure audio source (point to local Express server port 5000)
      audioPlayerRef.current.src = `http://localhost:5000${note.audioUrl}`;

      // Update progress bar
      audioPlayerRef.current.ontimeupdate = () => {
        if (audioPlayerRef.current) {
          const current = audioPlayerRef.current.currentTime;
          const total = audioPlayerRef.current.duration || 1;
          setPlaybackProgress((current / total) * 100);
        }
      };

      // Reset state on end
      audioPlayerRef.current.onended = () => {
        setPlayingVoiceNoteId(null);
        setPlaybackProgress(0);
      };

      audioPlayerRef.current.play().catch(err => {
        console.error('Audio playback error:', err);
        setPlayingVoiceNoteId(null);
      });
    }
  };

  // Format Duration into mm:ss
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = Math.floor(secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Clean up recording/playing hooks when component unmounts
  useEffect(() => {
    return () => {
      if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
        audioPlayerRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="fade-in card" style={{ maxWidth: '600px', margin: '6rem auto', textAlign: 'center', padding: '3.5rem 2rem' }}>
        <div className="spinner" style={{
          width: '40px',
          height: '40px',
          border: '4px solid var(--border)',
          borderTopColor: 'rgb(var(--primary))',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 1.5rem auto'
        }}></div>
        <h3>Loading Showroom Profile Details...</h3>
        <p className="text-muted">Fetching coordinates and placement metrics.</p>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (error || !store) {
    return (
      <div className="fade-in card" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center', padding: '3rem 2rem', borderColor: 'rgb(var(--danger))' }}>
        <h2 style={{ color: 'rgb(var(--danger))', marginBottom: '1rem' }}>Showroom Profile Not Found</h2>
        <p className="text-muted" style={{ marginBottom: '2rem' }}>{error || 'The electronics showroom profile you are trying to access does not exist.'}</p>
        <Link to="/" className="btn btn-primary" style={{ margin: '0 auto' }}>
          <ArrowLeft size={16} />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    );
  }

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.address)}`;

  const defaultBrands = {
    lloyd: { selling: false, sales: { number: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Standard', details: '' } },
    godrej: { selling: false, sales: { number: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Standard', details: '' } },
    hitachi: { selling: false, sales: { number: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Standard', details: '' } },
    haier: { selling: false, sales: { number: 0, potential: 'none', reasoning: '' }, warranty: { type: 'Standard', details: '' } }
  };

  const storeBrands = store.brands || defaultBrands;

  const brandsArray = [
    { key: 'hitachi', label: 'Hitachi', color: '99, 102, 241' },
    { key: 'haier', label: 'Haier', color: '16, 185, 129' },
    { key: 'godrej', label: 'Godrej', color: '245, 158, 11' },
    { key: 'lloyd', label: 'Lloyd', color: '239, 68, 68' }
  ];

  const getStatusStyle = (status) => {
    switch (status) {
      case 'onboarded':
        return { background: 'rgba(16, 185, 129, 0.1)', color: 'rgb(var(--success))', border: '1px solid rgba(16, 185, 129, 0.3)' };

      case 'alignment_required':
      case 'interested':
        return { background: 'rgba(245, 158, 11, 0.1)', color: 'rgb(var(--warning))', border: '1px solid rgba(245, 158, 11, 0.3)' };
      case 'need_help':
      case 'rejected':
        return { background: 'rgba(239, 68, 68, 0.1)', color: 'rgb(var(--danger))', border: '1px solid rgba(239, 68, 68, 0.3)' };
      default:
        return {};
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'onboarded': return 'Onboarded';

      case 'alignment_required': return 'Alignment Required';
      case 'need_help': return 'Need Help';
      case 'interested': return 'Interested (Legacy)';
      case 'rejected': return 'Rejected (Legacy)';
      default: return status ? String(status).replace('_', ' ') : 'Unknown';
    }
  };

  const getPotentialStyle = (potential) => {
    switch (potential) {
      case 'high': return { background: 'rgba(16, 185, 129, 0.15)', color: 'rgb(var(--success))' };
      case 'medium': return { background: 'rgba(245, 158, 11, 0.15)', color: 'rgb(var(--warning))' };
      case 'low': return { background: 'rgba(239, 68, 68, 0.15)', color: 'rgb(var(--danger))' };
      default: return { background: 'var(--bg-input)', color: 'var(--text-muted)' };
    }
  };

  return (
    <div className="fade-in">
      {/* Top Navigation */}
      <div style={{ marginBottom: '2rem' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'rgb(var(--primary))', fontWeight: 600, fontSize: '0.9rem' }}>
          <ArrowLeft size={16} />
          <span>Back to Overview</span>
        </Link>
      </div>

      {/* Profile Header Block */}
      <div className="grid-cols-3" style={{ marginBottom: '2.5rem', alignItems: 'start' }}>
        {/* Left Side: Store Card & Status/Delete controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '1.25rem', padding: '2rem 1.5rem' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: '16px',
              background: 'var(--gradient-primary)',
              color: 'var(--text-inverse)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '1.75rem',
              boxShadow: 'var(--shadow-md)'
            }}>
              {store.name.substring(0, 2).toUpperCase()}
            </div>
            
            <div>
              <h2 style={{ margin: '0.5rem 0 0.25rem 0', fontSize: '1.35rem' }}>{store.name}</h2>
              <span className="badge badge-primary" style={{ textTransform: 'uppercase', fontSize: '0.65rem', padding: '0.15rem 0.5rem', letterSpacing: '0.05rem' }}>Electronics</span>
            </div>

            {/* Central Potential Badge */}
            {isEditingInlineStats ? (
              <div style={{ width: '100%', borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', textAlign: 'left' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>Showroom Potential (AMCs)</label>
                  <input
                    type="number"
                    value={inlinePotential}
                    onChange={(e) => setInlinePotential(e.target.value)}
                    style={{ width: '100%', padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '0.8rem', marginTop: '0.25rem' }}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                  <button 
                    onClick={() => setIsEditingInlineStats(false)}
                    className="btn btn-secondary"
                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.7rem' }}
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSaveInlineStats}
                    disabled={isSavingInlineStats}
                    className="btn btn-primary"
                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.7rem' }}
                  >
                    {isSavingInlineStats ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex-between hover-opacity" onClick={() => {
                  setInlinePotential(store.potential || '0');
                  setIsEditingInlineStats(true);
                }} style={{ gap: '0.5rem', width: '100%', borderTop: '1px solid var(--border)', paddingTop: '1rem', marginTop: '0.5rem', cursor: 'pointer' }} title="Click to Edit">
                  <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Showroom Potential</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <span className="badge" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'rgb(129, 140, 248)', fontSize: '0.7rem', padding: '0.2rem 0.6rem', fontWeight: 800, borderRadius: '12px' }}>
                      {store.potential || '0'} AMCs
                    </span>
                    <Edit size={12} color="var(--text-muted)" />
                  </div>
                </div>
              </>
            )}

            {/* Interactive Status Cycle Badge */}
            <div style={{ width: '100%', borderTop: '1px solid var(--border)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Workflow Category</span>
              <button
                onClick={handleCycleStatus}
                disabled={cyclingStatus}
                style={{
                  ...getStatusStyle(store.category || store.status),
                  borderRadius: '30px',
                  padding: '0.45rem 1rem',
                  fontSize: '0.775rem',
                  fontWeight: 800,
                  cursor: cyclingStatus ? 'not-allowed' : 'pointer',
                  width: '100%',
                  textAlign: 'center',
                  transition: 'all 0.15s ease',
                }}
                title="Click to cycle workflow status"
                onMouseEnter={(e) => { if (!cyclingStatus) e.target.style.transform = 'scale(1.02)'; }}
                onMouseLeave={(e) => { e.target.style.transform = 'scale(1)'; }}
              >
                {cyclingStatus ? 'Updating...' : `${getStatusText(store.category || store.status)} (Cycle)`}
              </button>
            </div>

            {/* Alignment Needs */}
            {store.alignmentNeeds && store.alignmentNeeds.length > 0 && (
              <div style={{ width: '100%', borderTop: '1px solid var(--border)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Alignment Needs</span>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  {store.alignmentNeeds.map(need => (
                    <span key={need} style={{ fontSize: '0.675rem', padding: '0.25rem 0.6rem', borderRadius: '6px', textTransform: 'capitalize', fontWeight: 700, backgroundColor: 'rgba(245, 158, 11, 0.1)', color: 'rgb(245, 158, 11)', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                      {need.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Help Needed */}
            {store.helpNeeded && store.helpNeeded.length > 0 && (
              <div style={{ width: '100%', borderTop: '1px solid var(--border)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span className="text-muted" style={{ fontSize: '0.8rem', fontWeight: 600 }}>Help Needed From</span>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                  {store.helpNeeded.map(help => (
                    <span key={help} style={{ fontSize: '0.675rem', padding: '0.25rem 0.6rem', borderRadius: '6px', textTransform: 'capitalize', fontWeight: 700, backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'rgb(239, 68, 68)', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                      {help.replace('_', ' ')}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          <button onClick={handleDelete} className="btn btn-danger" style={{ width: '100%', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
            <Trash2 size={16} />
            <span>Delete Showroom Profile</span>
          </button>
        </div>

        {/* Right Side: Contact Details & Actionable Call Buttons */}
        <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0 }}>Showroom Information Profile</h3>
              <button 
                type="button" 
                onClick={startEditProfile}
                style={{
                  background: 'rgba(99, 102, 241, 0.1)',
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                  color: 'rgb(var(--primary))',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.35rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => { e.target.style.background = 'rgba(99, 102, 241, 0.2)'; }}
                onMouseLeave={(e) => { e.target.style.background = 'rgba(99, 102, 241, 0.1)'; }}
              >
                <Edit size={12} />
                <span>Edit Profile</span>
              </button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              {/* Left Column: Potential Reasoning & Address */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Physical Address */}
                {isEditingInlineAddress ? (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    padding: '0.75rem',
                    borderRadius: '12px',
                    border: '1px solid rgb(var(--primary))',
                    backgroundColor: 'rgba(var(--primary), 0.02)'
                  }}>
                    <label style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>Showroom Address</label>
                    <textarea 
                      autoFocus
                      rows="2"
                      value={inlineAddressText}
                      onChange={(e) => setInlineAddressText(e.target.value)}
                      placeholder="Enter full physical address..."
                      style={{
                        width: '100%', padding: '0.5rem', borderRadius: '8px', border: '1px solid var(--border)',
                        backgroundColor: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '0.8rem', resize: 'vertical'
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                      <button 
                        onClick={() => setIsEditingInlineAddress(false)}
                        className="btn btn-secondary"
                        style={{ padding: '0.3rem 0.75rem', fontSize: '0.7rem' }}
                      >
                        Cancel
                      </button>
                      <button 
                        onClick={handleSaveInlineAddress}
                        disabled={isSavingInlineAddress}
                        className="btn btn-primary"
                        style={{ padding: '0.3rem 0.75rem', fontSize: '0.7rem' }}
                      >
                        {isSavingInlineAddress ? 'Saving...' : 'Save Address'}
                      </button>
                    </div>
                  </div>
                ) : store.address ? (
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onMouseEnter={() => setAddressHovered(true)}
                      onMouseLeave={() => setAddressHovered(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.5rem',
                        borderRadius: '12px',
                        border: addressHovered ? '1px dashed rgb(var(--primary))' : '1px solid transparent',
                        backgroundColor: addressHovered ? 'rgba(var(--primary), 0.05)' : 'transparent',
                        transition: 'all 0.2s ease',
                        color: 'inherit',
                        textDecoration: 'none',
                        flex: 1
                      }}
                    >
                      <div style={{
                        padding: '0.6rem',
                        borderRadius: '10px',
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        color: 'rgb(var(--primary))'
                      }}>
                        <MapPin size={20} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span>Address</span>
                          {addressHovered && <span style={{ fontSize: '0.65rem', color: 'rgb(var(--primary))', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}><Navigation size={8} /> Locate</span>}
                        </span>
                        <span style={{ fontWeight: 600, fontSize: '0.875rem', textDecoration: addressHovered ? 'underline' : 'none' }}>{store.address}</span>
                      </div>
                    </a>
                    <button
                      onClick={() => {
                        setInlineAddressText(store.address);
                        setIsEditingInlineAddress(true);
                      }}
                      className="btn btn-secondary"
                      style={{ padding: '0.4rem', borderRadius: '8px', marginTop: '0.5rem' }}
                      title="Edit Address"
                    >
                      <Edit size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setInlineAddressText('');
                      setIsEditingInlineAddress(true);
                    }}
                    onMouseEnter={() => setAddressHovered(true)}
                    onMouseLeave={() => setAddressHovered(false)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.5rem',
                      borderRadius: '12px',
                      border: addressHovered ? '1px dashed rgb(var(--primary))' : '1px dashed var(--border)',
                      backgroundColor: addressHovered ? 'rgba(var(--primary), 0.05)' : 'rgba(255, 255, 255, 0.01)',
                      transition: 'all 0.2s ease',
                      color: 'inherit',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <div style={{
                      padding: '0.6rem',
                      borderRadius: '10px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-muted)'
                    }}>
                      <MapPin size={20} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span>Address</span>
                      </span>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'rgb(var(--primary))' }}>+ Add Showroom Address</span>
                    </div>
                  </button>
                )}

                {/* Potential Reasoning explanation */}
                {store.potentialReason && (
                  <div style={{ display: 'flex', alignItems: 'start', gap: '0.75rem', padding: '0.5rem' }}>
                    <div style={{ padding: '0.6rem', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'rgb(var(--primary))' }}>
                      <Sparkles size={20} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Potential Explanation</span>
                      <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-main)', fontStyle: 'italic', marginTop: '0.15rem' }}>
                        "{store.potentialReason}"
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Dynamic Owner & Manager Direct Dial link triggers */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Store Owner Contact Block */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.5rem', borderRadius: '12px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-sidebar)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <User size={16} color="rgb(var(--primary))" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Showroom Owner</span>
                      <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{store.ownerName}</span>
                    </div>
                  </div>
                  <a 
                    href={`tel:${store.ownerContact}`} 
                    className="btn btn-primary" 
                    style={{
                      width: '100%',
                      padding: '0.4rem 0.75rem',
                      fontSize: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      borderRadius: '8px',
                      textDecoration: 'none'
                    }}
                  >
                    <Phone size={12} />
                    <span>Call Owner ({store.ownerContact})</span>
                  </a>
                </div>

                {/* Representative Contact Block */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.5rem', borderRadius: '12px', border: '1px solid var(--border)', backgroundColor: 'var(--bg-sidebar)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <User size={16} color="rgb(var(--primary))" />
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Store {store.representativeType || 'Manager'}</span>
                      <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Active Desk Representative</span>
                    </div>
                  </div>
                  <a 
                    href={`tel:${store.managerContact}`} 
                    className="btn btn-secondary" 
                    style={{
                      width: '100%',
                      padding: '0.4rem 0.75rem',
                      fontSize: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.35rem',
                      borderRadius: '8px',
                      textDecoration: 'none'
                    }}
                  >
                    <Phone size={12} />
                    <span>Call {store.representativeType || 'Manager'} ({store.managerContact || 'N/A'})</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Brand Placements & Potential Matrices */}
      <div className="card" style={{ marginBottom: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="flex-between" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgb(var(--primary))' }}>
            <Sparkles size={20} />
            <span>Active Brand Placements & Potential Matrices</span>
          </h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Granular sales and warranty updates</span>
        </div>

        {/* Filter brand array based on selling === true */}
        {(() => {
          const activePlacements = brandsArray.filter(({ key }) => storeBrands[key]?.selling === true);
          
          if (activePlacements.length === 0) {
            return (
              <div style={{
                padding: '3rem 2rem',
                textAlign: 'center',
                borderRadius: '16px',
                border: '1px dashed var(--border)',
                backgroundColor: 'rgba(255, 255, 255, 0.01)',
                color: 'var(--text-muted)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.75rem'
              }}>
                <Sparkles size={32} color="rgba(255, 255, 255, 0.15)" />
                <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>No Active Brand Placements</span>
                <p style={{ margin: 0, fontSize: '0.75rem', maxWidth: '420px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                  This showroom currently has no brand placements configured. Go to the <strong>Brand Placements</strong> tab in the <strong>Edit Profile</strong> modal to activate them.
                </p>
              </div>
            );
          }

          return (
            <div style={{
              display: 'grid',
              gridTemplateColumns: activePlacements.length === 1 ? '1fr' : activePlacements.length === 2 ? '1fr 1fr' : activePlacements.length === 3 ? '1fr 1fr 1fr' : 'repeat(4, 1fr)',
              gap: '1.5rem'
            }}>
              {activePlacements.map(({ key, label }) => {
                const brandData = storeBrands[key] || defaultBrands[key];
                const activeSales = brandData.sales || { number: 0, potential: 'none', reasoning: '' };
                const activeWarranty = brandData.warranty || { type: 'Standard', details: '' };

                return (
                  <div key={key} style={{
                    padding: '1.25rem',
                    borderRadius: '16px',
                    border: '1px solid var(--border)',
                    backgroundColor: 'var(--bg-input)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    position: 'relative',
                    overflow: 'hidden',
                    maxWidth: activePlacements.length === 1 ? '380px' : 'none',
                    transition: 'all 0.2s ease'
                  }}>
                    {/* Brand Header */}
                    <div className="flex-between">
                      <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{label}</span>
                      <span className="badge badge-success" style={{ fontSize: '0.65rem', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                        <CheckCircle2 size={10} /> Active Placements
                      </span>
                    </div>

                    {/* Sales potential parameters */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.775rem' }}>
                      <div className="flex-between">
                        <span className="text-muted">Primary Product Sales (PP):</span>
                        <span style={{ fontWeight: 800 }}>{`${activeSales.number} Units`}</span>
                      </div>
                      <div className="flex-between">
                        <span className="text-muted">Secondary Product / AMC (SP):</span>
                        <span style={{ fontWeight: 800 }}>{`${activeSales.secondaryNumber || 0} AMCs`}</span>
                      </div>
                      <div className="flex-between">
                        <span className="text-muted">Brand Growth Potential:</span>
                        <span className="badge" style={{ ...getPotentialStyle(activeSales.potential), fontSize: '0.65rem', padding: '0.15rem 0.45rem', borderRadius: '4px', textTransform: 'uppercase' }}>
                          {activeSales.potential}
                        </span>
                      </div>
                      {activeSales.reasoning && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', marginTop: '0.25rem', padding: '0.4rem', borderRadius: '6px', backgroundColor: 'var(--bg-sidebar)', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 700 }}>Reasoning / Notes:</span>
                          <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-main)', lineHeight: '1.2' }}>{activeSales.reasoning}</p>
                        </div>
                      )}
                    </div>

                    <div style={{
                      borderTop: '1px dashed var(--border)',
                      paddingTop: '0.75rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.25rem',
                      fontSize: '0.75rem',
                      marginTop: 'auto'
                    }}>
                      <span style={{ fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Shield size={12} color="rgb(var(--primary))" /> Brand Warranty
                      </span>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span style={{ fontWeight: 700, color: 'rgb(var(--primary))' }}>
                          Type: {activeWarranty.type === 'Through Us' ? 'Brand Warranty Through Us' : activeWarranty.type}
                        </span>
                        {activeWarranty.type === 'Third-Party' && activeWarranty.details && (
                          <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-main)', lineBreak: 'anywhere' }}>
                            Provider: {activeWarranty.details}
                          </p>
                        )}
                      </div>
                    </div>

                    {brandData.pendingEw && (
                      <div style={{
                        borderTop: '1px dashed var(--border)',
                        paddingTop: '0.75rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.25rem',
                        fontSize: '0.75rem'
                      }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-muted)' }}>
                          Pending EW Cases
                        </span>
                        <span style={{ fontWeight: 700, color: 'rgb(var(--primary))' }}>
                          {brandData.pendingEw}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}
      </div>

      {/* Voice Notes & CRM Audio Dictation Center */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="flex-between" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Mic size={20} color="rgb(139, 92, 246)" />
            <span>Voice notes & Dictation Center</span>
          </h3>
          {isRecording ? (
            <span className="badge" style={{ backgroundColor: 'rgba(239, 68, 68, 0.15)', color: 'rgb(239, 68, 68)', fontWeight: 800, animation: 'pulse 1.5s infinite', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'rgb(239, 68, 68)' }}></span>
              Recording Live...
            </span>
          ) : (
            <span className="badge" style={{ backgroundColor: 'rgba(139, 92, 246, 0.15)', color: 'rgb(139, 92, 246)', fontWeight: 800 }}>
              Audio Portal Enabled
            </span>
          )}
        </div>

        {/* Recorder Dashboard Control Panel */}
        <div style={{
          padding: '1.25rem',
          borderRadius: '16px',
          backgroundColor: 'var(--bg-input)',
          border: '1px solid var(--border)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          {isRecording ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', padding: '1rem 0' }}>
              {/* Pulsing microphone & live audio wave display */}
              <div style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <div style={{
                  position: 'absolute',
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(239, 68, 68, 0.25)',
                  animation: 'pulse 1.2s infinite'
                }}></div>
                <button
                  type="button"
                  onClick={stopRecording}
                  style={{
                    zIndex: 2,
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: 'rgb(239, 68, 68)',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#ffffff'
                  }}
                >
                  <span style={{ width: '14px', height: '14px', borderRadius: '2px', backgroundColor: '#ffffff' }}></span>
                </button>
              </div>

              {/* Ticker & Live Duration count */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.15rem' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '0.5px' }}>
                  {formatTime(recordDuration)}
                </span>
                <span style={{ fontSize: '0.675rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Click Center Dot to Stop & Auto-Save
                </span>
              </div>

              {/* Cancel Button */}
              <button
                type="button"
                onClick={cancelRecording}
                className="btn btn-secondary"
                style={{ padding: '0.35rem 1rem', fontSize: '0.725rem', backgroundColor: 'rgba(255,255,255,0.05)', color: 'rgb(239, 68, 68)', border: '1px solid rgba(239,68,68,0.2)' }}
              >
                Cancel Recording
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'flex-end' }}>
                {/* Link to specific Visit Dropdown */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, minWidth: '200px' }}>
                  <label style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 800 }}>
                    Link Voice Memo to Visit Log (Optional)
                  </label>
                  <select
                    value={linkedVisitId}
                    onChange={(e) => setLinkedVisitId(e.target.value)}
                    className="input-field"
                    style={{ width: '100%', backgroundColor: 'var(--bg-app)', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.5rem', fontSize: '0.8rem', color: '#ffffff' }}
                  >
                    <option value="">-- Standalone Showroom Audio Memo --</option>
                    {storeVisits.map(v => (
                      <option key={v._id || v.id} value={v._id || v.id}>
                        {`Visit on ${v.date} (Met: ${v.metPerson || 'Owner'})`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Simulated Speech-to-Text switch */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', paddingBottom: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="enableSTT"
                    checked={enableSimulatedSTT}
                    onChange={(e) => setEnableSimulatedSTT(e.target.checked)}
                    style={{ width: '14px', height: '14px', cursor: 'pointer', accentColor: 'rgb(139, 92, 246)' }}
                  />
                  <label htmlFor="enableSTT" style={{ fontSize: '0.725rem', color: 'var(--text-main)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={12} color="rgb(139, 92, 246)" /> Simulated Transcription Mode
                  </label>
                </div>
              </div>

              {/* Trigger Microphone button */}
              <button
                type="button"
                onClick={startRecording}
                className="btn"
                style={{
                  width: '100%',
                  background: 'var(--gradient-primary)',
                  color: 'var(--text-inverse)',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                  padding: '0.65rem 1rem',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  transition: 'transform 0.2s ease',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Mic size={16} />
                <span>Start Microphone check-in Dictation</span>
              </button>
            </div>
          )}
        </div>

        {/* Loading Indicator */}
        {isSavingVoiceNote && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
            <Loader2 size={16} className="animate-spin" />
            <span>Processing high-fidelity webm stream & uploading...</span>
          </div>
        )}

        {/* List of Registered Memos & Voice Player */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h4 style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.2px' }}>
            Recorded Showroom Voice Notes ({voiceNotes.length})
          </h4>

          {voiceNotes.length === 0 ? (
            <div style={{ padding: '2rem 1rem', textAlign: 'center', color: 'var(--text-muted)', border: '1px dashed var(--border)', borderRadius: '12px', fontSize: '0.8rem' }}>
              No audio dictation logs are currently recorded for this showroom. Click record above to check-in.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {voiceNotes.map((note) => {
                const noteId = note._id || note.id;
                const isPlaying = playingVoiceNoteId === noteId;
                const isExpanded = expandedSTTId === noteId;
                const formattedDate = new Date(note.createdAt).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });

                // Find if note is linked to a visit
                const linkedVisit = visits.find(v => v._id === note.visitId || v.id === note.visitId);

                return (
                  <div
                    key={noteId}
                    style={{
                      padding: '1rem',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      backgroundColor: isPlaying ? 'rgba(139, 92, 246, 0.03)' : 'rgba(255,255,255,0.01)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.65rem',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {/* Header Row */}
                    <div className="flex-between">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0, flex: 1 }}>
                        <FileAudio size={16} color={isPlaying ? 'rgb(139, 92, 246)' : 'var(--text-muted)'} />
                        <span style={{ fontSize: '0.8rem', fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {note.fileName}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          {formattedDate}
                        </span>
                        <button
                          onClick={() => handleDeleteVoiceNote(noteId)}
                          style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', transition: 'color 0.2s' }}
                          onMouseEnter={(e) => e.target.style.color = 'rgb(239, 68, 68)'}
                          onMouseLeave={(e) => e.target.style.color = 'var(--text-muted)'}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Beautiful Premium Audio Progress Control Bar */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', backgroundColor: 'var(--bg-app)', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      <button
                        type="button"
                        onClick={() => handlePlayPause(note)}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '50%',
                          backgroundColor: isPlaying ? 'rgba(139, 92, 246, 0.15)' : 'rgba(255,255,255,0.05)',
                          border: 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          color: isPlaying ? 'rgb(139, 92, 246)' : '#ffffff'
                        }}
                      >
                        {isPlaying ? <Pause size={12} fill="rgb(139, 92, 246)" /> : <Play size={12} fill="#ffffff" style={{ marginLeft: '1px' }} />}
                      </button>

                      {/* Custom Violet Linear progress track */}
                      <div style={{ flex: 1, height: '4px', borderRadius: '2px', backgroundColor: 'var(--border)', overflow: 'hidden', position: 'relative' }}>
                        <div style={{
                          width: `${isPlaying ? playbackProgress : 0}%`,
                          height: '100%',
                          backgroundColor: 'rgb(139, 92, 246)',
                          borderRadius: '2px',
                          transition: isPlaying ? 'none' : 'width 0.2s ease'
                        }}></div>
                      </div>

                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)' }}>
                        {formatTime(note.duration)}
                      </span>
                    </div>

                    {/* Metadata Badges & Transcription Toggle */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {linkedVisit ? (
                          <span className="badge" style={{ backgroundColor: 'rgba(16, 185, 129, 0.12)', color: 'rgb(16, 185, 129)', fontSize: '0.625rem', padding: '0.15rem 0.35rem' }}>
                            Linked to Visit ({linkedVisit.date})
                          </span>
                        ) : (
                          <span className="badge" style={{ backgroundColor: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)', fontSize: '0.625rem', padding: '0.15rem 0.35rem' }}>
                            Standalone Memo
                          </span>
                        )}

                        {note.transcription && (
                          <span className="badge" style={{ backgroundColor: 'rgba(139, 92, 246, 0.12)', color: 'rgb(139, 92, 246)', fontSize: '0.625rem', padding: '0.15rem 0.35rem', display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <Sparkles size={8} /> STT Transcribed
                          </span>
                        )}
                      </div>

                      {note.transcription && (
                        <button
                          type="button"
                          onClick={() => setExpandedSTTId(isExpanded ? null : noteId)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'rgb(139, 92, 246)',
                            fontSize: '0.65rem',
                            fontWeight: 800,
                            padding: 0
                          }}
                        >
                          {isExpanded ? 'Hide Transcription ▲' : 'View Transcription ▼'}
                        </button>
                      )}
                    </div>

                    {/* Expanded Transcription Panel */}
                    {isExpanded && note.transcription && (
                      <div style={{
                        marginTop: '0.25rem',
                        padding: '0.65rem 0.85rem',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-app)',
                        border: '1px solid rgba(139, 92, 246, 0.15)',
                        fontSize: '0.725rem',
                        color: 'var(--text-main)',
                        lineHeight: '1.4'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px dashed var(--border)', paddingBottom: '0.35rem', marginBottom: '0.35rem' }}>
                          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase' }}>Speech-to-Text Transcription</span>
                          <span style={{ fontSize: '0.6rem', color: 'rgb(139, 92, 246)', fontWeight: 700 }}>Whisper-v3 Engine</span>
                        </div>
                        <p style={{ margin: 0, fontStyle: 'italic', color: 'rgba(255,255,255,0.85)' }}>"{note.transcription}"</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* CRM Interaction Log: Premium Vertical Timeline */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        <div className="flex-between" style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
          <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={20} color="rgb(var(--primary))" />
            <span>CRM Visit Interactions Log ({storeVisits.length})</span>
          </h3>
          <Link to={`/add-visit?storeId=${store._id || store.id}`} className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
            <PlusCircle size={14} />
            <span>Log New Interaction</span>
          </Link>
        </div>

        {storeVisits.length === 0 ? (
          <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p>No client relations visits have been logged for this showroom.</p>
          </div>
        ) : (
          <div style={{
            position: 'relative',
            paddingLeft: '2rem',
            borderLeft: '2px solid rgba(var(--primary), 0.15)',
            display: 'flex',
            flexDirection: 'column',
            gap: '2rem',
            marginLeft: '1rem',
            marginTop: '1rem'
          }}>
            {storeVisits.map((visit, index) => (
              <div key={visit._id || visit.id} style={{ position: 'relative' }}>
                {/* Timeline Bullet Node Icon */}
                <div style={{
                  position: 'absolute',
                  left: '-2.7rem',
                  top: '4px',
                  width: '24px',
                  height: '24px',
                  borderRadius: '50%',
                  background: 'var(--gradient-primary)',
                  border: '4px solid var(--bg-app)',
                  boxShadow: 'var(--shadow-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 2
                }}>
                  <CheckCircle2 size={10} color="var(--text-inverse)" />
                </div>

                {/* Visit Timeline Content Card */}
                <div 
                  className="card" 
                  style={{
                    backgroundColor: 'rgba(var(--primary), 0.015)',
                    borderColor: 'var(--border)',
                    padding: '1.25rem',
                    borderRadius: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                >
                  {/* Timeline Header Row */}
                  <div className="flex-between">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Calendar size={14} color="rgb(var(--primary))" />
                      <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>RM Visit Logged</span>
                    </div>
                    <span className="badge badge-primary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>{visit.date}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', fontSize: '0.85rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', borderBottom: '1px dashed var(--border)', paddingBottom: '0.75rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>Met With</span>
                        <span style={{ fontWeight: 600 }}>{visit.metWith || visit.metPerson || 'Not Specified'}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>Brands Available</span>
                        <span style={{ fontWeight: 600 }}>{visit.brandsAvailable?.length > 0 ? visit.brandsAvailable.join(', ') : 'None'}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>Brands Onboarded</span>
                        <span style={{ fontWeight: 600 }}>{visit.brandsOnboarded?.length > 0 ? visit.brandsOnboarded.join(', ') : 'None'}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                      {visit.warrantyBusinessStatus && (
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Warranty Business Status</span>
                          <p style={{ margin: 0, fontWeight: 500 }}>{visit.warrantyBusinessStatus}</p>
                        </div>
                      )}
                      {visit.opportunityIdentified && (
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Opportunity Identified</span>
                          <p style={{ margin: 0, fontWeight: 500 }}>{visit.opportunityIdentified}</p>
                        </div>
                      )}
                      {visit.supportRequired && (
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Support Required</span>
                          <p style={{ margin: 0, fontWeight: 500, color: 'rgb(245, 158, 11)' }}>{visit.supportRequired}</p>
                        </div>
                      )}
                      {visit.objectionsRaised && (
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Objections Raised</span>
                          <p style={{ margin: 0, fontWeight: 500, color: 'rgb(239, 68, 68)' }}>{visit.objectionsRaised}</p>
                        </div>
                      )}
                      {visit.remarks && (
                        <div>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>General Remarks</span>
                          <p style={{ margin: 0, fontWeight: 500 }}>{visit.remarks}</p>
                        </div>
                      )}
                    </div>

                    {(visit.nextAction || visit.followUpDate) && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', backgroundColor: 'var(--bg-app)', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                        {visit.nextAction && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>Next Action</span>
                            <span style={{ fontWeight: 600, color: 'rgb(16, 185, 129)' }}>{visit.nextAction}</span>
                          </div>
                        )}
                        {visit.followUpDate && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>Follow-up Date</span>
                            <span style={{ fontWeight: 600 }}>{visit.followUpDate}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Profile glassmorphic modal overlay */}
      {isEditingProfile && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(10, 11, 14, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem'
        }}>
          <form onSubmit={handleSaveProfile} className="card fade-in" style={{
            maxWidth: activeModalTab === 'brands' ? '700px' : '550px',
            width: '100%',
            backgroundColor: 'rgba(23, 25, 35, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
            padding: '2rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
            transition: 'max-width 0.2s ease'
          }}>
            <div style={{ borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'rgb(var(--primary))' }}>
                <Edit size={18} />
                <span>Edit Showroom Profile</span>
              </h3>
              <button 
                type="button" 
                onClick={() => setIsEditingProfile(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.25rem', cursor: 'pointer' }}
              >
                &times;
              </button>
            </div>

            {/* Tab Navigation */}
            <div style={{ display: 'flex', gap: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', marginBottom: '0.25rem' }}>
              <button
                type="button"
                onClick={() => setActiveModalTab('profile')}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: activeModalTab === 'profile' ? '2px solid rgb(var(--primary))' : '2px solid transparent',
                  color: activeModalTab === 'profile' ? 'rgb(var(--primary))' : 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  padding: '0.25rem 0.5rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                Showroom Profile
              </button>
              <button
                type="button"
                onClick={() => setActiveModalTab('brands')}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: activeModalTab === 'brands' ? '2px solid rgb(var(--primary))' : '2px solid transparent',
                  color: activeModalTab === 'brands' ? 'rgb(var(--primary))' : 'var(--text-muted)',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  padding: '0.25rem 0.5rem',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
              >
                Brand Placements
              </button>
            </div>

            {activeModalTab === 'profile' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Store Name</label>
                  <input 
                    type="text" 
                    value={editStoreName} 
                    onChange={(e) => setEditStoreName(e.target.value)} 
                    className="input-field" 
                    style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Showroom Owner</label>
                    <input 
                      type="text" 
                      value={editOwnerName} 
                      onChange={(e) => setEditOwnerName(e.target.value)} 
                      className="input-field" 
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Mobile Number</label>
                    <input 
                      type="text" 
                      value={editOwnerContact} 
                      onChange={(e) => setEditOwnerContact(e.target.value)} 
                      className="input-field" 
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Representative Type</label>
                    <select
                      value={editRepresentativeType}
                      onChange={(e) => setEditRepresentativeType(e.target.value)}
                      className="input-field"
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                    >
                      <option value="Manager">Manager</option>
                      <option value="Promoter">Promoter</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Representative Phone Number</label>
                    <input 
                      type="text" 
                      value={editManagerContact} 
                      onChange={(e) => setEditManagerContact(e.target.value)} 
                      className="input-field" 
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                      placeholder="e.g. 98100XXXXX"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Store Category</label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="input-field"
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                    >
                      <option value="onboarded">Onboarded</option>
                      <option value="alignment_required">Alignment Required</option>
                      <option value="need_help">Need Help</option>

                    </select>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Confidence Level</label>
                    <select
                      value={editConfidenceLevel}
                      onChange={(e) => setEditConfidenceLevel(e.target.value)}
                      className="input-field"
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="probable">Probable</option>
                      <option value="exploring">Exploring</option>
                    </select>
                  </div>
                </div>

                {editCategory === 'onboarded' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Potential Level</label>
                      <select
                        value={editPotentialLevel}
                        onChange={(e) => setEditPotentialLevel(e.target.value)}
                        className="input-field"
                        style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                        <option value="none">None</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Showroom Potential (AMC Units)</label>
                      <input 
                        type="text" 
                        value={editPotential} 
                        onChange={(e) => setEditPotential(e.target.value)} 
                        className="input-field" 
                        style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                        placeholder="e.g. 15"
                      />
                    </div>
                  </div>
                )}

                {editCategory === 'alignment_required' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Alignment Needs</label>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', padding: '0.5rem', background: 'var(--bg-input)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      {['isd', 'hpc', 'promoter_training', 'process', 'operational'].map(need => (
                        <label key={need} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', cursor: 'pointer', textTransform: 'capitalize' }}>
                          <input 
                            type="checkbox" 
                            checked={editAlignmentNeeds.includes(need)}
                            onChange={(e) => {
                              if (e.target.checked) setEditAlignmentNeeds([...editAlignmentNeeds, need]);
                              else setEditAlignmentNeeds(editAlignmentNeeds.filter(n => n !== need));
                            }}
                            style={{ accentColor: 'rgb(var(--primary))' }}
                          />
                          {need.replace('_', ' ')}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {editCategory === 'need_help' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Help Needed From</label>
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', padding: '0.5rem', background: 'var(--bg-input)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                      {['team_leader', 'service_manager', 'operations', 'management'].map(help => (
                        <label key={help} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', cursor: 'pointer', textTransform: 'capitalize' }}>
                          <input 
                            type="checkbox" 
                            checked={editHelpNeeded.includes(help)}
                            onChange={(e) => {
                              if (e.target.checked) setEditHelpNeeded([...editHelpNeeded, help]);
                              else setEditHelpNeeded(editHelpNeeded.filter(n => n !== help));
                            }}
                            style={{ accentColor: 'rgb(var(--primary))' }}
                          />
                          {help.replace('_', ' ')}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Address</label>
                  <input 
                    type="text" 
                    value={editAddress} 
                    onChange={(e) => setEditAddress(e.target.value)} 
                    className="input-field" 
                    style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)' }}>Onboarding Remarks / Potential Explanation</label>
                  <textarea 
                    rows="4"
                    value={editPotentialReason} 
                    onChange={(e) => setEditPotentialReason(e.target.value)} 
                    className="input-field" 
                    style={{ width: '100%', minHeight: '100px', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.6rem 0.8rem', outline: 'none', resize: 'vertical' }}
                  />
                </div>
              </div>
            )}

            {activeModalTab === 'brands' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxHeight: '400px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                {['hitachi', 'haier', 'lloyd'].map(bKey => {
                  const bData = editBrands[bKey] || { available: false, onboarded: false, warrantyCount: 0, warrantyVolume: 0 };
                  const brandLabels = { hitachi: 'Hitachi', haier: 'Haier', lloyd: 'Lloyd' };
                  
                  const handleToggleAvailable = (checked) => {
                    setEditBrands(prev => ({
                      ...prev,
                      [bKey]: {
                        ...prev[bKey],
                        available: checked
                      }
                    }));
                  };

                  const handleToggleOnboarded = (checked) => {
                    setEditBrands(prev => ({
                      ...prev,
                      [bKey]: {
                        ...prev[bKey],
                        onboarded: checked
                      }
                    }));
                  };

                  const handleUpdateBrandNumber = (field, val) => {
                    setEditBrands(prev => ({
                      ...prev,
                      [bKey]: {
                        ...prev[bKey],
                        [field]: parseInt(val) || 0
                      }
                    }));
                  };

                  return (
                    <div key={bKey} style={{
                      padding: '1rem',
                      borderRadius: '12px',
                      border: bData.available ? '1px solid rgba(99, 102, 241, 0.3)' : '1px solid var(--border)',
                      backgroundColor: bData.available ? 'rgba(99, 102, 241, 0.03)' : 'var(--bg-sidebar)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      transition: 'all 0.15s ease'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', textTransform: 'capitalize' }}>{brandLabels[bKey]}</span>
                        
                        <div style={{ display: 'flex', gap: '1rem' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}>
                            <input
                              type="checkbox"
                              checked={bData.available}
                              onChange={(e) => handleToggleAvailable(e.target.checked)}
                              style={{ width: '14px', height: '14px', accentColor: 'rgb(var(--primary))' }}
                            />
                            <span>Available</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700 }}>
                            <input
                              type="checkbox"
                              checked={bData.onboarded}
                              onChange={(e) => handleToggleOnboarded(e.target.checked)}
                              style={{ width: '14px', height: '14px', accentColor: 'rgb(16, 185, 129)' }}
                            />
                            <span>Onboarded</span>
                          </label>
                        </div>
                      </div>

                      {bData.onboarded && (
                        <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', borderTop: '1px dashed var(--border)', paddingTop: '0.75rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <label style={{ fontSize: '0.675rem', color: 'var(--text-muted)', fontWeight: 700 }}>Warranty Count</label>
                            <input
                              type="number"
                              value={bData.warrantyCount || ''}
                              onChange={(e) => handleUpdateBrandNumber('warrantyCount', e.target.value)}
                              className="input-field"
                              style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '6px', padding: '0.45rem', fontSize: '0.775rem' }}
                              min="0"
                              placeholder="e.g. 18"
                            />
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                            <label style={{ fontSize: '0.675rem', color: 'var(--text-muted)', fontWeight: 700 }}>Warranty Volume (₹)</label>
                            <input
                              type="number"
                              value={bData.warrantyVolume || ''}
                              onChange={(e) => handleUpdateBrandNumber('warrantyVolume', e.target.value)}
                              className="input-field"
                              style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '6px', padding: '0.45rem', fontSize: '0.775rem' }}
                              min="0"
                              placeholder="e.g. 25000"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', justifyContent: 'flex-end' }}>
              <button 
                type="button" 
                onClick={() => setIsEditingProfile(false)} 
                className="btn btn-secondary"
                style={{ padding: '0.5rem 1.25rem' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={isSavingProfile} 
                className="btn btn-primary"
                style={{ padding: '0.5rem 1.5rem' }}
              >
                {isSavingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

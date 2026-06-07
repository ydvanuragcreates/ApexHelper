import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Store, 
  Calendar, 
  ArrowRight, 
  Plus, 
  ShieldCheck, 
  MapPin, 
  Sparkles, 
  Shield, 
  Award, 
  Search, 
  Filter, 
  Download,
  Phone, 
  Clock, 
  MessageSquare, 
  CheckCircle2, 
  AlertCircle, 
  X,
  User,
  Map,
  Compass,
  Activity,
  Trash2
} from 'lucide-react';
import { storeService, visitService } from '../services/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchFocused, setSearchFocused] = useState(false);
  const [hoveringSuggestions, setHoveringSuggestions] = useState(false);
  const [stores, setStores] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hoveredCardId, setHoveredCardId] = useState(null);
  const [syncStatus, setSyncStatus] = useState('Synced');

  // Search & Global Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('All');
  
  // Follow-up Tabs
  const [activeFollowUpTab, setActiveFollowUpTab] = useState('requires_visit'); // 'requires_visit', 'callbacks', 'not_visited_recently', 'all_stores'
  const [storeCategoryFilter, setStoreCategoryFilter] = useState('all'); // 'all', 'onboarded', 'alignment_required', 'need_help', 'active'

  // Activity Tabs
  const [activeActivityTab, setActiveActivityTab] = useState('visits'); // 'visits', 'remarks'

  // Quick Add Store Modal State
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  const [quickAddSubmitting, setQuickAddSubmitting] = useState(false);
  const [quickAddErrors, setQuickAddErrors] = useState({});
  const [quickStoreData, setQuickStoreData] = useState({
    name: '',
    ownerName: '',
    ownerContact: '',
    address: '',
    remarks: ''
  });

  // Quick Remark Pane State
  const [selectedStoreForRemark, setSelectedStoreForRemark] = useState('');
  const [remarkMetPerson, setRemarkMetPerson] = useState('');
  const [quickRemarkText, setQuickRemarkText] = useState('');
  const [quickRemarkDate, setQuickRemarkDate] = useState(new Date().toISOString().split('T')[0]);
  const [remarkSubmitting, setRemarkSubmitting] = useState(false);
  const [remarkMessage, setRemarkMessage] = useState({ type: '', text: '' });

  // Map Popup State
  const [selectedMapStore, setSelectedMapStore] = useState(null);
  const [hoveredMapPin, setHoveredMapPin] = useState(null);

  // Metrics Details Modal State
  const [selectedMetricType, setSelectedMetricType] = useState(null);

  // Quick Brand Edit Modal State
  const [editingBrandStore, setEditingBrandStore] = useState(null);
  const [editingBrandKey, setEditingBrandKey] = useState(null);
  const [editingBrandData, setEditingBrandData] = useState(null);
  const [isSavingBrand, setIsSavingBrand] = useState(false);

  // Success toast/alert notification
  const [toastMessage, setToastMessage] = useState(null);

  const handleCategoryClick = (category) => {
    setActiveFollowUpTab('all_stores');
    setStoreCategoryFilter(category);
    setTimeout(() => {
      const element = document.getElementById('actionable-followups-section');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleQuickCategoryChange = async (storeId, newCategory) => {
    try {
      await storeService.updateStore(storeId, { category: newCategory });
      setStores(prev => prev.map(s => {
        if ((s._id || s.id) === storeId) {
          return { ...s, category: newCategory };
        }
        return s;
      }));
      triggerToast(`Store updated to ${newCategory.toUpperCase().replace('_', ' ')}`);
    } catch (err) {
      alert(`Failed to update classification: ${err.message}`);
    }
  };

  const handleQuickBrandSave = async (e) => {
    e.preventDefault();
    if (!editingBrandStore || !editingBrandKey || !editingBrandData) return;

    setIsSavingBrand(true);
    try {
      // The update payload sends the full updated brands object
      const updatedBrands = {
        ...editingBrandStore.brands,
        [editingBrandKey]: editingBrandData
      };
      
      await storeService.updateStore(editingBrandStore._id || editingBrandStore.id, { brands: updatedBrands });
      
      // Update local state
      setStores(prev => prev.map(s => {
        if ((s._id || s.id) === (editingBrandStore._id || editingBrandStore.id)) {
          return { ...s, brands: updatedBrands };
        }
        return s;
      }));
      
      triggerToast(`Updated ${editingBrandKey} targets successfully!`);
      setEditingBrandStore(null);
      setEditingBrandKey(null);
      setEditingBrandData(null);
    } catch (err) {
      alert(`Failed to save brand distribution: ${err.message}`);
    } finally {
      setIsSavingBrand(false);
    }
  };

  const handleToggleHelpNeeded = async (store, helpType) => {
    try {
      const currentHelpNeeded = store.helpNeeded || [];
      let newHelpNeeded;
      
      if (currentHelpNeeded.includes(helpType)) {
        newHelpNeeded = currentHelpNeeded.filter(h => h !== helpType);
      } else {
        newHelpNeeded = [...currentHelpNeeded, helpType];
      }
      
      await storeService.updateStore(store._id || store.id, { helpNeeded: newHelpNeeded });
      
      setStores(prev => prev.map(s => {
        if ((s._id || s.id) === (store._id || store.id)) {
          return { ...s, helpNeeded: newHelpNeeded };
        }
        return s;
      }));
    } catch (err) {
      alert(`Failed to update help needed: ${err.message}`);
    }
  };

  const handleToggleConfidenceStore = async (store) => {
    try {
      const newStatus = !store.isConfidenceStore;
      await storeService.updateStore(store._id || store.id, { isConfidenceStore: newStatus });
      
      setStores(prev => prev.map(s => {
        if ((s._id || s.id) === (store._id || store.id)) {
          return { ...s, isConfidenceStore: newStatus };
        }
        return s;
      }));
      triggerToast(newStatus ? 'Marked as Confidence Store 🎯' : 'Removed from Confidence Stores');
    } catch (err) {
      alert(`Failed to update confidence store status: ${err.message}`);
    }
  };

  const handleDeleteStore = async (storeId, storeName) => {
    if (window.confirm(`Are you sure you want to delete "${storeName}"? This will also remove associated visits.`)) {
      try {
        await storeService.deleteStore(storeId);
        setStores(prev => prev.filter(s => (s._id || s.id) !== storeId));
        triggerToast('Store deleted successfully.');
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete store.');
      }
    }
  };

  // Potential color helpers for store cards
  const getPotentialColor = (potential) => {
    const val = parseInt(potential || '0');
    if (val >= 20) return { bg: 'rgba(16, 185, 129, 0.15)', text: 'rgb(16, 185, 129)', label: 'HIGH POTENTIAL' };
    if (val >= 5) return { bg: 'rgba(245, 158, 11, 0.15)', text: 'rgb(245, 158, 11)', label: 'NEEDS EFFORT' };
    return { bg: 'rgba(239, 68, 68, 0.15)', text: 'rgb(239, 68, 68)', label: 'HARD' };
  };


  // Fetch Dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setSyncStatus('Syncing...');
      const [storesData, visitsData] = await Promise.all([
        storeService.getStores(),
        visitService.getVisits().catch(() => [])
      ]);
      setStores(storesData);
      setVisits(visitsData);
      setSyncStatus('Synced');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to sync with backend REST services.');
      setSyncStatus('Sync Failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const triggerToast = (message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Quick Add Store Form Handling
  const handleQuickAddChange = (e) => {
    const { name, value } = e.target;
    setQuickStoreData(prev => ({ ...prev, [name]: value }));
    if (quickAddErrors[name]) {
      setQuickAddErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateQuickAdd = () => {
    const errs = {};
    if (!quickStoreData.name.trim()) errs.name = 'Store name is required';
    if (!quickStoreData.ownerName.trim()) errs.ownerName = 'Contact person is required';
    if (!quickStoreData.ownerContact.trim()) errs.ownerContact = 'Mobile number is required';
    
    // Quick mobile regex check
    const mobilePattern = /^[0-9+\s-]{8,15}$/;
    if (quickStoreData.ownerContact.trim() && !mobilePattern.test(quickStoreData.ownerContact)) {
      errs.ownerContact = 'Please provide a valid mobile number';
    }

    setQuickAddErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleQuickAddSubmit = async (e) => {
    e.preventDefault();
    if (!validateQuickAdd()) return;

    try {
      setQuickAddSubmitting(true);
      const res = await storeService.quickCreateStore(quickStoreData);
      
      setIsQuickAddModalOpen(false);
      // Reset form
      setQuickStoreData({ name: '', ownerName: '', ownerContact: '', address: '', remarks: '' });
      triggerToast(`Successfully quick registered "${res.name}"!`);
      
      // Refresh local metrics
      fetchDashboardData();
    } catch (err) {
      alert(`Quick Add failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setQuickAddSubmitting(false);
    }
  };

  // Quick Remark submission
  const handleQuickRemarkSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStoreForRemark) {
      setRemarkMessage({ type: 'error', text: 'Please select a store.' });
      return;
    }
    if (!remarkMetPerson.trim()) {
      setRemarkMessage({ type: 'error', text: 'Name of representative met is required.' });
      return;
    }
    if (!quickRemarkText.trim()) {
      setRemarkMessage({ type: 'error', text: 'Please type your remarks.' });
      return;
    }

    try {
      setRemarkSubmitting(true);
      setRemarkMessage({ type: '', text: '' });
      
      const payload = {
        storeId: selectedStoreForRemark,
        date: quickRemarkDate,
        metPerson: remarkMetPerson.trim(),
        remarks: quickRemarkText.trim(),
        salesUpdate: {},
        warrantyUpdate: {}
      };

      await visitService.createVisit(payload);

      setRemarkMetPerson('');
      setQuickRemarkText('');
      setRemarkMessage({ type: 'success', text: 'Remark logged successfully!' });
      triggerToast('Quick Remark logged in activity timeline.');
      setTimeout(() => setRemarkMessage({ type: '', text: '' }), 3000);
      
      // Refresh activity timeline
      fetchDashboardData();
    } catch (err) {
      setRemarkMessage({ type: 'error', text: err.response?.data?.message || err.message });
    } finally {
      setRemarkSubmitting(false);
    }
  };

  const handleExportCSV = () => {
    const headers = ["Store Name", "Brands Available", "Brands Onboarded", "Warranty Count", "Warranty Volume (₹)"];
    const rows = stores.map(s => {
      const wrap = (val) => `"${String(val || '').replace(/"/g, '""')}"`;
      
      const availableBrands = [];
      const onboardedBrands = [];
      let totalWarranty = 0;
      let totalWarrantyVolume = 0;

      if (s.brands) {
        if (s.brands.hitachi?.available) availableBrands.push("Hitachi");
        if (s.brands.haier?.available) availableBrands.push("Haier");
        if (s.brands.lloyd?.available) availableBrands.push("Lloyd");

        if (s.brands.hitachi?.onboarded) {
          onboardedBrands.push("Hitachi");
          totalWarranty += (s.brands.hitachi.warrantyCount || 0);
          totalWarrantyVolume += (s.brands.hitachi.warrantyVolume || 0);
        }
        if (s.brands.haier?.onboarded) {
          onboardedBrands.push("Haier");
          totalWarranty += (s.brands.haier.warrantyCount || 0);
          totalWarrantyVolume += (s.brands.haier.warrantyVolume || 0);
        }
        if (s.brands.lloyd?.onboarded) {
          onboardedBrands.push("Lloyd");
          totalWarranty += (s.brands.lloyd.warrantyCount || 0);
          totalWarrantyVolume += (s.brands.lloyd.warrantyVolume || 0);
        }
      }

      return [
        wrap(s.name),
        wrap(availableBrands.length > 0 ? availableBrands.join(", ") : "None"),
        wrap(onboardedBrands.length > 0 ? onboardedBrands.join(", ") : "None"),
        totalWarranty,
        totalWarrantyVolume
      ];
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `todays_action_center_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper date parsing/diffing functions
  const getDaysSinceLastVisit = (storeId) => {
    const storeVisits = visits.filter(v => v.storeId === storeId);
    if (storeVisits.length === 0) return Infinity; // Never visited

    const dates = storeVisits.map(v => new Date(v.date));
    const maxDate = new Date(Math.max(...dates));
    const timeDiff = Math.abs(new Date() - maxDate);
    return Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  };

  // Get the nearest metro station dynamically from the store's address
  const getNearestMetro = (store) => {
    if (!store) return 'Delhi Metro';
    const addr = (store.address || '').toLowerCase();
    
    if (addr.includes('dwarka sector 12') || addr.includes('dwarka sec 12')) return 'Dwarka Sector 12 Metro';
    if (addr.includes('dwarka')) return 'Dwarka Sector 12 Metro';
    if (addr.includes('tagore')) return 'Tagore Garden Metro';
    if (addr.includes('patel')) return 'Patel Nagar Metro';
    if (addr.includes('punjabi')) return 'Punjabi Bagh Metro';
    if (addr.includes('connaught') || addr.includes('cp')) return 'Rajiv Chowk (CP) Metro';
    if (addr.includes('noida sector 62') || addr.includes('noida sec 62')) return 'Noida Sector 62 Metro';
    if (addr.includes('noida')) return 'Noida Sector 62 Metro';
    if (addr.includes('rohini')) return 'Rohini West Metro';
    if (addr.includes('saket')) return 'Saket Metro';
    if (addr.includes('laxmi')) return 'Laxmi Nagar Metro';
    
    // Parse "near X" from address
    const match = store.address?.match(/near\s+([^,]+)/i);
    if (match && match[1]) {
      let extracted = match[1].trim();
      // Capitalize first letters
      extracted = extracted.replace(/\b\w/g, c => c.toUpperCase());
      if (!extracted.toLowerCase().includes('metro')) {
        extracted += ' Metro';
      }
      return extracted;
    }
    return store.address || 'Delhi Metro';
  };

  // Get store's visual territory district automatically from address/metro station
  const getStoreDistrict = (store) => {
    if (!store) return 'Other Districts';
    const addr = (store.address || '').toLowerCase();
    const name = (store.name || '').toLowerCase();
    
    if (addr.includes('dwarka') || addr.includes('tagore garden') || addr.includes('patel nagar') || addr.includes('punjabi bagh') || addr.includes('west')) {
      return 'West Delhi';
    }
    if (addr.includes('rohini') || addr.includes('pitampura') || addr.includes('model town') || addr.includes('north')) {
      return 'North Delhi';
    }
    if (addr.includes('connaught') || addr.includes('cp') || addr.includes('karol bagh') || addr.includes('central')) {
      return 'Central Delhi';
    }
    if (addr.includes('saket') || addr.includes('nehru place') || addr.includes('south')) {
      return 'South Delhi';
    }
    if (addr.includes('lajpat') || addr.includes('laxmi nagar') || addr.includes('east')) {
      return 'East Delhi';
    }
    if (addr.includes('noida') || addr.includes('ncr') || addr.includes('ghaziabad') || addr.includes('gurgaon')) {
      return 'Noida / NCR';
    }
    return 'Other Districts';
  };

  // Compute Live Metrics and Lists based on selectedDistrict & searchQuery
  const todayDateStr = new Date().toISOString().split('T')[0];
  
  // 1. Dynamic District Filter
  const districtFilteredStores = stores.filter(s => {
    if (selectedDistrict !== 'All') {
      return getStoreDistrict(s) === selectedDistrict;
    }
    return true;
  });

  const totalStoresCount = districtFilteredStores.length;
  const onboardedCount = districtFilteredStores.filter(s => s.category === 'onboarded').length;
  const alignmentRequiredCount = districtFilteredStores.filter(s => s.category === 'alignment_required').length;
  const needHelpCount = districtFilteredStores.filter(s => s.category === 'need_help').length;
  const confidenceStoresCount = districtFilteredStores.filter(s => s.isConfidenceStore).length;

  
  const todaysVisitsCount = visits.filter(v => {
    if (v.date !== todayDateStr) return false;
    const store = stores.find(s => (s._id || s.id) === v.storeId);
    if (!store) return false;
    if (selectedDistrict !== 'All') {
      return getStoreDistrict(store) === selectedDistrict;
    }
    return true;
  }).length;

  const pendingFollowupsCount = districtFilteredStores.filter(s => {
    const days = getDaysSinceLastVisit(s._id || s.id);
    return s.category === 'alignment_required' || s.category === 'need_help' || s.status === 'interested' || days > 15;
  }).length;

  // Active Opportunity: Has high overall potential or at least one onboarded brand
  const activeOpportunitiesCount = districtFilteredStores.filter(s => {
    const hasHighPotentialOverall = s.potentialLevel === 'high' || s.potentialLevel === 'medium' || s.potential === 'high' || s.potential === 'medium';
    const activeBrands = s.brands || {};
    const hasOnboardedBrand = Object.keys(activeBrands).some(k => {
      const b = activeBrands[k];
      return b.onboarded;
    });
    return hasHighPotentialOverall || hasOnboardedBrand;
  }).length;

  // Comprehensive case-insensitive search matching showroom name, owner name, owner contact, manager contact, or address
  const matchStore = (s, query) => {
    if (!s) return false;
    if (!query) return true;
    const q = query.trim().toLowerCase();
    
    const nameMatch = (s.name || '').toLowerCase().includes(q);
    const ownerNameMatch = (s.ownerName || '').toLowerCase().includes(q);
    const ownerContactMatch = (s.ownerContact || '').toLowerCase().includes(q);
    const managerContactMatch = (s.managerContact || '').toLowerCase().includes(q);
    const addressMatch = (s.address || '').toLowerCase().includes(q);
    
    return nameMatch || ownerNameMatch || ownerContactMatch || managerContactMatch || addressMatch;
  };

  // Base list of search-filtered stores within the selected district and category filter
  const baseFilteredStores = districtFilteredStores.filter(s => {
    if (!matchStore(s, searchQuery)) return false;
    if (storeCategoryFilter !== 'all' && s.category !== storeCategoryFilter) return false;
    return true;
  });

  // Filtered visits timeline logs based on the search query and selected district
  const filteredVisits = visits.filter(visit => {
    const associatedStore = stores.find(s => (s._id || s.id) === visit.storeId);
    if (!associatedStore) return false;
    
    // Filter out timeline logs not in selected district
    if (selectedDistrict !== 'All' && getStoreDistrict(associatedStore) !== selectedDistrict) {
      return false;
    }
    
    if (!searchQuery) return true;
    const storeMatches = matchStore(associatedStore, searchQuery);
    const remarksMatch = (visit.remarks || '').toLowerCase().includes(searchQuery.trim().toLowerCase());
    const metPersonMatch = (visit.metPerson || '').toLowerCase().includes(searchQuery.trim().toLowerCase());
    return storeMatches || remarksMatch || metPersonMatch;
  });

  // 1. Filtered lists: TODAY'S FOLLOW-UPS
  // Stores requiring visits today: not visited in last 15 days, or never visited. Filter out stores visited today.
  const storesRequiringVisitToday = baseFilteredStores.filter(s => {
    // Check if visited today
    const visitedToday = visits.some(v => v.storeId === (s._id || s.id) && v.date === todayDateStr);
    if (visitedToday) return false;

    const days = getDaysSinceLastVisit(s._id || s.id);
    return days === Infinity || days > 15;
  });

  // Stores not visited recently: last visit > 30 days
  const storesNotVisitedRecently = baseFilteredStores.filter(s => {
    const days = getDaysSinceLastVisit(s._id || s.id);
    return days !== Infinity && days > 30;
  });

  // 2. Filtered lists: HIGH POTENTIAL OPPORTUNITIES

  const getStatusColor = (status) => {
    switch (status) {
      case 'onboarded': return 'rgba(16, 185, 129, 0.15)';
      case 'interested': return 'rgba(245, 158, 11, 0.15)';
      case 'rejected': return 'rgba(239, 68, 68, 0.15)';
      default: return 'var(--border)';
    }
  };

  const getStatusTextColor = (status) => {
    switch (status) {
      case 'onboarded': return 'rgb(16, 185, 129)';
      case 'interested': return 'rgb(245, 158, 11)';
      case 'rejected': return 'rgb(239, 68, 68)';
      default: return 'var(--text-muted)';
    }
  };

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
        <h3>Loading regional metrics...</h3>
        <p className="text-muted">Populating Today's Action Center</p>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fade-in card" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center', padding: '3rem 2rem', borderColor: 'rgb(var(--danger))' }}>
        <h2 style={{ color: 'rgb(var(--danger))', marginBottom: '1rem' }}>Backend sync interrupted</h2>
        <p className="text-muted" style={{ marginBottom: '2rem' }}>{error}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary" style={{ margin: '0 auto' }}>
          <span>Retry Sync</span>
        </button>
      </div>
    );
  }

  // Map the live stores array from MongoDB to simulated Delhi/NCR geographic coordinate pins!
  const getStoreMapCoords = (store) => {
    const addr = (store.address || '').toLowerCase();
    const name = (store.name || '').toLowerCase();
    
    // 1. Dwarka (West Delhi)
    if (addr.includes('dwarka') || name.includes('dwarka')) {
      return { x: 90, y: 270 };
    }
    // 2. Tagore Garden (West Delhi)
    if (addr.includes('tagore garden') || name.includes('tagore garden')) {
      return { x: 100, y: 180 };
    }
    // 3. Patel Nagar (Central-West / West Delhi)
    if (addr.includes('patel nagar') || name.includes('patel nagar')) {
      return { x: 135, y: 150 };
    }
    // 4. Punjabi Bagh (West Delhi)
    if (addr.includes('punjabi bagh') || name.includes('punjabi bagh')) {
      return { x: 120, y: 130 };
    }
    // 5. Connaught Place / Central CP
    if (addr.includes('connaught') || addr.includes('cp') || name.includes('connaught')) {
      return { x: 200, y: 175 };
    }
    // 6. Noida / NCR
    if (addr.includes('noida') || name.includes('noida')) {
      return { x: 350, y: 260 };
    }
    // 7. Rohini / North Delhi
    if (addr.includes('rohini') || name.includes('rohini')) {
      return { x: 200, y: 80 };
    }
    // 8. Saket / South Delhi
    if (addr.includes('saket') || name.includes('saket')) {
      return { x: 240, y: 270 };
    }
    // 9. East Delhi / Laxmi Nagar
    if (addr.includes('laxmi nagar') || name.includes('laxmi nagar')) {
      return { x: 325, y: 155 };
    }
    
    // Fallback: distribute deterministically within the respective district or Central if unknown
    let hash = 0;
    const key = name || 'store';
    for (let i = 0; i < key.length; i++) {
      hash = key.charCodeAt(i) + ((hash << 5) - hash);
    }
    
    // Determine district to choose regional coordinate bounds
    const dist = getStoreDistrict(store);
    if (dist === 'West Delhi') {
      return { x: Math.abs((hash % 80) + 50), y: Math.abs(((hash >> 8) % 100) + 150) };
    }
    if (dist === 'North Delhi') {
      return { x: Math.abs((hash % 80) + 160), y: Math.abs(((hash >> 8) % 60) + 50) };
    }
    if (dist === 'South Delhi') {
      return { x: Math.abs((hash % 80) + 200), y: Math.abs(((hash >> 8) % 100) + 200) };
    }
    if (dist === 'East Delhi') {
      return { x: Math.abs((hash % 60) + 300), y: Math.abs(((hash >> 8) % 80) + 110) };
    }
    if (dist === 'Noida / NCR') {
      return { x: Math.abs((hash % 60) + 310), y: Math.abs(((hash >> 8) % 80) + 220) };
    }
    
    // Default Central / unknown
    const x = Math.abs((hash % 60) + 170); // x between 170 and 230
    const y = Math.abs(((hash >> 8) % 60) + 145); // y between 145 and 205
    return { x, y };
  };

  const DelhiNCRMapPins = stores.map(s => {
    const coords = getStoreMapCoords(s);
    return {
      id: s._id || s.id,
      name: s.name,
      address: s.address,
      desc: s.address || 'Delhi NCR Region',
      category: s.category || 'onboarded',
      potentialLevel: s.potentialLevel,
      status: s.status || 'interested',
      x: coords.x,
      y: coords.y
    };
  });

  // --- Calculate Business Metrics (Total Volume & Brand-wise Warranty Count) ---
  const businessMetrics = {
    totalVolume: 0,
    brands: {
      hitachi: { count: 0, volume: 0 },
      lloyd: { count: 0, volume: 0 },
      haier: { count: 0, volume: 0 }
    }
  };

  stores.forEach(s => {
    if (s.brands) {
      Object.keys(businessMetrics.brands).forEach(bKey => {
        const data = s.brands[bKey];
        if (data && data.onboarded) {
          const wCount = parseInt(data.warrantyCount) || 0;
          const wVolume = parseInt(data.warrantyVolume) || 0;
          
          businessMetrics.totalVolume += wVolume;
          businessMetrics.brands[bKey].count += wCount;
          businessMetrics.brands[bKey].volume += wVolume;
        }
      });
    }
  });

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
      
      {/* Toast Alert popup */}
      {toastMessage && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          background: 'rgba(16, 185, 129, 0.95)',
          color: '#ffffff',
          padding: '1rem 1.5rem',
          borderRadius: '16px',
          boxShadow: 'var(--shadow-premium)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          zIndex: 10000,
          animation: 'modalSlideUp 0.3s ease'
        }}>
          <CheckCircle2 size={20} />
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{toastMessage}</span>
        </div>
      )}

      {/* Header Zone */}
      <div className="flex-between" style={{
        padding: '1.5rem 2rem',
        borderRadius: '24px',
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid var(--border)',
        backdropFilter: 'blur(12px)',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1.25rem'
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{
              background: 'rgba(99, 102, 241, 0.1)',
              color: 'rgb(var(--primary))',
              padding: '0.25rem 0.6rem',
              borderRadius: '8px',
              fontSize: '0.7rem',
              fontWeight: 800
            }}>REGIONAL OPERATIONS</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>•</span>
            <span style={{
              fontSize: '0.75rem',
              color: syncStatus === 'Synced' ? 'rgb(16, 185, 129)' : 'rgb(245, 158, 11)',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <span style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: syncStatus === 'Synced' ? 'rgb(16, 185, 129)' : 'rgb(245, 158, 11)',
                display: 'inline-block'
              }}></span>
              {syncStatus}
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.85rem' }}>Regional Manager's Today's Action Center</h1>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem' }}>Real-time field visit tracking, AMC funnel pipelines, and rapid onboarding tools.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 600, background: 'var(--bg-input)', padding: '0.5rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
            📅 {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </span>
          <button onClick={handleExportCSV} className="btn btn-secondary" style={{ borderRadius: '10px' }}>
            <Download size={16} />
            <span>Export CSV Data</span>
          </button>
        </div>
      </div>

      {/* Business Metrics Dashboard */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1.25rem',
        marginTop: '-1rem'
      }}>
        {/* Total Volume */}
        <div className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(99, 102, 241, 0.02) 100%)', borderColor: 'rgba(99, 102, 241, 0.2)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'rgb(129, 140, 248)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Warranty Volume</span>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
            <span style={{ fontSize: '2.5rem', fontWeight: 900, lineHeight: 1, color: '#fff' }}>
              ₹{(businessMetrics.totalVolume / 100000).toFixed(2)}
            </span>
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.35rem' }}>Lacs</span>
          </div>
        </div>

        {/* Brand breakdown */}
        {['hitachi', 'lloyd', 'haier'].map((bKey) => {
          const stats = businessMetrics.brands[bKey];
          return (
            <div key={bKey} className="card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', border: '1px solid var(--border)' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{bKey} Performance</span>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '0.25rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>WARRANTIES</span>
                  <span style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1, color: 'rgb(var(--primary))' }}>{stats.count}</span>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>VOLUME</span>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1, color: '#fff' }}>₹{(stats.volume / 100000).toFixed(2)}L</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* RM Workflow Summary Cards */}
      <div className="grid-cols-5">
        {/* Card 1: Total Stores */}
        <div 
          className="card" 
          onClick={() => handleCategoryClick('all')}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', cursor: 'pointer' }}
        >
          <div className="flex-between">
            <span style={{ fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Stores</span>
            <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(255, 255, 255, 0.1)', color: '#fff' }}>
              <Store size={18} />
            </div>
          </div>
          <span style={{ fontSize: '2.25rem', fontWeight: 800 }}>{totalStoresCount}</span>
        </div>

        {/* Card 2: Onboarded */}
        <div 
          className="card" 
          onClick={() => handleCategoryClick('onboarded')}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', cursor: 'pointer' }}
        >
          <div className="flex-between">
            <span style={{ fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Onboarded</span>
            <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.1)', color: 'rgb(16, 185, 129)' }}>
              <CheckCircle2 size={18} />
            </div>
          </div>
          <span style={{ fontSize: '2.25rem', fontWeight: 800 }}>{onboardedCount}</span>
        </div>

        {/* Card 3: Alignment Required */}
        <div 
          className="card" 
          onClick={() => handleCategoryClick('alignment_required')}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', cursor: 'pointer' }}
        >
          <div className="flex-between">
            <span style={{ fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Alignment Req.</span>
            <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.1)', color: 'rgb(245, 158, 11)' }}>
              <AlertCircle size={18} />
            </div>
          </div>
          <span style={{ fontSize: '2.25rem', fontWeight: 800 }}>{alignmentRequiredCount}</span>
        </div>

        {/* Card 4: Need Help */}
        <div 
          className="card" 
          onClick={() => handleCategoryClick('need_help')}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', cursor: 'pointer' }}
        >
          <div className="flex-between">
            <span style={{ fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Need Help</span>
            <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.1)', color: 'rgb(239, 68, 68)' }}>
              <AlertCircle size={18} />
            </div>
          </div>
          <span style={{ fontSize: '2.25rem', fontWeight: 800 }}>{needHelpCount}</span>
        </div>

        {/* Card 5: Confidence Stores */}
        <div 
          className="card" 
          onClick={() => navigate('/confidence-stores')}
          style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', cursor: 'pointer', borderColor: 'rgba(168, 85, 247, 0.3)' }}
        >
          <div className="flex-between">
            <span style={{ fontSize: '0.775rem', fontWeight: 700, color: 'rgb(168, 85, 247)', textTransform: 'uppercase' }}>My Confidence</span>
            <div style={{ padding: '0.45rem', borderRadius: '10px', background: 'rgba(168, 85, 247, 0.1)', color: 'rgb(168, 85, 247)' }}>
              <Sparkles size={18} />
            </div>
          </div>
          <span style={{ fontSize: '2.25rem', fontWeight: 800 }}>{confidenceStoresCount}</span>
        </div>
      </div>

      {/* Global Search Center */}
      <div style={{ position: 'relative', width: '100%', zIndex: 999 }}>
        <div className="card" style={{
          padding: '1rem 1.5rem',
          background: 'rgba(255, 255, 255, 0.01)',
          backdropFilter: 'blur(10px)',
          border: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', position: 'relative', flex: 1 }}>
            <Search size={18} color="rgb(var(--primary))" style={{ position: 'absolute', left: '1rem' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                // Only close suggestions if the user is not actively hovering over them
                if (!hoveringSuggestions) {
                  setSearchFocused(false);
                }
              }}
              placeholder="Type showroom name, owner, number or address..."
              className="form-control"
              style={{
                paddingLeft: '2.75rem',
                margin: 0,
                fontSize: '0.875rem',
                background: 'var(--bg-input)'
              }}
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} style={{
                position: 'absolute',
                right: '1rem',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)'
              }}>
                <X size={16} />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '10px', padding: '0.4rem 0.8rem', zIndex: 1000 }}>
            <MapPin size={15} color="rgb(var(--primary))" />
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-main)',
                fontSize: '0.825rem',
                fontWeight: 700,
                outline: 'none',
                cursor: 'pointer',
                paddingRight: '0.5rem'
              }}
            >
              <option value="All" style={{ background: '#0f111c' }}>All Districts</option>
              <option value="West Delhi" style={{ background: '#0f111c' }}>West Delhi</option>
              <option value="North Delhi" style={{ background: '#0f111c' }}>North Delhi</option>
              <option value="Central Delhi" style={{ background: '#0f111c' }}>Central Delhi</option>
              <option value="South Delhi" style={{ background: '#0f111c' }}>South Delhi</option>
              <option value="East Delhi" style={{ background: '#0f111c' }}>East Delhi</option>
              <option value="Noida / NCR" style={{ background: '#0f111c' }}>Noida / NCR</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <Filter size={14} />
            <span>Active filter on all panels</span>
          </div>
        </div>

        {/* Autocomplete / Quick Search Suggestions Dropdown (outside card to prevent clipping) */}
        {searchFocused && searchQuery.trim() !== '' && (
          <div 
            className="quick-search-suggestions"
            onMouseEnter={() => setHoveringSuggestions(true)}
            onMouseLeave={() => setHoveringSuggestions(false)}
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              left: '2.25rem',
              right: '18rem',
              background: 'rgba(15, 17, 28, 0.98)',
              backdropFilter: 'blur(16px)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5), 0 10px 10px -5px rgba(0,0,0,0.4)',
              zIndex: 10000,
              padding: '0.5rem',
              maxHeight: '320px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}
          >
            {(() => {
              const matchingStores = districtFilteredStores.filter(s => matchStore(s, searchQuery));
              if (matchingStores.length === 0) {
                return (
                  <div style={{
                    padding: '1.25rem 1rem',
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    fontSize: '0.8rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.25rem'
                  }}>
                    <AlertCircle size={18} color="var(--text-muted)" />
                    <span>No showrooms match "{searchQuery}"</span>
                  </div>
                );
              }
              
              return (
                <>
                  <div style={{
                    fontSize: '0.675rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    padding: '0.25rem 0.5rem 0.5rem 0.5rem',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}>
                    <span>QUICK FINDER SUGGESTIONS ({matchingStores.length})</span>
                    <span>CLICK TO OPEN PROFILE</span>
                  </div>
                  {matchingStores.map(s => {
                    const id = s._id || s.id;
                    const statusColor = s.status === 'onboarded' ? 'rgb(16, 185, 129)' : s.status === 'interested' ? 'rgb(245, 158, 11)' : 'rgb(239, 68, 68)';
                    
                    return (
                      <div
                        key={id}
                        onClick={() => {
                          setSearchFocused(false);
                          setHoveringSuggestions(false);
                          navigate('/store/' + id);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.6rem 0.75rem',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          transition: 'background 0.2s ease',
                          background: 'transparent'
                        }}
                        className="suggestion-item"
                        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, minWidth: 0 }}>
                          <div style={{
                            padding: '0.35rem',
                            borderRadius: '8px',
                            background: 'rgba(99, 102, 241, 0.1)',
                            color: 'rgb(129, 140, 248)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}>
                            <Store size={14} />
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', minWidth: 0 }}>
                            <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {s.name}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {s.ownerName ? '👤 ' + s.ownerName : 'No Owner'} {s.address ? '• 📍 ' + s.address : ''}
                            </span>
                          </div>
                        </div>
                        
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginLeft: '0.75rem' }}>
                          <span style={{
                            fontSize: '0.625rem',
                            padding: '0.15rem 0.4rem',
                            borderRadius: '4px',
                            background: 'rgba(' + (s.status === 'onboarded' ? '16, 185, 129' : s.status === 'interested' ? '245, 158, 11' : '239, 68, 68') + ', 0.1)',
                            color: statusColor,
                            fontWeight: 700,
                            textTransform: 'uppercase'
                          }}>
                            {s.status}
                          </span>
                          <ArrowRight size={12} color="var(--text-muted)" />
                        </div>
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </div>
        )}
      </div>

      {/* Row 1: Followups & Opportunities (2/3 width) and Quick Actions Panel (1/3 width) */}
      <div className="grid-cols-3">
        
        {/* Left Side Panels (2/3 width) */}
        <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          
          {/* Panel 1: Today's Follow-ups */}
          <div id="actionable-followups-section" className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="flex-between">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Clock size={18} color="rgb(245, 158, 11)" /> Today's Actionable Follow-ups
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Crucial field visits, client callbacks, and neglected stores.</span>
              </div>
              <span className="badge badge-warning" style={{ fontSize: '0.65rem' }}>URGENT ATTENTION</span>
            </div>

            {/* Tab Selectors */}
            <div className="tab-container">
              <button 
                onClick={() => setActiveFollowUpTab('requires_visit')}
                className={`tab-btn ${activeFollowUpTab === 'requires_visit' ? 'active' : ''}`}
              >
                <Store size={14} />
                <span>Requires Visit Today ({storesRequiringVisitToday.length})</span>
              </button>
              <button 
                onClick={() => setActiveFollowUpTab('not_visited_recently')}
                className={`tab-btn ${activeFollowUpTab === 'not_visited_recently' ? 'active' : ''}`}
              >
                <AlertCircle size={14} />
                <span>Not Visited Recently ({storesNotVisitedRecently.length})</span>
              </button>
              <button 
                onClick={() => setActiveFollowUpTab('all_stores')}
                className={`tab-btn ${activeFollowUpTab === 'all_stores' ? 'active' : ''}`}
              >
                <Store size={14} />
                <span>All Registered Stores ({baseFilteredStores.length})</span>
              </button>
            </div>

            {/* Render Tab Contents */}
            <div>
              {activeFollowUpTab === 'requires_visit' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {storesRequiringVisitToday.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      No stores currently require urgent visits. All caught up!
                    </div>
                  ) : (
                    storesRequiringVisitToday.map(s => {
                      const days = getDaysSinceLastVisit(s._id || s.id);
                      return (
                        <div key={s._id || s.id} className="flex-between" style={{ padding: '0.85rem 1.25rem', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.01)' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.925rem' }}>{s.name}</span>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span style={{ fontSize: '0.725rem', background: 'rgba(239, 68, 68, 0.1)', color: 'rgb(239, 68, 68)', padding: '0.25rem 0.5rem', borderRadius: '6px', fontWeight: 700 }}>
                              {days === Infinity ? 'Never Visited' : `${days} days ago`}
                            </span>
                            <Link to={`/add-visit?storeId=${s._id || s.id}`} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.75rem' }}>
                              Log Check-in
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {activeFollowUpTab === 'not_visited_recently' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {storesNotVisitedRecently.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      All showrooms have been visited within the last 30 days. Perfect consistency!
                    </div>
                  ) : (
                    storesNotVisitedRecently.map(s => {
                      const days = getDaysSinceLastVisit(s._id || s.id);
                      return (
                        <div key={s._id || s.id} className="flex-between" style={{ padding: '0.85rem 1.25rem', borderRadius: '12px', border: '1px solid var(--border)', background: 'rgba(255,255,255,0.01)' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 800, fontSize: '0.925rem' }}>{s.name}</span>
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              Last touched: {days} days ago
                            </span>
                          </div>
                          <Link to={`/add-visit?storeId=${s._id || s.id}`} className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', borderRadius: '6px', fontSize: '0.75rem' }}>
                            Schedule Visit
                          </Link>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
              {activeFollowUpTab === 'all_stores' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {baseFilteredStores.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      No showrooms registered yet.
                    </div>
                  ) : (
                    baseFilteredStores.map(s => {
                      const potentialInfo = getPotentialColor(s.potential);
                      const brandsList = ['hitachi', 'lloyd', 'haier', 'godrej'];

                      return (
                        <div key={s._id || s.id} style={{ 
                          padding: '1rem 1.25rem', 
                          borderRadius: '14px', 
                          border: '1px solid var(--border)', 
                          background: 'rgba(255,255,255,0.01)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.65rem'
                        }}>
                          {/* Row 1: Name + District + Potential Badge */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{s.name}</span>
                              </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>

                              {/* Category Badge Dropdown */}
                              <select 
                                value={s.category || 'onboarded'}
                                onChange={(e) => handleQuickCategoryChange(s._id || s.id, e.target.value)}
                                style={{ 
                                  fontSize: '0.65rem', 
                                  background: s.category === 'onboarded' ? 'rgba(16, 185, 129, 0.15)' : s.category === 'alignment_required' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)', 
                                  color: s.category === 'onboarded' ? 'rgb(16, 185, 129)' : s.category === 'alignment_required' ? 'rgb(245, 158, 11)' : 'rgb(239, 68, 68)', 
                                  padding: '0.2rem 0.4rem', 
                                  borderRadius: '8px', 
                                  fontWeight: 800,
                                  border: 'none',
                                  outline: 'none',
                                  cursor: 'pointer',
                                  textTransform: 'uppercase'
                                }}
                              >
                                <option value="onboarded">ONBOARDED</option>
                                <option value="alignment_required">ALIGNMENT REQ.</option>
                                <option value="need_help">NEED HELP</option>

                              </select>
                            </div>
                          </div>

                          {/* Row 2: Available Brands */}
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-muted)', width: '65px' }}>AVAILABLE:</span>
                            {['hitachi', 'lloyd', 'haier'].map(brand => {
                              const brandData = s.brands?.[brand] || {};
                              const isAvailable = brandData.available;
                              
                              return (
                                <button 
                                  key={brand} 
                                  onClick={() => {
                                    setEditingBrandStore(s);
                                    setEditingBrandKey(brand);
                                    setEditingBrandData({ 
                                      available: brandData.available || false,
                                      onboarded: brandData.onboarded || false,
                                      warrantyCount: brandData.warrantyCount || 0,
                                      warrantyVolume: brandData.warrantyVolume || 0
                                    });
                                  }}
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                                    padding: '0.2rem 0.55rem', borderRadius: '6px',
                                    background: isAvailable ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.05)', 
                                    color: isAvailable ? 'rgb(245, 158, 11)' : 'var(--text-muted)', 
                                    border: isAvailable ? '1px solid rgba(245, 158, 11, 0.3)' : '1px dashed rgba(255, 255, 255, 0.2)',
                                    fontSize: '0.65rem', fontWeight: 700, textTransform: 'capitalize',
                                    cursor: 'pointer', outline: 'none', boxShadow: 'none'
                                  }}
                                  className="brand-pill-btn hover-opacity"
                                >
                                  {isAvailable ? '✓' : '+'} {brand}
                                </button>
                              );
                            })}
                          </div>

                          {/* Row 3: Onboarded Brands */}
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.35rem' }}>
                            <span style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-muted)', width: '65px' }}>ONBOARDED:</span>
                            {['hitachi', 'lloyd', 'haier'].map(brand => {
                              const brandData = s.brands?.[brand] || {};
                              const isOnboarded = brandData.onboarded;
                              const warrantyCount = brandData.warrantyCount || 0;
                              
                              return (
                                <button 
                                  key={brand} 
                                  onClick={() => {
                                    setEditingBrandStore(s);
                                    setEditingBrandKey(brand);
                                    setEditingBrandData({ 
                                      available: brandData.available || false,
                                      onboarded: brandData.onboarded || false,
                                      warrantyCount: brandData.warrantyCount || 0,
                                      warrantyVolume: brandData.warrantyVolume || 0
                                    });
                                  }}
                                  style={{
                                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                                    padding: '0.2rem 0.55rem', borderRadius: '6px',
                                    background: isOnboarded ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.05)', 
                                    color: isOnboarded ? 'rgb(16, 185, 129)' : 'var(--text-muted)', 
                                    border: isOnboarded ? '1px solid rgba(16, 185, 129, 0.3)' : '1px dashed rgba(255, 255, 255, 0.2)',
                                    fontSize: '0.65rem', fontWeight: 700, textTransform: 'capitalize',
                                    cursor: 'pointer', outline: 'none', boxShadow: 'none'
                                  }}
                                  className="brand-pill-btn hover-opacity"
                                >
                                  {isOnboarded ? `✓ ${brand} (${warrantyCount})` : `+ ${brand}`}
                                </button>
                              );
                            })}
                          </div>

                          {/* Row 4: Category Specific Tags & Help Toggles */}
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                            {s.category === 'onboarded' && s.potentialLevel && s.potentialLevel !== 'none' && (
                              <span style={{ fontSize: '0.65rem', background: 'rgba(16, 185, 129, 0.1)', color: 'rgb(16, 185, 129)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700, textTransform: 'uppercase' }}>
                                POTENTIAL: {s.potentialLevel}
                              </span>
                            )}
                            {s.alignmentNeeds?.map((need, i) => (
                              <span key={i} style={{ fontSize: '0.65rem', background: 'rgba(245, 158, 11, 0.1)', color: 'rgb(245, 158, 11)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700, textTransform: 'uppercase' }}>
                                NEEDS: {need.replace('_', ' ')}
                              </span>
                            ))}
                            {/* Togglable Help Needed Tags */}
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                              {['team_leader', 'service_manager', 'operations', 'management'].map(help => {
                                const isSelected = s.helpNeeded?.includes(help);
                                
                                return (
                                  <button
                                    key={help}
                                    onClick={() => handleToggleHelpNeeded(s, help)}
                                    style={{
                                      fontSize: '0.65rem', 
                                      background: isSelected ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 255, 255, 0.05)', 
                                      color: isSelected ? 'rgb(239, 68, 68)' : 'var(--text-muted)', 
                                      padding: '0.2rem 0.5rem', 
                                      borderRadius: '4px', 
                                      fontWeight: 700, 
                                      textTransform: 'uppercase',
                                      border: isSelected ? '1px solid rgba(239, 68, 68, 0.3)' : '1px dashed rgba(255, 255, 255, 0.2)',
                                      cursor: 'pointer',
                                      outline: 'none',
                                      boxShadow: 'none'
                                    }}
                                    className="hover-opacity"
                                  >
                                    {isSelected ? '✓' : '+'} HELP: {help.replace('_', ' ')}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Row 3: Action Buttons */}
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <button
                              onClick={() => handleToggleConfidenceStore(s)}
                              className="btn btn-secondary"
                              style={{
                                padding: '0.35rem 0.65rem',
                                borderRadius: '8px',
                                fontSize: '0.725rem',
                                borderColor: s.isConfidenceStore ? 'rgba(168, 85, 247, 0.3)' : 'var(--border)',
                                color: s.isConfidenceStore ? 'rgb(168, 85, 247)' : 'var(--text-muted)',
                                background: s.isConfidenceStore ? 'rgba(168, 85, 247, 0.1)' : 'transparent',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                              title={s.isConfidenceStore ? "Remove from Confidence Stores" : "Mark as Confidence Store"}
                            >
                              <Sparkles size={14} />
                              {s.isConfidenceStore ? 'Confidence Store' : 'Mark Confidence'}
                            </button>
                            <button 
                              onClick={() => handleDeleteStore(s._id || s.id, s.name)}
                              className="btn btn-secondary" 
                              style={{ padding: '0.35rem 0.65rem', borderRadius: '8px', fontSize: '0.725rem', borderColor: 'rgba(239, 68, 68, 0.3)', color: 'rgb(239, 68, 68)', background: 'transparent' }}
                              title="Delete Store"
                            >
                              <Trash2 size={14} />
                            </button>
                            <Link to={`/add-visit?storeId=${s._id || s.id}`} className="btn btn-primary" style={{ padding: '0.35rem 0.75rem', borderRadius: '8px', fontSize: '0.725rem' }}>
                              Log Check-in
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>



        </div>

        {/* Right Side: Quick Actions Panel (1/3 width) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
          
          {/* Action Pane 1: Quick Actions */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={18} color="rgb(var(--primary))" /> Quick Operations
            </h3>
            
            <div className="quick-action-grid">
              {/* Modal trigger for 30s Quick Add Store */}
              <div onClick={() => setIsQuickAddModalOpen(true)} className="quick-action-card">
                <div className="quick-action-icon">
                  <Plus size={18} />
                </div>
                <span style={{ fontWeight: 800, fontSize: '0.85rem' }}>Quick Add Store</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Instant field setup &lt;30s</span>
              </div>

              <Link to="/add-visit" className="quick-action-card">
                <div className="quick-action-icon">
                  <Calendar size={18} />
                </div>
                <span style={{ fontWeight: 800, fontSize: '0.85rem' }}>Log CRM Visit</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Detailed brand checklists</span>
              </Link>
            </div>
          </div>

          {/* Action Pane 2: Fast Remarks Logger */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MessageSquare size={18} color="rgb(16, 185, 129)" /> Add Quick Remark
              </h3>
              <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>Directly update live showrooms check-in records.</span>
            </div>

            <form onSubmit={handleQuickRemarkSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {remarkMessage.text && (
                <div style={{
                  padding: '0.5rem 0.75rem',
                  borderRadius: '8px',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  backgroundColor: remarkMessage.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                  color: remarkMessage.type === 'success' ? 'rgb(16, 185, 129)' : 'rgb(239, 68, 68)',
                  border: remarkMessage.type === 'success' ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid rgba(239, 68, 68, 0.25)'
                }}>
                  {remarkMessage.text}
                </div>
              )}
              
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '0.725rem' }}>Select Store *</label>
                <select
                  value={selectedStoreForRemark}
                  onChange={(e) => setSelectedStoreForRemark(e.target.value)}
                  className="form-control"
                  style={{ padding: '0.5rem 2rem 0.5rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px' }}
                >
                  <option value="">-- Choose Showroom --</option>
                  {stores.map(s => (
                    <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid-cols-2" style={{ gap: '0.75rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.725rem' }}>Visit Date</label>
                  <input
                    type="date"
                    value={quickRemarkDate}
                    onChange={(e) => setQuickRemarkDate(e.target.value)}
                    className="form-control"
                    style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px' }}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" style={{ fontSize: '0.725rem' }}>Met Representative *</label>
                  <input
                    type="text"
                    value={remarkMetPerson}
                    onChange={(e) => setRemarkMetPerson(e.target.value)}
                    placeholder="e.g. Owner Anurag"
                    className="form-control"
                    style={{ padding: '0.5rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px' }}
                  />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" style={{ fontSize: '0.725rem' }}>Quick Remarks *</label>
                <textarea
                  rows="3"
                  value={quickRemarkText}
                  onChange={(e) => setQuickRemarkText(e.target.value)}
                  className="form-control"
                  style={{ padding: '0.6rem 0.75rem', fontSize: '0.8rem', borderRadius: '8px', resize: 'none' }}
                />
              </div>

              <button
                type="submit"
                disabled={remarkSubmitting}
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.6rem 1rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700 }}
              >
                {remarkSubmitting ? 'Logging...' : 'Save Quick Remark'}
              </button>
            </form>
          </div>


        </div>
      </div>

      {/* Row 2: Recent Activity Timeline */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="flex-between">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={18} color="rgb(var(--primary))" /> Recent Activity Timeline
            </h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Chronological record of the latest 10 visits and remarks entered by our regional reps.</span>
          </div>
          
          {/* Tab Selector */}
          <div style={{ display: 'flex', gap: '0.25rem', background: 'var(--bg-input)', padding: '0.25rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <button 
              onClick={() => setActiveActivityTab('visits')}
              className="btn"
              style={{
                padding: '0.35rem 0.85rem',
                fontSize: '0.75rem',
                borderRadius: '8px',
                backgroundColor: activeActivityTab === 'visits' ? 'rgba(255,255,255,0.05)' : 'transparent',
                color: activeActivityTab === 'visits' ? 'var(--text-main)' : 'var(--text-muted)',
                boxShadow: activeActivityTab === 'visits' ? 'var(--shadow-sm)' : 'none'
              }}
            >
              Recent Visit Logs
            </button>
            <button 
              onClick={() => setActiveActivityTab('remarks')}
              className="btn"
              style={{
                padding: '0.35rem 0.85rem',
                fontSize: '0.75rem',
                borderRadius: '8px',
                backgroundColor: activeActivityTab === 'remarks' ? 'rgba(255,255,255,0.05)' : 'transparent',
                color: activeActivityTab === 'remarks' ? 'var(--text-main)' : 'var(--text-muted)',
                boxShadow: activeActivityTab === 'remarks' ? 'var(--shadow-sm)' : 'none'
              }}
            >
              Remarks History
            </button>
          </div>
        </div>

        {filteredVisits.length === 0 ? (
          <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No recent touchpoints or remarks logged matching the search filter criteria.
          </div>
        ) : (
          <div className="timeline-list">
            {activeActivityTab === 'visits' ? (
              // Display standard visit logs timeline (Latest 10)
              filteredVisits.slice(0, 10).map((visit, i) => {
                const associatedStore = stores.find(s => (s._id || s.id) === visit.storeId);
                return (
                  <div key={visit._id || visit.id} className="timeline-item">
                    <div className="timeline-dot"></div>
                    <div className="flex-between">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'rgb(var(--primary))' }}>
                          {associatedStore ? associatedStore.name : 'Registered Showroom'}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>•</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                          Met: {visit.metPerson || 'Representative'}
                        </span>
                      </div>
                      <span className="badge badge-primary" style={{ fontSize: '0.625rem', background: 'var(--bg-input)', border: '1px solid var(--border)' }}>
                        {visit.date}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-main)', marginTop: '0.25rem', lineHeight: '1.4' }}>
                      {visit.remarks}
                    </p>
                    {associatedStore && (
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                        <Link to={`/store/${associatedStore._id || associatedStore.id}`} style={{ fontSize: '0.75rem', color: 'rgb(var(--primary))', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
                          Manage Profile <ArrowRight size={12} />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              // Display simple remarks history
              filteredVisits.slice(0, 10).map((visit, i) => {
                const associatedStore = stores.find(s => (s._id || s.id) === visit.storeId);
                if (!visit.remarks) return null;
                return (
                  <div key={visit._id || visit.id} className="timeline-item" style={{ borderColor: 'rgba(16, 185, 129, 0.15)' }}>
                    <div className="timeline-dot" style={{ borderColor: 'rgba(16, 185, 129, 0.3)' }}></div>
                    <div className="flex-between">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 800, fontSize: '0.95rem', color: 'rgb(16, 185, 129)' }}>
                          {associatedStore ? associatedStore.name : 'Unknown Store'}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>•</span>
                        <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                          Remarks by Rep
                        </span>
                      </div>
                      <span className="badge badge-success" style={{ fontSize: '0.625rem' }}>{visit.date}</span>
                    </div>
                    <blockquote style={{ fontSize: '0.825rem', fontStyle: 'italic', color: 'var(--text-main)', marginTop: '0.25rem', paddingLeft: '0.5rem', borderLeft: '2px solid rgba(16, 185, 129, 0.4)' }}>
                      "{visit.remarks}"
                    </blockquote>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 30-Second Quick Add Store GLASSMORPHIC MODAL */}
      {isQuickAddModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content fade-in">
            {/* Modal Header */}
            <div className="flex-between" style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={20} color="rgb(var(--primary))" />
                <h2 style={{ margin: 0, fontSize: '1.25rem' }}>Quick Register Store (Field Visit)</h2>
              </div>
              <button 
                onClick={() => setIsQuickAddModalOpen(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Quick Form */}
            <form onSubmit={handleQuickAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="quick_name">Store Name *</label>
                <input
                  type="text"
                  id="quick_name"
                  name="name"
                  value={quickStoreData.name}
                  onChange={handleQuickAddChange}
                  placeholder="e.g. Verma Electronics"
                  className="form-control"
                  style={{ borderColor: quickAddErrors.name ? 'rgb(var(--danger))' : 'var(--border)' }}
                />
                {quickAddErrors.name && <span style={{ fontSize: '0.7rem', color: 'rgb(var(--danger))', marginTop: '0.25rem', display: 'block' }}>{quickAddErrors.name}</span>}
              </div>

              <div className="grid-cols-2" style={{ gap: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" htmlFor="quick_ownerName">Contact Person *</label>
                  <input
                    type="text"
                    id="quick_ownerName"
                    name="ownerName"
                    value={quickStoreData.ownerName}
                    onChange={handleQuickAddChange}
                    placeholder="e.g. Anurag Verma"
                    className="form-control"
                    style={{ borderColor: quickAddErrors.ownerName ? 'rgb(var(--danger))' : 'var(--border)' }}
                  />
                  {quickAddErrors.ownerName && <span style={{ fontSize: '0.7rem', color: 'rgb(var(--danger))', marginTop: '0.25rem', display: 'block' }}>{quickAddErrors.ownerName}</span>}
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label" htmlFor="quick_ownerContact">Mobile Number *</label>
                  <input
                    type="text"
                    id="quick_ownerContact"
                    name="ownerContact"
                    value={quickStoreData.ownerContact}
                    onChange={handleQuickAddChange}
                    placeholder="e.g. 9988776655"
                    className="form-control"
                    style={{ borderColor: quickAddErrors.ownerContact ? 'rgb(var(--danger))' : 'var(--border)' }}
                  />
                  {quickAddErrors.ownerContact && <span style={{ fontSize: '0.7rem', color: 'rgb(var(--danger))', marginTop: '0.25rem', display: 'block' }}>{quickAddErrors.ownerContact}</span>}
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="quick_address">Address (Optional)</label>
                <input
                  type="text"
                  id="quick_address"
                  name="address"
                  value={quickStoreData.address}
                  onChange={handleQuickAddChange}
                  placeholder="e.g. Near Punjabi Bagh West, Delhi"
                  className="form-control"
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="quick_remarks">Quick Remarks / Initial Notes</label>
                <textarea
                  id="quick_remarks"
                  name="remarks"
                  rows="3"
                  value={quickStoreData.remarks}
                  onChange={handleQuickAddChange}
                  className="form-control"
                  style={{ resize: 'none' }}
                />
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  onClick={() => setIsQuickAddModalOpen(false)}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={quickAddSubmitting} 
                  className="btn btn-primary"
                  style={{ minWidth: '150px' }}
                >
                  {quickAddSubmitting ? 'Registering...' : 'Save & Onboard'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Dynamic Metrics Details Popup Modal */}
      {selectedMetricType && (() => {
        let modalTitle = '';
        let listItems = [];

        if (selectedMetricType === 'registered') {
          modalTitle = `Registered Stores (${selectedDistrict === 'All' ? 'All Districts' : selectedDistrict})`;
          listItems = districtFilteredStores.map(s => ({
            id: s._id || s.id,
            name: s.name,
            contact: s.ownerContact || 'No contact',
            status: s.status,
            subtitle: `👤 Contact: ${s.ownerName || 'N/A'} • 📍 ${s.address || 'No address details'}`,
            remarks: s.remarks || 'No onboarding notes or remarks added.'
          }));
        } else if (selectedMetricType === 'visits') {
          modalTitle = `Today's Field Visits (${selectedDistrict === 'All' ? 'All Districts' : selectedDistrict})`;
          
          const todaysVisitsList = visits.filter(v => {
            if (v.date !== todayDateStr) return false;
            const store = stores.find(s => (s._id || s.id) === v.storeId);
            if (!store) return false;
            if (selectedDistrict !== 'All') {
              return getStoreDistrict(store) === selectedDistrict;
            }
            return true;
          });

          listItems = todaysVisitsList.map(v => {
            const store = stores.find(s => (s._id || s.id) === v.storeId);
            return {
              id: store?._id || store?.id || v._id,
              name: store?.name || 'Registered Showroom',
              contact: store?.ownerContact || 'No contact',
              status: store?.status || 'onboarded',
              subtitle: `👤 Rep Met: ${v.metPerson || 'Representative'} • 🕒 Logged: ${v.date}`,
              remarks: v.remarks || 'No specific visit logs or remarks submitted.'
            };
          });
        } else if (selectedMetricType === 'followups') {
          modalTitle = `Pending Follow-ups (${selectedDistrict === 'All' ? 'All Districts' : selectedDistrict})`;
          
          const pendingList = districtFilteredStores.filter(s => {
            const days = getDaysSinceLastVisit(s._id || s.id);
            return s.status === 'interested' || days > 15;
          });

          listItems = pendingList.map(s => {
            const days = getDaysSinceLastVisit(s._id || s.id);
            const daysText = days === Infinity ? 'Never visited' : `${days} days ago`;
            
            // Get latest visit remark
            const storeVisits = visits.filter(v => v.storeId === (s._id || s.id));
            let latestRemark = s.remarks || 'No remarks logged.';
            if (storeVisits.length > 0) {
              const sorted = [...storeVisits].sort((a, b) => new Date(b.date) - new Date(a.date));
              latestRemark = sorted[0].remarks || latestRemark;
            }

            return {
              id: s._id || s.id,
              name: s.name,
              contact: s.ownerContact || 'No contact',
              status: s.status,
              subtitle: `🕒 Last touchpoint: ${daysText} • Status: ${s.status?.toUpperCase()}`,
              remarks: latestRemark
            };
          });
        } else if (selectedMetricType === 'opportunities') {
          modalTitle = `Active Opportunities (${selectedDistrict === 'All' ? 'All Districts' : selectedDistrict})`;
          
          const oppList = districtFilteredStores.filter(s => {
            const hasHighPotentialOverall = s.potential === 'high' || s.potential === 'medium';
            const activeBrands = s.brands || {};
            const hasOnboardedBrand = Object.keys(activeBrands).some(k => {
              const b = activeBrands[k];
              return b.onboarded;
            });
            return hasHighPotentialOverall || hasOnboardedBrand;
          });

          listItems = oppList.map(s => {
            const activeBrands = [];
            if (s.brands) {
              if (s.brands.hitachi?.onboarded) activeBrands.push("Hitachi");
              if (s.brands.haier?.onboarded) activeBrands.push("Haier");
              if (s.brands.lloyd?.onboarded) activeBrands.push("Lloyd");
            }
            const brandsText = activeBrands.length > 0 ? activeBrands.join(", ") : "None";
            
            return {
              id: s._id || s.id,
              name: s.name,
              contact: s.ownerContact || 'No contact',
              status: s.status,
              subtitle: `🎯 AMC Potential: ${s.potential?.toUpperCase() || 'MODERATE'} • 🔌 Onboarded: ${brandsText}`,
              remarks: s.potentialReason || s.remarks || 'No opportunity insights or specific comments provided.'
            };
          });
        }

        return (
          <div className="modal-overlay" onClick={() => setSelectedMetricType(null)}>
            <div 
              className="modal-content fade-in" 
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '650px', maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
            >
              {/* Modal Header */}
              <div className="flex-between" style={{ marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Sparkles size={20} color="rgb(var(--primary))" />
                  <h2 style={{ margin: 0, fontSize: '1.25rem' }}>{modalTitle}</h2>
                </div>
                <button 
                  onClick={() => setSelectedMetricType(null)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal List */}
              <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {listItems.length === 0 ? (
                  <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No matching records found for this district filter.
                  </div>
                ) : (
                  listItems.map((item, index) => (
                    <div 
                      key={item.id || index} 
                      style={{ 
                        padding: '1rem', 
                        borderRadius: '16px', 
                        border: '1px solid var(--border)', 
                        background: 'rgba(255, 255, 255, 0.01)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.4rem'
                      }}
                    >
                      <div className="flex-between">
                        <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-main)' }}>
                          {item.name}
                        </span>
                        <span 
                          className={`badge ${
                            item.status === 'onboarded' ? 'badge-success' : 
                            item.status === 'interested' ? 'badge-warning' : 'badge-danger'
                          }`}
                        >
                          {item.status || 'onboarded'}
                        </span>
                      </div>
                      
                      <span style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                        {item.subtitle}
                      </span>

                      <div 
                        style={{ 
                          marginTop: '0.25rem', 
                          padding: '0.65rem 0.85rem', 
                          borderRadius: '10px', 
                          background: 'rgba(255, 255, 255, 0.02)', 
                          borderLeft: '3px solid rgb(var(--primary))',
                          fontSize: '0.825rem',
                          color: 'var(--text-main)',
                          lineHeight: '1.4'
                        }}
                      >
                        <strong style={{ display: 'block', fontSize: '0.7rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.15rem' }}>
                          Remarks / Notes:
                        </strong>
                        "{item.remarks}"
                      </div>
                      
                      {item.id && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                          <Link 
                            to={`/store/${item.id}`} 
                            onClick={() => setSelectedMetricType(null)}
                            style={{ 
                              fontSize: '0.75rem', 
                              color: 'rgb(var(--primary))', 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '4px', 
                              fontWeight: 700 
                            }}
                          >
                            Manage Profile <ArrowRight size={12} />
                          </Link>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Close Button */}
              <div style={{ display: 'flex', marginTop: '1.25rem', justifyContent: 'flex-end', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <button 
                  onClick={() => setSelectedMetricType(null)}
                  className="btn btn-secondary"
                  style={{ borderRadius: '10px' }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Quick Brand Edit Modal */}
      {editingBrandStore && editingBrandKey && editingBrandData && (
        <div className="modal-overlay" onClick={() => {
          setEditingBrandStore(null);
          setEditingBrandKey(null);
          setEditingBrandData(null);
        }}>
          <div 
            className="modal-content fade-in" 
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '500px', display: 'flex', flexDirection: 'column' }}
          >
            <div className="flex-between" style={{ marginBottom: '1.25rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.25rem', fontWeight: 800, textTransform: 'capitalize' }}>
                  {editingBrandKey} Distribution
                </span>
                <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>
                  {editingBrandStore.name}
                </span>
              </div>
              <button 
                onClick={() => {
                  setEditingBrandStore(null);
                  setEditingBrandKey(null);
                  setEditingBrandData(null);
                }}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleQuickBrandSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '0.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    checked={editingBrandData.available}
                    onChange={(e) => setEditingBrandData({ ...editingBrandData, available: e.target.checked })}
                    style={{ width: '16px', height: '16px', accentColor: 'rgb(245, 158, 11)' }}
                  />
                  Brand Available
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700 }}>
                  <input
                    type="checkbox"
                    checked={editingBrandData.onboarded}
                    onChange={(e) => setEditingBrandData({ ...editingBrandData, onboarded: e.target.checked })}
                    style={{ width: '16px', height: '16px', accentColor: 'rgb(16, 185, 129)' }}
                  />
                  Brand Onboarded
                </label>
              </div>

              {editingBrandData.onboarded && (
                <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>Warranty Count</label>
                    <input
                      type="number"
                      value={editingBrandData.warrantyCount || ''}
                      onChange={(e) => setEditingBrandData({ ...editingBrandData, warrantyCount: parseInt(e.target.value) || 0 })}
                      className="input-field"
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '6px', padding: '0.5rem' }}
                      min="0"
                    />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>Warranty Volume (₹)</label>
                    <input
                      type="number"
                      value={editingBrandData.warrantyVolume || ''}
                      onChange={(e) => setEditingBrandData({ ...editingBrandData, warrantyVolume: parseInt(e.target.value) || 0 })}
                      className="input-field"
                      style={{ width: '100%', backgroundColor: 'var(--bg-input)', color: '#ffffff', border: '1px solid var(--border)', borderRadius: '6px', padding: '0.5rem' }}
                      min="0"
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  onClick={() => {
                    setEditingBrandStore(null);
                    setEditingBrandKey(null);
                    setEditingBrandData(null);
                  }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isSavingBrand} 
                  className="btn btn-primary"
                  style={{ minWidth: '120px' }}
                >
                  {isSavingBrand ? 'Saving...' : 'Save Targets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ArrowLeft, Save, Calendar, Sparkles, User, FileText, Shield, Info, PlusCircle } from 'lucide-react';
import { storeService, visitService } from '../services/api';

export default function AddVisit() {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get storeId from URL query parameter if available (e.g., /add-visit?storeId=1)
  const queryParams = new URLSearchParams(location.search);
  const initialStoreId = queryParams.get('storeId') || '';

  const [stores, setStores] = useState([]);
  const [fetchingStores, setFetchingStores] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    storeId: '',
    date: new Date().toISOString().split('T')[0],
    metWith: '',
    brandsAvailable: [],
    brandsOnboarded: [],
    warrantyBusinessStatus: '',
    opportunityIdentified: '',
    supportRequired: '',
    objectionsRaised: '',
    nextAction: '',
    followUpDate: '',
    remarks: ''
  });

  // Fetch showrooms dynamically from backend using Axios
  useEffect(() => {
    const fetchStoresList = async () => {
      try {
        setFetchingStores(true);
        const data = await storeService.getStores();
        setStores(data);
        // Set initial storeId selection
        if (initialStoreId && data.some(s => (s._id || s.id) === initialStoreId)) {
          setFormData(prev => ({ ...prev, storeId: initialStoreId }));
        } else if (data.length > 0) {
          setFormData(prev => ({ ...prev, storeId: data[0]._id || data[0].id }));
        }
      } catch (err) {
        console.error('Failed to fetch showrooms list:', err);
      } finally {
        setFetchingStores(false);
      }
    };

    fetchStoresList();
  }, [initialStoreId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleBrandCheckbox = (type, brandKey) => {
    setFormData(prev => {
      const list = prev[type];
      if (list.includes(brandKey)) {
        return { ...prev, [type]: list.filter(b => b !== brandKey) };
      } else {
        return { ...prev, [type]: [...list, brandKey] };
      }
    });
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.storeId) {
      newErrors.storeId = 'You must select an associated showroom';
    }
    if (!formData.metWith) {
      newErrors.metWith = 'Please specify who you met with';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      await visitService.createVisit(formData);
      // Redirect user directly to the showroom profile to view updated timeline
      navigate(`/store/${formData.storeId}`);
    } catch (err) {
      alert(`Submission failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const brandKeys = [
    { key: 'hitachi', label: 'Hitachi' },
    { key: 'haier', label: 'Haier' },
    { key: 'lloyd', label: 'Lloyd' }
  ];

  if (fetchingStores) {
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
        <h3>Loading Registered Showrooms...</h3>
        <p className="text-muted">Populating dropdown lists.</p>
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="fade-in card" style={{ maxWidth: '600px', margin: '4rem auto', textAlign: 'center', padding: '3rem 2rem' }}>
        <h2 style={{ color: 'rgb(var(--warning))' }}>No Registered Showrooms</h2>
        <p className="text-muted" style={{ marginBottom: '2rem' }}>You must register at least one electronics showroom before you can log a CRM visit log.</p>
        <Link to="/add-store" className="btn btn-primary" style={{ margin: '0 auto' }}>
          <span>Register a Showroom</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ maxWidth: '850px', margin: '0 auto' }}>
      {/* Navigation Header */}
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'rgb(var(--primary))', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none' }}>
          <ArrowLeft size={16} />
          <span>Back to Overview</span>
        </Link>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }} className="flex-gap-2">
          <Sparkles size={14} color="rgb(var(--primary))" /> Recording CRM Interactions
        </span>
      </div>

      <h1 style={{ marginBottom: '0.25rem' }}>Log CRM Visit</h1>
      <p className="text-muted" style={{ marginBottom: '2rem' }}>Log the outcomes, met representative details, remarks, and brand updates from your latest outlet visit.</p>

      {/* Visit log Form Card */}
      <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '2.5rem' }}>
        
        {/* SECTION 1: Visit Basics */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            Visit Identity
          </h3>
          <div className="grid-cols-3">
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="storeId">Select Showroom</label>
              <select
                id="storeId"
                name="storeId"
                value={formData.storeId}
                onChange={handleChange}
                className="form-control"
                style={{ borderColor: errors.storeId ? 'rgb(var(--danger))' : 'var(--border)' }}
              >
                <option value="" disabled>-- Select Showroom --</option>
                {stores.map((s) => (
                  <option key={s._id || s.id} value={s._id || s.id}>{s.name}</option>
                ))}
              </select>
              {errors.storeId && <span style={{ fontSize: '0.7rem', color: 'rgb(var(--danger))', marginTop: '0.25rem', display: 'block' }}>{errors.storeId}</span>}
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="date">Visit Date</label>
              <input
                type="date"
                id="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                className="form-control"
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="metWith">Met With</label>
              <select
                id="metWith"
                name="metWith"
                value={formData.metWith}
                onChange={handleChange}
                className="form-control"
                style={{ borderColor: errors.metWith ? 'rgb(var(--danger))' : 'var(--border)' }}
              >
                <option value="" disabled>-- Select Person --</option>
                <option value="Owner">Owner</option>
                <option value="Manager">Manager</option>
                <option value="Promoter">Promoter</option>
                <option value="Other">Other</option>
              </select>
              {errors.metWith && <span style={{ fontSize: '0.7rem', color: 'rgb(var(--danger))', marginTop: '0.25rem', display: 'block' }}>{errors.metWith}</span>}
            </div>
          </div>
        </div>

        {/* SECTION 2: Brand Status during Visit */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            Brands Status
          </h3>
          <div className="grid-cols-2">
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Brands Available in Showroom</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                {brandKeys.map(({ key, label }) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input
                      type="checkbox"
                      checked={formData.brandsAvailable.includes(key)}
                      onChange={() => handleBrandCheckbox('brandsAvailable', key)}
                      style={{ width: '16px', height: '16px', accentColor: 'rgb(var(--primary))' }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
            
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Brands Onboarded</label>
              <div style={{ display: 'flex', gap: '1rem' }}>
                {brandKeys.map(({ key, label }) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                    <input
                      type="checkbox"
                      checked={formData.brandsOnboarded.includes(key)}
                      onChange={() => handleBrandCheckbox('brandsOnboarded', key)}
                      style={{ width: '16px', height: '16px', accentColor: 'rgb(16, 185, 129)' }}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: RM Structured Remarks */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            RM Structured Remarks
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="grid-cols-2">
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Warranty Business Status</label>
                <textarea
                  name="warrantyBusinessStatus"
                  rows="2"
                  value={formData.warrantyBusinessStatus}
                  onChange={handleChange}
                  placeholder="e.g. 18 Lloyd warranties generated..."
                  className="form-control"
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Opportunity Identified</label>
                <textarea
                  name="opportunityIdentified"
                  rows="2"
                  value={formData.opportunityIdentified}
                  onChange={handleChange}
                  placeholder="e.g. Potential to onboard Hitachi..."
                  className="form-control"
                  style={{ resize: 'vertical' }}
                />
              </div>
            </div>

            <div className="grid-cols-2">
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Support Required</label>
                <textarea
                  name="supportRequired"
                  rows="2"
                  value={formData.supportRequired}
                  onChange={handleChange}
                  placeholder="e.g. ISD alignment required..."
                  className="form-control"
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Objections Raised</label>
                <textarea
                  name="objectionsRaised"
                  rows="2"
                  value={formData.objectionsRaised}
                  onChange={handleChange}
                  placeholder="e.g. Margin issues..."
                  className="form-control"
                  style={{ resize: 'vertical' }}
                />
              </div>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">General Remarks</label>
              <textarea
                name="remarks"
                rows="2"
                value={formData.remarks}
                onChange={handleChange}
                placeholder="Any other notes..."
                className="form-control"
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: Follow-up */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            Follow-up Actions
          </h3>
          <div className="grid-cols-2">
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Next Action</label>
              <input
                type="text"
                name="nextAction"
                value={formData.nextAction}
                onChange={handleChange}
                placeholder="e.g. Call owner for Hitachi terms..."
                className="form-control"
              />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Follow-up Date</label>
              <input
                type="date"
                name="followUpDate"
                value={formData.followUpDate}
                onChange={handleChange}
                className="form-control"
              />
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
          <Link to="/" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn btn-primary" style={{ minWidth: '170px' }}>
            <Save size={16} />
            <span>{submitting ? 'Logging...' : 'Save Visit Log'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

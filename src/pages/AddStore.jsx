import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, Sparkles, Shield, Info, MapPin, User, Navigation, PlusCircle } from 'lucide-react';
import { storeService } from '../services/api';

export default function AddStore() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});  // Setup form data state strictly matching redesigned Store Mongoose model
  const [formData, setFormData] = useState({
    name: '',
    ownerName: '',
    ownerContact: '',
    managerContact: '',
    representativeType: 'Manager',
    address: '',
    category: 'onboarded',
    potentialLevel: 'none',
    alignmentNeeds: [],
    helpNeeded: [],
    status: 'interested',
    brands: {
      hitachi: { available: false, onboarded: false, warrantyCount: 0, warrantyVolume: 0 },
      haier: { available: false, onboarded: false, warrantyCount: 0, warrantyVolume: 0 },
      lloyd: { available: false, onboarded: false, warrantyCount: 0, warrantyVolume: 0 }
    }
  });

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

  const handleAlignmentToggle = (need) => {
    setFormData(prev => {
      const current = prev.alignmentNeeds || [];
      const updated = current.includes(need) ? current.filter(n => n !== need) : [...current, need];
      return { ...prev, alignmentNeeds: updated };
    });
  };

  const handleHelpToggle = (help) => {
    setFormData(prev => {
      const current = prev.helpNeeded || [];
      const updated = current.includes(help) ? current.filter(h => h !== help) : [...current, help];
      return { ...prev, helpNeeded: updated };
    });
  };

  const handleBrandCheckbox = (brandKey, field) => {
    setFormData(prev => {
      const isChecked = !prev.brands[brandKey][field];
      const newBrandData = { ...prev.brands[brandKey], [field]: isChecked };

      return {
        ...prev,
        brands: {
          ...prev.brands,
          [brandKey]: newBrandData
        }
      };
    });
  };

  const handleBrandNumberChange = (brandKey, field, value) => {
    setFormData(prev => ({
      ...prev,
      brands: {
        ...prev.brands,
        [brandKey]: {
          ...prev.brands[brandKey],
          [field]: value === '' ? 0 : parseInt(value, 10)
        }
      }
    }));
  };

  const validateForm = () => {
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      await storeService.createStore(formData);
      navigate('/');
    } catch (err) {
      alert(`Submission failed: ${err.response?.data?.message || err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLocateOnMap = () => {
    if (formData.address.trim()) {
      window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formData.address)}`, '_blank');
    } else {
      alert('Please type a physical address first to preview/locate it on the map!');
    }
  };

  const brandKeys = formData.name?.toUpperCase() === 'ELECTRONIC POINT' ? [
    { key: 'hitachi', label: 'Hitachi Appliance', color: '99, 102, 241' },
    { key: 'haier', label: 'Haier Appliance', color: '16, 185, 129' },
    { key: 'godrej', label: 'Godrej Appliance', color: '245, 158, 11' },
    { key: 'lloyd', label: 'Lloyd Appliance', color: '239, 68, 68' }
  ] : [
    { key: 'hitachi', label: 'Hitachi Appliance', color: '99, 102, 241' },
    { key: 'haier', label: 'Haier Appliance', color: '16, 185, 129' },
    { key: 'lloyd', label: 'Lloyd Appliance', color: '239, 68, 68' }
  ];

  return (
    <div className="fade-in" style={{ maxWidth: '900px', margin: '0 auto' }}>
      {/* Navigation Header */}
      <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'rgb(var(--primary))', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none' }}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }} className="flex-gap-2">
          <Sparkles size={14} color="rgb(var(--primary))" /> Registering Electronics Showroom Profile
        </span>
      </div>

      <h1 style={{ marginBottom: '0.25rem' }}>Register Electronics Showroom</h1>
      <p className="text-muted" style={{ marginBottom: '2rem' }}>Configure showroom details, owner contacts, physical coordinates, and detailed brand-wise parameters.</p>

      {/* Main Registration Form */}
      <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '2rem', padding: '2.5rem' }}>
        
        {/* SECTION 1: Showroom Identity */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            Showroom Identity & Metrics
          </h3>
          <div className="grid-cols-3">
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="name">Showroom Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Apex Electronics"
                className="form-control"
                style={{ borderColor: errors.name ? 'rgb(var(--danger))' : 'var(--border)' }}
              />
              {errors.name && <span style={{ fontSize: '0.7rem', color: 'rgb(var(--danger))', marginTop: '0.25rem', display: 'block' }}>{errors.name}</span>}
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="category">Store Category</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="form-control"
              >
                <option value="onboarded">Onboarded</option>
                <option value="alignment_required">Alignment Required</option>
                <option value="need_help">Need Help</option>
              </select>
            </div>



            {formData.category === 'onboarded' && (
              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label" htmlFor="potentialLevel">Potential Level</label>
                <select
                  id="potentialLevel"
                  name="potentialLevel"
                  value={formData.potentialLevel}
                  onChange={handleChange}
                  className="form-control"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                  <option value="none">None</option>
                </select>
              </div>
            )}

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Number of AMCs (Potential) - Overview</label>
              <div 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '0.5rem', 
                  padding: '0.6rem 1rem', 
                  background: 'rgba(99, 102, 241, 0.1)', 
                  border: '1px solid rgba(99, 102, 241, 0.2)', 
                  borderRadius: '12px', 
                  color: 'rgb(129, 140, 248)', 
                  fontWeight: 800,
                  fontSize: '1rem',
                  height: '42px'
                }}
              >
                <Sparkles size={16} />
                <span>{formData.potential || '0'} AMCs Total</span>
              </div>
            </div>

            {formData.category === 'alignment_required' && (
              <div className="fade-in" style={{ gridColumn: 'span 3', marginTop: '1rem', padding: '1rem', background: 'rgba(245, 158, 11, 0.05)', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
                <label className="form-label" style={{ fontWeight: 800, marginBottom: '0.75rem', display: 'block', color: 'rgb(245, 158, 11)' }}>Alignment Needed</label>
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                  {['isd', 'hpc', 'promoter_training', 'process', 'operational'].map((need) => (
                    <div key={need} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        id={`need-${need}`}
                        checked={(formData.alignmentNeeds || []).includes(need)}
                        onChange={() => handleAlignmentToggle(need)}
                        style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'rgb(245, 158, 11)' }}
                      />
                      <label htmlFor={`need-${need}`} style={{ textTransform: 'capitalize', cursor: 'pointer', fontWeight: 600 }}>
                        {need.replace('_', ' ')}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {formData.category === 'need_help' && (
              <div className="fade-in" style={{ gridColumn: 'span 3', marginTop: '1rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.05)', borderRadius: '12px', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                <label className="form-label" style={{ fontWeight: 800, marginBottom: '0.75rem', display: 'block', color: 'rgb(239, 68, 68)' }}>Help Needed From</label>
                <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                  {['team_leader', 'service_manager', 'operations', 'management'].map((help) => (
                    <div key={help} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="checkbox"
                        id={`help-${help}`}
                        checked={(formData.helpNeeded || []).includes(help)}
                        onChange={() => handleHelpToggle(help)}
                        style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'rgb(239, 68, 68)' }}
                      />
                      <label htmlFor={`help-${help}`} style={{ textTransform: 'capitalize', cursor: 'pointer', fontWeight: 600 }}>
                        {help.replace('_', ' ')}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* SECTION 2: Address */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            Showroom Physical Address
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="address">Physical Address</label>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <input
                  type="text"
                  id="address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="e.g. 999 Broadway, New York, NY"
                  className="form-control"
                  style={{ flex: 1, borderColor: errors.address ? 'rgb(var(--danger))' : 'var(--border)' }}
                />
                <button
                  type="button"
                  onClick={handleLocateOnMap}
                  className="btn btn-secondary"
                  style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0 1.25rem', whiteSpace: 'nowrap', borderRadius: '12px' }}
                >
                  <MapPin size={16} />
                  <span>Locate on Map</span>
                </button>
              </div>
              {errors.address && <span style={{ fontSize: '0.7rem', color: 'rgb(var(--danger))', marginTop: '0.25rem', display: 'block' }}>{errors.address}</span>}
            </div>
          </div>
        </div>

        {/* SECTION 3: Contacts */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            Owner & Showroom Representative Specifications
          </h3>
          <div className="grid-cols-4">
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="ownerName">Owner Name (Optional)</label>
              <input
                type="text"
                id="ownerName"
                name="ownerName"
                value={formData.ownerName}
                onChange={handleChange}
                placeholder="e.g. Robert Downey"
                className="form-control"
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="ownerContact">Owner Contact (Phone - Optional)</label>
              <input
                type="text"
                id="ownerContact"
                name="ownerContact"
                value={formData.ownerContact}
                onChange={handleChange}
                placeholder="e.g. +1 (555) 333-2222"
                className="form-control"
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="representativeType">Representative Type</label>
              <select
                id="representativeType"
                name="representativeType"
                value={formData.representativeType || 'Manager'}
                onChange={handleChange}
                className="form-control"
              >
                <option value="Manager">Manager</option>
                <option value="Promoter">Promoter</option>
              </select>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label" htmlFor="managerContact">
                {formData.representativeType || 'Manager'} Contact (Phone - Optional)
              </label>
              <input
                type="text"
                id="managerContact"
                name="managerContact"
                value={formData.managerContact}
                onChange={handleChange}
                placeholder="e.g. +1 (555) 333-5555"
                className="form-control"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: Brand Placements & Distribution Matrix */}
        <div>
          <h3 style={{ margin: '0 0 1rem 0', color: 'rgb(var(--primary))', fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
            Brand distribution, Sales volume estimations & Warranty policies
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {brandKeys.map(({ key, label, color }) => {
              const brandData = formData.brands[key];
              return (
                <div key={key} style={{
                  padding: '1.25rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  backgroundColor: brandData.available || brandData.onboarded ? `rgba(${color}, 0.02)` : 'var(--bg-input)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1rem',
                  transition: 'all 0.2s ease'
                }}>
                  <div className="flex-between">
                    <span style={{ fontWeight: 800, fontSize: '1rem', color: brandData.available || brandData.onboarded ? 'var(--text-main)' : 'var(--text-muted)' }}>
                      {label}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={brandData.available}
                        onChange={() => handleBrandCheckbox(key, 'available')}
                        style={{ width: '16px', height: '16px', accentColor: 'rgb(245, 158, 11)' }}
                      />
                      Available in Showroom
                    </label>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={brandData.onboarded}
                        onChange={() => handleBrandCheckbox(key, 'onboarded')}
                        style={{ width: '16px', height: '16px', accentColor: 'rgb(16, 185, 129)' }}
                      />
                      Onboarded for AMC
                    </label>
                  </div>

                  {brandData.onboarded && (
                    <div className="fade-in" style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1rem',
                      borderTop: '1px dashed var(--border)',
                      paddingTop: '0.9rem',
                      marginTop: '0.1rem'
                    }}>
                      <div className="grid-cols-2">
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.75rem' }}>Current Warranty Count</label>
                          <input
                            type="number"
                            min="0"
                            value={brandData.warrantyCount || ''}
                            onChange={(e) => handleBrandNumberChange(key, 'warrantyCount', e.target.value)}
                            placeholder="e.g. 15"
                            className="form-control"
                          />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.75rem' }}>Warranty Volume (₹)</label>
                          <input
                            type="number"
                            min="0"
                            value={brandData.warrantyVolume || ''}
                            onChange={(e) => handleBrandNumberChange(key, 'warrantyVolume', e.target.value)}
                            placeholder="e.g. 25000"
                            className="form-control"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Submit Actions */}
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem', justifyContent: 'flex-end' }}>
          <Link to="/" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
            Cancel
          </Link>
          <button type="submit" disabled={submitting} className="btn btn-primary" style={{ minWidth: '170px' }}>
            <Save size={16} />
            <span>{submitting ? 'Registering...' : 'Save Showroom Record'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Target, Users, LayoutDashboard, ChevronRight, CheckCircle2, Search, Filter } from 'lucide-react';
import { storeService } from '../services/api';

export default function ConfidenceStores() {
  const [allStores, setAllStores] = useState([]);
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Add Store Search State
  const [addSearchQuery, setAddSearchQuery] = useState('');
  const [showAddDropdown, setShowAddDropdown] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [brandFilter, setBrandFilter] = useState('All');

  useEffect(() => {
    fetchConfidenceStores();
  }, []);

  const fetchConfidenceStores = async () => {
    try {
      setLoading(true);
      const data = await storeService.getStores();
      setAllStores(data);
      // Filter only confidence stores
      setStores(data.filter(s => s.isConfidenceStore));
      setError(null);
    } catch (err) {
      console.error("Failed to fetch stores", err);
      setError("Failed to sync confidence stores. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateConfidenceField = async (storeId, field, value) => {
    try {
      await storeService.updateStore(storeId, { [field]: value });
      setStores(prev => prev.map(s => {
        if ((s._id || s.id) === storeId) {
          return { ...s, [field]: value };
        }
        return s;
      }));
    } catch (err) {
      alert(`Failed to update ${field}: ${err.message}`);
    }
  };

  const handleToggleConfidence = async (store) => {
    try {
      await storeService.updateStore(store._id || store.id, { isConfidenceStore: false });
      setStores(prev => prev.filter(s => (s._id || s.id) !== (store._id || store.id)));
      
      // Update allStores to reflect the change
      setAllStores(prev => prev.map(s => {
        if ((s._id || s.id) === (store._id || store.id)) {
          return { ...s, isConfidenceStore: false };
        }
        return s;
      }));
    } catch (err) {
      alert(`Failed to remove confidence store: ${err.message}`);
    }
  };

  const handleAddConfidenceStore = async (store) => {
    try {
      await storeService.updateStore(store._id || store.id, { isConfidenceStore: true });
      
      const updatedStore = { ...store, isConfidenceStore: true };
      setStores(prev => [...prev, updatedStore]);
      
      // Update allStores to reflect the change
      setAllStores(prev => prev.map(s => {
        if ((s._id || s.id) === (store._id || store.id)) {
          return updatedStore;
        }
        return s;
      }));
      
      setAddSearchQuery('');
      setShowAddDropdown(false);
    } catch (err) {
      alert(`Failed to add confidence store: ${err.message}`);
    }
  };

  // Filter Logic
  const filteredStores = stores.filter(s => {
    // 1. Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = (s.name || '').toLowerCase().includes(q);
      const matchAddress = (s.address || '').toLowerCase().includes(q);
      if (!matchName && !matchAddress) return false;
    }
    
    // 2. Status Filter
    if (statusFilter !== 'All' && s.confidenceStatus !== statusFilter) {
      return false;
    }

    // 3. Brand Filter (Check if onboarded)
    if (brandFilter !== 'All') {
      const bKey = brandFilter.toLowerCase();
      if (!s.brands || !s.brands[bKey] || !s.brands[bKey].onboarded) {
        return false;
      }
    }

    return true;
  });

  const totalExpectedAmc = stores.reduce((sum, s) => sum + (parseInt(s.expectedAmcCount) || 0), 0);
  const achievedWarranties = stores.reduce((sum, s) => sum + (parseInt(s.achievedAmcCount) || 0), 0);

  const conversionRate = totalExpectedAmc > 0 ? Math.round((achievedWarranties / totalExpectedAmc) * 100) : 0;

  // Stores available to add
  const availableStoresToAdd = allStores.filter(s => 
    !s.isConfidenceStore && 
    (s.name || '').toLowerCase().includes(addSearchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="fade-in card" style={{ maxWidth: '600px', margin: '6rem auto', textAlign: 'center', padding: '3.5rem 2rem' }}>
        <div className="spinner" style={{ width: '40px', height: '40px', border: '4px solid var(--border)', borderTopColor: 'rgb(var(--primary))', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 1.5rem auto' }}></div>
        <h3>Loading My Confidence Stores...</h3>
      </div>
    );
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Header */}
      <div className="flex-between" style={{ padding: '1.5rem 2rem', borderRadius: '24px', background: 'rgba(255, 255, 255, 0.01)', border: '1px solid var(--border)', backdropFilter: 'blur(12px)', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ background: 'rgba(168, 85, 247, 0.1)', color: 'rgb(168, 85, 247)', padding: '0.25rem 0.6rem', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 800 }}>
              PERSONAL PIPELINE
            </span>
          </div>
          <h1 style={{ margin: 0, fontSize: '1.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles color="rgb(168, 85, 247)" /> My Confidence Stores
          </h1>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.85rem', maxWidth: '600px' }}>
            Stores where you are personally confident that AMC/EW business will be generated based on owner alignment, onboarding progress, sales volume, and promoter engagement.
          </p>
        </div>
      </div>

      {/* Analytics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Confidence Stores</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Target size={24} color="rgb(168, 85, 247)" />
            <span style={{ fontSize: '2rem', fontWeight: 800 }}>{stores.length}</span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Expected AMC</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={24} color="rgb(16, 185, 129)" />
            <span style={{ fontSize: '2rem', fontWeight: 800 }}>{totalExpectedAmc}</span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Achieved Warranties</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Users size={24} color="rgb(245, 158, 11)" />
            <span style={{ fontSize: '2rem', fontWeight: 800 }}>{achievedWarranties}</span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, transparent 100%)', borderColor: 'rgba(16, 185, 129, 0.2)' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'rgb(16, 185, 129)', textTransform: 'uppercase' }}>Conversion Rate</span>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.2rem' }}>
            <span style={{ fontSize: '2rem', fontWeight: 800, color: '#fff' }}>{conversionRate}</span>
            <span style={{ fontSize: '1rem', fontWeight: 700, color: 'rgb(16, 185, 129)', marginBottom: '0.4rem' }}>%</span>
          </div>
        </div>
      </div>

      {/* Top Action Bar: Add Store */}
      <div className="card" style={{ padding: '1rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', overflow: 'visible', zIndex: 10 }}>
        <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Add Confidence Store</h3>
        <div style={{ position: 'relative', flex: 1, minWidth: '300px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-input)', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
            <Search size={18} className="text-muted" />
            <input 
              type="text" 
              placeholder="Search all CRM stores to add to your pipeline..." 
              value={addSearchQuery}
              onChange={(e) => {
                setAddSearchQuery(e.target.value);
                setShowAddDropdown(true);
              }}
              onFocus={() => setShowAddDropdown(true)}
              style={{ border: 'none', background: 'transparent', outline: 'none', color: '#fff', width: '100%', fontSize: '0.9rem' }}
            />
          </div>
          
          {showAddDropdown && addSearchQuery && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '0.5rem', background: 'var(--bg-sidebar)', border: '1px solid var(--border)', borderRadius: '12px', boxShadow: 'var(--shadow-premium)', zIndex: 100, maxHeight: '300px', overflowY: 'auto' }}>
              {availableStoresToAdd.length === 0 ? (
                <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>No available stores found matching "{addSearchQuery}"</div>
              ) : (
                availableStoresToAdd.slice(0, 10).map(s => (
                  <div 
                    key={s._id || s.id} 
                    style={{ padding: '0.75rem 1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                    onClick={() => handleAddConfidenceStore(s)}
                    className="hover-bg-opacity"
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <span style={{ fontWeight: 700 }}>{s.name}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.address}</span>
                    </div>
                    <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.3rem 0.6rem' }}>
                      + Add
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '1rem 1.5rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-input)', padding: '0.5rem 1rem', borderRadius: '10px', border: '1px solid var(--border)', flex: 1, minWidth: '250px' }}>
          <Search size={16} className="text-muted" />
          <input 
            type="text" 
            placeholder="Search confidence stores..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ border: 'none', background: 'transparent', outline: 'none', color: '#fff', width: '100%', fontSize: '0.85rem' }}
          />
        </div>

        <select 
          className="form-control" 
          style={{ width: 'auto', minWidth: '150px' }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Ready for Sales">Ready for Sales</option>
          <option value="Onboarding in Progress">Onboarding in Progress</option>
          <option value="Owner Aligned">Owner Aligned</option>
          <option value="Promoter Aligned">Promoter Aligned</option>
          <option value="First AMC Expected">First AMC Expected</option>
          <option value="Active AMC Store">Active AMC Store</option>
        </select>

        <select 
          className="form-control" 
          style={{ width: 'auto', minWidth: '150px' }}
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
        >
          <option value="All">All Brands</option>
          <option value="Hitachi">Hitachi</option>
          <option value="Lloyd">Lloyd</option>
          <option value="Haier">Haier</option>
        </select>
      </div>

      {/* Store List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {filteredStores.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            No confidence stores found matching your criteria.
          </div>
        ) : (
          filteredStores.map(store => {
            const availableBrands = Object.keys(store.brands || {}).filter(k => store.brands[k]?.available).join(', ');

            return (
              <div key={store._id || store.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', borderLeft: '4px solid rgb(168, 85, 247)' }}>
                {/* Header Row */}
                <div className="flex-between" style={{ alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Link to={`/store/${store._id || store.id}`} style={{ color: '#fff', textDecoration: 'none' }}>
                        <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800 }}>{store.name}</h3>
                      </Link>
                      <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.1)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
                        CODE: {store._id?.slice(-5).toUpperCase() || store.id}
                      </span>
                    </div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{store.address}</span>
                  </div>
                  
                  <button 
                    onClick={() => handleToggleConfidence(store)}
                    className="btn btn-secondary"
                    style={{ fontSize: '0.75rem', padding: '0.4rem 0.8rem' }}
                  >
                    Remove from Confidence
                  </button>
                </div>

                {/* Data Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem', background: 'rgba(0,0,0,0.1)', padding: '1rem', borderRadius: '12px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Brands Available</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, textTransform: 'capitalize' }}>{availableBrands || 'None'}</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Current Status</span>
                    <select 
                      value={store.confidenceStatus || 'Owner Aligned'}
                      onChange={(e) => handleUpdateConfidenceField(store._id || store.id, 'confidenceStatus', e.target.value)}
                      style={{ fontSize: '0.85rem', padding: '0.25rem 0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '6px', color: '#fff' }}
                    >
                      <option value="Ready for Sales">Ready for Sales</option>
                      <option value="Onboarding in Progress">Onboarding in Progress</option>
                      <option value="Owner Aligned">Owner Aligned</option>
                      <option value="Promoter Aligned">Promoter Aligned</option>
                      <option value="First AMC Expected">First AMC Expected</option>
                      <option value="Active AMC Store">Active AMC Store</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Confidence Score (1-10)</span>
                    <input 
                      type="number" 
                      min="1" max="10"
                      value={store.confidenceScore || 1}
                      onChange={(e) => {
                        let val = parseInt(e.target.value);
                        if (isNaN(val)) val = 1;
                        if (val < 1) val = 1;
                        if (val > 10) val = 10;
                        handleUpdateConfidenceField(store._id || store.id, 'confidenceScore', val);
                      }}
                      style={{ fontSize: '0.85rem', padding: '0.25rem 0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '6px', color: '#fff', width: '80px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Expected AMC Count</span>
                    <input 
                      type="number" 
                      min="0"
                      value={store.expectedAmcCount || 0}
                      onChange={(e) => {
                        let val = parseInt(e.target.value);
                        if (isNaN(val)) val = 0;
                        if (val < 0) val = 0;
                        handleUpdateConfidenceField(store._id || store.id, 'expectedAmcCount', val);
                      }}
                      style={{ fontSize: '0.85rem', padding: '0.25rem 0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '6px', color: '#fff', width: '80px' }}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Achieved AMC Count</span>
                    <input 
                      type="number" 
                      min="0"
                      value={store.achievedAmcCount || 0}
                      onChange={(e) => {
                        let val = parseInt(e.target.value);
                        if (isNaN(val)) val = 0;
                        if (val < 0) val = 0;
                        handleUpdateConfidenceField(store._id || store.id, 'achievedAmcCount', val);
                      }}
                      style={{ fontSize: '0.85rem', padding: '0.25rem 0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '6px', color: '#fff', width: '80px' }}
                    />
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Next Follow-up Date</span>
                    <input 
                      type="date" 
                      value={store.nextFollowUpDate ? store.nextFollowUpDate.split('T')[0] : ''}
                      onChange={(e) => handleUpdateConfidenceField(store._id || store.id, 'nextFollowUpDate', e.target.value)}
                      style={{ fontSize: '0.85rem', padding: '0.25rem 0.5rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '6px', color: '#fff' }}
                    />
                  </div>
                </div>

                {/* Text Areas */}
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Reason for Confidence</span>
                    <textarea 
                      placeholder="Why are you confident about this store?"
                      value={store.confidenceReason || ''}
                      onChange={(e) => handleUpdateConfidenceField(store._id || store.id, 'confidenceReason', e.target.value)}
                      style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '8px', color: '#fff', fontSize: '0.85rem', resize: 'vertical', minHeight: '60px' }}
                    />
                  </div>
                  
                  <div style={{ flex: 1, minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>RM Notes</span>
                    <textarea 
                      placeholder="e.g., Good sales volume and promoter actively pitching EW."
                      value={store.rmNotes || ''}
                      onChange={(e) => handleUpdateConfidenceField(store._id || store.id, 'rmNotes', e.target.value)}
                      style={{ width: '100%', padding: '0.75rem', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: '8px', color: '#fff', fontSize: '0.85rem', resize: 'vertical', minHeight: '60px' }}
                    />
                  </div>
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
}

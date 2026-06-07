import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import StoreDetails from './pages/StoreDetails';
import AddStore from './pages/AddStore';
import AddVisit from './pages/AddVisit';
import AIAssistant from './pages/AIAssistant';
import ConfidenceStores from './pages/ConfidenceStores';

// Premium Seed Data aligned entirely with Electronics Sector and Warranty Schemes
const DEFAULT_STORES = [
  { 
    id: "1", 
    name: "Apex Electronics", 
    owner: "Sarah Jenkins", 
    email: "sarah@apexelectronics.com", 
    phone: "+1 (555) 019-2834", 
    phone2: "+1 (555) 019-9988",
    address: "742 Evergreen Terrace, Springfield", 
    category: "Electronics", 
    status: "Onboarded", 
    warranty: "Brand-Wise",
    brands: {
      hitachi: { selling: true, potential: "High", warrantyDetails: "1 Yr Brand + 1 Yr Zopper Protection" },
      haier: { selling: true, potential: "Medium", warrantyDetails: "2 Yrs Comprehensive Brand Warranty" },
      godrej: { selling: false, potential: "Low", warrantyDetails: "1 Yr Standard Brand Warranty" },
      lloyd: { selling: true, potential: "High", warrantyDetails: "1 Yr Brand + 4 Yrs Compressor Coverage" }
    }
  },
  { 
    id: "2", 
    name: "Spark Showroom", 
    owner: "Michael Chang", 
    email: "contact@sparkshowroom.com", 
    phone: "+1 (555) 024-8172", 
    phone2: "",
    address: "101 Market St, San Francisco, CA", 
    category: "Electronics", 
    status: "Warm Lead", 
    warranty: "Zopper",
    brands: {
      hitachi: { selling: true, potential: "Medium", warrantyDetails: "Zopper Extended Care Program" },
      haier: { selling: false, potential: "None", warrantyDetails: "Zopper Standard Protection" },
      godrej: { selling: true, potential: "High", warrantyDetails: "Zopper Premium Coverage" },
      lloyd: { selling: false, potential: "None", warrantyDetails: "Zopper Standard Protection" }
    }
  },
  { 
    id: "3", 
    name: "Starlight Appliances", 
    owner: "Elena Rostova", 
    email: "elena@starlight.com", 
    phone: "+1 (555) 038-1928", 
    phone2: "+1 (555) 038-2233",
    address: "456 Broadway, New York, NY", 
    category: "Electronics", 
    status: "Onboarded", 
    warranty: "Third-Party",
    brands: {
      hitachi: { selling: false, potential: "None", warrantyDetails: "Third-Party Extended Protection" },
      haier: { selling: true, potential: "High", warrantyDetails: "Third-Party Full Assurance" },
      godrej: { selling: false, potential: "None", warrantyDetails: "Third-Party Standard Care" },
      lloyd: { selling: true, potential: "Medium", warrantyDetails: "Third-Party Comprehensive" }
    }
  },
  { 
    id: "4", 
    name: "Pioneer Digital", 
    owner: "Arthur Pendelton", 
    email: "pioneer@digital.com", 
    phone: "+1 (555) 047-3819", 
    phone2: "",
    address: "12 Pine Rd, Seattle, WA", 
    category: "Electronics", 
    status: "Not Aligned", 
    warranty: "Zopper",
    brands: {
      hitachi: { selling: false, potential: "None", warrantyDetails: "Zopper Standard Protection" },
      haier: { selling: false, potential: "None", warrantyDetails: "Zopper Standard Protection" },
      godrej: { selling: false, potential: "None", warrantyDetails: "Zopper Standard Protection" },
      lloyd: { selling: false, potential: "None", warrantyDetails: "Zopper Standard Protection" }
    }
  }
];

const DEFAULT_VISITS = [
  { 
    id: "v1", 
    storeId: "1", 
    date: "2026-05-20", 
    type: "In-Person Check-in", 
    summary: "Discussed Q2 brand distribution expansion. Sarah Jenkins is fully onboarded already and aligns perfectly with our third-party offerings.", 
    status: "Completed", 
    outcome: "Highly Aligned" 
  },
  { 
    id: "v2", 
    storeId: "3", 
    date: "2026-05-22", 
    type: "Follow-up Call", 
    summary: "Discussed Spark warranty campaign. Elena signed off on onboarded details.", 
    status: "Completed", 
    outcome: "Onboarded Signed" 
  },
  { 
    id: "v3", 
    storeId: "2", 
    date: "2026-05-24", 
    type: "Audit Visit", 
    summary: "Initial meet. Showroom has high chances of onboarding next week once owner reviews commission structures.", 
    status: "Pending", 
    outcome: "Needs Follow-up" 
  },
  { 
    id: "v4", 
    storeId: "1", 
    date: "2026-05-25", 
    type: "Follow-up Call", 
    summary: "Configured brand-wise warranty terms for Hitachi and Lloyd in their sales inventory dashboard.", 
    status: "Completed", 
    outcome: "Inventory Synced" 
  }
];

export default function App() {
  // Initialize states with LocalStorage check
  const [stores, setStores] = useState(() => {
    const saved = localStorage.getItem('khuch_crm_stores');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure seed data update checks if warrantyType/warranty exists
      if (parsed.length > 0 && parsed[0].warranty) {
        return parsed;
      }
    }
    return DEFAULT_STORES;
  });

  const [visits, setVisits] = useState(() => {
    const saved = localStorage.getItem('khuch_crm_visits');
    return saved ? JSON.parse(saved) : DEFAULT_VISITS;
  });

  const [isLightTheme, setIsLightTheme] = useState(() => {
    const savedTheme = localStorage.getItem('khuch_crm_theme');
    return savedTheme === 'light';
  });

  // Sync stores state to LocalStorage
  useEffect(() => {
    localStorage.setItem('khuch_crm_stores', JSON.stringify(stores));
  }, [stores]);

  // Sync visits state to LocalStorage
  useEffect(() => {
    localStorage.setItem('khuch_crm_visits', JSON.stringify(visits));
  }, [visits]);

  // Handle Theme switching and toggle class on body tag
  useEffect(() => {
    if (isLightTheme) {
      document.body.classList.add('light-theme');
      localStorage.setItem('khuch_crm_theme', 'light');
    } else {
      document.body.classList.remove('light-theme');
      localStorage.setItem('khuch_crm_theme', 'dark');
    }
  }, [isLightTheme]);

  const handleToggleTheme = () => {
    setIsLightTheme(prev => !prev);
  };

  // State Management functions passed to pages
  const handleAddStore = (newStore) => {
    const storeRecord = {
      ...newStore,
      id: (stores.length > 0 ? Math.max(...stores.map(s => parseInt(s.id))) + 1 : 1).toString()
    };
    setStores(prev => [...prev, storeRecord]);
  };

  const handleAddVisit = (newVisit) => {
    const visitRecord = {
      ...newVisit,
      id: `v${visits.length > 0 ? Math.max(...visits.map(v => parseInt(v.id.substring(1)))) + 1 : 1}`
    };
    setVisits(prev => [...prev, visitRecord]);
  };

  // Status Cycle: Onboarded -> Warm Lead -> Not Aligned -> Onboarded
  const handleUpdateStoreStatus = (storeId) => {
    setStores(prev => prev.map(store => {
      if (store.id === storeId) {
        let nextStatus;
        if (store.status === 'Onboarded') {
          nextStatus = 'Warm Lead';
        } else if (store.status === 'Warm Lead') {
          nextStatus = 'Not Aligned';
        } else {
          nextStatus = 'Onboarded';
        }
        return {
          ...store,
          status: nextStatus
        };
      }
      return store;
    }));
  };

  const handleDeleteStore = (storeId) => {
    // Delete store
    setStores(prev => prev.filter(s => s.id !== storeId));
    // Cascade delete visits for this store
    setVisits(prev => prev.filter(v => v.storeId !== storeId));
  };

  return (
    <BrowserRouter>
      <div className="app-container">
        {/* Sticky Glass Navbar with theme toggling */}
        <Navbar isLightTheme={isLightTheme} onToggleTheme={handleToggleTheme} />
        
        {/* Main Content Render Area */}
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard stores={stores} visits={visits} />} />
            
            <Route 
              path="/store/:id" 
              element={
                <StoreDetails 
                  stores={stores} 
                  visits={visits} 
                  onUpdateStoreStatus={handleUpdateStoreStatus}
                  onDeleteStore={handleDeleteStore}
                />
              } 
            />
            
            <Route path="/add-store" element={<AddStore onAddStore={handleAddStore} />} />
            
            <Route path="/add-visit" element={<AddVisit stores={stores} onAddVisit={handleAddVisit} />} />
            
            <Route path="/ai-assistant" element={<AIAssistant />} />

            <Route path="/confidence-stores" element={<ConfidenceStores />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

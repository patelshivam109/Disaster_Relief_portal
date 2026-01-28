import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  MapPin, 
  AlertTriangle, 
  Users, 
  Activity, 
  MoreHorizontal 
} from 'lucide-react';

// 1. Rich Mock Data
// We use diverse data to show off the UI's capability to handle different states.
const MOCK_DISASTERS = [
  {
    id: 1,
    title: "Coastal Flood Warning",
    location: "Kerala, India",
    severity: "Critical",
    status: "Active",
    affected: "12,000+",
    type: "Flood",
    lastUpdate: "10 mins ago"
  },
  {
    id: 2,
    title: "Urban Fire Outbreak",
    location: "Mumbai, Mahim",
    severity: "High",
    status: "Active",
    affected: "450",
    type: "Fire",
    lastUpdate: "2 hours ago"
  },
  {
    id: 3,
    title: "Magnitude 4.5 Earthquake",
    location: "Assam Region",
    severity: "Moderate",
    status: "Recovering",
    affected: "2,300",
    type: "Earthquake",
    lastUpdate: "1 day ago"
  },
  {
    id: 4,
    title: "Industrial Chemical Leak",
    location: "Pune Industrial Zone",
    severity: "Critical",
    status: "Contained",
    affected: "120",
    type: "Hazmat",
    lastUpdate: "3 hours ago"
  },
  {
    id: 5,
    title: "Cyclonic Storm Shelter",
    location: "Odisha Coast",
    severity: "High",
    status: "Preparing",
    affected: "50,000",
    type: "Hurricane",
    lastUpdate: "5 hours ago"
  },
  {
    id: 6,
    title: "Drought Relief Program",
    location: "Rajasthan, West",
    severity: "Moderate",
    status: "Ongoing",
    affected: "15,000",
    type: "Drought",
    lastUpdate: "1 week ago"
  }
];

// Helper to determine badge colors based on severity
const getSeverityColor = (severity) => {
  switch (severity.toLowerCase()) {
    case 'critical': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800';
    case 'high': return 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-800';
    default: return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800';
  }
};

// Helper for status indicators
const getStatusColor = (status) => {
  if (status === 'Active') return 'text-green-600 dark:text-green-400';
  if (status === 'Critical') return 'text-red-600 dark:text-red-400';
  return 'text-gray-500 dark:text-gray-400';
};

const Disasters = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  // Filter Logic
  const filteredDisasters = MOCK_DISASTERS.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.location.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'All' || item.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 page-fade-in">
      
      {/* --- Page Header --- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
            Disaster Operations
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Monitor active incidents and allocate response teams.
          </p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-colors cursor-pointer">
          + Report New Incident
        </button>
      </div>

      {/* --- Filters & Search Bar --- */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search Input */}
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search by title or location..." 
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Filter Dropdown & Sort */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 cursor-pointer w-full md:w-auto">
            <Filter className="h-4 w-4 text-gray-500 dark:text-gray-400" />
            <select 
              className="bg-transparent text-sm text-gray-700 dark:text-gray-200 focus:outline-none cursor-pointer w-full"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Recovering">Recovering</option>
              <option value="Contained">Contained</option>
            </select>
          </div>
        </div>
      </div>

      {/* --- Card Grid --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredDisasters.map((disaster) => (
          <div 
            key={disaster.id} 
            className="group bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-lg hover:border-blue-300 dark:hover:border-blue-700 transition-all duration-300 relative overflow-hidden"
          >
            {/* Top Row: Type & Severity */}
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-blue-600 dark:text-blue-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getSeverityColor(disaster.severity)}`}>
                {disaster.severity} Priority
              </span>
            </div>

            {/* Content */}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {disaster.title}
            </h3>
            
            <div className="space-y-2 mt-4">
              <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                <MapPin className="h-4 w-4 mr-2" />
                {disaster.location}
              </div>
              <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                <Users className="h-4 w-4 mr-2" />
                {disaster.affected} Affected
              </div>
              <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
                <Activity className="h-4 w-4 mr-2" />
                Status: <span className={`ml-1 font-medium ${getStatusColor(disaster.status)}`}>{disaster.status}</span>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-center text-xs text-gray-400">
              <span>Updated {disaster.lastUpdate}</span>
              <button className="text-blue-600 dark:text-blue-400 font-medium hover:underline flex items-center">
                Manage Operation
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Empty State Handling */}
      {filteredDisasters.length === 0 && (
        <div className="text-center py-20">
          <p className="text-gray-500 dark:text-gray-400 text-lg">No disasters found matching your criteria.</p>
          <button 
            onClick={() => {setSearchTerm(''); setFilterStatus('All');}}
            className="mt-2 text-blue-600 hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
};

export default Disasters;
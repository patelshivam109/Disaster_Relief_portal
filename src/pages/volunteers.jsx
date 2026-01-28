import React, { useState } from 'react';
import { 
  UserCheck, 
  Clock, 
  ShieldCheck, 
  Mail, 
  Filter, 
  Search, 
  Award,
  ChevronRight,
  Users
} from 'lucide-react';

// --- MOCK DATA: VOLUNTEERS ---
const VOLUNTEER_DATA = [
  { 
    id: 1, 
    name: "Arjun Mehta", 
    email: "arjun.m@example.com", 
    skills: ["First Aid", "Driving"], 
    status: "Verified", 
    joined: "Jan 12, 2026",
    hours: 48
  },
  { 
    id: 2, 
    name: "Sarah Jenkins", 
    email: "s.jenkins@test.com", 
    skills: ["Translation", "Logistics"], 
    status: "Pending", 
    joined: "Jan 20, 2026",
    hours: 0
  },
  { 
    id: 3, 
    name: "Michael Kwok", 
    email: "m.kwok@service.org", 
    skills: ["Medical", "Heavy Lifting"], 
    status: "Verified", 
    joined: "Dec 05, 2025",
    hours: 124
  },
  { 
    id: 4, 
    name: "Elena Rodriguez", 
    email: "elena.rod@webmail.com", 
    skills: ["Counseling", "Social Media"], 
    status: "Under Review", 
    joined: "Jan 22, 2026",
    hours: 0
  }
];

const Volunteers = () => {
  const [searchTerm, setSearchTerm] = useState('');

  // Helper for Status UI
  const getStatusConfig = (status) => {
    switch (status) {
      case 'Verified': 
        return { icon: <ShieldCheck className="h-4 w-4" />, color: 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20' };
      case 'Under Review': 
        return { icon: <Clock className="h-4 w-4" />, color: 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/20' };
      default: 
        return { icon: <UserCheck className="h-4 w-4" />, color: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20' };
    }
  };

  const filteredVolunteers = VOLUNTEER_DATA.filter(v => 
    v.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    v.skills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6 page-fade-in">
      
      {/* --- Header --- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
            Volunteer Network
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Manage your workforce and verify incoming applications.
          </p>
        </div>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm transition-all transform hover:scale-[1.02] cursor-pointer">
          Invite Volunteers
        </button>
      </div>

      {/* --- Stat Overview Snippets --- */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-full">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Total Active</p>
            <p className="text-xl font-bold dark:text-white">1,284</p>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center gap-4">
          <div className="p-3 bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 rounded-full">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Applications</p>
            <p className="text-xl font-bold dark:text-white">42</p>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 flex items-center gap-4">
          <div className="p-3 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-semibold">Hours Logged</p>
            <p className="text-xl font-bold dark:text-white">8,420</p>
          </div>
        </div>
      </div>

      {/* --- Search & Filter --- */}
      <div className="flex bg-white dark:bg-gray-800 p-2 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="relative flex-1 flex items-center">
          <Search className="absolute left-3 h-4 w-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Filter by name or skills (e.g. 'First Aid')..."
            className="w-full pl-10 pr-4 py-2 bg-transparent text-sm text-gray-700 dark:text-gray-200 focus:outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* --- Volunteer List --- */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Volunteer</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Skills & Expertise</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {filteredVolunteers.map((v) => {
                const status = getStatusConfig(v.status);
                return (
                  <tr key={v.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-700/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center font-bold text-gray-600 dark:text-gray-200">
                          {v.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{v.name}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">{v.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {v.skills.map((skill, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[10px] rounded font-medium border border-gray-200 dark:border-gray-600">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${status.color}`}>
                        {status.icon}
                        {v.status}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 p-1 transition-colors">
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Volunteers;
'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { getLostItems, getFoundItems, saveUserProfile, logActivity } from '@/services/db';
import { LostItem, FoundItem, UserProfile } from '@/types';
import {
  User,
  History,
  Settings,
  Mail,
  GraduationCap,
  Bell,
  Sun,
  Moon,
  CheckCircle,
  AlertTriangle,
  Camera,
  RefreshCw,
  Edit2,
  Trash2,
  Lock,
  ArrowRight,
  MapPin
} from 'lucide-react';

export default function ProfilePage() {
  const { user, darkMode, toggleDarkMode } = useAuth();
  
  // Tabs state
  const [activeTab, setActiveTab] = useState<'history' | 'settings'>('history');

  // Stats & Data
  const [myLostItems, setMyLostItems] = useState<LostItem[]>([]);
  const [myFoundItems, setMyFoundItems] = useState<FoundItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit Profile States
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editStudentId, setEditStudentId] = useState('');
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [emailNotif, setEmailNotif] = useState(true);
  
  const [saveLoading, setSaveLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Sync edit profile values when user loads
  useEffect(() => {
    if (user) {
      setEditName(user.name);
      setEditDept(user.department || '');
      setEditStudentId(user.studentId || '');
      setNotifEnabled(user.settings.notificationsEnabled);
      setEmailNotif(user.settings.emailNotifications);
    }
  }, [user]);

  // Read search tab param
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'history' || tab === 'settings') {
        setActiveTab(tab as any);
      }
    }
  }, []);

  const loadPersonalHistory = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const lost = await getLostItems({ userId: user.uid });
      const found = await getFoundItems({ userId: user.uid });
      setMyLostItems(lost);
      setMyFoundItems(found);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPersonalHistory();
  }, [user]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!editName) {
      setErrorMsg('Name field is required.');
      return;
    }

    setSaveLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    const updatedProfile: UserProfile = {
      ...user,
      name: editName,
      department: editDept,
      studentId: editStudentId,
      settings: {
        darkMode,
        notificationsEnabled: notifEnabled,
        emailNotifications: emailNotif
      }
    };

    try {
      await saveUserProfile(updatedProfile);
      
      // Log activity
      await logActivity({
        id: `log_${Date.now()}`,
        userId: user.uid,
        userName: editName,
        role: user.role,
        action: 'Update Settings',
        details: 'Updated profile information and preferences',
        timestamp: Date.now()
      });

      setSuccessMsg('Profile settings updated successfully!');
      
      // Auto reload session states in useAuth (handled via refresh trigger or state reference)
      setTimeout(() => {
        setSuccessMsg('');
        window.location.reload(); // Refresh session states
      }, 1500);

    } catch (e: any) {
      setErrorMsg(e.message || 'Failed to update profile.');
    } finally {
      setSaveLoading(false);
    }
  };

  if (!user) return null;

  // Compute metrics
  const totalMyLost = myLostItems.length;
  const totalMyFound = myFoundItems.length;
  const myReturnedCount = myLostItems.filter((i) => i.status === 'returned').length + 
                          myFoundItems.filter((i) => i.status === 'returned').length;

  // Combine personal items
  const personalItemsFeed = [
    ...myLostItems.map((i) => ({ ...i, type: 'lost' })),
    ...myFoundItems.map((i) => ({ ...i, type: 'found' }))
  ].sort((a, b) => b.timestamp - a.timestamp);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Profile Info Header */}
      <div className="glass-panel p-6 flex flex-col md:flex-row items-center justify-between gap-6 bg-gradient-to-r from-primary/5 to-teal-500/5 border-primary/10">
        <div className="flex flex-col md:flex-row items-center gap-4 text-center md:text-left">
          {user.profilePicture ? (
            <img src={user.profilePicture} alt={user.name} className="w-20 h-20 rounded-2xl object-cover border-2 border-primary/40 shadow-md" />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-primary-grad text-white font-bold flex items-center justify-center text-2xl shadow-md">
              {user.name.charAt(0)}
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-primary/10 text-primary rounded-full">
                {user.role}
              </span>
              <span className="text-[10px] bg-foreground/5 font-bold px-2 py-0.5 rounded text-foreground/50">
                {user.department || 'General Studies'}
              </span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight mt-1">{user.name}</h2>
            <div className="text-xs text-foreground/60 mt-1 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5" /> {user.email} &bull; ID: {user.studentId || 'N/A'}
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex gap-4">
          <div className="text-center bg-foreground/[0.02] border border-glass-border px-4 py-2 rounded-xl">
            <span className="text-[9px] text-foreground/50 uppercase font-bold block">Lost reports</span>
            <span className="text-lg font-extrabold text-red-500">{totalMyLost}</span>
          </div>
          <div className="text-center bg-foreground/[0.02] border border-glass-border px-4 py-2 rounded-xl">
            <span className="text-[9px] text-foreground/50 uppercase font-bold block">Found reports</span>
            <span className="text-lg font-extrabold text-teal-500">{totalMyFound}</span>
          </div>
          <div className="text-center bg-foreground/[0.02] border border-glass-border px-4 py-2 rounded-xl">
            <span className="text-[9px] text-foreground/50 uppercase font-bold block">Recovered</span>
            <span className="text-lg font-extrabold text-green-500">{myReturnedCount}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 p-1 bg-foreground/5 rounded-lg border border-glass-border max-w-sm">
        <button
          onClick={() => setActiveTab('history')}
          className={`py-2 rounded-md text-xs font-bold transition-all ${
            activeTab === 'history' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/60'
          }`}
        >
          <History className="w-4 h-4 inline-block mr-1.5" /> My History
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`py-2 rounded-md text-xs font-bold transition-all ${
            activeTab === 'settings' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/60'
          }`}
        >
          <Settings className="w-4 h-4 inline-block mr-1.5" /> Preferences
        </button>
      </div>

      {/* Tab Panels */}
      <div className="glass-panel p-6">
        
        {/* PANEL A: HISTORY LOGS */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            <h3 className="font-extrabold text-base border-b pb-4 mb-2">Personal Activity Feed</h3>
            
            {loading ? (
              <div className="text-center py-10">
                <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto mb-2" />
                <span className="text-xs text-foreground/60">Loading reports history...</span>
              </div>
            ) : personalItemsFeed.length === 0 ? (
              <div className="text-center py-12 text-xs text-foreground/50 border-dashed border rounded-xl">
                You haven't reported any lost or found items yet.
              </div>
            ) : (
              <div className="space-y-3">
                {personalItemsFeed.map((item) => {
                  const name = 'name' in item ? item.name : item.detectedName;
                  const location = 'location' in item ? item.location.campusLocation : item.foundLocation;
                  const image = 'imageUrls' in item ? item.imageUrls[0] : item.imageUrl;

                  return (
                    <div key={item.id} className="p-3 bg-foreground/[0.01] rounded-xl border border-glass-border/40 flex justify-between items-center gap-4 text-xs hover:bg-foreground/[0.02] transition">
                      <div className="flex items-center gap-3 min-w-0">
                        <img src={image} alt={name} className="w-12 h-12 rounded-lg object-cover border flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-foreground/90 truncate">{name}</span>
                            <span className={`text-[8px] font-bold uppercase px-1.5 py-0.5 rounded ${
                              item.type === 'lost' ? 'bg-red-500/15 text-red-500' : 'bg-teal-500/15 text-teal-500'
                            }`}>
                              {item.type}
                            </span>
                          </div>
                          
                          <div className="text-[10px] text-foreground/50 mt-1 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-primary" /> <span>{location}</span>
                            <span>&bull;</span>
                            <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                          item.status === 'returned'
                            ? 'bg-green-500/10 text-green-500 border-green-500/20'
                            : item.status === 'matched'
                            ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                            : 'bg-foreground/5 text-foreground/60 border-glass-border'
                        }`}>
                          {item.status}
                        </span>
                        
                        <button
                          onClick={() => window.location.href = `/items/${item.id}`}
                          className="p-1 rounded-md bg-foreground/5 hover:bg-foreground/10 text-foreground/80"
                          title="View Details"
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* PANEL B: PREFERENCES & SETTINGS */}
        {activeTab === 'settings' && (
          <div className="max-w-xl space-y-6">
            <h3 className="font-extrabold text-base border-b pb-4 mb-2">Preferences & Configurations</h3>
            
            {successMsg && (
              <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-500 rounded-lg text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0 animate-bounce" />
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-5 text-xs">
              {/* Account properties */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full glass-input text-xs"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    value={editDept}
                    onChange={(e) => setEditDept(e.target.value)}
                    className="w-full glass-input text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
                  Student / Employee ID Card Reference
                </label>
                <input
                  type="text"
                  value={editStudentId}
                  onChange={(e) => setEditStudentId(e.target.value)}
                  className="w-full glass-input text-xs"
                />
              </div>

              <h4 className="font-bold border-b pb-2 pt-2 text-foreground/70 flex items-center gap-1.5"><Bell className="w-4 h-4" /> Notification Alerts</h4>

              {/* Setting toggles */}
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold">In-App Banner Notifications</div>
                    <p className="text-[10px] text-foreground/50 mt-0.5">Alerts when AI matching scanner locates item matches.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifEnabled}
                    onChange={(e) => setNotifEnabled(e.target.checked)}
                    className="rounded text-primary focus:ring-primary h-4 w-4 bg-transparent border-glass-border"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-glass-border/30 pt-3">
                  <div>
                    <div className="font-bold">Automated Email Dispatches</div>
                    <p className="text-[10px] text-foreground/50 mt-0.5">Dispatches emails when claims are verified.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailNotif}
                    onChange={(e) => setEmailNotif(e.target.checked)}
                    className="rounded text-primary focus:ring-primary h-4 w-4 bg-transparent border-glass-border"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-glass-border/30 pt-3">
                  <div>
                    <div className="font-bold">Global Dashboard Theme</div>
                    <p className="text-[10px] text-foreground/50 mt-0.5">Toggle default system skin modes.</p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleDarkMode}
                    className="p-1.5 rounded-lg border glass-card text-xs flex items-center gap-1.5 font-bold hover:bg-foreground/5 transition"
                  >
                    {darkMode ? (
                      <>
                        <Sun className="w-3.5 h-3.5 text-yellow-400" /> Light Mode
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5 text-indigo-400" /> Dark Mode
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-glass-border">
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="bg-primary-grad text-white font-bold py-2.5 px-6 rounded-lg shadow-md hover:opacity-95 transition flex items-center gap-1.5"
                >
                  {saveLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    'Save Preferences'
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}

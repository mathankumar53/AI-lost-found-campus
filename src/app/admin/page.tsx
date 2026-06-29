'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  getAllUsers,
  getLostItems,
  getFoundItems,
  getMatches,
  getLogs,
  suspendUser,
  deleteUser,
  updateMatchStatus,
  createNotification,
  logActivity
} from '@/services/db';
import { UserProfile, LostItem, FoundItem, MatchResult, ActivityLog } from '@/types';
import {
  ShieldAlert,
  Users,
  FileText,
  Camera,
  CheckCircle,
  HelpCircle,
  Eye,
  Trash2,
  UserX,
  AlertTriangle,
  FileCode,
  Sparkles,
  Megaphone,
  RefreshCw,
  Bell,
  Search
} from 'lucide-react';

type AdminTab = 'users' | 'matches' | 'logs' | 'broadcast';

export default function AdminDashboard() {
  const { user } = useAuth();
  const router = useRouter();

  // Navigation tab
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  // Admin Data States
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [lostList, setLostList] = useState<LostItem[]>([]);
  const [foundList, setFoundList] = useState<FoundItem[]>([]);
  const [matchesList, setMatchesList] = useState<MatchResult[]>([]);
  const [logsList, setLogsList] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Broadcast state
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  // Search filter
  const [userSearch, setUserSearch] = useState('');

  // Security Role Check
  useEffect(() => {
    if (user && user.role !== 'admin') {
      router.push('/');
    }
  }, [user, router]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const users = await getAllUsers();
      const lost = await getLostItems();
      const found = await getFoundItems();
      const matches = await getMatches();
      const logs = await getLogs();

      setUsersList(users);
      setLostList(lost);
      setFoundList(found);
      setMatchesList(matches);
      setLogsList(logs);
    } catch (e) {
      console.error('Failed to load admin logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user]);

  // Handle Suspend
  const handleSuspend = async (uid: string) => {
    if (confirm('Are you sure you want to suspend this user?')) {
      await suspendUser(uid);
      await loadAdminData();
    }
  };

  // Handle Delete User
  const handleDeleteUser = async (uid: string) => {
    if (confirm('Are you sure you want to permanently delete this user?')) {
      await deleteUser(uid);
      await loadAdminData();
    }
  };

  // Handle Match action
  const handleMatchAction = async (matchId: string, action: 'verified' | 'rejected') => {
    await updateMatchStatus(matchId, action);
    await loadAdminData();
  };

  // Send system-wide announcement broadcast
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle || !broadcastMessage || !user) return;

    setLoading(true);
    try {
      // Loop and create a notification for every registered user
      const promises = usersList.map((targetUser) =>
        createNotification({
          id: `notif_broadcast_${Date.now()}_${targetUser.uid}`,
          userId: targetUser.uid,
          type: 'admin_announcement',
          title: `Announcement: ${broadcastTitle}`,
          message: broadcastMessage,
          read: false,
          createdAt: Date.now()
        })
      );
      await Promise.all(promises);

      // Log action
      await logActivity({
        id: `log_${Date.now()}`,
        userId: user.uid,
        userName: user.name,
        role: user.role,
        action: 'Broadcast Announcement',
        details: `Sent announcement: ${broadcastTitle}`,
        timestamp: Date.now()
      });

      setBroadcastSuccess(true);
      setBroadcastTitle('');
      setBroadcastMessage('');
      
      // Auto dismiss success banner
      setTimeout(() => setBroadcastSuccess(false), 3000);
      await loadAdminData();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center text-center space-y-4">
        <ShieldAlert className="w-12 h-12 text-red-500 animate-bounce" />
        <h3 className="text-xl font-bold text-red-500">Access Restricted</h3>
        <p className="text-sm text-foreground/60 max-w-sm">
          You require administrative credentials to access this dashboard management module.
        </p>
      </div>
    );
  }

  if (loading && usersList.length === 0) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-12 bg-foreground/5 rounded-xl w-48"></div>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 bg-foreground/5 rounded-xl"></div>
          ))}
        </div>
        <div className="h-80 bg-foreground/5 rounded-2xl"></div>
      </div>
    );
  }

  // Statistics Computations
  const totalUsers = usersList.length;
  const totalLost = lostList.length;
  const totalFound = foundList.length;
  const activeMatches = matchesList.filter((m) => m.status === 'pending').length;
  const returnedCount = lostList.filter((i) => i.status === 'returned').length + 
                        foundList.filter((i) => i.status === 'returned').length;

  // Filter users based on search
  const filteredUsers = usersList.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.studentId && u.studentId.toLowerCase().includes(userSearch.toLowerCase()))
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Page Title */}
      <div className="flex justify-between items-center border-b border-glass-border pb-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight text-red-500 flex items-center gap-2">
            <ShieldAlert className="w-8 h-8 text-red-500" /> Admin Control Center
          </h2>
          <p className="text-xs text-foreground/60 mt-1">Configure user accounts, audit logs, and override AI matching reviews.</p>
        </div>

        <button
          onClick={loadAdminData}
          className="p-2.5 rounded-lg border glass-card text-foreground/75 hover:text-foreground transition flex items-center gap-1 text-xs"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Admin Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Total Users */}
        <div className="glass-panel p-4 flex items-center space-x-3.5 shadow-xs">
          <div className="bg-blue-500/10 p-2.5 rounded-lg text-blue-500">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-foreground/60 uppercase font-bold block">Total Users</span>
            <span className="text-xl font-bold">{totalUsers}</span>
          </div>
        </div>

        {/* Total Lost */}
        <div className="glass-panel p-4 flex items-center space-x-3.5 shadow-xs">
          <div className="bg-red-500/10 p-2.5 rounded-lg text-red-500">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-foreground/60 uppercase font-bold block">Lost Reports</span>
            <span className="text-xl font-bold">{totalLost}</span>
          </div>
        </div>

        {/* Total Found */}
        <div className="glass-panel p-4 flex items-center space-x-3.5 shadow-xs">
          <div className="bg-teal-500/10 p-2.5 rounded-lg text-teal-500">
            <Camera className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-foreground/60 uppercase font-bold block">Found Reports</span>
            <span className="text-xl font-bold">{totalFound}</span>
          </div>
        </div>

        {/* Active Matches */}
        <div className="glass-panel p-4 flex items-center space-x-3.5 shadow-xs">
          <div className="bg-yellow-500/10 p-2.5 rounded-lg text-yellow-500 animate-pulse">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-foreground/60 uppercase font-bold block">AI Matches</span>
            <span className="text-xl font-bold text-yellow-500">{activeMatches}</span>
          </div>
        </div>

        {/* Successful Recoveries */}
        <div className="glass-panel p-4 flex items-center space-x-3.5 shadow-xs">
          <div className="bg-green-500/10 p-2.5 rounded-lg text-green-500">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-foreground/60 uppercase font-bold block">Recovered</span>
            <span className="text-xl font-bold text-green-500">{returnedCount}</span>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="grid grid-cols-4 p-1 bg-foreground/5 rounded-lg border border-glass-border max-w-xl">
        <button
          onClick={() => setActiveTab('users')}
          className={`py-2 rounded-md text-xs font-bold transition-all ${
            activeTab === 'users' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/60'
          }`}
        >
          Users List
        </button>
        <button
          onClick={() => setActiveTab('matches')}
          className={`py-2 rounded-md text-xs font-bold transition-all ${
            activeTab === 'matches' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/60'
          }`}
        >
          Proposals ({activeMatches})
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`py-2 rounded-md text-xs font-bold transition-all ${
            activeTab === 'logs' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/60'
          }`}
        >
          Audit Logs
        </button>
        <button
          onClick={() => setActiveTab('broadcast')}
          className={`py-2 rounded-md text-xs font-bold transition-all ${
            activeTab === 'broadcast' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/60'
          }`}
        >
          Broadcast
        </button>
      </div>

      {/* Tab Panel contents */}
      <div className="glass-panel p-6">
        
        {/* TAB 1: USER MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center gap-4 border-b pb-4 mb-2">
              <h3 className="font-extrabold text-base">Registered Campus Accounts</h3>
              <div className="relative max-w-xs w-full">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-foreground/40" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user name or ID..."
                  className="w-full pl-9 glass-input text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-glass-border text-foreground/50 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Profile</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">ID Reference</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4 text-right">Moderation Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-glass-border/30">
                  {filteredUsers.map((u) => (
                    <tr key={u.uid} className="hover:bg-foreground/[0.01]">
                      <td className="py-3.5 px-4 flex items-center gap-3">
                        <div className="bg-primary/10 w-9 h-9 rounded-full font-bold flex items-center justify-center text-primary text-xs">
                          {u.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-foreground/90">{u.name}</div>
                          <div className="text-[10px] text-foreground/50">{u.email}</div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                          u.role === 'admin'
                            ? 'bg-red-500/10 text-red-500'
                            : u.role === 'faculty'
                            ? 'bg-teal-500/10 text-teal-500'
                            : 'bg-blue-500/10 text-blue-500'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium">{u.studentId || 'N/A'}</td>
                      <td className="py-3.5 px-4 text-foreground/75">{u.department || 'General Studies'}</td>
                      <td className="py-3.5 px-4 text-right">
                        {u.uid !== user?.uid ? (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleSuspend(u.uid)}
                              className="p-1.5 rounded-lg border hover:bg-yellow-500/10 hover:border-yellow-500/30 text-yellow-500 transition"
                              title="Suspend User"
                            >
                              <UserX className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.uid)}
                              className="p-1.5 rounded-lg border hover:bg-red-500/10 hover:border-red-500/30 text-red-500 transition"
                              title="Delete Account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-foreground/40 italic font-medium px-2">Active Admin</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: MATCH PROPOSALS OVERRIDE */}
        {activeTab === 'matches' && (
          <div className="space-y-4">
            <h3 className="font-extrabold text-base border-b pb-4 mb-2">Pending Match Approvals</h3>
            
            {matchesList.filter(m => m.status === 'pending').length === 0 ? (
              <div className="text-center py-12 text-xs text-foreground/50">
                No match proposals pending moderation.
              </div>
            ) : (
              <div className="space-y-4">
                {matchesList
                  .filter((m) => m.status === 'pending')
                  .map((match) => (
                    <div key={match.id} className="p-4 bg-foreground/5 rounded-xl border border-glass-border flex flex-col md:flex-row justify-between md:items-center gap-4 text-xs">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-gradient">Similarity: {match.score}%</span>
                          <span className="px-2 py-0.5 bg-yellow-500/15 text-yellow-500 border border-yellow-500/20 text-[9px] font-bold rounded">Awaiting Approval</span>
                        </div>
                        <div className="flex gap-4 text-[10px] text-foreground/60">
                          <div><span className="font-bold text-foreground/40">Lost ID:</span> <span className="font-mono">{match.lostItemId}</span></div>
                          <div><span className="font-bold text-foreground/40">Found ID:</span> <span className="font-mono">{match.foundItemId}</span></div>
                        </div>
                        
                        {/* Breakdown tag clouds */}
                        <div className="flex flex-wrap gap-1.5 text-[9px] pt-1">
                          <span className="bg-foreground/5 px-2 py-0.5 rounded text-foreground/60">Name: {match.breakdown.nameMatch}/25</span>
                          <span className="bg-foreground/5 px-2 py-0.5 rounded text-foreground/60">Color: {match.breakdown.colorMatch}/10</span>
                          <span className="bg-foreground/5 px-2 py-0.5 rounded text-foreground/60">Category: {match.breakdown.categoryMatch}/15</span>
                          <span className="bg-foreground/5 px-2 py-0.5 rounded text-foreground/60">Location: {match.breakdown.locationMatch}/15</span>
                          <span className="bg-foreground/5 px-2 py-0.5 rounded text-foreground/60">OCR: {match.breakdown.ocrMatch}/10</span>
                        </div>
                      </div>

                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleMatchAction(match.id, 'verified')}
                          className="bg-green-500 text-white font-bold px-3.5 py-2 rounded-lg hover:shadow-md transition text-[10px] flex items-center gap-1"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Approve Claim
                        </button>
                        <button
                          onClick={() => handleMatchAction(match.id, 'rejected')}
                          className="bg-red-500 text-white font-bold px-3.5 py-2 rounded-lg hover:shadow-md transition text-[10px] flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Reject Match
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AUDIT LOGS */}
        {activeTab === 'logs' && (
          <div className="space-y-4">
            <h3 className="font-extrabold text-base border-b pb-4 mb-2">Campus Security Logs</h3>
            
            <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
              {logsList.length === 0 ? (
                <div className="text-center py-12 text-xs text-foreground/50">
                  Audit logs empty.
                </div>
              ) : (
                logsList.map((log) => (
                  <div key={log.id} className="p-3 bg-foreground/[0.01] rounded-lg border border-glass-border/30 flex justify-between items-center text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground/90">{log.action}</span>
                        <span className="text-[9px] bg-foreground/5 px-1.5 py-0.5 rounded font-mono text-foreground/60">
                          {log.userName} ({log.role})
                        </span>
                      </div>
                      <p className="text-[10px] text-foreground/60">{log.details}</p>
                    </div>
                    
                    <span className="text-[10px] font-mono text-foreground/40">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: BROADCAST ANNOUNCEMENT */}
        {activeTab === 'broadcast' && (
          <div className="space-y-6 max-w-xl">
            <div className="border-b pb-4">
              <h3 className="font-extrabold text-base">Broadcast Announcement</h3>
              <p className="text-[11px] text-foreground/50">Dispatches an instant notification message to every registered user profile.</p>
            </div>

            {broadcastSuccess && (
              <div className="p-3.5 bg-green-500/10 border border-green-500/30 text-green-500 rounded-lg text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 flex-shrink-0 animate-bounce" />
                <span>Announcement broadcasted successfully!</span>
              </div>
            )}

            <form onSubmit={handleSendBroadcast} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Announcement Title
                </label>
                <input
                  type="text"
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="e.g. Canteen Maintenance Alerts / System Update"
                  className="w-full glass-input text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Announcement Message Content
                </label>
                <textarea
                  value={broadcastMessage}
                  onChange={(e) => setBroadcastMessage(e.target.value)}
                  placeholder="Write clear notice guidelines here..."
                  rows={4}
                  className="w-full glass-input text-xs"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="bg-primary-grad text-white font-bold py-3 px-6 rounded-lg text-xs shadow-md transition hover:opacity-95 flex items-center gap-1.5"
              >
                {loading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <>
                    <Megaphone className="w-4 h-4" /> Send Campus Broadcast
                  </>
                )}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { getLostItems, getFoundItems, getMatches } from '@/services/db';
import { LostItem, FoundItem, MatchResult } from '@/types';
import {
  FileText,
  PlusCircle,
  Camera,
  QrCode,
  Search,
  CheckCircle,
  AlertTriangle,
  HelpCircle,
  TrendingUp,
  MapPin,
  Clock,
  ChevronRight,
  Sparkles,
  BarChart2
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const [foundItems, setFoundItems] = useState<FoundItem[]>([]);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const lost = await getLostItems();
        const found = await getFoundItems();
        const mtch = await getMatches();
        setLostItems(lost);
        setFoundItems(found);
        setMatches(mtch);
      } catch (e) {
        console.error('Failed to load dashboard data:', e);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  // Compute Statistics
  const activeLostCount = lostItems.filter((i) => i.status !== 'returned').length;
  const activeFoundCount = foundItems.filter((i) => i.status !== 'returned').length;
  const returnedCount = lostItems.filter((i) => i.status === 'returned').length + 
                        foundItems.filter((i) => i.status === 'returned').length;
  
  // Dynamic Success Rate
  const totalItems = lostItems.length + foundItems.length;
  const successRate = totalItems > 0 ? Math.round((returnedCount / totalItems) * 100) : 86;

  // Recent Activity Feed Combine
  const recentActivity = [
    ...lostItems.map((item) => ({
      id: `act_l_${item.id}`,
      type: 'lost',
      name: item.name,
      time: item.timestamp,
      location: item.location.campusLocation,
      status: item.status,
      image: item.imageUrls[0]
    })),
    ...foundItems.map((item) => ({
      id: `act_f_${item.id}`,
      type: 'found',
      name: item.detectedName,
      time: item.timestamp,
      location: item.foundLocation,
      status: item.status,
      image: item.imageUrl
    }))
  ]
    .sort((a, b) => b.time - a.time)
    .slice(0, 4);

  // Trending Categories
  const categoryCounts: Record<string, number> = {};
  [...lostItems, ...foundItems].forEach((item) => {
    const cat = item.category;
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  const trendingCategories = Object.entries(categoryCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  // Mock monthly trends for charts (Jan - Jun)
  const monthlyData = [
    { month: 'Jan', lost: 12, found: 8 },
    { month: 'Feb', lost: 19, found: 15 },
    { month: 'Mar', lost: 15, found: 17 },
    { month: 'Apr', lost: 22, found: 20 },
    { month: 'May', lost: 28, found: 24 },
    { month: 'Jun', lost: 18, found: 21 }
  ];

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-20 bg-foreground/5 rounded-2xl w-full"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-foreground/5 rounded-xl"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-64 bg-foreground/5 rounded-2xl lg:col-span-2"></div>
          <div className="h-64 bg-foreground/5 rounded-2xl"></div>
        </div>
      </div>
    );
  }

  const hours = new Date().getHours();
  const greeting = hours < 12 ? 'Good Morning' : hours < 18 ? 'Good Afternoon' : 'Good Evening';

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* 1. Welcome Section */}
      <div className="glass-panel p-6 flex flex-col md:flex-row items-center justify-between gap-6 border-primary/10 bg-gradient-to-r from-primary/5 to-teal-500/5">
        <div className="flex items-center space-x-4">
          {user?.profilePicture ? (
            <img
              src={user.profilePicture}
              alt={user.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-primary shadow-md"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-primary-grad text-white font-bold flex items-center justify-center text-xl shadow-md">
              {user?.name.charAt(0)}
            </div>
          )}
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-primary/15 text-primary">
                {user?.role}
              </span>
              <span className="text-[10px] font-medium text-foreground/50">
                {user?.department}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight mt-1">
              {greeting}, {user?.name.split(' ')[0]}!
            </h1>
            <p className="text-sm text-foreground/60">
              Welcome back to your CampusFind AI control dashboard.
            </p>
          </div>
        </div>
        
        {/* Dynamic Match Alert banner inside welcome */}
        {matches.length > 0 && (
          <div className="flex items-center gap-3 bg-primary/10 border border-primary/20 p-3 rounded-xl max-w-sm">
            <Sparkles className="w-6 h-6 text-primary animate-bounce flex-shrink-0" />
            <div className="text-xs">
              <span className="font-bold text-primary">AI Auto-Matcher active!</span>
              <p className="text-foreground/70">{matches.length} active match proposal{matches.length > 1 ? 's' : ''} awaiting verification.</p>
            </div>
          </div>
        )}
      </div>

      {/* 2. Statistics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Lost Card */}
        <div className="glass-panel p-4 flex items-center space-x-4 hover:shadow-lg transition duration-200">
          <div className="bg-red-500/10 p-3 rounded-xl text-red-500">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-foreground/60 font-medium">Active Lost</div>
            <div className="text-2xl font-bold">{activeLostCount}</div>
            <div className="text-[10px] text-red-500 font-semibold mt-0.5">Belongings lost</div>
          </div>
        </div>

        {/* Active Found Card */}
        <div className="glass-panel p-4 flex items-center space-x-4 hover:shadow-lg transition duration-200">
          <div className="bg-teal-500/10 p-3 rounded-xl text-teal-500">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-foreground/60 font-medium">Active Found</div>
            <div className="text-2xl font-bold">{activeFoundCount}</div>
            <div className="text-[10px] text-teal-500 font-semibold mt-0.5">Objects reported</div>
          </div>
        </div>

        {/* Returned Items Card */}
        <div className="glass-panel p-4 flex items-center space-x-4 hover:shadow-lg transition duration-200">
          <div className="bg-green-500/10 p-3 rounded-xl text-green-500">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-foreground/60 font-medium">Returned Items</div>
            <div className="text-2xl font-bold">{returnedCount}</div>
            <div className="text-[10px] text-green-500 font-semibold mt-0.5">Recovered safely</div>
          </div>
        </div>

        {/* Success Rate Card */}
        <div className="glass-panel p-4 flex items-center space-x-4 hover:shadow-lg transition duration-200">
          <div className="bg-primary/10 p-3 rounded-xl text-primary">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-foreground/60 font-medium">Recovery Rate</div>
            <div className="text-2xl font-bold">{successRate}%</div>
            <div className="text-[10px] text-primary font-semibold mt-0.5">Match success</div>
          </div>
        </div>
      </div>

      {/* 3. Quick Actions */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-foreground/50 mb-3">Quick Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link
            href="/report-lost"
            className="glass-panel p-4 text-center hover:bg-red-500/5 hover:border-red-500/20 group transition-all duration-200 flex flex-col items-center justify-center gap-2"
          >
            <div className="bg-red-500/10 p-3 rounded-xl text-red-500 group-hover:scale-110 transition-transform">
              <PlusCircle className="w-6 h-6" />
            </div>
            <span className="font-bold text-sm">Report Lost Item</span>
            <span className="text-[10px] text-foreground/50">Register missing item & get QR</span>
          </Link>

          <Link
            href="/report-found"
            className="glass-panel p-4 text-center hover:bg-teal-500/5 hover:border-teal-500/20 group transition-all duration-200 flex flex-col items-center justify-center gap-2"
          >
            <div className="bg-teal-500/10 p-3 rounded-xl text-teal-500 group-hover:scale-110 transition-transform">
              <Camera className="w-6 h-6" />
            </div>
            <span className="font-bold text-sm">Report Found Item</span>
            <span className="text-[10px] text-foreground/50">Snap photo for AI recognition</span>
          </Link>

          <Link
            href="/items"
            className="glass-panel p-4 text-center hover:bg-primary/5 hover:border-primary/20 group transition-all duration-200 flex flex-col items-center justify-center gap-2"
          >
            <div className="bg-primary/10 p-3 rounded-xl text-primary group-hover:scale-110 transition-transform">
              <Search className="w-6 h-6" />
            </div>
            <span className="font-bold text-sm">Search Catalog</span>
            <span className="text-[10px] text-foreground/50">Browse items with map/filters</span>
          </Link>

          <Link
            href="/items?scan=true"
            className="glass-panel p-4 text-center hover:bg-indigo-500/5 hover:border-indigo-500/20 group transition-all duration-200 flex flex-col items-center justify-center gap-2"
          >
            <div className="bg-indigo-500/10 p-3 rounded-xl text-indigo-500 group-hover:scale-110 transition-transform">
              <QrCode className="w-6 h-6" />
            </div>
            <span className="font-bold text-sm">Scan QR Code</span>
            <span className="text-[10px] text-foreground/50">Verify claim or fast lookup</span>
          </Link>
        </div>
      </div>

      {/* 4. Split Dashboard Grid (Analytics & Feeds) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Analytics Charts */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-base flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-primary" /> Campus Recovery Analytics
              </h3>
              <span className="text-xs text-foreground/50">Monthly Trend</span>
            </div>

            {/* Custom Responsive CSS Bar Chart */}
            <div className="h-48 flex items-end justify-between gap-2 px-4 border-b border-glass-border pb-2">
              {monthlyData.map((data) => {
                const maxVal = 30; // Scale maximum value
                const lostHeight = `${(data.lost / maxVal) * 100}%`;
                const foundHeight = `${(data.found / maxVal) * 100}%`;

                return (
                  <div key={data.month} className="flex-1 flex flex-col items-center h-full justify-end group">
                    <div className="w-full flex items-end justify-center gap-1.5 h-full">
                      {/* Lost Bar */}
                      <div
                        style={{ height: lostHeight }}
                        className="w-3 md:w-4 bg-red-500 rounded-t-sm transition-all duration-500 relative"
                        title={`Lost: ${data.lost}`}
                      >
                        <span className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-[9px] bg-red-500 text-white rounded px-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {data.lost}
                        </span>
                      </div>
                      {/* Found Bar */}
                      <div
                        style={{ height: foundHeight }}
                        className="w-3 md:w-4 bg-teal-500 rounded-t-sm transition-all duration-500 relative"
                        title={`Found: ${data.found}`}
                      >
                        <span className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-[9px] bg-teal-500 text-white rounded px-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {data.found}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-semibold mt-2 text-foreground/60">{data.month}</span>
                  </div>
                );
              })}
            </div>
            
            {/* Chart Legend */}
            <div className="flex justify-center items-center gap-6 mt-4 text-xs font-medium">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-sm"></div>
                <span>Lost Reports</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-teal-500 rounded-sm"></div>
                <span>Found Reports</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Activities and Categories */}
        <div className="space-y-6">
          {/* Recent Activity */}
          <div className="glass-panel p-6">
            <h3 className="font-bold text-base mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" /> Activity Feed
            </h3>
            
            <div className="space-y-4">
              {recentActivity.length === 0 ? (
                <div className="text-center py-8 text-foreground/50 text-xs">No recent reports</div>
              ) : (
                recentActivity.map((act) => (
                  <div key={act.id} className="flex items-center justify-between gap-3 border-b border-glass-border/30 pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      {act.image ? (
                        <img
                          src={act.image}
                          alt={act.name}
                          className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-foreground/5 flex items-center justify-center flex-shrink-0">
                          <HelpCircle className="w-5 h-5 text-foreground/30" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{act.name}</div>
                        <div className="flex items-center gap-1 text-[10px] text-foreground/50 mt-0.5">
                          <MapPin className="w-3 h-3" />
                          <span className="truncate">{act.location}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end flex-shrink-0">
                      <span
                        className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                          act.type === 'lost'
                            ? 'bg-red-500/10 text-red-500'
                            : 'bg-teal-500/10 text-teal-500'
                        }`}
                      >
                        {act.type}
                      </span>
                      <span className="text-[9px] text-foreground/40 mt-1">
                        {new Date(act.time).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Trending Categories */}
          <div className="glass-panel p-6">
            <h3 className="font-bold text-base mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" /> Trending Lost Items
            </h3>
            
            <div className="space-y-3">
              {trendingCategories.length === 0 ? (
                <div className="text-center py-6 text-foreground/50 text-xs">No entries reported</div>
              ) : (
                trendingCategories.map((cat, idx) => (
                  <div key={cat.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-medium">{cat.name}</span>
                    </div>
                    <span className="px-2 py-0.5 bg-foreground/5 text-foreground/75 rounded-md font-bold text-[10px]">
                      {cat.count} item{cat.count > 1 ? 's' : ''}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

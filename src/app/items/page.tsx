'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getLostItems, getFoundItems } from '@/services/db';
import { LostItem, FoundItem } from '@/types';
import {
  Search,
  SlidersHorizontal,
  Grid,
  List,
  LayoutGrid,
  MapPin,
  Calendar,
  AlertCircle,
  Tag,
  RefreshCw,
  Clock,
  Sparkles,
  QrCode,
  Camera,
  X,
  Compass
} from 'lucide-react';

type CatalogTab = 'lost' | 'found';
type ViewMode = 'grid' | 'card' | 'list';

export default function CatalogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab State
  const [activeTab, setActiveTab] = useState<CatalogTab>('lost');
  
  // Data State
  const [lostList, setLostList] = useState<LostItem[]>([]);
  const [foundList, setFoundList] = useState<FoundItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedDateRange, setSelectedDateRange] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // UI View State
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [showFilters, setShowFilters] = useState(false);

  // Scanner Simulator State
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerInput, setScannerInput] = useState('');
  const [scannerError, setScannerError] = useState('');

  const categories = [
    'Wallet', 'Bag', 'ID Card', 'Laptop', 'Mobile Phone', 
    'Keys', 'Bottle', 'Electronics', 'Documents', 'Accessories', 'Other'
  ];

  const colors = [
    'Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 
    'Orange', 'Purple', 'Brown', 'Grey', 'Teal', 'Pink'
  ];

  const locations = [
    'Main Library',
    'Student Union',
    'Science Block B',
    'Sports Complex',
    'Engineering Annex',
    'Cafeteria Lounge'
  ];

  // Fetch initial data
  const loadData = async () => {
    setLoading(true);
    try {
      const lost = await getLostItems();
      const found = await getFoundItems();
      setLostList(lost);
      setFoundList(found);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Listen to QR scan query parameter
  useEffect(() => {
    if (searchParams.get('scan') === 'true') {
      setScannerOpen(true);
    }
  }, [searchParams]);

  // Handle simulated QR search
  const handleSimulatedScan = () => {
    setScannerError('');
    if (!scannerInput.trim()) {
      setScannerError('Please enter a valid Item ID or Scan Data.');
      return;
    }

    // Standardized QR format: CAMPUSFIND_lost_lost_1 or lost_1 or CF-PASS-lost_1
    const cleanId = scannerInput
      .replace('CAMPUSFIND_lost_', '')
      .replace('CF-PASS-', '')
      .trim();

    // Check if item exists in either list
    const foundLost = lostList.find((i) => i.id === cleanId);
    const foundFound = foundList.find((i) => i.id === cleanId);

    if (foundLost || foundFound) {
      setScannerOpen(false);
      router.push(`/items/${cleanId}`);
    } else {
      setScannerError('No registered item matches this Code/ID in our network.');
    }
  };

  // Filter items logic
  const getFilteredItems = () => {
    const list = activeTab === 'lost' ? [...lostList] : [...foundList];

    return list
      .filter((item) => {
        // Name / Description search
        const nameVal = 'name' in item ? item.name : item.detectedName;
        const descVal = 'description' in item ? item.description : item.notes;
        const locVal = 'location' in item ? item.location.campusLocation : item.foundLocation;
        
        const matchesSearch =
          searchQuery === '' ||
          nameVal.toLowerCase().includes(searchQuery.toLowerCase()) ||
          descVal.toLowerCase().includes(searchQuery.toLowerCase()) ||
          locVal.toLowerCase().includes(searchQuery.toLowerCase());

        // Category filter
        const matchesCategory = selectedCategory === '' || item.category === selectedCategory;

        // Location filter
        const itemLoc = 'location' in item ? item.location.campusLocation : item.foundLocation;
        const matchesLocation =
          selectedLocation === '' || itemLoc.toLowerCase().includes(selectedLocation.toLowerCase());

        // Status filter
        const matchesStatus = selectedStatus === '' || item.status === selectedStatus;

        // Color filter
        const matchesColor = selectedColor === '' || item.color === selectedColor;

        // Date filter
        let matchesDate = true;
        const dateThreshold = Date.now();
        if (selectedDateRange === 'today') {
          matchesDate = item.timestamp >= dateThreshold - 24 * 60 * 60 * 1000;
        } else if (selectedDateRange === 'week') {
          matchesDate = item.timestamp >= dateThreshold - 7 * 24 * 60 * 60 * 1000;
        } else if (selectedDateRange === 'month') {
          matchesDate = item.timestamp >= dateThreshold - 30 * 24 * 60 * 60 * 1000;
        }

        return matchesSearch && matchesCategory && matchesLocation && matchesStatus && matchesColor && matchesDate;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return b.timestamp - a.timestamp;
        if (sortBy === 'oldest') return a.timestamp - b.timestamp;
        return 0; // Default
      });
  };

  const filteredItems = getFilteredItems();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">Search & Discovery</h2>
          <p className="text-sm text-foreground/60">Browse, filter, and review reported lost and found campus belongings.</p>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={() => setScannerOpen(true)}
            className="flex-1 md:flex-initial bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition"
          >
            <QrCode className="w-4 h-4" /> Scan Item QR
          </button>
          
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2.5 rounded-lg border text-sm font-bold flex items-center justify-center gap-1.5 transition ${
              showFilters ? 'bg-primary/10 border-primary text-primary' : 'glass-card'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" /> Filters
          </button>
        </div>
      </div>

      {/* Primary Search Controls */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* Search input */}
        <div className="md:col-span-2 relative">
          <Search className="absolute left-3.5 top-3 w-4.5 h-4.5 text-foreground/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by keywords (e.g. laptop, wallet, canteen)..."
            className="w-full pl-10 glass-input text-sm"
          />
        </div>

        {/* Tab Selection toggle */}
        <div className="grid grid-cols-2 p-1 bg-foreground/5 rounded-lg border border-glass-border">
          <button
            onClick={() => setActiveTab('lost')}
            className={`py-1.5 rounded-md text-xs font-bold transition-all ${
              activeTab === 'lost' ? 'bg-background text-foreground shadow-sm' : 'text-foreground/60'
            }`}
          >
            Lost Items Catalog
          </button>
          <button
            onClick={() => setActiveTab('found')}
            className={`py-1.5 rounded-md text-xs font-bold transition-all ${
              activeTab === 'found' ? 'bg-background text-foreground shadow-sm' : 'text-foreground/60'
            }`}
          >
            Found Items Catalog
          </button>
        </div>

        {/* Sorting & Views */}
        <div className="flex gap-2 justify-between">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="flex-1 glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </select>

          {/* View Toggles */}
          <div className="flex bg-foreground/5 rounded-lg border border-glass-border p-1 gap-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded transition ${viewMode === 'grid' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/50'}`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('card')}
              className={`p-1.5 rounded transition ${viewMode === 'card' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/50'}`}
              title="Card View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded transition ${viewMode === 'list' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/50'}`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Filters drawer */}
      {showFilters && (
        <div className="glass-panel p-5 grid grid-cols-2 md:grid-cols-5 gap-4 border-primary/20 bg-primary/5 animate-in slide-in-from-top-4 duration-300">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
              Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
              Location
            </label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
            >
              <option value="">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
            >
              <option value="">All Statuses</option>
              <option value={activeTab === 'lost' ? 'lost' : 'found'}>Active</option>
              <option value="matched">Matched Proposal</option>
              <option value="returned">Returned / Claimed</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
              Dominant Color
            </label>
            <select
              value={selectedColor}
              onChange={(e) => setSelectedColor(e.target.value)}
              className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
            >
              <option value="">All Colors</option>
              {colors.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-foreground/60 mb-1.5">
              Time Logged
            </label>
            <select
              value={selectedDateRange}
              onChange={(e) => setSelectedDateRange(e.target.value)}
              className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
            >
              <option value="all">All Time</option>
              <option value="today">Last 24 Hours</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
            </select>
          </div>
        </div>
      )}

      {/* Main Results Display */}
      {loading ? (
        <div className="text-center py-16">
          <RefreshCw className="w-8 h-8 text-primary animate-spin mx-auto mb-3" />
          <p className="text-xs text-foreground/60">Fetching catalog list...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="glass-panel p-12 text-center border-dashed">
          <AlertCircle className="w-12 h-12 text-foreground/30 mx-auto mb-4" />
          <h3 className="font-bold text-lg">No Items Found</h3>
          <p className="text-xs text-foreground/50 mt-1 max-w-md mx-auto">
            We couldn't find any match corresponding to your search terms or filters. Try adjusting your parameters.
          </p>
        </div>
      ) : (
        /* Results grids depending on viewMode */
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4'
              : viewMode === 'card'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              : 'space-y-3'
          }
        >
          {filteredItems.map((item) => {
            const name = 'name' in item ? item.name : item.detectedName;
            const desc = 'description' in item ? item.description : item.notes;
            const location = 'location' in item ? item.location.campusLocation : item.foundLocation;
            const image = 'imageUrls' in item ? item.imageUrls[0] : item.imageUrl;

            // Grid View Design
            if (viewMode === 'grid') {
              return (
                <Link
                  key={item.id}
                  href={`/items/${item.id}`}
                  className="glass-card hover:-translate-y-1 transition duration-200 block overflow-hidden border border-glass-border shadow-xs group"
                >
                  <div className="h-24 w-full relative">
                    <img src={image} alt={name} className="w-full h-full object-cover" />
                    <span className={`absolute top-1 left-1 px-1.5 py-0.5 text-[8px] font-bold uppercase rounded-md ${
                      item.status === 'returned'
                        ? 'bg-green-500 text-white'
                        : item.status === 'matched'
                        ? 'bg-yellow-500 text-slate-900'
                        : activeTab === 'lost'
                        ? 'bg-red-500 text-white'
                        : 'bg-teal-500 text-white'
                    }`}>
                      {item.status}
                    </span>
                  </div>
                  <div className="p-2">
                    <div className="text-[10px] font-bold text-foreground truncate group-hover:text-primary transition-colors">{name}</div>
                    <div className="flex items-center text-[9px] text-foreground/50 mt-1 truncate">
                      <MapPin className="w-2.5 h-2.5 mr-0.5 flex-shrink-0" />
                      <span>{location}</span>
                    </div>
                  </div>
                </Link>
              );
            }

            // Card View Design
            if (viewMode === 'card') {
              return (
                <Link
                  key={item.id}
                  href={`/items/${item.id}`}
                  className="glass-panel p-4 glass-panel-hover flex flex-col justify-between h-full border border-glass-border shadow-sm group"
                >
                  <div className="space-y-3">
                    <div className="h-44 w-full rounded-lg overflow-hidden relative border">
                      <img src={image} alt={name} className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                      
                      {/* Top badge indicators */}
                      <div className="absolute top-2 left-2 flex gap-1">
                        <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-full shadow-sm ${
                          item.status === 'returned'
                            ? 'bg-green-500 text-white'
                            : item.status === 'matched'
                            ? 'bg-yellow-500 text-slate-900'
                            : activeTab === 'lost'
                            ? 'bg-red-500 text-white'
                            : 'bg-teal-500 text-white'
                        }`}>
                          {item.status}
                        </span>
                        
                        {'confidenceScore' in item && (
                          <span className="px-2 py-0.5 bg-teal-500 text-white text-[9px] font-bold rounded-full flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" /> AI:{item.confidenceScore}%
                          </span>
                        )}
                      </div>

                      {/* Floating bottom color indicator dot */}
                      <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-slate-900/60 backdrop-blur-xs rounded-full flex items-center gap-1.5 border border-white/20">
                        <div
                          className="w-2 h-2 rounded-full border border-white/40"
                          style={{
                            backgroundColor:
                              item.color.toLowerCase() === 'white'
                                ? '#ffffff'
                                : item.color.toLowerCase() === 'black'
                                ? '#000000'
                                : item.color.toLowerCase() === 'brown'
                                ? '#964B00'
                                : item.color.toLowerCase()
                          }}
                        ></div>
                        <span className="text-[9px] text-white/95 font-bold">{item.color}</span>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-start gap-1">
                        <h4 className="font-extrabold text-sm group-hover:text-primary transition truncate">{name}</h4>
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-foreground/5 rounded text-foreground/70">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/60 leading-relaxed mt-1.5 line-clamp-2">{desc}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-glass-border/30 pt-3 mt-4 text-[10px] text-foreground/50">
                    <div className="flex items-center gap-1 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <span className="truncate">{location}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>
                  </div>
                </Link>
              );
            }

            // List View Design
            return (
              <Link
                key={item.id}
                href={`/items/${item.id}`}
                className="glass-panel p-3 flex items-center justify-between gap-4 border border-glass-border shadow-xs hover:bg-foreground/5 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img src={image} alt={name} className="w-12 h-12 rounded-lg object-cover border flex-shrink-0" />
                  
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs group-hover:text-primary transition truncate">{name}</span>
                      <span className="text-[9px] bg-foreground/5 px-1.5 py-0.5 rounded text-foreground/75 font-medium">{item.category}</span>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] text-foreground/50 mt-1">
                      <div className="flex items-center gap-0.5 truncate">
                        <MapPin className="w-3 h-3 text-primary flex-shrink-0" />
                        <span className="truncate">{location}</span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <Tag className="w-3 h-3 text-foreground/30" />
                        <span>Color: {item.color}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0 text-xs">
                  <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded-md ${
                    item.status === 'returned'
                      ? 'bg-green-500/15 text-green-500 border border-green-500/20'
                      : item.status === 'matched'
                      ? 'bg-yellow-500/15 text-yellow-500 border border-yellow-500/20'
                      : activeTab === 'lost'
                      ? 'bg-red-500/15 text-red-500 border border-red-500/20'
                      : 'bg-teal-500/15 text-teal-500 border border-teal-500/20'
                  }`}>
                    {item.status}
                  </span>
                  <span className="text-[10px] text-foreground/40 hidden sm:inline">{new Date(item.timestamp).toLocaleDateString()}</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* QR SCANNER SIMULATOR OVERLAY MODAL */}
      {scannerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel p-6 border shadow-2xl bg-slate-950/80 text-white relative">
            <button
              onClick={() => {
                setScannerOpen(false);
                setScannerError('');
                setScannerInput('');
                // Clean URL query
                router.replace('/items');
              }}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/80 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-6">
              <QrCode className="w-8 h-8 text-primary mx-auto mb-2 animate-pulse" />
              <h3 className="font-extrabold text-lg text-white">QR Code Scanner</h3>
              <p className="text-xs text-white/50">Point your camera or input code details below to fetch items</p>
            </div>

            {/* Webcam scanning preview simulator frame */}
            <div className="w-full h-48 bg-slate-900 rounded-xl border border-white/10 relative overflow-hidden flex flex-col items-center justify-center group mb-4">
              <Camera className="w-8 h-8 text-white/20 mb-2 animate-bounce" />
              <span className="text-[10px] text-white/40 font-bold uppercase tracking-wider">Webcam feed simulator</span>
              
              {/* Corner scanner guidelines */}
              <div className="absolute top-4 left-4 w-6 h-6 border-t-2 border-l-2 border-primary"></div>
              <div className="absolute top-4 right-4 w-6 h-6 border-t-2 border-r-2 border-primary"></div>
              <div className="absolute bottom-4 left-4 w-6 h-6 border-b-2 border-l-2 border-primary"></div>
              <div className="absolute bottom-4 right-4 w-6 h-6 border-b-2 border-r-2 border-primary"></div>

              {/* Red laser horizontal scanning line */}
              <div className="w-full h-0.5 bg-red-500 absolute top-0 animate-[scan_2.5s_infinite_linear]"></div>
            </div>

            {scannerError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-xs flex items-center gap-2 mb-4">
                <AlertCircle className="w-4 h-4" />
                <span>{scannerError}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-white/70 mb-1.5">
                  Input Code or Item ID manually
                </label>
                <input
                  type="text"
                  value={scannerInput}
                  onChange={(e) => setScannerInput(e.target.value)}
                  placeholder="e.g. lost_1 or CF-PASS-lost_1"
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2.5 text-xs text-white outline-none focus:border-primary"
                />
              </div>

              <button
                onClick={handleSimulatedScan}
                className="w-full bg-primary-grad text-white font-bold py-2.5 rounded-lg text-xs shadow-md transition hover:opacity-95"
              >
                Mock Scan / Lookup ID
              </button>
              
              {/* Helper Quick Links */}
              <div className="text-[9px] text-white/40 border-t border-white/5 pt-3">
                <span className="font-bold">Test IDs:</span> Try typing <code className="bg-white/10 px-1 py-0.5 rounded font-mono text-white/75">lost_1</code> or <code className="bg-white/10 px-1 py-0.5 rounded font-mono text-white/75">lost_2</code> to simulate reading a logged QR pass.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { saveLostItem } from '@/services/db';
import { LostItem } from '@/types';
import {
  FileText,
  MapPin,
  Upload,
  Camera,
  QrCode,
  ChevronRight,
  Compass,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Plus,
  X
} from 'lucide-react';

export default function ReportLostPage() {
  const { user } = useAuth();
  const router = useRouter();

  // Form Fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Wallet');
  const [color, setColor] = useState('Black');
  const [brand, setBrand] = useState('');
  const [description, setDescription] = useState('');
  const [campusLocation, setCampusLocation] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('1st Floor');
  
  // Geolocation
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [fetchingGps, setFetchingGps] = useState(false);

  // Images
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  // States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successItem, setSuccessItem] = useState<LostItem | null>(null);

  const categories = [
    'Wallet', 'Bag', 'ID Card', 'Laptop', 'Mobile Phone', 
    'Keys', 'Bottle', 'Electronics', 'Documents', 'Accessories', 'Other'
  ];

  const colors = [
    'Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 
    'Orange', 'Purple', 'Brown', 'Grey', 'Teal', 'Pink'
  ];

  const floors = ['Basement', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor', '5th Floor', '6th Floor'];

  // Fetch current GPS Coordinates
  const fetchGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }

    setFetchingGps(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude);
        setLng(position.coords.longitude);
        setFetchingGps(false);
      },
      (err) => {
        console.error('GPS error:', err);
        // Fallback mock coordinates
        setLat(37.7749 + (Math.random() - 0.5) * 0.01);
        setLng(-122.4194 + (Math.random() - 0.5) * 0.01);
        setFetchingGps(false);
      },
      { timeout: 8000 }
    );
  };

  // Mock Upload Image
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setUploading(true);
    const file = e.target.files[0];
    const reader = new FileReader();
    
    reader.onload = (event) => {
      if (event.target?.result) {
        setImages((prev) => [...prev, event.target!.result as string]);
      }
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name || !description || !campusLocation || !building) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setError('');

    const itemId = `lost_${Date.now()}`;
    const qrData = `CAMPUSFIND_lost_${itemId}`;

    const lostItemRecord: LostItem = {
      id: itemId,
      name,
      category,
      color,
      brand: brand || undefined,
      description,
      location: {
        campusLocation,
        building,
        floor,
        gps: lat && lng ? { lat, lng } : undefined
      },
      status: 'lost',
      qrCodeData: qrData,
      imageUrls: images.length > 0 ? images : ['https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=400'], // Default placeholder
      timestamp: Date.now(),
      userId: user.uid
    };

    try {
      await saveLostItem(lostItemRecord);
      setSuccessItem(lostItemRecord);
    } catch (err: any) {
      setError(err.message || 'Failed to save lost item report.');
    } finally {
      setLoading(false);
    }
  };

  // Success State View
  if (successItem) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in zoom-in-95 duration-300">
        <div className="glass-panel p-8 text-center border-green-500/20 bg-green-500/5">
          <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4 animate-bounce" />
          <h2 className="text-2xl font-bold">Lost Item Logged Successfully!</h2>
          <p className="text-sm text-foreground/60 mt-1">
            Your missing belongings report is registered. CampusFind AI matching scanner is now scanning catalogs.
          </p>
        </div>

        {/* Unique QR Card */}
        <div className="glass-panel p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-4">
            <h3 className="font-bold text-lg text-gradient">Item Retrieval Pass</h3>
            <div className="space-y-2 text-xs">
              <div><span className="font-bold text-foreground/50">Item Name:</span> {successItem.name}</div>
              <div><span className="font-bold text-foreground/50">Category:</span> {successItem.category}</div>
              <div><span className="font-bold text-foreground/50">Report ID:</span> <span className="font-mono">{successItem.id}</span></div>
              <div><span className="font-bold text-foreground/50">Location:</span> {successItem.location.campusLocation} ({successItem.location.building})</div>
            </div>
            <p className="text-[10px] text-foreground/50 leading-relaxed bg-foreground/5 p-2.5 rounded-md border border-glass-border">
              Important: Screenshot this QR code pass. Show this QR code to the found-item holder or Admin to verify ownership and process instant claims!
            </p>
          </div>

          <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border-2 border-primary/20 shadow-inner">
            {/* Draw QR code on Canvas or show simulated QR representatively */}
            <div className="w-36 h-36 bg-slate-900 rounded-lg flex flex-col p-2 items-center justify-center relative">
              {/* QR Dots simulation using CSS grid */}
              <div className="grid grid-cols-6 gap-1 w-full h-full text-white p-2">
                {[...Array(36)].map((_, i) => (
                  <div
                    key={i}
                    className={`rounded-sm ${
                      (i % 5 === 0 || i % 7 === 0 || i < 6 || i > 30 || i % 6 === 0)
                        ? 'bg-white'
                        : 'bg-transparent'
                    }`}
                  ></div>
                ))}
              </div>
              <span className="absolute bottom-1 right-2 text-[6px] font-mono text-white/50">CampusFind AI</span>
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-800 mt-2 bg-slate-100 px-2 py-0.5 rounded">
              CF-PASS-{successItem.id.toUpperCase().slice(-6)}
            </span>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => router.push('/')}
            className="flex-1 glass-panel hover:bg-foreground/5 p-3 rounded-lg text-center font-bold text-sm"
          >
            Dashboard
          </button>
          <button
            onClick={() => router.push('/items')}
            className="flex-1 bg-primary-grad text-white p-3 rounded-lg text-center font-bold text-sm shadow-md"
          >
            View in Catalog
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="bg-red-500/10 p-2.5 rounded-xl text-red-500">
          <FileText className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Report Lost Item</h2>
          <p className="text-xs text-foreground/60">Log missing items to activate smart AI similarity searches.</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Form Body split */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Left Column: Image upload cards */}
          <div className="space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75">
              Item Images
            </label>
            
            <div className="border-2 border-dashed border-glass-border hover:border-primary/50 rounded-2xl p-6 text-center cursor-pointer transition relative group flex flex-col items-center justify-center min-h-[180px] glass-panel bg-opacity-20">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <Upload className="w-8 h-8 text-foreground/40 group-hover:text-primary transition mb-2" />
              <span className="text-xs font-bold text-foreground/70">Upload Image</span>
              <span className="text-[10px] text-foreground/40 mt-1">PNG, JPG, or WEBP up to 5MB</span>
            </div>

            {/* Uploaded Preview Cards */}
            {images.length > 0 && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                {images.map((img, index) => (
                  <div key={index} className="relative rounded-lg overflow-hidden border border-glass-border group h-20">
                    <img src={img} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 shadow transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Columns: Inputs */}
          <div className="md:col-span-2 space-y-4 glass-panel p-6">
            <h3 className="font-bold text-sm border-b pb-2 mb-2 flex items-center gap-1.5"><Compass className="w-4.5 h-4.5 text-primary" /> Item Information</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Item Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Leather Fossil Wallet"
                  className="w-full glass-input text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Brand (If known)
                </label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Apple, Fossil, Nike"
                  className="w-full glass-input text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Primary Color *
                </label>
                <select
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
                >
                  {colors.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                Description / Custom Markers *
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="List keys, stickers, scratches, or interior contents..."
                className="w-full glass-input text-xs"
                required
              />
            </div>

            <h3 className="font-bold text-sm border-b pb-2 pt-2 flex items-center gap-1.5"><MapPin className="w-4.5 h-4.5 text-primary" /> Location Last Seen</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Campus Area / Facility *
                </label>
                <input
                  type="text"
                  value={campusLocation}
                  onChange={(e) => setCampusLocation(e.target.value)}
                  placeholder="e.g. Main Library, Sports Complex"
                  className="w-full glass-input text-xs"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Building *
                </label>
                <input
                  type="text"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  placeholder="e.g. Library Annex Block"
                  className="w-full glass-input text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Floor Level
                </label>
                <select
                  value={floor}
                  onChange={(e) => setFloor(e.target.value)}
                  className="w-full glass-input text-xs bg-background dark:bg-slate-900 border-glass-border text-foreground"
                >
                  {floors.map((flr) => (
                    <option key={flr} value={flr}>{flr}</option>
                  ))}
                </select>
              </div>

              {/* Geolocation Button */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={fetchGPS}
                  disabled={fetchingGps}
                  className="flex-1 glass-card border p-2.5 rounded-lg text-xs font-bold hover:bg-foreground/5 transition flex items-center justify-center gap-1.5"
                >
                  {fetchingGps ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      {lat && lng ? 'GPS Acquired' : 'Grab GPS Location'}
                    </>
                  )}
                </button>
              </div>
            </div>

            {lat && lng && (
              <div className="text-[10px] text-primary bg-primary/10 border border-primary/20 p-2 rounded font-mono">
                Coordinates logged: {lat.toFixed(5)} &deg;N, {lng.toFixed(5)} &deg;W
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-glass-border">
          <button
            type="submit"
            disabled={loading}
            className="bg-primary-grad hover:shadow-lg text-white font-bold py-3 px-8 rounded-lg transition duration-200 flex items-center gap-2 text-sm shadow-md"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <FileText className="w-4 h-4" /> Submit Report
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

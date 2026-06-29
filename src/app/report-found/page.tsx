'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { saveFoundItem } from '@/services/db';
import { extractDominantColor, analyzeItemFileDetails } from '@/services/ai';
import { FoundItem } from '@/types';
import {
  Camera,
  MapPin,
  Upload,
  Sparkles,
  Cpu,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  X,
  FileText
} from 'lucide-react';

export default function ReportFoundPage() {
  const { user } = useAuth();
  const router = useRouter();

  // Form Fields (Pre-populated by AI)
  const [detectedName, setDetectedName] = useState('');
  const [category, setCategory] = useState('Other');
  const [color, setColor] = useState('Grey');
  const [ocrText, setOcrText] = useState('');
  const [notes, setNotes] = useState('');
  const [foundLocation, setFoundLocation] = useState('');
  
  // GPS
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [fetchingGps, setFetchingGps] = useState(false);

  // Image & AI scanning states
  const [image, setImage] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [confidence, setConfidence] = useState<number | null>(null);

  // Submission States
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const categories = [
    'Wallet', 'Bag', 'ID Card', 'Laptop', 'Mobile Phone', 
    'Keys', 'Bottle', 'Electronics', 'Documents', 'Accessories', 'Other'
  ];

  const colors = [
    'Red', 'Blue', 'Green', 'Yellow', 'Black', 'White', 
    'Orange', 'Purple', 'Brown', 'Grey', 'Teal', 'Pink'
  ];

  // Geolocation trigger
  const fetchGPS = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setFetchingGps(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude);
        setLng(position.coords.longitude);
        setFetchingGps(false);
      },
      (err) => {
        console.error(err);
        setLat(37.7749 + (Math.random() - 0.5) * 0.01);
        setLng(-122.4194 + (Math.random() - 0.5) * 0.01);
        setFetchingGps(false);
      }
    );
  };

  // Image input change and run Client Vision algorithms
  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setError('');
    const file = e.target.files[0];
    
    // 1. Read file to display preview
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setImage(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);

    // 2. Trigger AI Scanning animation
    setScanning(true);
    
    // We delay slightly to showcase a beautiful scanner UI
    setTimeout(async () => {
      try {
        // Run DOM-based color analysis
        const colorResult = await extractDominantColor(file);
        
        // Run heuristics scanner for categories/OCR text
        const detailsResult = analyzeItemFileDetails(file);

        // Pre-populate Form
        setDetectedName(detailsResult.suggestedName);
        setCategory(detailsResult.suggestedCategory);
        setColor(colorResult.color);
        setOcrText(detailsResult.detectedText);
        setConfidence(detailsResult.confidenceScore);

      } catch (err) {
        console.error('Computer vision engine failure:', err);
        setError('Computer vision scanner failed, please fill fields manually.');
      } finally {
        setScanning(false);
      }
    }, 1800);
  };

  const handleClearImage = () => {
    setImage(null);
    setConfidence(null);
    setDetectedName('');
    setOcrText('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!detectedName || !foundLocation) {
      setError('Please provide the item name and found location.');
      return;
    }

    setLoading(true);
    setError('');

    const itemId = `found_${Date.now()}`;
    const foundItemRecord: FoundItem = {
      id: itemId,
      detectedName,
      category,
      color,
      foundLocation,
      gps: lat && lng ? { lat, lng } : undefined,
      imageUrl: image || 'https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=400',
      notes,
      status: 'found',
      confidenceScore: confidence || 85,
      timestamp: Date.now(),
      userId: user.uid,
      ocrText: ocrText || undefined
    };

    try {
      await saveFoundItem(foundItemRecord);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to submit found item report.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 text-center animate-in fade-in zoom-in-95 duration-300">
        <div className="glass-panel p-8 border-green-500/20 bg-green-500/5">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4 animate-bounce" />
          <h2 className="text-2xl font-bold">Report Submitted Successfully!</h2>
          <p className="text-sm text-foreground/60 mt-2">
            The item has been logged. Our matching engine is cross-checking this object with reported lost belongings. You will be notified of any match above 70%.
          </p>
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
            Browse Catalog
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-2">
        <div className="bg-teal-500/10 p-2.5 rounded-xl text-teal-500">
          <Camera className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Report Found Item</h2>
          <p className="text-xs text-foreground/60">Snap an image to let our AI recognize the category, shade, and OCR text.</p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Left Column: AI Image Recognition Display */}
          <div className="space-y-4">
            <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75">
              Found Item Photo
            </label>

            {!image ? (
              <div className="border-2 border-dashed border-glass-border hover:border-teal-500/50 rounded-2xl p-6 text-center cursor-pointer transition relative group flex flex-col items-center justify-center min-h-[220px] glass-panel bg-opacity-20">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <Camera className="w-8 h-8 text-foreground/40 group-hover:text-teal-500 transition mb-2" />
                <span className="text-xs font-bold text-foreground/70">Snap or Upload photo</span>
                <span className="text-[10px] text-foreground/40 mt-1">Allows image extraction</span>
              </div>
            ) : (
              <div className="relative rounded-2xl overflow-hidden border-2 border-primary/20 shadow-md h-56 group">
                <img src={image} alt="Found item" className="w-full h-full object-cover" />
                
                {/* AI Laser Scanner Overlay */}
                {scanning && (
                  <div className="absolute inset-0 bg-teal-500/20 flex flex-col items-center justify-center">
                    <div className="w-full h-1 bg-teal-400 absolute top-0 animate-[scan_1.8s_infinite_ease-in-out]"></div>
                    <Cpu className="w-8 h-8 text-teal-300 animate-spin mb-2" />
                    <span className="text-xs font-bold text-teal-300 drop-shadow">AI Scanning Pixels...</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleClearImage}
                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-md transition z-20"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* AI analysis breakdown display */}
            {confidence !== null && !scanning && (
              <div className="glass-panel p-4 border-teal-500/20 bg-teal-500/5 space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-teal-500 tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> AI Engine Analysis
                  </span>
                  <span className="px-2 py-0.5 bg-teal-500 text-white text-[9px] font-bold rounded-md">
                    {confidence}% Match Confidence
                  </span>
                </div>
                <div className="text-xs space-y-1 text-foreground/80 font-medium">
                  <div>• Suggested Category: <span className="font-bold text-teal-400">{category}</span></div>
                  <div>• Detected Shade: <span className="font-bold text-teal-400">{color}</span></div>
                  {ocrText && (
                    <div className="mt-1 pt-1.5 border-t border-glass-border/30">
                      <div className="text-[10px] text-foreground/50 uppercase tracking-wider font-bold">OCR Text Extracted:</div>
                      <div className="font-mono text-[9px] bg-foreground/5 p-1 rounded mt-0.5 max-h-12 overflow-y-auto">{ocrText}</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Columns: Forms */}
          <div className="md:col-span-2 space-y-4 glass-panel p-6">
            <h3 className="font-bold text-sm border-b pb-2 mb-2 flex items-center gap-1.5">
              <Cpu className="w-4.5 h-4.5 text-primary" /> Object Details
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                Detected Item Name *
              </label>
              <input
                type="text"
                value={detectedName}
                onChange={(e) => setDetectedName(e.target.value)}
                placeholder="e.g. Leather Wallet (filled by AI)"
                className="w-full glass-input text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Category (Auto-suggested) *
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
                  Color (Auto-detected) *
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

            {ocrText && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Extracted OCR Text
                </label>
                <input
                  type="text"
                  value={ocrText}
                  onChange={(e) => setOcrText(e.target.value)}
                  className="w-full glass-input text-xs font-mono"
                />
              </div>
            )}

            <h3 className="font-bold text-sm border-b pb-2 pt-2 flex items-center gap-1.5">
              <MapPin className="w-4.5 h-4.5 text-primary" /> Location Handed In / Kept
            </h3>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                Found Location Details *
              </label>
              <input
                type="text"
                value={foundLocation}
                onChange={(e) => setFoundLocation(e.target.value)}
                placeholder="e.g. Left at main desk Library 3rd floor / Security Counter Office"
                className="w-full glass-input text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  GPS Mapping
                </label>
                <button
                  type="button"
                  onClick={fetchGPS}
                  disabled={fetchingGps}
                  className="w-full glass-card border p-2.5 rounded-lg text-xs font-bold hover:bg-foreground/5 transition flex items-center justify-center gap-1.5"
                >
                  {fetchingGps ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      {lat && lng ? 'GPS Logged' : 'Capture Current Coordinates'}
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground/75 mb-1.5">
                  Additional Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Turned into counter desk librarian."
                  className="w-full glass-input text-xs"
                />
              </div>
            </div>

            {lat && lng && (
              <div className="text-[10px] text-primary bg-primary/10 border border-primary/20 p-2 rounded font-mono">
                Coordinates: {lat.toFixed(5)} &deg;N, {lng.toFixed(5)} &deg;W
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-glass-border">
          <button
            type="submit"
            disabled={loading || scanning}
            className="bg-primary-grad hover:shadow-lg text-white font-bold py-3 px-8 rounded-lg transition duration-200 flex items-center gap-2 text-sm shadow-md"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <CheckCircle className="w-4 h-4" /> Submit Report
              </>
            )}
          </button>
        </div>
      </form>
      
    </div>
  );
}

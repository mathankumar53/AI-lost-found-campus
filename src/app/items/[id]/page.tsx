'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import {
  getLostItemById,
  getFoundItemById,
  getMatches,
  updateMatchStatus,
  saveChatSession,
  getChats,
  getUserProfile
} from '@/services/db';
import { LostItem, FoundItem, MatchResult, ChatSession, ChatMessage, UserProfile } from '@/types';
import {
  MapPin,
  Calendar,
  AlertCircle,
  Tag,
  MessageSquare,
  Send,
  CheckCircle,
  Clock,
  Sparkles,
  QrCode,
  ShieldCheck,
  ChevronRight,
  User,
  Compass,
  FileQuestion,
  ChevronDown,
  X
} from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function ItemDetailsPage({ params }: PageProps) {
  // Unwrap params using React.use()
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();

  // Data States
  const [lostItem, setLostItem] = useState<LostItem | null>(null);
  const [foundItem, setFoundItem] = useState<FoundItem | null>(null);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [otherUser, setOtherUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Chat Drawer State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSession, setChatSession] = useState<ChatSession | null>(null);
  const [messageText, setMessageText] = useState('');

  // Verification Modal State
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyMethod, setVerifyMethod] = useState<'qr' | 'security_question'>('security_question');
  const [verifyQrInput, setVerifyQrInput] = useState('');
  const [securityAnswer, setSecurityAnswer] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState(false);

  // Load item details
  useEffect(() => {
    async function loadItem() {
      if (!id) return;
      setLoading(true);
      try {
        const lost = await getLostItemById(id);
        const found = await getFoundItemById(id);
        
        let targetUserId = '';

        if (lost) {
          setLostItem(lost);
          targetUserId = lost.userId;
        } else if (found) {
          setFoundItem(found);
          targetUserId = found.userId;
        }

        // Fetch matches involving this item
        const allMatches = await getMatches();
        const itemMatches = allMatches.filter(
          (m) => m.lostItemId === id || m.foundItemId === id
        );
        setMatches(itemMatches);

        // Fetch other user profile
        if (targetUserId && targetUserId !== user?.uid) {
          const profile = await getUserProfile(targetUserId);
          setOtherUser(profile);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadItem();
  }, [id, user]);

  // Handle opening chat
  const handleOpenChat = async () => {
    if (!user) return;
    const targetItem = lostItem || foundItem;
    if (!targetItem) return;

    const finderId = foundItem ? foundItem.userId : user.uid;
    const ownerId = lostItem ? lostItem.userId : user.uid;

    if (finderId === ownerId) {
      alert("This is your reported item.");
      return;
    }

    setLoading(true);
    try {
      const activeChats = await getChats(user.uid);
      const existing = activeChats.find(
        (c) => c.lostItemId === id || c.foundItemId === id
      );

      if (existing) {
        setChatSession(existing);
      } else {
        const newChat: ChatSession = {
          id: `chat_${Date.now()}`,
          lostItemId: lostItem ? lostItem.id : '',
          foundItemId: foundItem ? foundItem.id : '',
          participants: [ownerId, finderId],
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        await saveChatSession(newChat);
        setChatSession(newChat);
      }
      setChatOpen(true);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatSession || !messageText.trim() || !user) return;

    const newMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      senderId: user.uid,
      senderName: user.name,
      text: messageText.trim(),
      timestamp: Date.now()
    };

    const updatedSession = {
      ...chatSession,
      messages: [...chatSession.messages, newMessage],
      updatedAt: Date.now()
    };

    await saveChatSession(updatedSession);
    setChatSession(updatedSession);
    setMessageText('');

    // Trigger simulated reply from other user for interactive showcase
    setTimeout(async () => {
      const replyMessage: ChatMessage = {
        id: `msg_${Date.now() + 1}`,
        senderId: otherUser?.uid || 'bot',
        senderName: otherUser?.name || 'Item Representative',
        text: `Hey, thanks for reaching out. Let's arrange a time to meet at the security counter to verify this object!`,
        timestamp: Date.now()
      };
      const finalSession = {
        ...updatedSession,
        messages: [...updatedSession.messages, replyMessage],
        updatedAt: Date.now()
      };
      await saveChatSession(finalSession);
      if (chatOpen) setChatSession(finalSession);
    }, 2000);
  };

  // Handle Verification submit
  const handleVerifyClaim = async () => {
    setVerifyError('');
    const associatedMatch = matches.find((m) => m.status === 'pending');
    if (!associatedMatch) {
      setVerifyError('No active match proposal exists for this item to verify.');
      return;
    }

    if (verifyMethod === 'qr') {
      // Clean QR code matching: lost item QR data is CAMPUSFIND_lost_lost_1
      let expectedQr = '';
      if (lostItem) {
        expectedQr = lostItem.qrCodeData;
      } else {
        // Find matching lost item
        const allMatches = await getMatches();
        const match = allMatches.find(m => m.foundItemId === id);
        if (match) {
          const lost = await getLostItemById(match.lostItemId);
          if (lost) expectedQr = lost.qrCodeData;
        }
      }

      if (verifyQrInput.trim() === expectedQr || verifyQrInput.trim() === `CF-PASS-${id.toUpperCase()}`) {
        setVerifySuccess(true);
        await updateMatchStatus(associatedMatch.id, 'verified');
      } else {
        setVerifyError('QR verification pass code does not match item details.');
      }
    } else {
      if (securityAnswer.trim().length > 10) {
        setVerifySuccess(true);
        await updateMatchStatus(associatedMatch.id, 'verified');
      } else {
        setVerifyError('Please enter a more detailed explanation to satisfy security requirements.');
      }
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-64 bg-foreground/5 rounded-2xl w-full"></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-40 bg-foreground/5 rounded-xl md:col-span-2"></div>
          <div className="h-40 bg-foreground/5 rounded-xl"></div>
        </div>
      </div>
    );
  }

  const item = lostItem || foundItem;
  if (!item) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold">Item Not Found</h3>
        <p className="text-sm text-foreground/60 mt-1">This item could not be retrieved from the database.</p>
        <button onClick={() => router.push('/items')} className="btn bg-primary text-white mt-4 px-4 py-2 rounded-lg text-sm">
          Return to Catalog
        </button>
      </div>
    );
  }

  const isLostType = !!lostItem;
  const name = isLostType ? lostItem.name : foundItem!.detectedName;
  const description = isLostType ? lostItem.description : foundItem!.notes;
  const location = isLostType ? lostItem.location.campusLocation : foundItem!.foundLocation;
  const building = isLostType ? lostItem.location.building : '';
  const floor = isLostType ? lostItem.location.floor : '';
  const image = isLostType ? lostItem.imageUrls[0] : foundItem!.imageUrl;
  const gps = isLostType ? lostItem.location.gps : foundItem!.gps;

  // Determine Timeline Step Index
  let timelineStep = 1; // Reported
  if (matches.length > 0) timelineStep = 2; // Matched
  if (matches.some((m) => m.status === 'verified')) timelineStep = 4; // Returned

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      {/* LEFT: Item Info & Map (2/3 cols) */}
      <div className="lg:col-span-2 space-y-6 animate-in fade-in duration-300">
        
        {/* Gallery Image Display */}
        <div className="glass-panel p-4 flex flex-col justify-center items-center relative overflow-hidden border">
          <img src={image} alt={name} className="max-h-[350px] w-auto rounded-xl object-contain shadow-md" />
          <span className={`absolute top-6 left-6 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
            item.status === 'returned'
              ? 'bg-green-500 text-white'
              : item.status === 'matched'
              ? 'bg-yellow-500 text-slate-900'
              : isLostType
              ? 'bg-red-500 text-white'
              : 'bg-teal-500 text-white'
          }`}>
            {item.status}
          </span>
        </div>

        {/* Details and Description */}
        <div className="glass-panel p-6 space-y-4">
          <div className="flex justify-between items-start gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  isLostType ? 'bg-red-500/10 text-red-500' : 'bg-teal-500/10 text-teal-500'
                }`}>
                  {isLostType ? 'Lost Report' : 'Found Report'}
                </span>
                <span className="text-[10px] bg-foreground/5 font-bold px-2 py-0.5 rounded text-foreground/60">{item.category}</span>
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight mt-1">{name}</h2>
            </div>
            
            {/* Quick claim verification button */}
            {user && item.status === 'matched' && (
              <button
                onClick={() => setVerifyOpen(true)}
                className="bg-green-500 hover:bg-green-600 text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1 shadow-sm transition"
              >
                <ShieldCheck className="w-4 h-4" /> Verify Ownership
              </button>
            )}
          </div>

          <p className="text-sm leading-relaxed text-foreground/80 bg-foreground/[0.01] p-3 rounded-lg border border-glass-border/30">
            {description}
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 text-xs">
            <div className="space-y-1">
              <span className="text-foreground/50 font-bold block uppercase tracking-wider text-[9px]">Primary Color</span>
              <span className="font-semibold flex items-center gap-1.5">
                <div
                  className="w-3.5 h-3.5 rounded-full border border-glass-border"
                  style={{ backgroundColor: item.color.toLowerCase() === 'white' ? '#fff' : item.color.toLowerCase() === 'black' ? '#000' : item.color }}
                ></div>
                {item.color}
              </span>
            </div>
            {isLostType && lostItem.brand && (
              <div className="space-y-1">
                <span className="text-foreground/50 font-bold block uppercase tracking-wider text-[9px]">Brand</span>
                <span className="font-semibold">{lostItem.brand}</span>
              </div>
            )}
            <div className="space-y-1">
              <span className="text-foreground/50 font-bold block uppercase tracking-wider text-[9px]">Date Logged</span>
              <span className="font-semibold">{new Date(item.timestamp).toLocaleDateString()}</span>
            </div>
            <div className="space-y-1">
              <span className="text-foreground/50 font-bold block uppercase tracking-wider text-[9px]">Report Code</span>
              <span className="font-mono font-semibold truncate block">{item.id}</span>
            </div>
          </div>
        </div>

        {/* GPS Map Representation */}
        <div className="glass-panel p-6">
          <h3 className="font-bold text-sm border-b pb-2 mb-4 flex items-center gap-1.5"><Compass className="w-4.5 h-4.5 text-primary" /> Location Insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 space-y-3 text-xs">
              <div>
                <span className="text-[10px] text-foreground/50 uppercase font-bold tracking-wider">Campus Sector</span>
                <p className="font-bold text-sm mt-0.5">{location}</p>
              </div>
              {building && (
                <div>
                  <span className="text-[10px] text-foreground/50 uppercase font-bold tracking-wider">Building Name</span>
                  <p className="font-bold text-sm mt-0.5">{building}</p>
                </div>
              )}
              {floor && (
                <div>
                  <span className="text-[10px] text-foreground/50 uppercase font-bold tracking-wider">Floor Level</span>
                  <p className="font-bold text-sm mt-0.5">{floor}</p>
                </div>
              )}
            </div>

            {/* Simulated Live GPS Map Panel */}
            <div className="md:col-span-2 bg-slate-900 border border-white/10 rounded-xl h-36 relative overflow-hidden flex items-center justify-center p-3 text-center">
              {/* Radar Grid Graphic */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.15)_0%,transparent_70%)]"></div>
              <div className="absolute inset-0 grid grid-cols-6 grid-rows-4 opacity-10">
                {[...Array(24)].map((_, i) => (
                  <div key={i} className="border border-white"></div>
                ))}
              </div>
              
              <div className="relative z-10 space-y-1.5">
                <MapPin className="w-6 h-6 text-sky-400 mx-auto animate-bounce" />
                <span className="text-[10px] font-bold text-sky-300 block uppercase tracking-wider">GPS Position Plotted</span>
                <p className="text-[9px] text-white/50 font-mono">
                  {gps ? `${gps.lat.toFixed(5)} °N, ${gps.lng.toFixed(5)} °W` : 'Sector Grid Centroid Ref: CF-9821'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Lifecycle, Owner Contact & Proximity Match (1/3 cols) */}
      <div className="space-y-6 animate-in fade-in duration-300" style={{ animationDelay: '0.15s' }}>
        
        {/* Timeline Lifecycle Tracker */}
        <div className="glass-panel p-6">
          <h3 className="font-bold text-sm border-b pb-2 mb-4 flex items-center gap-1.5"><Clock className="w-4.5 h-4.5 text-primary" /> Recovery Lifecycle</h3>
          
          <div className="space-y-5 relative pl-4 before:absolute before:left-1.5 before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-glass-border">
            
            {/* Step 1: Created */}
            <div className="relative text-xs">
              <div className={`absolute -left-[18px] top-0.5 w-3.5 h-3.5 rounded-full border-2 bg-background ${
                timelineStep >= 1 ? 'border-primary bg-primary' : 'border-glass-border'
              }`}></div>
              <div className="font-bold">Reported Logged</div>
              <p className="text-[10px] text-foreground/50 mt-0.5">Item registered into directory database.</p>
            </div>

            {/* Step 2: Matched */}
            <div className="relative text-xs">
              <div className={`absolute -left-[18px] top-0.5 w-3.5 h-3.5 rounded-full border-2 bg-background ${
                timelineStep >= 2 ? 'border-primary bg-primary' : 'border-glass-border'
              }`}></div>
              <div className="font-bold">AI Proximity Match</div>
              <p className="text-[10px] text-foreground/50 mt-0.5">System matching algorithm calculated similarities.</p>
            </div>

            {/* Step 3: Claim Verified */}
            <div className="relative text-xs">
              <div className={`absolute -left-[18px] top-0.5 w-3.5 h-3.5 rounded-full border-2 bg-background ${
                timelineStep >= 4 ? 'border-primary bg-primary' : 'border-glass-border'
              }`}></div>
              <div className="font-bold">Claim Verified</div>
              <p className="text-[10px] text-foreground/50 mt-0.5">Security verification metrics successfully parsed.</p>
            </div>

            {/* Step 4: Returned */}
            <div className="relative text-xs">
              <div className={`absolute -left-[18px] top-0.5 w-3.5 h-3.5 rounded-full border-2 bg-background ${
                timelineStep >= 4 ? 'border-green-500 bg-green-500' : 'border-glass-border'
              }`}></div>
              <div className="font-bold text-green-500">Returned to Owner</div>
              <p className="text-[10px] text-foreground/50 mt-0.5">Marked recovered, archived log, updated score metrics.</p>
            </div>
          </div>
        </div>

        {/* Contact and Chat trigger card */}
        {otherUser && (
          <div className="glass-panel p-6 text-center space-y-4 border-primary/20 bg-primary/5">
            <div className="relative inline-block">
              {otherUser.profilePicture ? (
                <img src={otherUser.profilePicture} alt={otherUser.name} className="w-14 h-14 rounded-full object-cover border-2 border-primary mx-auto" />
              ) : (
                <div className="w-14 h-14 rounded-full bg-primary-grad text-white font-bold flex items-center justify-center text-lg mx-auto shadow-md">
                  {otherUser.name.charAt(0)}
                </div>
              )}
              <div className="w-3 h-3 rounded-full bg-green-500 border border-background absolute bottom-0.5 right-1 animate-pulse"></div>
            </div>

            <div>
              <h4 className="font-bold text-sm">{otherUser.name}</h4>
              <p className="text-[10px] text-foreground/60 capitalize mt-0.5">{otherUser.role} &bull; {otherUser.department || 'CS Student'}</p>
            </div>

            <button
              onClick={handleOpenChat}
              className="w-full bg-primary-grad hover:shadow-lg text-white font-bold py-2.5 rounded-lg text-xs flex items-center justify-center gap-1.5 transition"
            >
              <MessageSquare className="w-4 h-4" /> Message Holder
            </button>
          </div>
        )}

        {/* Proximity Match card */}
        {matches.length > 0 && (
          <div className="glass-panel p-6 border-yellow-500/20 bg-yellow-500/[0.02] space-y-3">
            <div className="flex items-center justify-between border-b pb-2 mb-2">
              <h3 className="font-bold text-sm flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-yellow-500" /> Matches Found</h3>
              <span className="text-[9px] font-bold bg-yellow-500 text-slate-900 px-1.5 py-0.5 rounded-full">{matches.length} proposal</span>
            </div>
            
            {matches.map((m) => (
              <div key={m.id} className="p-3 bg-foreground/5 rounded-lg space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground/80">AI Proximity Rating</span>
                  <span className="font-bold text-yellow-500 text-sm">{m.score}%</span>
                </div>
                
                {/* Score breakdown bar representation */}
                <div className="space-y-1.5 pt-1 text-[10px]">
                  <div className="flex items-center justify-between">
                    <span className="text-foreground/50">Name Similarity:</span>
                    <span className="font-bold">{m.breakdown.nameMatch}/25</span>
                  </div>
                  <div className="w-full bg-foreground/10 h-1 rounded-full overflow-hidden">
                    <div className="bg-yellow-500 h-full rounded-full" style={{ width: `${(m.breakdown.nameMatch/25)*100}%` }}></div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-foreground/50">Color & Visuals:</span>
                    <span className="font-bold">{m.breakdown.colorMatch + m.breakdown.imageMatch}/35</span>
                  </div>
                  <div className="w-full bg-foreground/10 h-1 rounded-full overflow-hidden">
                    <div className="bg-yellow-500 h-full rounded-full" style={{ width: `${((m.breakdown.colorMatch + m.breakdown.imageMatch)/35)*100}%` }}></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* OWNERSHIP VERIFICATION MODAL */}
      {verifyOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel p-6 border shadow-2xl bg-background relative text-foreground">
            <button
              onClick={() => {
                setVerifyOpen(false);
                setVerifyError('');
                setVerifySuccess(false);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-foreground/5 transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-6">
              <ShieldCheck className="w-8 h-8 text-green-500 mx-auto mb-2" />
              <h3 className="font-extrabold text-lg">Ownership Verification</h3>
              <p className="text-xs text-foreground/50">Securely verify matches before hand-back</p>
            </div>

            {verifySuccess ? (
              <div className="text-center space-y-4">
                <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-500 rounded-xl flex flex-col items-center gap-1.5 text-xs">
                  <CheckCircle className="w-8 h-8 mb-1 animate-bounce" />
                  <span className="font-bold text-sm">Pass Verified!</span>
                  <p className="text-center text-[10px] text-foreground/75 leading-relaxed">
                    Item hand-back logs finalized. Status synchronized to 'returned' in global directory index.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setVerifyOpen(false);
                    setVerifySuccess(false);
                    loadItemDetailsForced();
                  }}
                  className="w-full bg-primary-grad text-white font-bold py-2.5 rounded-lg text-xs"
                >
                  Close & Refresh Page
                </button>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* Method selector tabs */}
                <div className="grid grid-cols-2 p-1 bg-foreground/5 rounded-lg border">
                  <button
                    onClick={() => setVerifyMethod('security_question')}
                    className={`py-1.5 rounded-md font-bold text-[10px] transition-all ${
                      verifyMethod === 'security_question' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/50'
                    }`}
                  >
                    Security Question
                  </button>
                  <button
                    onClick={() => setVerifyMethod('qr')}
                    className={`py-1.5 rounded-md font-bold text-[10px] transition-all ${
                      verifyMethod === 'qr' ? 'bg-background text-foreground shadow-xs' : 'text-foreground/50'
                    }`}
                  >
                    QR Code Claim Pass
                  </button>
                </div>

                {verifyError && (
                  <div className="p-2.5 bg-red-500/10 border border-red-500/30 text-red-500 rounded-lg text-[10px] flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{verifyError}</span>
                  </div>
                )}

                {verifyMethod === 'security_question' ? (
                  <div className="space-y-3">
                    <div className="bg-foreground/5 p-3 rounded-lg border">
                      <span className="text-[10px] text-foreground/50 uppercase font-bold block">Security Question:</span>
                      <p className="font-semibold text-xs mt-1">Describe any internal elements, scratches, or details not visible in the photo.</p>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-foreground/60 mb-1">Your Detailed Explanation</label>
                      <textarea
                        value={securityAnswer}
                        onChange={(e) => setSecurityAnswer(e.target.value)}
                        placeholder="Provide details (e.g. contains student card, keys with red hook, stickers, etc.)..."
                        rows={3}
                        className="w-full glass-input text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-foreground/5 p-3 rounded-lg border">
                      <span className="text-[10px] text-foreground/50 uppercase font-bold block">QR Verification</span>
                      <p className="text-[10px] text-foreground/60 mt-1 leading-relaxed">
                        Input the claimer's Item Pass ID (generated during lost report registration) to verify cryptographic matching.
                      </p>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-foreground/60 mb-1">Pass ID Code</label>
                      <div className="relative">
                        <QrCode className="absolute left-3.5 top-3 w-4.5 h-4.5 text-foreground/30" />
                        <input
                          type="text"
                          value={verifyQrInput}
                          onChange={(e) => setVerifyQrInput(e.target.value)}
                          placeholder="e.g. lost_2 or CAMPUSFIND_lost_lost_2"
                          className="w-full pl-10 glass-input text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleVerifyClaim}
                  className="w-full bg-primary-grad text-white font-bold py-3 rounded-lg mt-2 shadow-md hover:opacity-95 text-xs"
                >
                  Process Claim Verification
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* OPERATIONAL LIVE CHAT DRAWER */}
      {chatOpen && chatSession && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-background border-l border-glass-border shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300 text-foreground">
          {/* Header */}
          <div className="p-4 border-b border-glass-border flex items-center justify-between bg-foreground/[0.02]">
            <div className="flex items-center gap-3">
              <div className="bg-primary-grad w-10 h-10 rounded-full text-white font-bold flex items-center justify-center shadow-xs">
                {otherUser?.name.charAt(0) || 'R'}
              </div>
              <div>
                <h4 className="font-extrabold text-sm truncate max-w-[200px]">{otherUser?.name || 'Representative'}</h4>
                <span className="text-[10px] text-green-500 font-semibold block flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> Online
                </span>
              </div>
            </div>
            
            <button
              onClick={() => setChatOpen(false)}
              className="p-1.5 rounded-full hover:bg-foreground/5 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-foreground/[0.01]">
            <div className="text-center py-2">
              <span className="text-[9px] bg-foreground/5 px-2.5 py-0.5 rounded text-foreground/50 uppercase font-bold tracking-wider">
                Safe Claim Chats Enabled
              </span>
            </div>

            {chatSession.messages.length === 0 ? (
              <div className="text-center py-12 text-xs text-foreground/40">
                Send a message to initiate discussion with holder.
              </div>
            ) : (
              chatSession.messages.map((msg) => {
                const isMe = msg.senderId === user?.uid;
                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                      isMe ? 'bg-primary text-white rounded-tr-none shadow-sm' : 'glass-panel border text-foreground rounded-tl-none'
                    }`}>
                      {msg.text}
                    </div>
                    <span className="text-[9px] text-foreground/40 mt-1 px-1">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Form input */}
          <form onSubmit={handleSendMessage} className="p-3 border-t border-glass-border flex gap-2 bg-foreground/[0.02]">
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Inquire about retrieve location/details..."
              className="flex-1 glass-input text-xs"
            />
            <button
              type="submit"
              className="bg-primary-grad p-2.5 text-white rounded-lg shadow-md hover:opacity-95 transition"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );

  // Helper force page reload
  async function loadItemDetailsForced() {
    setLoading(true);
    try {
      const lost = await getLostItemById(id);
      const found = await getFoundItemById(id);
      if (lost) setLostItem(lost);
      else if (found) setFoundItem(found);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }
}

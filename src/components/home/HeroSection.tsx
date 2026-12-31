import React, { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Upload,
  Link2,
  Sparkles,
  ArrowRight,
  CloudUpload,
  Search,
  MapPin,
  Compass,
  FileVideo,
  X,
  ChevronDown,
  Globe2,
  AlertCircle
} from 'lucide-react'
import {
  SUPPORTED_VIDEO_FORMATS,
  MAX_FILE_SIZE_MB,
  MAX_FILE_SIZE_BYTES,
  POPULAR_DESTINATIONS
} from '../../lib/constants'

interface VideoFile {
  file: File
  name: string
  size: string
  preview: string
}

export default function HeroSection() {
  const navigate = useNavigate()
  const [videoFile, setVideoFile] = useState<VideoFile | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [manualSearch, setManualSearch] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [activeTab, setActiveTab] = useState<'upload' | 'url' | 'search'>('upload')
  const [featuredIndex, setFeaturedIndex] = useState(0)
  const [error, setError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const featuredSlides = POPULAR_DESTINATIONS.slice(0, 4)
  const activeSlide = featuredSlides[featuredIndex] || POPULAR_DESTINATIONS[0]

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const validateFile = (file: File): string | null => {
    if (!SUPPORTED_VIDEO_FORMATS.includes(file.type as (typeof SUPPORTED_VIDEO_FORMATS)[number])) {
      return 'Please upload MP4, WebM, MOV, or MKV files.'
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return `File exceeds max size limit of ${MAX_FILE_SIZE_MB}MB.`
    }
    return null
  }

  const handleFile = useCallback((file: File) => {
    setError('')
    const valError = validateFile(file)
    if (valError) {
      setError(valError)
      return
    }
    const preview = URL.createObjectURL(file)
    setVideoFile({
      file,
      name: file.name,
      size: formatFileSize(file.size),
      preview,
    })
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const f = e.dataTransfer.files[0]
      if (f) handleFile(f)
    },
    [handleFile]
  )

  const handleRemoveVideo = () => {
    if (videoFile?.preview) URL.revokeObjectURL(videoFile.preview)
    setVideoFile(null)
    setError('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleAnalyze = () => {
    setError('')
    if (activeTab === 'url') {
      if (!videoUrl || !videoUrl.startsWith('http')) {
        setError('Please enter a valid public video URL (e.g. YouTube Shorts or direct video link).')
        return
      }
      navigate('/analyze', { state: { initialUrl: videoUrl } })
      return
    }

    if (activeTab === 'search') {
      if (!manualSearch.trim()) {
        setError('Please type a destination name to search.')
        return
      }
      const match = POPULAR_DESTINATIONS.find(
        (d) =>
          d.name.toLowerCase().includes(manualSearch.toLowerCase()) ||
          d.location.toLowerCase().includes(manualSearch.toLowerCase()) ||
          d.country.toLowerCase().includes(manualSearch.toLowerCase())
      )
      if (match) {
        navigate(`/destination/${match.id}`)
      } else {
        navigate('/explore-map')
      }
      return
    }

    navigate('/analyze')
  }

  const filteredSuggestions = POPULAR_DESTINATIONS.filter(
    (d) =>
      manualSearch.trim() &&
      (d.name.toLowerCase().includes(manualSearch.toLowerCase()) ||
        d.location.toLowerCase().includes(manualSearch.toLowerCase()) ||
        d.country.toLowerCase().includes(manualSearch.toLowerCase()))
  )

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden bg-[#030712] pt-24 pb-20">
      {/* Cinematic Full-Bleed Background */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSlide.id}
            initial={{ opacity: 0.35, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.25 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${activeSlide.image})` }}
          />
        </AnimatePresence>

        {/* Deep Navy / Dark Gradient Masks for High Contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#030712] via-[#07111F]/88 to-[#030712]/72" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-transparent to-[#030712]/70" />
        <div className="absolute inset-0 carto-grid opacity-35" />

        {/* Subtle Glowing Blue Accents */}
        <div className="absolute top-1/4 -left-32 w-[480px] h-[480px] rounded-full bg-[#2563EB]/16 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-0 w-[420px] h-[420px] rounded-full bg-[#06B6D4]/14 blur-[120px] pointer-events-none" />
      </div>

      {/* Live Destination Coordinate Pill */}
      <div className="absolute top-24 right-4 sm:right-8 lg:right-12 z-20 hidden md:flex items-center gap-3 text-[11px] font-mono text-[#94A3B8] glass-panel px-4 py-2 rounded-full">
        <span className="flex items-center gap-1.5 text-[#38BDF8]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8] animate-ping" />
          {activeSlide.latitude.toFixed(4)}° N · {activeSlide.longitude.toFixed(4)}° E
        </span>
        <span className="text-white/15">|</span>
        <span className="text-white font-semibold">{activeSlide.name.toUpperCase()}</span>
        <span className="text-[#06B6D4]">{activeSlide.country.toUpperCase()}</span>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Headline & Actions */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="lg:col-span-7 space-y-6"
          >
            {/* Brand Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full glass-panel border border-[#38BDF8]/30">
              <img
                src="/images/travelmind-logo.png"
                alt="TRAVELMIND AI official travel logo"
                className="h-5 w-auto object-contain"
              />
              <span className="text-[11px] font-semibold text-[#38BDF8] tracking-widest uppercase font-mono">
                AI Travel Discovery Platform
              </span>
            </div>

            {/* Editorial Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-extrabold text-white leading-[1.06] tracking-tight font-display">
              Every Journey Has a{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38BDF8] via-[#06B6D4] to-[#2563EB]">
                Story
              </span>
              .<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38BDF8] to-[#06B6D4]">
                Discover
              </span>{' '}
              Where It Leads.
            </h1>

            {/* Supporting Copy */}
            <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl">
              Turn travel videos into destination discoveries, explore 126 countries on an interactive atlas, and build smarter itineraries with TRAVELMIND AI.
            </p>

            {/* Primary & Secondary Actions */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={() => navigate('/analyze')}
                className="btn-primary group px-7 py-4 text-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Analyze a Travel Video</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/explore-map')}
                className="btn-secondary group px-7 py-4 text-sm cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#38BDF8] group-hover:rotate-45 transition-transform duration-300" />
                <span>Explore Global Map</span>
              </button>
            </div>

            {/* Interactive Destination Switcher Pills */}
            <div className="pt-5 border-t border-white/10 space-y-2.5">
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#94A3B8] flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-[#38BDF8]" />
                Preview Featured Destinations
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {featuredSlides.map((dest, idx) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setFeaturedIndex(idx)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                      idx === featuredIndex
                        ? 'bg-[#2563EB]/25 text-white border border-[#38BDF8]/50 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                        : 'bg-[#07111F]/70 text-[#94A3B8] hover:text-white border border-white/10 hover:border-[#38BDF8]/30'
                    }`}
                  >
                    {dest.name}, {dest.country}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right Column: Glassmorphic AI Discovery Panel */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-3xl glass-panel-glow p-5 sm:p-7 overflow-hidden">
              {/* Ambient Glow */}
              <div className="absolute -top-24 -right-24 w-56 h-56 bg-[#2563EB]/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-[#06B6D4]/15 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-bold text-white font-display tracking-wide">
                      Quick Discovery Studio
                    </h2>
                    <p className="text-xs text-[#94A3B8]">
                      Upload, paste a link, or search any destination
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#06B6D4]/15 border border-[#06B6D4]/30 text-[10px] font-mono text-[#38BDF8] uppercase">
                    Free
                  </span>
                </div>

                {/* Segmented Tabs */}
                <div
                  className="flex bg-[#030712]/80 p-1 rounded-2xl border border-white/10 mb-5"
                  role="tablist"
                  aria-label="Discovery input mode"
                >
                  {[
                    { id: 'upload', label: 'Upload', icon: Upload },
                    { id: 'url', label: 'Paste URL', icon: Link2 },
                    { id: 'search', label: 'Search', icon: Search },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === id}
                      onClick={() => {
                        setActiveTab(id as 'upload' | 'url' | 'search')
                        setError('')
                      }}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        activeTab === id
                          ? 'bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white shadow-md shadow-[#2563EB]/30'
                          : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {/* Tab 1: File Upload */}
                {activeTab === 'upload' && (
                  <div>
                    {!videoFile ? (
                      <div
                        onDrop={handleDrop}
                        onDragOver={(e) => {
                          e.preventDefault()
                          setIsDragging(true)
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault()
                          setIsDragging(false)
                        }}
                        onClick={() => fileInputRef.current?.click()}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click()
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label="Upload a travel video file"
                        className={`border-2 border-dashed rounded-2xl p-7 text-center cursor-pointer transition-all ${
                          isDragging
                            ? 'border-[#38BDF8] bg-[#2563EB]/15 shadow-[0_0_24px_rgba(56,189,248,0.2)]'
                            : 'border-white/15 hover:border-[#38BDF8]/50 hover:bg-[#07111F]/60'
                        }`}
                      >
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept={SUPPORTED_VIDEO_FORMATS.join(',')}
                          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                          className="hidden"
                        />
                        <div className="w-14 h-14 rounded-2xl bg-[#2563EB]/15 border border-[#38BDF8]/30 text-[#38BDF8] flex items-center justify-center mx-auto mb-3 shadow-[0_0_20px_rgba(56,189,248,0.12)]">
                          <CloudUpload className="w-7 h-7" />
                        </div>
                        <p className="text-white font-bold text-sm mb-1">
                          {isDragging ? 'Drop travel video here' : 'Drop video or click to browse'}
                        </p>
                        <p className="text-[#94A3B8] text-xs">
                          MP4, WebM, MOV, MKV · Max {MAX_FILE_SIZE_MB}MB
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-2xl overflow-hidden bg-[#030712]/90 border border-[#38BDF8]/25">
                        <div className="relative aspect-video max-h-52">
                          <video src={videoFile.preview} className="w-full h-full object-cover" controls />
                          <button
                            type="button"
                            onClick={handleRemoveVideo}
                            aria-label="Remove selected video"
                            className="absolute top-2 right-2 p-1.5 rounded-lg bg-[#030712]/80 hover:bg-red-500 text-white transition-colors cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="p-3 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 truncate">
                            <FileVideo className="w-4 h-4 text-[#38BDF8] shrink-0" />
                            <span className="text-white font-medium truncate">{videoFile.name}</span>
                          </div>
                          <span className="text-[#94A3B8] shrink-0 font-mono">{videoFile.size}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 2: Video URL */}
                {activeTab === 'url' && (
                  <div className="space-y-3">
                    <div className="relative">
                      <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#38BDF8]" />
                      <input
                        type="url"
                        value={videoUrl}
                        onChange={(e) => {
                          setVideoUrl(e.target.value)
                          setError('')
                        }}
                        placeholder="Paste public video URL (YouTube Shorts, MP4...)"
                        aria-label="Public video URL"
                        className="input-field pl-10 pr-4 py-3.5 text-xs sm:text-sm"
                      />
                    </div>
                    <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                      Works with publicly accessible video links. For private reels, upload the file directly.
                    </p>
                  </div>
                )}

                {/* Tab 3: Search Place */}
                {activeTab === 'search' && (
                  <div className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#38BDF8]" />
                      <input
                        type="text"
                        value={manualSearch}
                        onChange={(e) => {
                          setManualSearch(e.target.value)
                          setError('')
                        }}
                        placeholder="Search Munnar, Bali, Kyoto, Jaipur..."
                        aria-label="Search destination name"
                        className="input-field pl-10 pr-4 py-3.5 text-xs sm:text-sm"
                      />
                    </div>

                    {filteredSuggestions.length > 0 && (
                      <div className="p-1.5 rounded-xl bg-[#030712]/90 border border-white/10 space-y-1 max-h-40 overflow-y-auto">
                        {filteredSuggestions.map((dest) => (
                          <button
                            key={dest.id}
                            type="button"
                            onClick={() => {
                              setManualSearch(dest.name)
                              navigate(`/destination/${dest.id}`)
                            }}
                            className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#2563EB]/15 text-left text-xs transition-colors cursor-pointer"
                          >
                            <span className="text-white font-medium flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
                              {dest.name}
                              <span className="text-[#94A3B8]">({dest.country})</span>
                            </span>
                            <span className="text-[#38BDF8] font-semibold text-[11px]">
                              Explore &rarr;
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <p className="text-[11px] text-[#94A3B8]">
                      Search curated guides directly or open the 126-country global atlas.
                    </p>
                  </div>
                )}

                {/* Error Feedback */}
                {error && (
                  <div
                    role="alert"
                    className="mt-3 p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs flex items-center gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Submit Action */}
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="btn-primary mt-5 w-full py-3.5 text-sm tracking-wide cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {activeTab === 'search' ? 'Find Destination Guide' : 'Analyze & Identify Destination'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {/* Active Destination Quick Preview Bar */}
                <button
                  type="button"
                  onClick={() => navigate(`/destination/${activeSlide.id}`)}
                  className="mt-4 w-full flex items-center justify-between p-3 rounded-2xl bg-[#030712]/60 border border-white/10 hover:border-[#38BDF8]/40 transition-all text-left group cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={activeSlide.image}
                      alt={activeSlide.name}
                      className="w-10 h-10 rounded-xl object-cover shrink-0 border border-white/10"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate group-hover:text-[#38BDF8] transition-colors">
                        {activeSlide.name}
                      </p>
                      <p className="text-[11px] text-[#94A3B8] truncate">
                        {activeSlide.location}, {activeSlide.country}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#38BDF8] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 text-[10px] text-[#94A3B8] font-mono tracking-widest uppercase pointer-events-none">
        <span>Scroll to Explore</span>
        <ChevronDown className="w-4 h-4 text-[#38BDF8] animate-bounce" />
      </div>
    </section>
  )
}

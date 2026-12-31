import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Calendar,
  Sparkles,
  Clock,
  MapPin,
  UtensilsCrossed,
  Printer,
  Bookmark,
  Users,
  CheckCircle2,
  Plus,
  Trash2,
  Edit3,
  ArrowUp,
  ArrowDown,
  Plane,
  Hotel,
  Compass,
  FolderOpen,
  X,
  Info,
  Wallet,
  Map as MapIcon,
  List,
  Check,
  AlertTriangle,
  Lightbulb,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import CountrySelect from '../components/geo/CountrySelect'
import LocationSearchInput from '../components/geo/LocationSearchInput'
import TravelMap, { MapPlace } from '../components/map/TravelMap'
import { LoadingState, EmptyState, ErrorState } from '../components/ui/StateViews'
import { Country, GeoLocation } from '../services/geoService'
import {
  smartPlannerService,
  SmartTrip,
  SmartActivity,
} from '../services/smartPlannerService'
import { useAuth } from '../context/AuthContext'
import { POPULAR_DESTINATIONS } from '../lib/constants'

const TRAVEL_STYLES = [
  'Adventure',
  'Relaxation',
  'Family',
  'Romantic',
  'Cultural',
  'Food exploration',
  'Nature',
]

const PREFERENCE_CHIPS = [
  'Hidden Gems',
  'Photography',
  'Local Markets',
  'Museums',
  'Scenic Viewpoints',
  'Wellness',
  'Shopping',
  'Nightlife',
]

const TRANSPORT_OPTIONS = [
  'Flights',
  'Train / Rail',
  'Public Transit',
  'Rental Car',
  'Private Cab',
  'Walking & Cycling',
]

const ACCOMMODATION_OPTIONS = [
  'Boutique Hotel',
  'Luxury Resort',
  'Eco-Lodge / Homestay',
  'Budget Hostel',
  'Apartment / Villa',
]

const CURRENCIES = ['USD', 'INR', 'EUR', 'GBP', 'JPY', 'AED']

const CATEGORY_META: Record<
  SmartActivity['category'],
  { label: string; icon: React.ElementType; color: string; bg: string }
> = {
  transport: { label: 'Transport', icon: Plane, color: 'text-[#38BDF8]', bg: 'bg-[#2563EB]/20 border-[#38BDF8]/40' },
  hotel: { label: 'Stay', icon: Hotel, color: 'text-[#A78BFA]', bg: 'bg-violet-500/20 border-violet-400/40' },
  food: { label: 'Dining', icon: UtensilsCrossed, color: 'text-amber-400', bg: 'bg-amber-500/20 border-amber-400/40' },
  attraction: { label: 'Attraction', icon: Compass, color: 'text-[#06B6D4]', bg: 'bg-[#06B6D4]/20 border-[#06B6D4]/40' },
  activity: { label: 'Activity', icon: Sparkles, color: 'text-emerald-400', bg: 'bg-emerald-500/20 border-emerald-400/40' },
}

function defaultDateOffset(days: number): string {
  const dt = new Date(Date.now() + days * 86400000)
  return dt.toISOString().split('T')[0]
}

export default function ItineraryPage() {
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const activeUserId = user?.id || 'local-traveler'

  const paramDestId = searchParams.get('destination')
  const matchedDest = POPULAR_DESTINATIONS.find((d) => d.id === paramDestId)

  // Form State (all 11 requested fields)
  const [origin, setOrigin] = useState(user?.place || 'Chennai, India')
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null)
  const [destinationCountry, setDestinationCountry] = useState(matchedDest?.country || 'India')
  const [destinationCity, setDestinationCity] = useState(matchedDest?.name || 'Munnar')
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number } | undefined>(
    matchedDest ? { lat: matchedDest.latitude, lng: matchedDest.longitude } : undefined
  )
  const [departureDate, setDepartureDate] = useState(defaultDateOffset(7))
  const [returnDate, setReturnDate] = useState(defaultDateOffset(9))
  const [travelersCount, setTravelersCount] = useState(2)
  const [budgetAmount, setBudgetAmount] = useState(1200)
  const [currency, setCurrency] = useState('USD')
  const [travelStyle, setTravelStyle] = useState('Cultural')
  const [preferences, setPreferences] = useState<string[]>(['Photography', 'Scenic Viewpoints'])
  const [transportationPreference, setTransportationPreference] = useState('Train / Rail')
  const [accommodationPreference, setAccommodationPreference] = useState('Boutique Hotel')

  // Workspace State
  const [trip, setTrip] = useState<SmartTrip | null>(null)
  const [savedTrips, setSavedTrips] = useState<SmartTrip[]>([])
  const [activeDay, setActiveDay] = useState(1)
  const [activeView, setActiveView] = useState<'timeline' | 'map'>('timeline')
  const [showSavedDrawer, setShowSavedDrawer] = useState(false)

  // UI Status
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // Activity Editing State
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<SmartActivity | null>(null)
  const [addingDay, setAddingDay] = useState<number | null>(null)
  const [newActivity, setNewActivity] = useState<Omit<SmartActivity, 'id'>>({
    time: '04:00 PM',
    title: '',
    category: 'activity',
    location: '',
    description: '',
    duration: '1.5 hours',
    estimatedCost: 0,
  })

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 3200)
  }

  useEffect(() => {
    smartPlannerService.listSavedTrips(activeUserId).then(setSavedTrips)
  }, [activeUserId])

  const togglePreference = (pref: string) => {
    setPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref]
    )
  }

  const handleCountryPick = (country: Country) => {
    setSelectedCountry(country)
    setDestinationCountry(country.name)
    if (country.capital) setDestinationCity(country.capital)
    if (country.latitude && country.longitude) {
      setDestCoords({ lat: country.latitude, lng: country.longitude })
    }
  }

  const handleCityPick = (loc: GeoLocation) => {
    setDestinationCity(loc.name)
    if (loc.country_name) setDestinationCountry(loc.country_name)
    setDestCoords({ lat: loc.latitude, lng: loc.longitude })
  }

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setError(null)

    if (!origin.trim() || !destinationCity.trim() || !destinationCountry.trim()) {
      setError('Please enter your travel origin, destination country, and destination city.')
      return
    }
    if (!departureDate || !returnDate || returnDate < departureDate) {
      setError('Return date must be on or after the departure date.')
      return
    }
    if (budgetAmount <= 0) {
      setError('Please enter a valid travel budget greater than zero.')
      return
    }

    setGenerating(true)
    try {
      const result = await smartPlannerService.generateSmartTrip({
        origin: origin.trim(),
        destinationCountry: destinationCountry.trim(),
        destinationCity: destinationCity.trim(),
        departureDate,
        returnDate,
        travelersCount,
        budgetAmount,
        currency,
        travelStyle,
        preferences,
        transportationPreference,
        accommodationPreference,
        latitude: destCoords?.lat,
        longitude: destCoords?.lng,
      })
      setTrip(result)
      setActiveDay(1)
      notify(`Created ${result.durationDays}-day itinerary for ${result.destinationCity}!`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to generate itinerary right now.')
    } finally {
      setGenerating(false)
    }
  }

  const handleSaveTrip = async () => {
    if (!trip) return
    const saved = await smartPlannerService.saveTrip(activeUserId, trip)
    setSavedTrips((prev) => [saved, ...prev.filter((t) => t.id !== saved.id)])
    notify(`Saved "${saved.title}" to your trips!`)
  }

  const handleReopenTrip = (t: SmartTrip) => {
    setTrip(t)
    setActiveDay(1)
    setShowSavedDrawer(false)
    notify(`Reopened "${t.title}"`)
  }

  const handleDeleteSavedTrip = async (tripId: string) => {
    await smartPlannerService.deleteTrip(activeUserId, tripId)
    setSavedTrips((prev) => prev.filter((t) => t.id !== tripId))
    if (trip?.id === tripId) setTrip(null)
    notify('Trip deleted.')
  }

  // Activity Manipulation Helpers
  const recalcTripTotals = (next: SmartTrip): SmartTrip => {
    const days = next.days.map((d) => ({
      ...d,
      estimatedDailyExpense: Number(
        d.activities.reduce((sum, a) => sum + (Number(a.estimatedCost) || 0), 0).toFixed(2)
      ),
    }))
    const total = Number(days.reduce((s, d) => s + d.estimatedDailyExpense, 0).toFixed(2))
    return { ...next, days, estimatedTotalBudget: total }
  }

  const moveActivity = (dayNum: number, idx: number, direction: -1 | 1) => {
    if (!trip) return
    const nextDays = trip.days.map((d) => {
      if (d.dayNumber !== dayNum) return d
      const target = idx + direction
      if (target < 0 || target >= d.activities.length) return d
      const copy = [...d.activities]
      const temp = copy[idx]
      copy[idx] = copy[target]
      copy[target] = temp
      return { ...d, activities: copy }
    })
    setTrip({ ...trip, days: nextDays })
  }

  const removeActivity = (dayNum: number, activityId: string) => {
    if (!trip) return
    const next = {
      ...trip,
      days: trip.days.map((d) =>
        d.dayNumber === dayNum
          ? { ...d, activities: d.activities.filter((a) => a.id !== activityId) }
          : d
      ),
    }
    setTrip(recalcTripTotals(next))
    notify('Activity removed.')
  }

  const startEdit = (act: SmartActivity) => {
    setEditingId(act.id)
    setEditDraft({ ...act })
  }

  const saveEdit = (dayNum: number) => {
    if (!trip || !editDraft) return
    const next = {
      ...trip,
      days: trip.days.map((d) =>
        d.dayNumber === dayNum
          ? {
              ...d,
              activities: d.activities.map((a) => (a.id === editDraft.id ? editDraft : a)),
            }
          : d
      ),
    }
    setTrip(recalcTripTotals(next))
    setEditingId(null)
    setEditDraft(null)
    notify('Activity updated.')
  }

  const addCustomActivity = (dayNum: number) => {
    if (!trip || !newActivity.title.trim()) return
    const created: SmartActivity = {
      ...newActivity,
      id: `custom-${Date.now().toString(36)}`,
      title: newActivity.title.trim(),
      location: newActivity.location.trim() || trip.destinationCity,
    }
    const next = {
      ...trip,
      days: trip.days.map((d) =>
        d.dayNumber === dayNum ? { ...d, activities: [...d.activities, created] } : d
      ),
    }
    setTrip(recalcTripTotals(next))
    setAddingDay(null)
    setNewActivity({
      time: '04:00 PM',
      title: '',
      category: 'activity',
      location: '',
      description: '',
      duration: '1.5 hours',
      estimatedCost: 0,
    })
    notify('Custom activity added!')
  }

  const currentDayData = trip?.days.find((d) => d.dayNumber === activeDay) || trip?.days[0]

  const mapPlaces: MapPlace[] = useMemo(() => {
    if (!trip?.coordinates) return []
    return [
      {
        id: trip.id,
        name: `${trip.destinationCity}, ${trip.destinationCountry}`,
        category: 'destination',
        subCategory: trip.travelStyle,
        latitude: trip.coordinates.lat,
        longitude: trip.coordinates.lng,
        address: `${trip.destinationCity}, ${trip.destinationCountry}`,
        description: trip.summary,
      },
    ]
  }, [trip])

  return (
    <div className="min-h-screen bg-[#030712] text-white flex flex-col relative overflow-x-hidden">
      <Navbar />

      {/* Toast */}
      {toast && (
        <div className="no-print fixed top-24 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white text-xs font-bold shadow-2xl">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Ambient Glow */}
      <div className="no-print fixed inset-0 carto-grid opacity-20 pointer-events-none" />
      <div className="no-print fixed top-20 left-0 w-[420px] h-[420px] bg-[#2563EB]/12 rounded-full blur-[130px] pointer-events-none" />
      <div className="no-print fixed bottom-0 right-0 w-[380px] h-[380px] bg-[#06B6D4]/10 rounded-full blur-[130px] pointer-events-none" />

      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 pb-16 space-y-8">
        {/* Header */}
        <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#2563EB]/15 border border-[#38BDF8]/30 text-[#38BDF8] text-xs font-mono uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              AI Smart Travel Planner
            </span>
            <h1 className="text-3xl sm:text-5xl font-black font-display tracking-tight">
              Design Your{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38BDF8] via-[#06B6D4] to-[#2563EB]">
                Perfect Journey
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[#94A3B8] max-w-2xl">
              Build day-by-day itineraries across 126 countries, edit or reorder every stop, save trips, and export cleanly to PDF.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowSavedDrawer(true)}
            className="btn-secondary px-5 py-2.5 text-xs shrink-0 cursor-pointer"
          >
            <FolderOpen className="w-4 h-4 text-[#38BDF8]" />
            <span>Saved Trips ({savedTrips.length})</span>
          </button>
        </div>

        {/* Two-Column Workspace */}
        <div className="grid lg:grid-cols-12 gap-7 items-start">
          {/* LEFT: Planner Input Form */}
          <form
            onSubmit={handleGenerate}
            className="no-print lg:col-span-4 rounded-3xl glass-panel-glow p-5 sm:p-6 space-y-4 lg:sticky lg:top-24"
          >
            <h2 className="text-base font-bold font-display text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#38BDF8]" />
              Trip Configuration
            </h2>

            {/* Origin */}
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                Travel Origin
              </label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Chennai, India"
                className="input-field px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            {/* Destination Country */}
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                Destination Country
              </label>
              <CountrySelect
                selectedCountry={selectedCountry}
                onSelect={handleCountryPick}
                placeholder={destinationCountry || 'Select country (126 worldwide)'}
              />
            </div>

            {/* Destination City */}
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                Destination City / Settlement
              </label>
              <LocationSearchInput
                countryId={selectedCountry?.id}
                onSelect={handleCityPick}
                placeholder={destinationCity || 'Search city, town, or village...'}
              />
              <input
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="Or type city manually"
                aria-label="Destination city manual input"
                className="input-field px-3.5 py-2 text-xs mt-2"
              />
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Departure
                </label>
                <input
                  type="date"
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="input-field px-3 py-2 text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Return
                </label>
                <input
                  type="date"
                  value={returnDate}
                  min={departureDate}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="input-field px-3 py-2 text-xs"
                  required
                />
              </div>
            </div>

            {/* Travelers & Budget */}
            <div className="grid grid-cols-12 gap-2.5">
              <div className="col-span-4">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Travelers
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={travelersCount}
                  onChange={(e) => setTravelersCount(Math.max(1, Number(e.target.value)))}
                  className="input-field px-3 py-2 text-xs"
                />
              </div>
              <div className="col-span-5">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Budget
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={budgetAmount}
                  onChange={(e) => setBudgetAmount(Math.max(1, Number(e.target.value)))}
                  className="input-field px-3 py-2 text-xs"
                />
              </div>
              <div className="col-span-3">
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Curr.
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="input-field px-2 py-2 text-xs"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c} className="bg-[#07111F]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Travel Style */}
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                Travel Style
              </label>
              <div className="flex flex-wrap gap-1.5">
                {TRAVEL_STYLES.map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setTravelStyle(style)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                      travelStyle === style
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white shadow-md'
                        : 'bg-[#030712]/70 text-[#94A3B8] border border-white/10 hover:text-white hover:border-[#38BDF8]/40'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            {/* Preferences */}
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                Travel Preferences
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PREFERENCE_CHIPS.map((pref) => {
                  const active = preferences.includes(pref)
                  return (
                    <button
                      key={pref}
                      type="button"
                      onClick={() => togglePreference(pref)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                        active
                          ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40'
                          : 'bg-[#030712]/60 text-[#94A3B8] border border-white/10 hover:text-white'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {pref}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Transport & Accommodation */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Transport
                </label>
                <select
                  value={transportationPreference}
                  onChange={(e) => setTransportationPreference(e.target.value)}
                  className="input-field px-2.5 py-2 text-xs"
                >
                  {TRANSPORT_OPTIONS.map((t) => (
                    <option key={t} value={t} className="bg-[#07111F]">
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#94A3B8] mb-1.5">
                  Accommodation
                </label>
                <select
                  value={accommodationPreference}
                  onChange={(e) => setAccommodationPreference(e.target.value)}
                  className="input-field px-2.5 py-2 text-xs"
                >
                  {ACCOMMODATION_OPTIONS.map((a) => (
                    <option key={a} value={a} className="bg-[#07111F]">
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div role="alert" className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={generating}
              className="btn-primary w-full py-3.5 text-sm cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{generating ? 'Generating Itinerary...' : 'Generate Smart Itinerary'}</span>
            </button>
          </form>

          {/* RIGHT: Interactive Timeline / Map */}
          <div className="lg:col-span-8 space-y-6 print-surface">
            {generating ? (
              <div className="rounded-3xl glass-panel p-8">
                <LoadingState message={`Planning your ${travelStyle.toLowerCase()} trip to ${destinationCity}...`} />
              </div>
            ) : error && !trip ? (
              <ErrorState title="Could not generate itinerary" message={error} onRetry={() => handleGenerate()} />
            ) : !trip ? (
              <EmptyState
                icon={<Calendar className="w-7 h-7" />}
                title="Ready to Build Your Itinerary"
                description="Choose your origin, destination country, city, dates, budget, and travel style on the left, then click Generate Smart Itinerary."
                actionLabel="Generate Sample Trip"
                onAction={() => handleGenerate()}
              />
            ) : (
              <>
                {/* Trip Summary Banner */}
                <div className="rounded-3xl glass-panel-glow p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider border ${
                            trip.generatedBy === 'gemini-ai'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                              : 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                          }`}
                        >
                          {trip.generatedBy === 'gemini-ai' ? (
                            <>
                              <Sparkles className="w-3 h-3" /> Gemini AI Generated
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3 h-3" /> Structured Fallback (No AI Key)
                            </>
                          )}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#2563EB]/20 border border-[#38BDF8]/30 text-[10px] font-mono text-[#38BDF8]">
                          {trip.travelStyle}
                        </span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black font-display text-white">
                        {trip.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
                        {trip.summary}
                      </p>
                    </div>

                    {/* Action Toolbar */}
                    <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleSaveTrip}
                        className="btn-primary px-4 py-2 text-xs cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>Save Trip</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="btn-secondary px-4 py-2 text-xs cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#38BDF8]" />
                        <span>PDF</span>
                      </button>
                    </div>
                  </div>

                  {/* Honest Notice */}
                  <div className="p-3 rounded-xl bg-[#030712]/60 border border-white/10 flex items-start gap-2 text-xs text-[#94A3B8]">
                    <Info className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
                    <span>{trip.notice}</span>
                  </div>

                  {/* Quick Trip Meta Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="p-3 rounded-2xl bg-[#030712]/60 border border-white/10">
                      <div className="text-[10px] font-mono uppercase text-[#94A3B8]">Dates</div>
                      <div className="text-xs font-bold text-white mt-0.5">
                        {trip.departureDate} → {trip.returnDate}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#030712]/60 border border-white/10">
                      <div className="text-[10px] font-mono uppercase text-[#94A3B8]">Travelers</div>
                      <div className="text-xs font-bold text-white mt-0.5 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                        {trip.travelersCount} Traveler{trip.travelersCount > 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#030712]/60 border border-white/10">
                      <div className="text-[10px] font-mono uppercase text-[#94A3B8]">Est. Total</div>
                      <div className="text-xs font-bold text-[#38BDF8] mt-0.5 flex items-center gap-1">
                        <Wallet className="w-3.5 h-3.5" />
                        {trip.currency} {trip.estimatedTotalBudget.toLocaleString()}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-[#030712]/60 border border-white/10">
                      <div className="text-[10px] font-mono uppercase text-[#94A3B8]">Stay & Transit</div>
                      <div className="text-xs font-bold text-white mt-0.5 truncate">
                        {trip.accommodationPreference}
                      </div>
                    </div>
                  </div>
                </div>

                {/* View Toggle + Day Selector */}
                <div className="no-print flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {trip.days.map((d) => (
                      <button
                        key={d.dayNumber}
                        type="button"
                        onClick={() => setActiveDay(d.dayNumber)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                          activeDay === d.dayNumber
                            ? 'bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white shadow-lg shadow-[#2563EB]/25'
                            : 'bg-[#07111F] text-[#94A3B8] border border-white/10 hover:text-white'
                        }`}
                      >
                        Day {d.dayNumber}
                      </button>
                    ))}
                  </div>

                  <div className="flex bg-[#07111F] p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setActiveView('timeline')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeView === 'timeline' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8]'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" /> Timeline
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveView('map')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        activeView === 'map' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8]'
                      }`}
                    >
                      <MapIcon className="w-3.5 h-3.5" /> Map
                    </button>
                  </div>
                </div>

                {/* Map View */}
                {activeView === 'map' && (
                  <div className="rounded-3xl overflow-hidden glass-panel p-3">
                    {trip.coordinates ? (
                      <TravelMap
                        places={mapPlaces}
                        center={[trip.coordinates.lat, trip.coordinates.lng]}
                        zoom={11}
                        height="480px"
                        showFilterBar={false}
                        showLegend={true}
                        showDetailsPane={true}
                      />
                    ) : (
                      <EmptyState
                        icon={<MapPin className="w-7 h-7" />}
                        title="No coordinates available"
                        description="Select a city from the global location autocomplete to pin it on the interactive map."
                      />
                    )}
                  </div>
                )}

                {/* Vertical Interactive Timeline (TripLink-inspired dark layout) */}
                {activeView === 'timeline' && currentDayData && (
                  <div className="rounded-3xl glass-panel p-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div>
                        <div className="text-xs font-mono text-[#38BDF8]">
                          DAY {currentDayData.dayNumber} · {currentDayData.date}
                        </div>
                        <h3 className="text-xl font-bold font-display text-white mt-0.5">
                          {currentDayData.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-mono px-3 py-1.5 rounded-xl bg-[#030712]/70 border border-white/10 text-[#38BDF8]">
                          Est. {trip.currency} {currentDayData.estimatedDailyExpense.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => setAddingDay(currentDayData.dayNumber)}
                          className="no-print btn-secondary px-3.5 py-1.5 text-xs cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#38BDF8]" /> Add Activity
                        </button>
                      </div>
                    </div>

                    {/* Add Custom Activity Form */}
                    {addingDay === currentDayData.dayNumber && (
                      <div className="no-print p-4 rounded-2xl bg-[#030712]/80 border border-[#38BDF8]/30 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#38BDF8]">Add Custom Activity</span>
                          <button type="button" onClick={() => setAddingDay(null)} className="text-[#94A3B8] hover:text-white cursor-pointer">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2.5">
                          <input
                            type="text"
                            placeholder="Activity title *"
                            value={newActivity.title}
                            onChange={(e) => setNewActivity({ ...newActivity, title: e.target.value })}
                            className="input-field px-3 py-2 text-xs sm:col-span-2"
                          />
                          <input
                            type="text"
                            placeholder="Time (e.g. 04:00 PM)"
                            value={newActivity.time}
                            onChange={(e) => setNewActivity({ ...newActivity, time: e.target.value })}
                            className="input-field px-3 py-2 text-xs"
                          />
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2.5">
                          <select
                            value={newActivity.category}
                            onChange={(e) =>
                              setNewActivity({ ...newActivity, category: e.target.value as SmartActivity['category'] })
                            }
                            className="input-field px-3 py-2 text-xs"
                          >
                            {Object.entries(CATEGORY_META).map(([k, v]) => (
                              <option key={k} value={k} className="bg-[#07111F]">
                                {v.label}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Location"
                            value={newActivity.location}
                            onChange={(e) => setNewActivity({ ...newActivity, location: e.target.value })}
                            className="input-field px-3 py-2 text-xs"
                          />
                          <input
                            type="number"
                            min={0}
                            placeholder={`Est. cost (${trip.currency})`}
                            value={newActivity.estimatedCost}
                            onChange={(e) =>
                              setNewActivity({ ...newActivity, estimatedCost: Number(e.target.value) })
                            }
                            className="input-field px-3 py-2 text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          placeholder="Notes or description"
                          value={newActivity.description}
                          onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
                          className="input-field px-3 py-2 text-xs"
                        />
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => addCustomActivity(currentDayData.dayNumber)}
                            className="btn-primary px-4 py-2 text-xs cursor-pointer"
                          >
                            Add to Day {currentDayData.dayNumber}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Timeline Items */}
                    <div className="relative pl-10 space-y-4">
                      <div className="absolute left-4 top-2 bottom-2 w-px bg-gradient-to-b from-[#38BDF8] via-[#2563EB]/60 to-transparent" />

                      {currentDayData.activities.length === 0 ? (
                        <p className="text-sm text-[#94A3B8] py-4">
                          No activities yet. Click "Add Activity" to customize this day.
                        </p>
                      ) : (
                        currentDayData.activities.map((act, idx) => {
                          const meta = CATEGORY_META[act.category] || CATEGORY_META.activity
                          const Icon = meta.icon
                          const isEditing = editingId === act.id && editDraft

                          return (
                            <div key={act.id} className="relative">
                              {/* Node Icon */}
                              <div
                                className={`absolute -left-10 top-4 w-8 h-8 rounded-full border flex items-center justify-center bg-[#030712] ${meta.bg} ${meta.color}`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </div>

                              <div className="rounded-2xl bg-[#030712]/70 border border-white/10 hover:border-[#38BDF8]/35 p-4 transition-all">
                                {isEditing ? (
                                  <div className="space-y-2.5">
                                    <div className="grid sm:grid-cols-3 gap-2">
                                      <input
                                        type="text"
                                        value={editDraft.title}
                                        onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                                        className="input-field px-3 py-1.5 text-xs sm:col-span-2"
                                      />
                                      <input
                                        type="text"
                                        value={editDraft.time}
                                        onChange={(e) => setEditDraft({ ...editDraft, time: e.target.value })}
                                        className="input-field px-3 py-1.5 text-xs"
                                      />
                                    </div>
                                    <div className="grid sm:grid-cols-2 gap-2">
                                      <input
                                        type="text"
                                        value={editDraft.location}
                                        onChange={(e) => setEditDraft({ ...editDraft, location: e.target.value })}
                                        className="input-field px-3 py-1.5 text-xs"
                                      />
                                      <input
                                        type="number"
                                        min={0}
                                        value={editDraft.estimatedCost}
                                        onChange={(e) =>
                                          setEditDraft({ ...editDraft, estimatedCost: Number(e.target.value) })
                                        }
                                        className="input-field px-3 py-1.5 text-xs"
                                      />
                                    </div>
                                    <textarea
                                      rows={2}
                                      value={editDraft.description}
                                      onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                                      className="input-field px-3 py-1.5 text-xs"
                                    />
                                    <div className="flex justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingId(null)
                                          setEditDraft(null)
                                        }}
                                        className="btn-secondary px-3 py-1.5 text-xs cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => saveEdit(currentDayData.dayNumber)}
                                        className="btn-primary px-3 py-1.5 text-xs cursor-pointer"
                                      >
                                        <Check className="w-3.5 h-3.5" /> Save
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                    <div className="space-y-1.5 min-w-0">
                                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                                        <span className={`px-2 py-0.5 rounded-md border ${meta.bg} ${meta.color}`}>
                                          {meta.label}
                                        </span>
                                        <span className="text-[#94A3B8] flex items-center gap-1">
                                          <Clock className="w-3 h-3 text-[#38BDF8]" />
                                          {act.time}
                                        </span>
                                        <span className="text-[#94A3B8]">• {act.duration}</span>
                                        {act.estimatedCost > 0 && (
                                          <span className="text-emerald-400">
                                            • ~{trip.currency} {act.estimatedCost}
                                          </span>
                                        )}
                                      </div>
                                      <h4 className="text-sm sm:text-base font-bold text-white font-display">
                                        {act.title}
                                      </h4>
                                      <p className="text-xs text-[#94A3B8] flex items-center gap-1">
                                        <MapPin className="w-3 h-3 text-[#38BDF8] shrink-0" />
                                        {act.location}
                                      </p>
                                      {act.description && (
                                        <p className="text-xs text-[#CBD5E1]/85 leading-relaxed pt-0.5">
                                          {act.description}
                                        </p>
                                      )}
                                    </div>

                                    {/* Edit / Reorder / Remove Controls */}
                                    <div className="no-print flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => moveActivity(currentDayData.dayNumber, idx, -1)}
                                        disabled={idx === 0}
                                        title="Move up"
                                        aria-label="Move activity up"
                                        className="p-1.5 rounded-lg bg-[#07111F] border border-white/10 text-[#94A3B8] hover:text-white disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowUp className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => moveActivity(currentDayData.dayNumber, idx, 1)}
                                        disabled={idx === currentDayData.activities.length - 1}
                                        title="Move down"
                                        aria-label="Move activity down"
                                        className="p-1.5 rounded-lg bg-[#07111F] border border-white/10 text-[#94A3B8] hover:text-white disabled:opacity-30 cursor-pointer"
                                      >
                                        <ArrowDown className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => startEdit(act)}
                                        title="Edit activity"
                                        aria-label="Edit activity"
                                        className="p-1.5 rounded-lg bg-[#07111F] border border-white/10 text-[#38BDF8] hover:bg-[#2563EB]/20 cursor-pointer"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => removeActivity(currentDayData.dayNumber, act.id)}
                                        title="Remove activity"
                                        aria-label="Remove activity"
                                        className="p-1.5 rounded-lg bg-[#07111F] border border-white/10 text-red-400 hover:bg-red-500/15 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>

                    {/* Day Tips & Highlights */}
                    <div className="grid sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
                      <div className="p-3.5 rounded-2xl bg-[#030712]/60 border border-white/10 text-xs space-y-1">
                        <div className="font-mono text-[10px] uppercase text-[#38BDF8] flex items-center gap-1.5">
                          <Plane className="w-3 h-3" /> Transportation Tip
                        </div>
                        <p className="text-[#CBD5E1]">{currentDayData.transportationTip}</p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-[#030712]/60 border border-white/10 text-xs space-y-1">
                        <div className="font-mono text-[10px] uppercase text-amber-400 flex items-center gap-1.5">
                          <Lightbulb className="w-3 h-3" /> Travel Tip
                        </div>
                        <p className="text-[#CBD5E1]">{currentDayData.travelTip}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Budget Breakdown & Highlights */}
                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="rounded-3xl glass-panel p-5 space-y-3">
                    <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-[#38BDF8]" />
                      Estimated Budget Breakdown
                    </h3>
                    <div className="space-y-2 text-xs">
                      {Object.entries(trip.budgetBreakdown).map(([key, val]) => (
                        <div key={key} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                          <span className="capitalize text-[#94A3B8]">{key}</span>
                          <span className="font-mono font-bold text-white">
                            {trip.currency} {Number(val).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-3xl glass-panel p-5 space-y-3">
                    <h3 className="text-sm font-bold font-display text-white flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-400" />
                      Essential Travel Tips
                    </h3>
                    <ul className="space-y-2 text-xs text-[#CBD5E1] list-disc list-inside">
                      {trip.travelTips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Saved Trips Drawer */}
      {showSavedDrawer && (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#07111F] border-l border-[#38BDF8]/20 h-full p-6 overflow-y-auto flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="text-lg font-bold font-display text-white">Your Saved Trips</h2>
              <button
                type="button"
                onClick={() => setShowSavedDrawer(false)}
                aria-label="Close saved trips"
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {savedTrips.length === 0 ? (
              <p className="text-sm text-[#94A3B8] py-8 text-center">
                No saved itineraries yet. Generate a trip and click Save Trip to keep it here.
              </p>
            ) : (
              <div className="space-y-3">
                {savedTrips.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-2xl bg-[#030712]/80 border border-white/10 space-y-2.5"
                  >
                    <div>
                      <h3 className="text-sm font-bold text-white">{t.title}</h3>
                      <p className="text-xs text-[#94A3B8]">
                        {t.origin} → {t.destinationCity}, {t.destinationCountry}
                      </p>
                      <p className="text-[11px] font-mono text-[#38BDF8] mt-1">
                        {t.departureDate} → {t.returnDate} · {t.currency} {t.estimatedTotalBudget.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReopenTrip(t)}
                        className="btn-primary flex-1 py-2 text-xs cursor-pointer"
                      >
                        Reopen Trip
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavedTrip(t.id)}
                        aria-label={`Delete ${t.title}`}
                        className="p-2 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 hover:bg-red-500/20 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'
const LOCAL_TRIPS_PREFIX = 'travelmind_smart_trips_'

export interface SmartActivity {
  id: string
  time: string
  title: string
  category: 'transport' | 'hotel' | 'food' | 'attraction' | 'activity'
  location: string
  description: string
  duration: string
  estimatedCost: number
  notes?: string
}

export interface SmartItineraryDay {
  dayNumber: number
  date: string
  title: string
  theme: string
  estimatedDailyExpense: number
  activities: SmartActivity[]
  foodRecommendations: string[]
  transportationTip: string
  travelTip: string
}

export interface SmartTrip {
  id: string
  title: string
  origin: string
  destinationCountry: string
  destinationCity: string
  departureDate: string
  returnDate: string
  durationDays: number
  travelersCount: number
  budgetAmount: number
  currency: string
  travelStyle: string
  preferences: string[]
  transportationPreference: string
  accommodationPreference: string
  generatedBy: 'gemini-ai' | 'fallback'
  aiConfigured: boolean
  notice: string
  summary: string
  days: SmartItineraryDay[]
  recommendedAttractions: string[]
  foodHighlights: string[]
  transportationSuggestions: string[]
  travelTips: string[]
  estimatedTotalBudget: number
  budgetBreakdown: Record<string, number>
  coordinates?: { lat: number; lng: number } | null
  createdAt: string
}

export interface SmartTripRequest {
  origin: string
  destinationCountry: string
  destinationCity: string
  departureDate: string
  returnDate: string
  travelersCount: number
  budgetAmount: number
  currency: string
  travelStyle: string
  preferences: string[]
  transportationPreference: string
  accommodationPreference: string
  latitude?: number
  longitude?: number
}

function readLocalTrips(userId: string): SmartTrip[] {
  try {
    const raw = localStorage.getItem(LOCAL_TRIPS_PREFIX + userId)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeLocalTrips(userId: string, trips: SmartTrip[]): void {
  localStorage.setItem(LOCAL_TRIPS_PREFIX + userId, JSON.stringify(trips))
}

function buildClientFallback(req: SmartTripRequest): SmartTrip {
  const start = new Date(req.departureDate)
  const end = new Date(req.returnDate)
  const durationDays = Math.max(1, Math.min(21, Math.round((end.getTime() - start.getTime()) / 86400000) + 1))
  const dailyBudget = Number(((req.budgetAmount * 0.92) / durationDays).toFixed(2))

  const days: SmartItineraryDay[] = Array.from({ length: durationDays }, (_, idx) => {
    const dayNum = idx + 1
    const dateObj = new Date(start.getTime() + idx * 86400000)
    const dateStr = isNaN(dateObj.getTime()) ? req.departureDate : dateObj.toISOString().split('T')[0]

    return {
      dayNumber: dayNum,
      date: dateStr,
      title: dayNum === 1 ? `Arrival & ${req.travelStyle} Start` : dayNum === durationDays ? `Departure & Final Highlights` : `${req.travelStyle} Discovery`,
      theme: req.travelStyle,
      estimatedDailyExpense: dailyBudget,
      activities: [
        {
          id: `d${dayNum}-1`,
          time: '09:30 AM',
          title: dayNum === 1 ? `Depart ${req.origin} to ${req.destinationCity}` : `Morning ${req.travelStyle} Exploration`,
          category: dayNum === 1 ? 'transport' : 'attraction',
          location: dayNum === 1 ? `${req.origin} → ${req.destinationCity}` : req.destinationCity,
          description: dayNum === 1 ? `Travel via ${req.transportationPreference}.` : `Explore top-rated landmarks suited for ${req.travelStyle.toLowerCase()} travelers.`,
          duration: '2.5 hours',
          estimatedCost: Number((dailyBudget * 0.3).toFixed(2)),
        },
        {
          id: `d${dayNum}-2`,
          time: '01:00 PM',
          title: `Local Dining in ${req.destinationCity}`,
          category: 'food',
          location: `Central ${req.destinationCity}`,
          description: `Sample regional specialties in ${req.destinationCountry}.`,
          duration: '1.5 hours',
          estimatedCost: Number((dailyBudget * 0.25).toFixed(2)),
        },
        {
          id: `d${dayNum}-3`,
          time: '03:30 PM',
          title: dayNum === 1 ? `Check in to ${req.accommodationPreference}` : `${req.preferences[0] || 'Afternoon Sightseeing'}`,
          category: dayNum === 1 ? 'hotel' : 'activity',
          location: req.destinationCity,
          description: dayNum === 1 ? `Settle into your ${req.accommodationPreference.toLowerCase()} stay.` : `Enjoy curated local experiences matching your preferences.`,
          duration: '2 hours',
          estimatedCost: Number((dailyBudget * 0.35).toFixed(2)),
        },
      ],
      foodRecommendations: [`Popular regional dishes in ${req.destinationCity}`],
      transportationTip: `Use ${req.transportationPreference} and verify routes on OpenStreetMap.`,
      travelTip: `Check local opening hours and weather before departure.`,
    }
  })

  const estTotal = Number((dailyBudget * durationDays).toFixed(2))
  return {
    id: `smart-local-${Date.now().toString(36)}`,
    title: `${durationDays}-Day ${req.travelStyle} Trip to ${req.destinationCity}`,
    ...req,
    durationDays,
    generatedBy: 'fallback',
    aiConfigured: false,
    notice: 'Offline Structured Fallback — Backend server unreachable and no AI key configured. Edit, add, or reorder activities freely.',
    summary: `A ${durationDays}-day ${req.travelStyle.toLowerCase()} trip from ${req.origin} to ${req.destinationCity}, ${req.destinationCountry}.`,
    days,
    recommendedAttractions: [`Historic Center of ${req.destinationCity}`, `Scenic Viewpoint in ${req.destinationCity}`],
    foodHighlights: [`Regional cuisine of ${req.destinationCountry}`, `Local markets & cafés`],
    transportationSuggestions: [`Primary mode: ${req.transportationPreference}`],
    travelTips: [`Verify admission hours and transit schedules locally in ${req.destinationCity}.`],
    estimatedTotalBudget: estTotal,
    budgetBreakdown: {
      accommodation: Number((estTotal * 0.4).toFixed(2)),
      food: Number((estTotal * 0.24).toFixed(2)),
      transport: Number((estTotal * 0.16).toFixed(2)),
      activities: Number((estTotal * 0.12).toFixed(2)),
      misc: Number((estTotal * 0.08).toFixed(2)),
    },
    coordinates: req.latitude && req.longitude ? { lat: req.latitude, lng: req.longitude } : null,
    createdAt: new Date().toISOString(),
  }
}

export const smartPlannerService = {
  async generateSmartTrip(req: SmartTripRequest): Promise<SmartTrip> {
    try {
      const res = await fetch(`${BACKEND_URL}/api/planner/generate-smart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(15000),
      })
      if (res.ok) {
        return await res.json()
      }
      const errBody = await res.json().catch(() => ({}))
      if (res.status === 400) {
        throw new Error(errBody.detail || 'Invalid trip details.')
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.message && !err.message.includes('fetch') && !err.message.includes('abort')) {
        throw err
      }
    }
    return buildClientFallback(req)
  },

  async listSavedTrips(userId: string): Promise<SmartTrip[]> {
    try {
      const res = await fetch(`${BACKEND_URL}/api/planner/trips?user_id=${encodeURIComponent(userId)}`, {
        signal: AbortSignal.timeout(5000),
      })
      if (res.ok) {
        const trips: SmartTrip[] = await res.json()
        writeLocalTrips(userId, trips)
        return trips
      }
    } catch {
      // Fallback to localStorage
    }
    return readLocalTrips(userId)
  },

  async saveTrip(userId: string, trip: SmartTrip): Promise<SmartTrip> {
    const existing = readLocalTrips(userId)
    const updated = [trip, ...existing.filter((t) => t.id !== trip.id)]
    writeLocalTrips(userId, updated)

    try {
      const res = await fetch(`${BACKEND_URL}/api/planner/trips`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, trip }),
        signal: AbortSignal.timeout(5000),
      })
      if (res.ok) {
        const body = await res.json()
        return body.trip || trip
      }
    } catch {
      // Saved locally
    }
    return trip
  },

  async deleteTrip(userId: string, tripId: string): Promise<boolean> {
    const remaining = readLocalTrips(userId).filter((t) => t.id !== tripId)
    writeLocalTrips(userId, remaining)

    try {
      await fetch(`${BACKEND_URL}/api/planner/trips/${encodeURIComponent(tripId)}?user_id=${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(5000),
      })
    } catch {
      // Removed locally
    }
    return true
  },
}

from typing import List, Optional
from pydantic import BaseModel, Field

class Coordinates(BaseModel):
    lat: float
    lng: float

class DestinationCandidateModel(BaseModel):
    id: str
    name: str
    stateOrRegion: str
    country: str
    confidence: int
    confidenceLevel: str
    summary: str
    detectedLandmarks: List[str] = []
    visualClues: List[str] = []
    textOrSignsDetected: List[str] = []
    audioEvidence: Optional[str] = None
    imageUrl: str
    coordinates: Coordinates
    isConfirmed: bool = False

class AnalysisDetailsModel(BaseModel):
    framesAnalyzed: int = 120
    landmarksCount: int = 2
    speechDetected: bool = False
    sceneryTypes: List[str] = []

class VideoAnalysisJobModel(BaseModel):
    id: str
    videoUrl: Optional[str] = None
    videoFileName: str
    videoFileSize: str
    videoDurationSeconds: Optional[int] = 30
    thumbnailUrl: str
    status: str = "completed"
    progress: int = 100
    statusMessage: str = "Destination identified"
    createdAt: str
    completedAt: Optional[str] = None
    errorMessage: Optional[str] = None
    candidates: List[DestinationCandidateModel] = []
    confirmedDestinationId: Optional[str] = None
    analysisDetails: AnalysisDetailsModel

class ConfirmDestinationRequest(BaseModel):
    candidateId: str

class VideoUrlRequest(BaseModel):
    url: str

class AskAssistantRequest(BaseModel):
    destination: str
    question: str

class GenerateItineraryRequest(BaseModel):
    destinationId: str
    destinationName: str
    durationDays: int = 3
    travelersCount: int = 2
    pace: str = "moderate"
    budgetCategory: str = "moderate"
    startDate: Optional[str] = None

class CalculateBudgetRequest(BaseModel):
    destinationId: str
    destinationName: str
    durationDays: int = 3
    travelersCount: int = 2
    tier: str = "moderate"
    currency: str = "USD"


class SmartItineraryRequest(BaseModel):
    origin: str = Field(..., min_length=2, max_length=120)
    destinationCountry: str = Field(..., min_length=2, max_length=100)
    destinationCity: str = Field(..., min_length=2, max_length=120)
    departureDate: str
    returnDate: str
    travelersCount: int = Field(2, ge=1, le=20)
    budgetAmount: float = Field(..., gt=0)
    currency: str = Field("USD", max_length=10)
    travelStyle: str = "Cultural"
    preferences: List[str] = []
    transportationPreference: str = "Public Transit"
    accommodationPreference: str = "Boutique Hotel"
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class ItineraryActivityModel(BaseModel):
    id: str
    time: str
    title: str
    category: str = "activity"  # transport | hotel | food | attraction | activity
    location: str
    description: str
    duration: str = "2 hours"
    estimatedCost: float = 0.0
    notes: Optional[str] = None


class SmartItineraryDayModel(BaseModel):
    dayNumber: int
    date: str
    title: str
    theme: str
    estimatedDailyExpense: float
    activities: List[ItineraryActivityModel] = []
    foodRecommendations: List[str] = []
    transportationTip: str = ""
    travelTip: str = ""


class SmartItineraryResponse(BaseModel):
    id: str
    title: str
    origin: str
    destinationCountry: str
    destinationCity: str
    departureDate: str
    returnDate: str
    durationDays: int
    travelersCount: int
    budgetAmount: float
    currency: str
    travelStyle: str
    preferences: List[str] = []
    transportationPreference: str
    accommodationPreference: str
    generatedBy: str  # "gemini-ai" | "fallback"
    aiConfigured: bool
    notice: str
    summary: str
    days: List[SmartItineraryDayModel] = []
    recommendedAttractions: List[str] = []
    foodHighlights: List[str] = []
    transportationSuggestions: List[str] = []
    travelTips: List[str] = []
    estimatedTotalBudget: float
    budgetBreakdown: dict = {}
    coordinates: Optional[Coordinates] = None
    createdAt: str


class SaveTripRequest(BaseModel):
    userId: str = Field(..., min_length=1, max_length=128)
    trip: dict

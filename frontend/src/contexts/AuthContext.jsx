import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { api, TOKEN_STORAGE_KEY } from '../services/api.js';
import { useTheme } from './ThemeContext.jsx';

const AuthContext = createContext(null);
const DEMO_FLAG_KEY = 'bloomrakshak_demo_mode';

function buildClientFallbackDemoData() {
  const nowIso = new Date().toISOString();
  return {
    isDemo: true,
    user: {
      id: 'demo-farmer-01',
      fullName: 'Aarav Kulkarni (Demo)',
      email: 'demo.workspace@bloomrakshak.local',
      role: 'farmer',
      villageOrDistrict: 'Nashik, Maharashtra',
      preferredLanguage: 'en',
      isDemo: true,
    },
    farms: [
      {
        _id: 'demo-farm-1',
        name: 'Sahyadri Polyhouse Plot A (Demo)',
        villageOrDistrict: 'Niphad, Nashik',
        state: 'Maharashtra',
        areaAcres: 2.5,
        coordinates: { lat: 20.07, lng: 74.11, precisionLevel: 'aggregated_grid', accuracyMeters: 1100 },
        polyhouse: true,
        irrigationType: 'drip',
        isDemo: true,
      },
    ],
    crops: [
      {
        _id: 'demo-crop-1',
        farm: 'demo-farm-1',
        cropType: 'tomato',
        coverageTier: 'pilot_validated',
        variety: 'Arka Rakshak F1',
        floweringStage: 'full_bloom',
        cultivationAreaAcres: 1.5,
        status: 'active',
        observations: [
          { _id: 'obs-1', note: 'Morning dew noted on blossom trusses.', observedAt: nowIso },
        ],
        isDemo: true,
      },
    ],
    scans: [
      {
        scanId: 'DEMO-BR-2026-101',
        _id: 'demo-scan-1',
        crop: 'tomato',
        coverageTier: 'pilot_validated',
        cropVariety: 'Arka Rakshak F1',
        floweringStage: 'full_bloom',
        locationName: 'Niphad, Nashik (Demo)',
        image: { url: '/demo-samples/hero-tomato-blossom.jpg' },
        imageQuality: 'clear',
        imageRelevance: 'flower_relevant',
        screeningStatus: 'healthy_looking',
        causalCategory: 'healthy',
        suspectedCondition: 'Healthy-looking tomato blossom with morning dew (Demo Sample)',
        scientificNameIfKnown: 'Solanum lycopersicum',
        observedSymptoms: ['Bright turgid yellow petals', 'Surface dew droplets'],
        possibleCauses: ['Normal floral development with overnight dew'],
        alternativeExplanations: ['Early spore adhesion requires humidity control'],
        uncertaintyLevel: 'low',
        estimatedVisibleSeverity: 'none',
        weatherRiskContext: 'Surface moisture elevates risk if RH >= 82% at 15-25°C.',
        immediateSafeActions: ['Ventilate polyhouse after sunrise'],
        preventiveGuidance: ['Water at soil level using drip lines'],
        followUpQuestions: ['How long does morning dew persist on trusses?'],
        expertVerificationRecommended: false,
        analysisLimitations: 'DEMONSTRATION SAMPLE RECORD — illustrative reference case only.',
        generatedAt: nowIso,
        modelIdentifier: 'demo-reference-dataset',
        language: 'en',
        expertVerificationStatus: 'none',
        isDemo: true,
      },
      {
        scanId: 'DEMO-BR-2026-102',
        _id: 'demo-scan-2',
        crop: 'strawberry',
        coverageTier: 'pilot_validated',
        cropVariety: 'Winter Dawn',
        floweringStage: 'petal_fall',
        locationName: 'Mahabaleshwar, Satara (Demo)',
        image: { url: '/demo-samples/strawberry-botrytis.jpg' },
        imageQuality: 'clear',
        imageRelevance: 'flower_relevant',
        screeningStatus: 'suspected_issue',
        causalCategory: 'fungal',
        suspectedCondition: 'Suspected Gray Mold / Botrytis-like Tissue Rot (Demo Sample)',
        scientificNameIfKnown: 'Botrytis cinerea (suspected)',
        observedSymptoms: ['Greyish-tan velvety sporulation near calyx', 'Soft browning'],
        possibleCauses: ['Suspected Botrytis cinerea triggered by cool damp bloom conditions'],
        alternativeExplanations: ['Secondary mold following Anthracnose lesion'],
        uncertaintyLevel: 'low',
        estimatedVisibleSeverity: 'severe',
        weatherRiskContext: 'Cool foggy evenings strongly favor Botrytis.',
        immediateSafeActions: ['Seal and remove affected tissues gently', 'Consult local KVK specialist'],
        preventiveGuidance: ['Maintain clean mulch barrier and airflow'],
        followUpQuestions: ['Are adjacent flower clusters showing petal browning?'],
        expertVerificationRecommended: true,
        analysisLimitations: 'DEMONSTRATION SAMPLE RECORD — not a live AI or laboratory diagnosis.',
        generatedAt: nowIso,
        modelIdentifier: 'demo-reference-dataset',
        language: 'en',
        expertVerificationStatus: 'confirmed',
        isDemo: true,
      },
    ],
    demoWeatherScenario: null,
    demoRiskAssessments: {},
    regionalDemoReports: [],
    notifications: [],
  };
}

export function AuthProvider({ children }) {
  const { i18n } = useTranslation();
  const { updateUiPrefs } = useTheme();
  const [user, setUser] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(() => {
    try {
      return window.sessionStorage.getItem(DEMO_FLAG_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [demoData, setDemoData] = useState(null);
  const [initializing, setInitializing] = useState(true);

  const loadDemoData = useCallback(async () => {
    try {
      const resp = await api.get('/demo/workspace');
      setDemoData(resp.data.data);
    } catch {
      setDemoData(buildClientFallbackDemoData());
    }
  }, []);

  const hydrateSession = useCallback(async () => {
    setInitializing(true);
    try {
      const demoFlag = window.sessionStorage.getItem(DEMO_FLAG_KEY) === 'true';
      if (demoFlag) {
        setIsDemoMode(true);
        await loadDemoData();
        setInitializing(false);
        return;
      }

      const token =
        window.localStorage.getItem(TOKEN_STORAGE_KEY) ||
        window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) {
        setInitializing(false);
        return;
      }

      const resp = await api.get('/auth/me');
      const { user: fetchedUser, preferences: fetchedPrefs } = resp.data.data;
      setUser(fetchedUser);
      setPreferences(fetchedPrefs);

      if (fetchedUser?.preferredLanguage && fetchedUser.preferredLanguage !== i18n.language) {
        await i18n.changeLanguage(fetchedUser.preferredLanguage);
      }
      if (fetchedPrefs) {
        updateUiPrefs({
          theme: fetchedPrefs.theme || 'light',
          reducedMotion: Boolean(fetchedPrefs.accessibility?.reducedMotion),
          highContrast: Boolean(fetchedPrefs.accessibility?.highContrast),
          largeText: Boolean(fetchedPrefs.accessibility?.largeText),
        });
      }
    } catch {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
      setPreferences(null);
    } finally {
      setInitializing(false);
    }
  }, [i18n, loadDemoData, updateUiPrefs]);

  useEffect(() => {
    hydrateSession();
  }, [hydrateSession]);

  const setSessionFromAuth = useCallback(
    async ({ token, user: authUser, preferences: authPrefs }, rememberMe = false) => {
      window.sessionStorage.removeItem(DEMO_FLAG_KEY);
      setIsDemoMode(false);
      setDemoData(null);

      if (rememberMe) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
        window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }

      setUser(authUser);
      setPreferences(authPrefs);
      if (authUser?.preferredLanguage) {
        await i18n.changeLanguage(authUser.preferredLanguage);
      }
    },
    [i18n]
  );

  const enterDemoWorkspace = useCallback(async () => {
    window.sessionStorage.setItem(DEMO_FLAG_KEY, 'true');
    setIsDemoMode(true);
    setUser(null);
    setPreferences(null);
    await loadDemoData();
  }, [loadDemoData]);

  const exitDemoWorkspace = useCallback(() => {
    window.sessionStorage.removeItem(DEMO_FLAG_KEY);
    setIsDemoMode(false);
    setDemoData(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (!isDemoMode) {
        await api.post('/auth/logout');
      }
    } catch {
      // ignore network error during logout
    } finally {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      window.sessionStorage.removeItem(DEMO_FLAG_KEY);
      setUser(null);
      setPreferences(null);
      setIsDemoMode(false);
      setDemoData(null);
    }
  }, [isDemoMode]);

  const updateLocalUserLanguage = useCallback((lang) => {
    setUser((prev) => (prev ? { ...prev, preferredLanguage: lang } : prev));
    setPreferences((prev) => (prev ? { ...prev, preferredLanguage: lang } : prev));
  }, []);

  const effectiveUser = isDemoMode ? demoData?.user || buildClientFallbackDemoData().user : user;

  return (
    <AuthContext.Provider
      value={{
        user: effectiveUser,
        realUser: user,
        preferences,
        setPreferences,
        setUser,
        isDemoMode,
        demoData,
        setDemoData,
        initializing,
        isAuthenticated: Boolean(user) || isDemoMode,
        setSessionFromAuth,
        enterDemoWorkspace,
        exitDemoWorkspace,
        logout,
        refreshSession: hydrateSession,
        updateLocalUserLanguage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

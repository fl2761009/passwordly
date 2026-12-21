'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuthContext } from '@/components/shared/AuthProvider';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const DEFAULT_CENTER: [number, number] = [55.7558, 37.6173]; // Москва
const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const RULES_KEY = 'geo-map-rules-accepted';
const RULES_TEXT = `Правила карты (18+):
1. Запрещён спам, мусорный и оскорбительный контент.
2. Ваша точка публична в течение 24 часов.
3. Вы можете пожаловаться или заблокировать другого пользователя.
4. Координаты округляются до ~150 метров для вашей приватности.
Нажимая «Отметиться», вы соглашаетесь с этими правилами.`;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GeoPin {
  id: number;
  username: string;
  displayName: string;
  lat: number;
  lng: number;
  statusText: string;
  expiresAt: number;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function timeRemaining(expiresAt: number): string {
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'Истекла';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return hours > 0 ? `${hours}ч ${mins}м` : `${mins}м`;
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function MapPage() {
  const ctx = useAuthContext();
  const currentUser = ctx?.currentUser ?? null;
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<any>(null);
  const markersRef = useRef<Map<number, any>>(new Map());

  const [pins, setPins] = useState<GeoPin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Rules modal
  const [showRules, setShowRules] = useState(false);

  // Pin creation
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [selectedLat, setSelectedLat] = useState<number | null>(null);
  const [selectedLng, setSelectedLng] = useState<number | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);

  // Bottom sheet
  const [selectedPin, setSelectedPin] = useState<GeoPin | null>(null);

  // Report modal
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportLoading, setReportLoading] = useState(false);

  // Block modal
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockLoading, setBlockLoading] = useState(false);

  // Geolocation
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  // ---------------------------------------------------------------------------
  // Load Leaflet dynamically
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check if Leaflet already loaded
    if ((window as any).L) {
      leafletRef.current = (window as any).L;
      return;
    }

    // Inject CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = LEAFLET_CSS;
    document.head.appendChild(link);

    // Load JS
    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => {
      leafletRef.current = (window as any).L;
    };
    document.head.appendChild(script);

    return () => {
      // Cleanup: don't remove Leaflet to avoid breaking other instances
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Check rules acceptance
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const accepted = localStorage.getItem(RULES_KEY);
    if (!accepted) {
      setShowRules(true);
    }
  }, []);

  const handleAcceptRules = useCallback(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(RULES_KEY, 'true');
    }
    setShowRules(false);
  }, []);

  // ---------------------------------------------------------------------------
  // Fetch pins
  // ---------------------------------------------------------------------------

  const fetchPins = useCallback(async () => {
    try {
      const headers: Record<string, string> = {};
      if (currentUser) {
        headers['x-username'] = encodeURIComponent(currentUser.username);
        headers['x-display-name'] = encodeURIComponent(currentUser.displayName);
      }
      const res = await fetch(`${API_BASE}/api/geo/pins`, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setPins(data.pins || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки карты');
    } finally {
      setLoading(false);
    }
  }, [currentUser, API_BASE]);

  useEffect(() => {
    fetchPins();
    // Refresh every 30 seconds
    const interval = setInterval(fetchPins, 30000);
    return () => clearInterval(interval);
  }, [fetchPins]);

  // ---------------------------------------------------------------------------
  // Initialize map
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!mapRef.current || !leafletRef.current) return;

    const L = leafletRef.current;
    const map = L.map(mapRef.current).setView(DEFAULT_CENTER, 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // Click on map to select location for pin
    map.on('click', (e: any) => {
      setSelectedLat(e.latlng.lat);
      setSelectedLng(e.latlng.lng);
      setShowCreateModal(true);
      setCreateError(null);
    });

    // Render pins as markers
    const markers = markersRef.current;
    markers.clear();

    for (const pin of pins) {
      const marker = L.marker([pin.lat, pin.lng]).addTo(map);
      marker.bindPopup(`${pin.displayName}: ${pin.statusText}`);
      marker.on('click', () => {
        setSelectedPin(pin);
      });
      markers.set(pin.id, marker);
    }

    markersRef.current = markers;

    return () => {
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins, leafletRef.current]);

  // ---------------------------------------------------------------------------
  // Geolocation
  // ---------------------------------------------------------------------------

  const requestGeolocation = useCallback(async () => {
    setGeoLoading(true);
    try {
      // Try Capacitor first
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const Capacitor = (window as any).Capacitor;
      if (Capacitor?.isNativePlatform?.()) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const Geolocation = await import('@capacitor/geolocation');
        const pos = await Geolocation.Geolocation.getCurrentPosition();
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        return;
      }
    } catch {
      // Fall through to browser geolocation
    }

    // Browser geolocation
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          // Use default center on error
          setUserLocation(DEFAULT_CENTER);
        },
        { enableHighAccuracy: true, timeout: 10000 },
      );
    } else {
      setUserLocation(DEFAULT_CENTER);
    }
  }, []);

  useEffect(() => {
    requestGeolocation();
  }, [requestGeolocation]);

  // ---------------------------------------------------------------------------
  // Create / Update pin
  // ---------------------------------------------------------------------------

  const handleCreatePin = useCallback(async () => {
    if (!currentUser) return;
    if (!statusText.trim()) {
      setCreateError('Введите статус');
      return;
    }
    if (statusText.length > 140) {
      setCreateError(`Максимум 140 символов (сейчас: ${statusText.length})`);
      return;
    }

    const lat = selectedLat ?? userLocation?.[0] ?? DEFAULT_CENTER[0];
    const lng = selectedLng ?? userLocation?.[1] ?? DEFAULT_CENTER[1];

    setCreateLoading(true);
    setCreateError(null);

    try {
      const res = await fetch(`${API_BASE}/api/geo/pins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-username': encodeURIComponent(currentUser.username),
          'x-display-name': encodeURIComponent(currentUser.displayName),
        },
        body: JSON.stringify({ lat, lng, statusText: statusText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка создания');

      setShowCreateModal(false);
      setStatusText('');
      setSelectedLat(null);
      setSelectedLng(null);
      fetchPins();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setCreateLoading(false);
    }
  }, [currentUser, statusText, selectedLat, selectedLng, userLocation, API_BASE, fetchPins]);

  // ---------------------------------------------------------------------------
  // Delete my pin
  // ---------------------------------------------------------------------------

  const handleDeleteMyPin = useCallback(async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`${API_BASE}/api/geo/pins/my`, {
        method: 'DELETE',
        headers: {
          'x-username': encodeURIComponent(currentUser.username),
        },
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Ошибка удаления');
      }
      setSelectedPin(null);
      fetchPins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка');
    }
  }, [currentUser, API_BASE, fetchPins]);

  // ---------------------------------------------------------------------------
  // Report pin
  // ---------------------------------------------------------------------------

  const handleReport = useCallback(async () => {
    if (!currentUser || !selectedPin) return;
    setReportLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/geo/safety/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-username': encodeURIComponent(currentUser.username),
        },
        body: JSON.stringify({
          pinId: selectedPin.id,
          reason: reportReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка жалобы');

      setShowReportModal(false);
      setReportReason('');
      fetchPins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setReportLoading(false);
    }
  }, [currentUser, selectedPin, reportReason, API_BASE, fetchPins]);

  // ---------------------------------------------------------------------------
  // Block user
  // ---------------------------------------------------------------------------

  const handleBlock = useCallback(async () => {
    if (!currentUser || !selectedPin) return;
    setBlockLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/geo/safety/block`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-username': encodeURIComponent(currentUser.username),
        },
        body: JSON.stringify({
          blockedUsername: selectedPin.username,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка блокировки');

      setShowBlockModal(false);
      setSelectedPin(null);
      fetchPins();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setBlockLoading(false);
    }
  }, [currentUser, selectedPin, API_BASE, fetchPins]);

  // ---------------------------------------------------------------------------
  // Check if user has an active pin today
  // ---------------------------------------------------------------------------

  const myActivePin = pins.find(
    (p) => p.username === currentUser?.username,
  );

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div style={{ position: 'relative', height: '100vh', width: '100vw' }}>
      {/* ---- Rules Modal ---- */}
      {showRules && (
        <div className="modal-overlay" onClick={handleAcceptRules}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={handleAcceptRules} aria-label="Закрыть">×</button>
            <h2>Правила карты</h2>
            <div style={{ whiteSpace: 'pre-line', fontSize: '0.9rem', color: '#333', marginBottom: '1rem' }}>
              {RULES_TEXT}
            </div>
            <button className="btn-primary" onClick={handleAcceptRules}>
              Согласен
            </button>
          </div>
        </div>
      )}

      {/* ---- Create Pin Modal ---- */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowCreateModal(false)} aria-label="Закрыть">×</button>
            <h2>Отметиться сегодня</h2>
            {userLocation && (
              <div style={{ fontSize: '0.8rem', color: '#888', marginBottom: '0.5rem' }}>
                📍 {userLocation[0].toFixed(4)}, {userLocation[1].toFixed(4)}
                {selectedLat !== null && (
                  <span style={{ marginLeft: '0.5rem' }}>(выбрано на карте)</span>
                )}
              </div>
            )}
            <div className="form-group">
              <label htmlFor="geo-status">Статус (до 140 символов)</label>
              <input
                id="geo-status"
                type="text"
                value={statusText}
                onChange={(e) => setStatusText(e.target.value)}
                placeholder="Что вы делаете сегодня?"
                maxLength={140}
                autoFocus
              />
              <div style={{ fontSize: '0.75rem', color: '#999', textAlign: 'right', marginTop: '2px' }}>
                {statusText.length}/140
              </div>
            </div>
            {createError && <div className="error-message">{createError}</div>}
            <button
              className="btn-primary"
              onClick={handleCreatePin}
              disabled={createLoading || !statusText.trim()}
            >
              {createLoading ? 'Отправка...' : 'Опубликовать'}
            </button>
          </div>
        </div>
      )}

      {/* ---- Report Modal ---- */}
      {showReportModal && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowReportModal(false)} aria-label="Закрыть">×</button>
            <h2>Пожаловаться</h2>
            <p style={{ fontSize: '0.9rem', color: '#555' }}>
              Жалоба на пользователя <strong>{selectedPin?.displayName}</strong>
            </p>
            <div className="form-group">
              <label htmlFor="report-reason">Причина</label>
              <input
                id="report-reason"
                type="text"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Почему вы жалуетесь?"
                autoFocus
              />
            </div>
            {reportLoading && (
              <div className="error-message">Отправка жалобы...</div>
            )}
            <button
              className="btn-primary"
              onClick={handleReport}
              disabled={reportLoading || !reportReason.trim()}
            >
              Отправить жалобу
            </button>
          </div>
        </div>
      )}

      {/* ---- Block Modal ---- */}
      {showBlockModal && (
        <div className="modal-overlay" onClick={() => setShowBlockModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowBlockModal(false)} aria-label="Закрыть">×</button>
            <h2>Заблокировать пользователя</h2>
            <p style={{ fontSize: '0.9rem', color: '#555' }}>
              Вы заблокируете <strong>{selectedPin?.displayName}</strong>.
              Его точки исчезнут из вашей карты.
            </p>
            {blockLoading && (
              <div className="error-message">Обработка...</div>
            )}
            <button
              className="btn-primary"
              style={{ background: '#e74c3c' }}
              onClick={handleBlock}
              disabled={blockLoading}
            >
              Заблокировать
            </button>
          </div>
        </div>
      )}

      {/* ---- Map Container ---- */}
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

      {/* ---- Loading State ---- */}
      {loading && (
        <div className="loading-state" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 500, padding: '1rem' }}>
          <p>Загрузка карты...</p>
        </div>
      )}

      {/* ---- Error State ---- */}
      {error && (
        <div className="error-message" style={{ position: 'absolute', top: '1rem', left: '1rem', right: '1rem', zIndex: 500 }}>
          {error}
        </div>
      )}

      {/* ---- Bottom Sheet (Pin Details) ---- */}
      {selectedPin && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: '#fff',
            borderRadius: '16px 16px 0 0',
            padding: '1.5rem',
            boxShadow: '0 -4px 20px rgba(0,0,0,0.15)',
            zIndex: 600,
            maxHeight: '40vh',
            overflowY: 'auto',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{selectedPin.displayName}</h3>
              <p style={{ margin: '0.5rem 0', fontSize: '0.95rem', color: '#333' }}>
                {selectedPin.statusText}
              </p>
              <span style={{ fontSize: '0.8rem', color: '#888' }}>
                ⏱ Осталось: {timeRemaining(selectedPin.expiresAt)}
              </span>
            </div>
            <button
              onClick={() => setSelectedPin(null)}
              style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#999' }}
              aria-label="Закрыть"
            >
              ×
            </button>
          </div>

          {/* Action buttons */}
          {currentUser && selectedPin.username !== currentUser.username && (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button
                className="btn-primary"
                style={{ flex: 1, background: '#f39c12', fontSize: '0.85rem', padding: '0.5rem' }}
                onClick={() => {
                  setSelectedPin(selectedPin);
                  setShowReportModal(true);
                }}
              >
                🚩 Пожаловаться
              </button>
              <button
                className="btn-primary"
                style={{ flex: 1, background: '#e74c3c', fontSize: '0.85rem', padding: '0.5rem' }}
                onClick={() => {
                  setSelectedPin(selectedPin);
                  setShowBlockModal(true);
                }}
              >
                🚫 Заблокировать
              </button>
            </div>
          )}

          {/* Delete my pin */}
          {currentUser && selectedPin.username === currentUser.username && (
            <button
              className="btn-primary"
              style={{ marginTop: '1rem', background: '#e74c3c', fontSize: '0.85rem', padding: '0.5rem' }}
              onClick={handleDeleteMyPin}
            >
              🗑 Удалить мою метку
            </button>
          )}
        </div>
      )}

      {/* ---- FAB (Create Pin Button) ---- */}
      <div style={{ position: 'absolute', bottom: selectedPin ? '20vh' : '1.5rem', right: '1.5rem', zIndex: 500 }}>
        {currentUser ? (
          myActivePin ? (
            <button
              className="btn-primary"
              style={{
                width: 'auto',
                padding: '0.75rem 1.25rem',
                borderRadius: '50px',
                background: '#e74c3c',
                fontSize: '0.9rem',
                boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
              }}
              onClick={handleDeleteMyPin}
            >
              🗑 Удалить мою метку
            </button>
          ) : (
            <button
              className="btn-primary"
              style={{
                width: 'auto',
                padding: '0.75rem 1.25rem',
                borderRadius: '50px',
                fontSize: '0.95rem',
                boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
              }}
              onClick={() => {
                requestGeolocation();
                setShowCreateModal(true);
                setCreateError(null);
              }}
            >
              📍 Отметиться сегодня
            </button>
          )
        ) : (
          <div
            style={{
              background: 'rgba(255,255,255,0.95)',
              borderRadius: '12px',
              padding: '0.75rem 1rem',
              boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
              fontSize: '0.85rem',
              color: '#555',
              maxWidth: '250px',
            }}
          >
            Войдите в аккаунт, чтобы отметиться на карте
          </div>
        )}
      </div>
    </div>
  );
}

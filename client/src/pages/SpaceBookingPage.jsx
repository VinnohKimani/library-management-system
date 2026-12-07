import { useState, useEffect } from 'react';
import { useToast } from '../context/ToastContext';
import { CalendarIcon, CheckCircleIcon } from '../components/Icons';

const FALLBACK_SPACES = [
  { id: 'quiet-room-a', name: 'Quiet Study Pod A', capacity: 1, location: '1st Floor - East Wing' },
  { id: 'quiet-room-b', name: 'Quiet Study Pod B', capacity: 1, location: '1st Floor - East Wing' },
  { id: 'group-study-1', name: 'Collaborative Group Room 1', capacity: 6, location: '2nd Floor - Innovation Hub' },
  { id: 'group-study-2', name: 'Collaborative Group Room 2', capacity: 6, location: '2nd Floor - Innovation Hub' },
  { id: 'media-lab', name: 'Digital Media & Production Lab', capacity: 8, location: 'Lower Level - Creative Suite' },
  { id: 'conference-room', name: 'Seminar & Workshop Room', capacity: 16, location: '3rd Floor - Learning Commons' },
];

function SpaceBookingPage() {
  const toast = useToast();
  const [spaces, setSpaces] = useState([]);
  const [loadingSpaces, setLoadingSpaces] = useState(true);
  const [myBookings, setMyBookings] = useState([]);

  const [space, setSpace] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [purpose, setPurpose] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submittedBooking, setSubmittedBooking] = useState(null);
  const [error, setError] = useState(null);

  const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const baseUrl = rawApiUrl.replace(/\/+$/, '');
  const token = localStorage.getItem('token') || localStorage.getItem('access_token');

  const fetchMyBookings = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${baseUrl}/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMyBookings(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.warn('Could not load user bookings:', err);
    }
  };

  useEffect(() => {
    const fetchSpaces = async () => {
      setLoadingSpaces(true);
      try {
        let res = await fetch(`${baseUrl}/spaces`);
        if (!res.ok && token) {
          res = await fetch(`${baseUrl}/bookings/spaces`, {
            headers: { Authorization: `Bearer ${token}` },
          });
        }

        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setSpaces(data);
            return;
          }
        }
        setSpaces(FALLBACK_SPACES);
      } catch (err) {
        console.warn('Falling back to default space list:', err);
        setSpaces(FALLBACK_SPACES);
      } finally {
        setLoadingSpaces(false);
      }
    };

    fetchSpaces();
    fetchMyBookings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!space) {
      const msg = 'Please select a study space.';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!date) {
      const msg = 'Please choose a booking date.';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!startTime || !endTime) {
      const msg = 'Please specify both start time and end time.';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (startTime >= endTime) {
      const msg = 'End time must be after the start time.';
      setError(msg);
      toast.error(msg);
      return;
    }

    setSubmitting(true);

    try {
      const startIso = new Date(`${date}T${startTime}`).toISOString();
      const endIso = new Date(`${date}T${endTime}`).toISOString();

      const response = await fetch(`${baseUrl}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          spaceId: space,
          date,
          startTime: startIso,
          endTime: endIso,
          purpose: purpose.trim() || undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (response.status === 409) {
          throw new Error(
            data.message ||
              'This study space is already booked for the selected time window. Please choose another time or room.',
          );
        }
        throw new Error(data.message || `Booking failed (${response.status}).`);
      }

      const selectedSpaceObj = spaces.find((s) => s.id === space) || { name: data.space?.name || space };
      const confirmedName = data.space?.name || selectedSpaceObj.name;

      setSubmittedBooking({
        id: data.id,
        spaceName: confirmedName,
        date,
        startTime,
        endTime,
        purpose: data.purpose || purpose,
        status: data.status || 'CONFIRMED',
      });

      toast.success(`Reserved ${confirmedName} for ${date}.`);
      fetchMyBookings();
    } catch (err) {
      console.error('Booking submission error:', err);
      const msg = err.message || 'Unable to submit booking. Please try again.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setSubmittedBooking(null);
    setSpace('');
    setDate('');
    setStartTime('');
    setEndTime('');
    setPurpose('');
    setError(null);
  };

  return (
    <div className="space-booking-container" data-testid="space-booking-page">
      <div className="booking-page-header">
        <h1 className="page-title">Reserve a Study Space</h1>
        <p className="page-subtitle">
          Book quiet study pods, group collaboration rooms, or digital media suites with real-time conflict checking.
        </p>
      </div>

      {submittedBooking ? (
        <div className="booking-confirmation-card" role="status">
          <div className="state-icon-box is-success" aria-hidden="true">
            <CheckCircleIcon size={26} />
          </div>
          <h2 className="confirmation-title">Reservation Confirmed</h2>
          <p className="confirmation-message">
            Your space reservation has been registered. Please arrive on time with your patron credentials.
          </p>

          <div className="booking-details-summary">
            <div className="summary-item">
              <span className="summary-label">Space</span>
              <span className="summary-value highlight">{submittedBooking.spaceName}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Date</span>
              <span className="summary-value">{submittedBooking.date}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Window</span>
              <span className="summary-value">{submittedBooking.startTime} – {submittedBooking.endTime}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Status</span>
              <span className="summary-value">{submittedBooking.status}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Reference</span>
              <span className="summary-value mono">{submittedBooking.id}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-book-another"
            onClick={handleBookAnother}
          >
            Reserve another space
          </button>
        </div>
      ) : (
        <div className="booking-form-card">
          {error && (
            <div className="booking-error-banner" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-booking-form" noValidate>
            <div className="form-group">
              <label htmlFor="space" className="form-label">
                Study space <span className="required">*</span>
              </label>
              <select
                id="space"
                name="space"
                className="form-select"
                value={space}
                onChange={(e) => setSpace(e.target.value)}
                disabled={loadingSpaces}
                required
              >
                <option value="">
                  {loadingSpaces ? 'Loading spaces...' : 'Select a study space'}
                </option>
                {spaces.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.capacity} {item.capacity === 1 ? 'person' : 'people'})
                    {item.location ? ` — ${item.location}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="date" className="form-label">
                Date <span className="required">*</span>
              </label>
              <input
                id="date"
                type="date"
                name="date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>

            <div className="form-row-2col">
              <div className="form-group">
                <label htmlFor="startTime" className="form-label">
                  Start time <span className="required">*</span>
                </label>
                <input
                  id="startTime"
                  type="time"
                  name="startTime"
                  className="form-input"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="endTime" className="form-label">
                  End time <span className="required">*</span>
                </label>
                <input
                  id="endTime"
                  type="time"
                  name="endTime"
                  className="form-input"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="purpose" className="form-label">
                Purpose or notes (optional)
              </label>
              <input
                id="purpose"
                type="text"
                name="purpose"
                className="form-input"
                placeholder="e.g. Thesis research, study group session"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>

            <div className="booking-actions">
              <button
                type="submit"
                className="btn-submit-booking"
                disabled={submitting || loadingSpaces}
              >
                {submitting ? 'Checking availability...' : 'Confirm reservation'}
              </button>
            </div>
          </form>
        </div>
      )}

      {myBookings.length > 0 && (
        <section className="my-bookings-section" aria-label="Your Space Bookings">
          <h2 className="admin-card-title">Your Recent Reservations</h2>
          <div className="reading-list-items">
            {myBookings.map((booking) => (
              <div key={booking.id} className="reading-list-item-card">
                <div className="booking-icon-box" aria-hidden="true">
                  <CalendarIcon size={20} />
                </div>
                <div className="item-info">
                  <h3 className="item-title">{booking.space?.name || booking.spaceId}</h3>
                  <p className="item-author">
                    {new Date(booking.startTime).toLocaleDateString()} •{' '}
                    {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                    {new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  {booking.purpose && <span className="text-sm text-subtle">{booking.purpose}</span>}
                </div>
                <span className={`status-badge badge-${booking.status?.toLowerCase()}`}>
                  {booking.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default SpaceBookingPage;

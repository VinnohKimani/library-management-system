import { useState } from 'react';

const AVAILABLE_SPACES = [
  { id: 'quiet-room-a', name: 'Quiet Study Pod A (1 Person)', capacity: '1 person', location: '1st Floor - East Wing' },
  { id: 'quiet-room-b', name: 'Quiet Study Pod B (1 Person)', capacity: '1 person', location: '1st Floor - East Wing' },
  { id: 'group-study-1', name: 'Collaborative Group Room 1 (4-6 People)', capacity: '6 people', location: '2nd Floor - Innovation Hub' },
  { id: 'group-study-2', name: 'Collaborative Group Room 2 (4-6 People)', capacity: '6 people', location: '2nd Floor - Innovation Hub' },
  { id: 'media-lab', name: 'Digital Media & Production Lab', capacity: '8 people', location: 'Basement - Creative Suite' },
  { id: 'conference-room', name: 'Executive Meeting & Seminar Room', capacity: '16 people', location: '3rd Floor - Boardroom' },
];

function SpaceBookingPage() {
  const [space, setSpace] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [purpose, setPurpose] = useState('');

  const [submittedBooking, setSubmittedBooking] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!space) {
      setError('Please select a study space.');
      return;
    }

    if (!date) {
      setError('Please choose a booking date.');
      return;
    }

    if (!startTime || !endTime) {
      setError('Please specify both start time and end time.');
      return;
    }

    if (startTime >= endTime) {
      setError('End time must be after the start time.');
      return;
    }

    const selectedSpaceObj = AVAILABLE_SPACES.find((s) => s.id === space) || { name: space };

    const bookingRecord = {
      id: `booking-${Date.now()}`,
      spaceId: space,
      spaceName: selectedSpaceObj.name,
      date,
      startTime,
      endTime,
      purpose,
      createdAt: new Date().toISOString(),
    };

    // Store in localStorage for user records
    try {
      const existingBookings = JSON.parse(localStorage.getItem('user_space_bookings') || '[]');
      localStorage.setItem('user_space_bookings', JSON.stringify([bookingRecord, ...existingBookings]));
    } catch (saveErr) {
      console.warn('Could not save booking to localStorage:', saveErr);
    }

    setSubmittedBooking(bookingRecord);
  };

  const handleBookAnother = () => {
    setSubmittedBooking(null);
    setSpace('');
    setDate('');
    setStartTime('');
    setEndTime('');
    setPurpose('');
  };

  return (
    <div className="space-booking-container" data-testid="space-booking-page">
      <div className="booking-page-header">
        <h1 className="page-title">Reserve a Library Space</h1>
        <p className="page-subtitle">
          Book quiet study pods, group collaboration rooms, or digital media suites with your patron credentials.
        </p>
      </div>

      {submittedBooking ? (
        <div className="booking-confirmation-card" role="status">
          <div className="confirmation-icon" aria-hidden="true">🎉</div>
          <h2 className="confirmation-title">Booking Confirmed!</h2>
          <p className="confirmation-message">
            Your space reservation has been successfully registered. Please arrive on time and present your patron ID.
          </p>

          <div className="booking-details-summary">
            <div className="summary-item">
              <span className="summary-label">Reserved Space</span>
              <span className="summary-value highlight">{submittedBooking.spaceName}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Date</span>
              <span className="summary-value">{submittedBooking.date}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Time Window</span>
              <span className="summary-value">{submittedBooking.startTime} – {submittedBooking.endTime}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Reservation ID</span>
              <span className="summary-value mono">{submittedBooking.id}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-book-another"
            onClick={handleBookAnother}
          >
            Reserve Another Space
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
                Select Study Space <span className="required">*</span>
              </label>
              <select
                id="space"
                name="space"
                className="form-select"
                value={space}
                onChange={(e) => setSpace(e.target.value)}
                required
              >
                <option value="">-- Choose a library space --</option>
                {AVAILABLE_SPACES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.capacity})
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
                  Start Time <span className="required">*</span>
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
                  End Time <span className="required">*</span>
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
                Purpose / Notes (Optional)
              </label>
              <input
                id="purpose"
                type="text"
                name="purpose"
                className="form-input"
                placeholder="e.g. Thesis research, group project review"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>

            <div className="booking-actions">
              <button type="submit" className="btn-submit-booking">
                Confirm Reservation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default SpaceBookingPage;

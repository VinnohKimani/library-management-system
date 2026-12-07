import { useEffect, useRef, useState } from 'react';
import { GoogleLogoIcon } from './Icons';

function GoogleSignInButton({ onSuccess, onError, label = 'Continue with Google' }) {
  const buttonContainerRef = useRef(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  useEffect(() => {
    if (!googleClientId) return;

    const existingScript = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]',
    );

    if (existingScript && window.google?.accounts?.id) {
      setScriptReady(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => setScriptReady(true);
    script.onerror = () => setNotice('Could not load Google Sign-In script.');
    document.head.appendChild(script);
  }, [googleClientId]);

  useEffect(() => {
    if (!scriptReady || !googleClientId || !window.google?.accounts?.id) return;
    if (!buttonContainerRef.current) return;

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (response) => {
        if (!response?.credential) {
          onErrorRef.current?.('Google Sign-In did not return a credential.');
          return;
        }

        setSubmitting(true);
        try {
          const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
          const baseUrl = rawApiUrl.replace(/\/+$/, '');

          const res = await fetch(`${baseUrl}/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential: response.credential }),
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.message || 'Google authentication failed.');
          }

          onSuccessRef.current?.(data);
        } catch (err) {
          onErrorRef.current?.(err.message || 'Google authentication failed.');
        } finally {
          setSubmitting(false);
        }
      },
    });

    buttonContainerRef.current.innerHTML = '';
    window.google.accounts.id.renderButton(buttonContainerRef.current, {
      theme: 'outline',
      size: 'large',
      width: '360',
      text: 'continue_with',
      shape: 'rectangular',
    });
  }, [scriptReady, googleClientId]);

  if (!googleClientId) {
    return (
      <div className="google-auth-fallback">
        <button
          type="button"
          className="btn-google-fallback"
          onClick={() =>
            setNotice(
              'Google Sign-In requires VITE_GOOGLE_CLIENT_ID on the client and GOOGLE_CLIENT_ID on the API server.',
            )
          }
        >
          <GoogleLogoIcon size={18} />
          <span>{label}</span>
        </button>
        {notice && <p className="google-config-note">{notice}</p>}
      </div>
    );
  }

  return (
    <div className="google-auth-wrapper">
      <div ref={buttonContainerRef} className="google-gsi-slot" />
      {submitting && <p className="google-config-note">Verifying Google account...</p>}
      {notice && <p className="google-config-note">{notice}</p>}
    </div>
  );
}

export default GoogleSignInButton;

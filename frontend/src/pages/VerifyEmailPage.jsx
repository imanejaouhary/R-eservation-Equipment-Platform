// src/pages/VerifyEmailPage.jsx
import { useEffect, useRef, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { verifyEmail } from '../api/userApi';
import { AlertCircle, CheckCircle, Loader2, ArrowRight } from 'lucide-react';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const processedTokenRef = useRef('');

  useEffect(() => {
    if (!token) {
      setError('Token manquant.');
      setLoading(false);
      return;
    }

    if (processedTokenRef.current === token) {
      return;
    }
    processedTokenRef.current = token;

    verifyEmail(token)
      .then((res) => {
        setSuccess(true);
        setSuccessMessage(res?.data?.message || 'Votre adresse e-mail a été vérifiée avec succès !');
        setError('');
      })
      .catch((err) => {
        const backendMsg = err?.response?.data?.message;
        const status = err?.response?.status;
        if (backendMsg) {
          setError(backendMsg);
        } else if (status === 404) {
          setError('Token invalide ou expiré.');
        } else if (status === 410) {
          setError('Token déjà utilisé ou expiré.');
        } else {
          setError('Erreur lors de la vérification.');
        }
      })
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen bg-[#F7F5EF] flex flex-col items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-2xs p-8 max-w-md w-full text-center">
        <h2 className="font-display text-2xl font-extrabold mb-4 text-gray-900">
          Vérification de l&apos;e-mail
        </h2>
        {loading && (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="animate-spin text-[#1B6A2E] w-8 h-8" />
            <p className="text-gray-600">Vérification en cours…</p>
          </div>
        )}
        {!loading && success && (
          <div className="flex flex-col items-center gap-2">
            <CheckCircle className="text-green-600 w-12 h-12" />
            <p className="text-green-800 font-medium">{successMessage}</p>
            <Link
              to="/login"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-[#1B6A2E] text-white rounded-xl hover:bg-[#15572F]"
            >
              <span>Se connecter</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        )}
        {!loading && error && (
          <div className="flex flex-col items-center gap-2">
            <AlertCircle className="text-red-600 w-12 h-12" />
            <p className="text-red-800 font-medium">{error}</p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-4 py-2 border border-[#1B6A2E] text-[#1B6A2E] rounded-xl hover:bg-[#EDF7F0]"
              >
                Se connecter
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#1B6A2E] text-white rounded-xl hover:bg-[#15572F]"
              >
                Créer un compte
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

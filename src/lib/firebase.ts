import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

// ─── App Check (ReCaptchaV3) ───────────────────────────────────────────────
// Protege o Firestore contra bots e scrapers sem exigir interação do usuário.
// Em desenvolvimento, defina self.FIREBASE_APPCHECK_DEBUG_TOKEN = true no console
// para gerar um token de debug que pode ser registrado no Firebase Console.
if (typeof window !== 'undefined') {
    initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),
        isTokenAutoRefreshEnabled: true,
    });
}

// ─── Auth anônima ──────────────────────────────────────────────────────────
// Garante que há um UID anônimo antes de qualquer leitura no Firestore,
// já que as rules exigem isAuthenticated() para a maioria das operações.
export const authReady: Promise<void> = new Promise((resolve) => {
    if (typeof window === 'undefined') { resolve(); return; }
    const unsub = onAuthStateChanged(auth, (user) => {
        if (user) {
            unsub();
            resolve();
        } else {
            signInAnonymously(auth).catch((error) => {
                console.error("[ParaFatec Auth] Falha ao fazer login anônimo no Auto-Atendimento:", error);
                resolve(); // resolve mesmo em erro para não bloquear a UI indefinidamente
            });
        }
    });
});
